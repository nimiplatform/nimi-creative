import { I } from './icons.js'
import { readApp } from './desktop.js'

const endpoint = '/.well-known/nimi-apps'
const lang = document.body.dataset.lang
const t = (zh, en) => (lang === 'zh' ? zh : en)
const text = (values, fallback = 'en') => values?.[lang] || values?.[fallback] || values?.en || ''
const picture = (slot) => {
  const item = slot?.locales?.[lang] ?? slot?.default
  const src = item?.variants?.w480 || item?.url
  return typeof src === 'string' && (src.startsWith('https://media.nimi.ai/') || /^\/media\/[a-z0-9_.-]+$/iu.test(src)) ? src : ''
}
function element(tag, label, className) {
  const node = document.createElement(tag)
  if (label) node.textContent = label
  if (className) node.className = className
  return node
}
async function read(suffix, signal) {
  const response = await fetch(endpoint + suffix, { signal, credentials: 'omit', redirect: 'error' })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'storefront_unavailable')
  if (body.schema_version !== 2) throw new Error('invalid_storefront')
  return body
}
async function list(filters, signal) {
  const data = await read('?' + filters, signal)
  if (!Array.isArray(data.products) || !data.products.every(p =>
    p.has_storefront && !p.blocked && /^[a-z0-9][a-z0-9-]{0,62}$/.test(p.slug)))
    throw new Error('invalid_storefront')
  return data
}

export async function searchApps(query, signal) {
  const data = await list(new URLSearchParams({ q: query, limit: '24' }), signal)
  return {
    next: data.next,
    items: data.products.map(p => ({
      path: 'apps/' + p.slug,
      title: text(p.names, p.default_locale) || p.display_name,
      desc: text(p.summaries, p.default_locale),
      tags: query,
      sensitiveAdult: p.sensitive_adult,
      art: picture(p.media?.icon),
      group: 'apps',
      kind: t('应用', 'App'),
    })),
  }
}

function card(p, categories, comparable) {
  const name = text(p.names, p.default_locale) || p.display_name
  const article = element('article', '', 'app-card')
  article.id = 'app-' + p.slug
  article.dataset.id = p.slug
  article.dataset.updated = p.updated_at
  const link = element('a')
  link.href = '/' + lang + '/apps/' + p.slug + '/'
  link.addEventListener('click', () => {
    const dest = new URL(link.href)
    if (location.search) dest.searchParams.set('catalog', location.search.slice(1))
    link.href = dest.href
  })
  const cover = element('div', '', 'cover')
  const title = element('div', '', 'ap-name')
  for (const [slot, parent] of [[p.media?.capsule_wide, cover], [p.media?.icon, title]]) {
    const src = picture(slot)
    if (!src) continue
    const image = element('img')
    image.loading = 'lazy'
    image.src = src
    image.alt = ''
    parent.append(image)
  }
  const label = element('div')
  label.append(element('h3', name), element('small', categories.get(p.primary_genre)))
  title.append(label)
  link.append(cover, title, element('p', text(p.taglines, p.default_locale)))
  const editions = []
  const targets = p.pc_targets.concat((p.bundled_target?.installers ?? []).map(item =>
    item.target === 'macos-arm64' ? 'macos-aarch64' : 'windows-x86_64'))
  if (p.sensitive_adult) label.querySelector('h3').append(' ', element('b', '18+', 'age'))
  if (targets.includes('desktop-universal') || targets.includes('macos-aarch64')) editions.push('macOS')
  if (targets.includes('desktop-universal') || targets.includes('windows-x86_64')) editions.push('Windows')
  if (p.bundled_target?.installers?.length) editions.push('Nimi Home')
  if (p.web) editions.push('Web')
  const meta = element('div', '', 'app-meta')
  meta.append(element('span', editions.join(' · ')))
  const buttons = element('div', '', 'card-actions')
  if (!p.sensitive_adult && p.detail_status !== 'pending' && p.web?.client_id && p.web.version &&
      p.web.access_mode === 'guest-preview' && p.web.url === 'https://' + p.slug + '.nimi.xyz/') {
    const launch = element('a', t('打开网页版', 'Open web app'), 'launch quick')
    launch.href = p.web.url
    launch.rel = 'noopener noreferrer'
    launch.target = '_blank'
    buttons.append(launch)
  }
  if (comparable.has(p.slug)) {
    const add = element('button')
    add.dataset.add = p.slug
    add.setAttribute('aria-label', t('对比 ', 'Compare ') + name)
    add.setAttribute('aria-pressed', String((new URLSearchParams(location.search).get('ids') || '').split(',').includes(p.slug)))
    add.innerHTML = I('plus') + I('check') + t('对比', 'Compare')
    buttons.append(add)
  }
  meta.append(buttons)
  article.append(link, meta)
  return article
}

// Editorial selections describe a task. Only the current public release can
// qualify an app for a recommendation, including an anonymous preview.
export async function showRecommendations() {
  const entries = [...document.querySelectorAll('[data-recommend]')]
  const slugs = [...new Set(entries.map(entry => entry.dataset.recommend))]
  const apps = new Map()
  await Promise.all(slugs.map(async slug => {
    const app = await readApp(slug).catch(() => null)
    if (app && !app.sensitiveAdult) apps.set(slug, app)
  }))
  for (const entry of entries) {
    const app = apps.get(entry.dataset.recommend)
    entry.hidden = !app || (entry.hasAttribute('data-require-guest') && !app.guest)
  }
  const compare = document.querySelector('[data-task-compare]')
  if (compare) {
    const ids = entries.filter(entry => !entry.hidden).map(entry => entry.dataset.recommend)
    compare.hidden = !ids.length
    if (ids.length) compare.href = '/' + lang + '/compare/?task=' + compare.dataset.taskCompare + '&ids=' + ids.join(',')
    else compare.removeAttribute('href')
  }
}

export async function browseApps(root, params, remember, comparable) {
  const form = root.querySelector('form')
  const status = root.querySelector('[data-total]')
  const grid = root.querySelector('.app-grid')
  const more = root.querySelector('[data-load-page]')
  const empty = root.querySelector('.empty')
  const filters = root.querySelector('.more-filters')
  const scenes = root.querySelector('.scene-pills')
  const categories = new Map()
  let pending, next, timer
  let taxonomy
  function populate(data) {
    taxonomy = data
    for (const [field, options] of [['genre', data.genres], ['tag', data.tags]]) {
      for (const entry of options) {
        const label = text(entry.label)
        form.elements[field].add(new Option(label, entry.id))
        if (field === 'genre') categories.set(entry.id, label)
      }
    }
    for (const [id, label] of [['', t('全部精选', 'Featured')], ...categories]) {
      const scene = element('button', label, 'scene-pill')
      scene.dataset.scene = id
      scene.onclick = () => {
        form.elements.genre.value = id
        update()
      }
      scenes.append(scene)
    }
    for (const name of ['genre', 'tag']) form.elements[name].value = params.get(name) || ''
  }
  for (const input of form.elements) {
    if (input.name) input.value = params.get(input.name) || ''
  }
  async function update(after = null) {
    clearTimeout(timer)
    pending?.abort()
    const request = pending = new AbortController()
    status.textContent = t('正在加载应用…', 'Loading apps…')
    empty.hidden = true
    more.disabled = true
    if (!after) {
      grid.replaceChildren()
      next = null
      more.parentElement.hidden = true
    }
    try {
      if (!taxonomy) populate((await read('/home', request.signal)).taxonomy)
      const query = new URLSearchParams({ limit: '18' })
      for (const [key, value] of new FormData(form)) {
        remember(key, value)
        if (!value) continue
        if (key === 'platform' && value === 'guest') {
          query.set('carrier', 'hosted-web')
          query.set('access', 'guest-preview')
        } else if (key === 'platform') query.set('carrier', value === 'web' ? 'hosted-web' : value)
        else if (key === 'origin') query.set(key, ({ native: 'nimi-official', adapted: 'open-source-adapted' })[value] || value)
        else query.set(key, value)
      }
      if (after) query.set('after', after)
      for (const btn of scenes.children) btn.setAttribute('aria-pressed', String(btn.dataset.scene === form.elements.genre.value))
      for (const select of form.querySelectorAll('select')) select.parentElement.classList.toggle('chosen', !!select.value)
      const count = [...form.querySelectorAll('#conditions select')].filter(select => select.value).length
      filters.querySelector('span').textContent = count ? ' · ' + count : ''
      if (count) filters.setAttribute('aria-expanded', 'true')
      const data = await list(query, request.signal)
      if (request.signal.aborted) return
      grid.append(...data.products.map(p => card(p, categories, comparable)))
      next = data.next
      more.textContent = t('显示更多', 'Show more')
      more.parentElement.hidden = !next
      empty.hidden = grid.childElementCount !== 0
      const shown = grid.childElementCount
      status.textContent = t('已显示 ' + shown + ' 款应用', 'Showing ' + shown + (shown === 1 ? ' app' : ' apps'))
    } catch (error) {
      if (request.signal.aborted) return
      if (after && error.message === 'invalid_cursor') {
        root.querySelector('[data-page-change]').hidden = false
        return update()
      }
      status.textContent = t('暂时无法载入应用。', 'Could not load apps.')
      more.textContent = t('重试', 'Retry')
      more.parentElement.hidden = false
    } finally {
      if (request === pending) more.disabled = false
    }
  }
  filters.onclick = () => filters.setAttribute('aria-expanded', String(filters.getAttribute('aria-expanded') !== 'true'))
  more.onclick = () => update(next)
  form.oninput = () => {
    pending?.abort()
    more.disabled = true
    clearTimeout(timer)
    timer = setTimeout(() => update(), 200)
  }
  form.onsubmit = event => {
    event.preventDefault()
    update()
  }
  form.onreset = () => setTimeout(() => update())
  root.querySelector('[data-reset]').onclick = () => form.reset()
  await update()
}
