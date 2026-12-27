import { I } from './icons.js'
import { catalogQuery } from './arrivals.js'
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

// Comparison is an optional editorial sample. The live directory can arrive
// before it, include other apps, or remain usable during a comparison retry.
const comparable = new Set()
function addComparison(article) {
  const slug = article.dataset.id
  if (!comparable.has(slug)) return
  const add = element('button')
  add.dataset.add = slug
  add.setAttribute('aria-label', t('对比 ', 'Compare ') + article.querySelector('h3').textContent)
  add.setAttribute('aria-pressed', String((new URLSearchParams(location.search).get('ids') || '').split(',').includes(slug)))
  add.innerHTML = I('plus') + I('check') + t('对比', 'Compare')
  article.querySelector('.card-actions').append(add)
}
export function enableComparison(apps) {
  for (const app of apps) comparable.add(app.id)
  document.querySelectorAll('.app-grid .app-card').forEach(addComparison)
}

function card(p, categories) {
  const name = text(p.names, p.default_locale) || p.display_name
  const article = element('article', '', 'app-card')
  article.id = 'app-' + p.slug
  article.dataset.id = p.slug
  article.dataset.updated = p.updated_at
  const link = element('a')
  link.href = '/' + lang + '/apps/' + p.slug + '/'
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
  meta.append(buttons)
  article.append(link, meta)
  addComparison(article)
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

export async function browseApps(root, params, remember) {
  const form = root.querySelector('form')
  const status = root.querySelector('[data-total]')
  const grid = root.querySelector('.app-grid')
  const more = root.querySelector('[data-load-page]')
  const empty = root.querySelector('.empty')
  const filters = form.querySelector('.more-filters')
  const conditions = form.querySelector('#conditions')
  const active = form.querySelector('.catalog-active')
  const scenes = form.querySelector('.scene-pills')
  const fields = form.elements
  const facets = ['platform', 'os', 'tag', 'cap', 'origin']
  const categories = new Map()
  const groups = [...form.querySelectorAll('[data-filter]')]
  let pending, next, timer, taxonomy, lastMatch

  // Keep return links usable for keyboard navigation and opening a new tab.
  // Even an unfiltered directory has a card to return to.
  function syncLinks() {
    const catalog = catalogQuery(new URLSearchParams(location.search))
    const query = new URLSearchParams({ catalog }).toString()
    for (const link of grid.querySelectorAll('.app-card > a')) link.search = query
  }
  document.addEventListener('picked', syncLinks)
  document.addEventListener('previewState', syncLinks)

  // Only the directory knows the current categories and topics. Keep the form
  // values as the single source for deep links, pagination and the active chips.
  function populate(data) {
    for (const entry of data.genres) categories.set(entry.id, text(entry.label))
    for (const [id, label] of [['', t('全部', 'All')], ...categories]) {
      const scene = element('button', label, 'scene-pill')
      scene.type = 'button'
      scene.dataset.value = id
      scenes.append(scene)
    }
    for (const entry of data.tags) fields.tag.add(new Option(text(entry.label), entry.id))
    fields.tag.value = params.get('tag') || ''
    taxonomy = data
  }
  for (const input of fields) {
    if (input.name) input.value = params.get(input.name) || ''
  }
  fields.sort.setAttribute('aria-label', t('排序方式', 'Sort by'))
  for (const group of groups) {
    group.onclick = event => {
      const button = event.target.closest('[data-value]')
      if (!button) return
      const key = group.dataset.filter
      const value = button.dataset.value
      fields[key].value = key !== 'genre' && fields[key].value === value ? '' : value
      update()
    }
  }

  function change(patch) {
    for (const [key, value] of Object.entries(patch)) fields[key].value = value
    update()
    const target = 'q' in patch && !('tag' in patch) ? fields.q : active.querySelector('button') || filters
    target.focus({ preventScroll: true })
  }

  function label(key) {
    const input = fields[key]
    if (input.type === 'hidden') {
      return form.querySelector('[data-filter="' + key + '"] [aria-pressed=true]')?.textContent
    }
    return input.selectedOptions[0]?.textContent
  }

  function showFilters() {
    for (const group of groups) {
      const input = fields[group.dataset.filter]
      const buttons = [...group.querySelectorAll('[data-value]')]
      if (!buttons.some(b => b.dataset.value === input.value)) input.value = ''
      for (const button of buttons) {
        const selected = button.dataset.value === input.value
        const wasSelected = button.getAttribute('aria-pressed') === 'true'
        button.setAttribute('aria-pressed', String(selected))
        if (group === scenes && selected && !wasSelected) {
          // Reveal the selected category without moving the page vertically.
          const left = button.offsetLeft
          if (left < scenes.scrollLeft || left + button.offsetWidth > scenes.scrollLeft + scenes.clientWidth - 24)
            scenes.scrollLeft = left - (scenes.clientWidth - button.offsetWidth) / 2
        }
      }
    }
    for (const select of form.querySelectorAll('select')) {
      if (select.selectedIndex < 0) select.selectedIndex = 0
      select.parentElement.dataset.label = select.selectedOptions[0].textContent
      select.parentElement.classList.toggle('chosen', !!select.value)
    }
    const applied = facets.filter(key => fields[key].value)
    const count = filters.querySelector('span')
    count.hidden = !applied.length
    count.textContent = String(applied.length)
    active.replaceChildren()
    if (conditions.hidden) {
      for (const key of applied) {
        const value = label(key)
        const chip = element('button', value, 'catalog-chip')
        chip.type = 'button'
        chip.insertAdjacentHTML('beforeend', I('close'))
        chip.setAttribute('aria-label', t('移除「' + value + '」', 'Remove ' + value))
        chip.onclick = () => change({ [key]: '' })
        active.append(chip)
      }
    }
    if (applied.length > 1) {
      const clear = element('button', t('清除筛选', 'Clear filters'), 'catalog-clear')
      clear.type = 'button'
      clear.onclick = () => change(Object.fromEntries(applied.map(key => [key, ''])))
      active.append(clear)
    }
    const word = fields.q.value.trim().toLowerCase()
    const topic = word && taxonomy.tags.find(entry => text(entry.label).toLowerCase() === word)
    if (topic && topic.id !== fields.tag.value) {
      const name = text(topic.label)
      const action = fields.tag.value ? t('更换场景为', 'Change topic to ') : t('按场景查看', 'Browse topic ')
      const suggestion = element('button', action + t('「' + name + '」', '“' + name + '”'), 'catalog-suggest')
      suggestion.type = 'button'
      suggestion.insertAdjacentHTML('beforeend', I('right'))
      suggestion.onclick = () => change({ q: '', tag: topic.id })
      active.append(suggestion)
    }
    active.hidden = !active.childElementCount
  }

  function expand(open) {
    conditions.hidden = !open
    filters.setAttribute('aria-expanded', String(open))
    if (taxonomy) showFilters()
    filters.focus({ preventScroll: true })
  }
  filters.onclick = () => expand(conditions.hidden)
  form.querySelector('.catalog-collapse').onclick = () => expand(false)
  form.onkeydown = event => {
    // Customizable selects dispatch the picker's Escape from the focused option.
    if (event.key === 'Escape' && !conditions.hidden && !event.target.closest('select,input')) expand(false)
  }

  function offerRecovery(values) {
    const button = empty.querySelector('[data-reset]')
    const keys = ['q', 'genre', ...facets]
    const changed = lastMatch && keys.filter(key => lastMatch[key] !== values[key])
    // Choosing a topic replaces the search term in a single action.
    if (changed?.length === 2 && changed.includes('q') && changed.includes('tag') && !values.q) {
      const { q, tag } = lastMatch
      button.hidden = false
      button.textContent = t('返回搜索结果', 'Back to search results')
      button.onclick = () => change({ q, tag })
      return
    }
    const key = changed?.length === 1 ? changed[0] : [...facets, 'genre', 'q'].find(k => values[k])
    button.hidden = !key
    if (!key) return
    const previous = changed?.length === 1 ? lastMatch[key] : ''
    const name = key === 'q' ? '' : label(key)
    button.textContent = previous
      ? t('撤销上一步', 'Undo last change')
      : key === 'q' ? t('清空搜索词', 'Clear search') : t('撤销「' + name + '」', 'Undo “' + name + '”')
    button.onclick = () => change({ [key]: previous })
  }
  async function update(after = null, returnId = '') {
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
      if (!taxonomy) {
        const home = await read('/home', request.signal)
        if (request.signal.aborted) return
        populate(home.taxonomy)
      }
      if (!after) showFilters()
      const values = Object.fromEntries(new FormData(form))
      const query = new URLSearchParams({ limit: '18' })
      for (const [key, value] of Object.entries(values)) {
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
      const data = await list(query, request.signal)
      if (request.signal.aborted) return
      grid.append(...data.products.map(p => card(p, categories)))
      syncLinks()
      next = data.next
      more.textContent = t('显示更多', 'Show more')
      more.parentElement.hidden = !next
      empty.hidden = grid.childElementCount !== 0
      const shown = grid.childElementCount
      if (shown) lastMatch = values
      else offerRecovery(values)
      status.textContent = t((next ? '已显示 ' : '共 ') + shown + ' 款', (next ? 'Showing ' : '') + shown + (shown === 1 ? ' app' : ' apps'))
      // Fragment navigation can finish before the directory has supplied the card.
      if (returnId && location.hash === '#' + returnId && document.activeElement === document.body) {
        const target = document.getElementById(returnId)
        if (grid.contains(target)) {
          target.querySelector('a').focus({ preventScroll: true })
          target.scrollIntoView({ block: 'center', behavior: 'instant' })
        } else if (next && next !== after && data.products.length) {
          return update(next, returnId)
        }
      }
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
  more.onclick = () => update(next)
  fields.q.oninput = fields.q.oncompositionend = event => {
    pending?.abort()
    more.disabled = true
    clearTimeout(timer)
    if (!event.isComposing) timer = setTimeout(() => update(), 200)
  }
  form.onchange = event => {
    if (event.target.matches('select')) update()
  }
  form.onsubmit = event => {
    event.preventDefault()
    update()
  }
  await update(null, /^#app-[a-z0-9][a-z0-9-]{0,62}$/.test(location.hash) ? location.hash.slice(1) : '')
}
