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
  add.innerHTML = I('plus') + I('check')
  add.append(element('span', t('对比', 'Compare')), element('span', t('已选', 'Selected')))
  article.querySelector('.card-actions').append(add)
}
export function enableComparison(apps) {
  for (const app of apps) comparable.add(app.id)
  document.querySelectorAll('.app-grid .app-card').forEach(addComparison)
}

// Only replace the reviewed slogans. A new publisher tagline takes precedence.
const cardCopy = new Map([
  ['open-notebook', [t('整理研究资料，带着问题查找原文。', 'Ask questions about the sources you collect.'),
    t('整理研究资料，跟着引用回到原文。', 'Ask about your sources and follow citations back to the text.')]],
  ['note-gen', [t('先记录，再整理。', 'Capture first. Organize later.'),
    t('把零散想法整理成 Markdown 笔记。', 'Turn scattered ideas into Markdown notes.')]],
  ['meetily', [t('从会议录音找回原话，整理决定与待办', 'From meeting audio to decisions you can revisit'),
    t('从会议录音中找出决定和待办。', 'Find decisions and action items in meeting recordings.')]],
  ['next-ai-draw-io', [t('把一段描述画成流程图', 'Draw a workflow from a description'),
    t('把一段描述画成可编辑的流程图。', 'Turn a description into an editable flowchart.')]],
  ['presenton', [t('从一段想法开始，做出可编辑的演示文稿。', 'Shape a brief into an editable slide deck.'),
    t('用提纲生成演示文稿，逐页修改。', 'Turn an outline into slides you can edit.')]],
  ['nextchat', [t('带图提问，用文字绘图，也可以开口交流。', 'Chat with a picture, sketch an idea or think aloud.'),
    t('带图提问、用文字绘图或语音对话。', 'Ask about images, draw from prompts or chat by voice.')]],
])

function card(p, categories, webFilter) {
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
  const tagline = text(p.taglines, p.default_locale)
  const copy = cardCopy.get(p.slug)
  link.append(cover, title, element('p', copy && tagline === copy[0] ? copy[1] : tagline))
  const editions = []
  const targets = p.pc_targets.concat((p.bundled_target?.installers ?? []).map(item =>
    item.target === 'macos-arm64' ? 'macos-aarch64' : 'windows-x86_64'))
  if (p.sensitive_adult) label.querySelector('h3').append(' ', element('b', '18+', 'age'))
  if (targets.includes('desktop-universal') || targets.includes('macos-aarch64')) editions.push('macOS')
  if (targets.includes('desktop-universal') || targets.includes('windows-x86_64')) editions.push('Windows')
  const desktopCount = editions.length
  if (p.bundled_target?.installers?.length) editions.push('Nimi Home')
  if (p.web) editions.push('Web')
  const meta = element('div', '', 'app-meta')
  meta.append(element('span', editions.join(' · ')))
  const buttons = element('div', '', 'card-actions')
  let restriction = ''
  if (!desktopCount && p.web) restriction = t('仅网页版', 'Web only')
  else if (!p.web && desktopCount) {
    restriction = desktopCount === 2 ? t('仅桌面版', 'Desktop only') : t('仅 ' + editions[0], editions[0] + ' only')
  } else if (webFilter && p.web?.mode === 'pc-app-tunnel') {
    restriction = t('需连接主电脑', 'Requires primary PC')
  } else if (webFilter && p.web?.access_mode === 'auth-required') {
    restriction = t('需登录', 'Sign-in required')
  } else if (p.web && desktopCount === 1) {
    restriction = editions[0] + ' · Web'
  }
  if (restriction) buttons.append(element('span', restriction, 'edition-note'))
  if (!p.sensitive_adult && p.detail_status !== 'pending' && p.web?.client_id && p.web.version &&
      p.web.access_mode === 'guest-preview' && p.web.url === 'https://' + p.slug + '.nimi.xyz/') {
    const launch = element('a', t('打开网页版', 'Open web app'), 'quick')
    launch.insertAdjacentHTML('beforeend', I('out'))
    launch.setAttribute('aria-label', t('打开网页版 · ' + name + '（新标签页）', 'Open web app · ' + name + ' (new tab)'))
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
  const launches = entries.filter(entry => entry.hasAttribute('data-guest-version'))
  for (const entry of launches) {
    entry.hidden = true
    entry.querySelector('a').removeAttribute('href')
  }
  const apps = new Map()
  await Promise.all(slugs.map(async slug => {
    const app = await readApp(slug).catch(() => null)
    if (app && !app.sensitiveAdult) apps.set(slug, app)
    // A writing invitation can open only the reviewed guest editor. Other
    // recommendations still link to details, and needn't delay the editor.
    if (!app?.guest) return
    for (const entry of launches) {
      if (entry.dataset.recommend !== slug || entry.dataset.guestVersion !== app.web) continue
      entry.querySelector('a').href = app.guest
      entry.hidden = false
    }
  }))
  for (const entry of entries) {
    if (entry.hasAttribute('data-guest-version')) continue
    const app = apps.get(entry.dataset.recommend)
    entry.hidden = !app || (entry.hasAttribute('data-require-guest') && !app.guest)
  }
  for (const guide of document.querySelectorAll('.catalog-tasks .task-list > a')) {
    const first = guide.querySelector('img:not([hidden])')
    guide.querySelector('small').textContent = first?.title || t('查看指南', 'Read guide')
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
  // A partially visible guide can receive keyboard focus without scrolling.
  document.querySelector('#tasks-guide .task-list')?.addEventListener('focusin', ({ target, currentTarget }) => {
    if (currentTarget.scrollWidth > currentTarget.clientWidth && target.matches(':focus-visible'))
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
  const form = root.querySelector('form')
  const status = root.querySelector('[data-total]')
  const grid = root.querySelector('.app-grid')
  const more = root.querySelector('[data-load-page]')
  const empty = root.querySelector('.empty')
  const filters = form.querySelector('.more-filters')
  const conditions = form.querySelector('#conditions')
  const active = form.querySelector('.catalog-active')
  const clear = form.querySelector('.catalog-clear')
  const suggestion = element('button', '', 'catalog-suggest')
  suggestion.type = 'button'
  const scope = form.querySelector('#app-scope')
  const scenes = form.querySelector('.scene-pills')
  const fields = form.elements
  const facets = ['platform', 'os', 'tag', 'cap', 'origin']
  const placeholder = fields.q.placeholder
  const queryBox = fields.q.closest('.query')
  queryBox.onclick = event => {
    if (event.target === queryBox || event.target.matches('.catalog-term')) fields.q.focus()
  }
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
  // Layout and comparison are independent. Leaving pick mode keeps the selection.
  const compact = matchMedia('(max-width:640px)')
  const layouts = form.querySelectorAll('[data-layout]')
  const pickMode = form.querySelector('[data-pick-mode]')
  const tray = root.querySelector('.tray')
  let switchTimer
  function showView(animate = false) {
    const rows = params.has('layout') ? params.get('layout') === 'list' : compact.matches
    const changed = grid.classList.contains('rows-mode') !== rows
    const picking = comparable.size > 0 && params.get('pick') === '1'
    const count = tray.querySelector('[data-picked]').childElementCount
    grid.classList.toggle('rows-mode', rows)
    grid.classList.toggle('is-picking', !rows && picking)
    for (const button of layouts) {
      button.setAttribute('aria-pressed', String(button.dataset.layout === (rows ? 'list' : 'grid')))
    }
    pickMode.hidden = rows || !comparable.size || (!picking && !count && !grid.querySelector('[data-add]'))
    pickMode.textContent = picking ? t('退出对比', 'Done') : t('挑选对比', 'Compare') + (count ? ' (' + count + ')' : '')
    tray.hidden = !count || !(rows || picking)
    if (animate && changed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clearTimeout(switchTimer)
      grid.classList.remove('is-switching')
      void grid.offsetWidth
      grid.classList.add('is-switching')
      switchTimer = setTimeout(() => grid.classList.remove('is-switching'), 180)
    }
    syncLinks()
  }
  showView()
  compact.addEventListener('change', () => showView())
  for (const button of layouts) button.onclick = () => {
    remember('layout', button.dataset.layout)
    showView(true)
  }
  pickMode.onclick = () => {
    remember('pick', params.get('pick') === '1' ? '' : '1')
    showView()
  }
  document.addEventListener('picked', () => showView())
  document.addEventListener('previewState', syncLinks)

  // Only the directory knows the current categories and topics. Keep the form
  // values as the single source for deep links, pagination and the active chips.
  function populate({ taxonomy: data, has_bundled_apps }) {
    if (has_bundled_apps === true) {
      const bundled = element('button', t('随 Nimi Home 提供', 'Included with Nimi Home'))
      bundled.type = 'button'
      bundled.dataset.value = 'bundled'
      form.querySelector('[data-filter="platform"] > div').append(bundled)
    }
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

  // Keep the same buttons while the user types. A pending search must not
  // replace a focused chip, or remove it between pointerdown and click.
  let chipState = ''
  function showScope() {
    const applied = facets.filter(key => fields[key].value)
    const state = applied.map(key => key + '=' + fields[key].value).join('&')
    if (chipState === state) return
    chipState = state
    const count = filters.querySelector('span')
    count.hidden = !applied.length
    count.textContent = String(applied.length)
    active.hidden = !applied.length
    fields.q.placeholder = applied.length ? t('在结果中搜索应用', 'Search these apps') : placeholder
    scope.textContent = applied.length ? t('当前筛选为', 'Filtering by ') + applied.map(label).join(t('、', ', ')) : ''
    active.replaceChildren()
    for (const key of applied) {
      const value = label(key)
      const chip = element('button', value, 'catalog-chip')
      chip.type = 'button'
      chip.dataset.facet = key
      chip.insertAdjacentHTML('beforeend', I('close'))
      chip.setAttribute('aria-label', t('移除「' + value + '」', 'Remove ' + value))
      chip.onclick = () => change({ [key]: '' })
      active.append(chip)
    }
    clear.hidden = applied.length < 2
    clear.onclick = () => change(Object.fromEntries(applied.map(key => [key, ''])))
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
    showScope()
    const word = fields.q.value.trim().toLowerCase()
    const topic = word && taxonomy.tags.find(entry => text(entry.label).toLowerCase() === word)
    if (topic && topic.id !== fields.tag.value) {
      const name = text(topic.label)
      const action = fields.tag.value ? t('更换场景为', 'Change topic to ') : t('按场景查看', 'Browse topic ')
      suggestion.textContent = action + t('「' + name + '」', '“' + name + '”')
      suggestion.insertAdjacentHTML('beforeend', I('right'))
      suggestion.onclick = () => change({ q: '', tag: topic.id })
      conditions.before(suggestion)
    } else suggestion.remove()
  }

  function expand(open) {
    conditions.hidden = !open
    filters.setAttribute('aria-expanded', String(open))
    filters.focus({ preventScroll: true })
  }
  filters.onclick = () => expand(conditions.hidden)
  form.querySelector('.catalog-collapse').onclick = () => expand(false)
  const policy = form.querySelector('.catalog-sort .icon')
  const tip = policy.querySelector('.catalog-tip')
  function placeTip(event) {
    if (event.pointerType === 'touch') return
    const space = policy.getBoundingClientRect().top - document.querySelector('.mast').getBoundingClientRect().bottom
    tip.dataset.side = space < tip.offsetHeight + 6 ? 'below' : 'above'
  }
  policy.addEventListener('pointerenter', placeTip)
  policy.addEventListener('focus', placeTip)
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    if (tip.dataset.side && policy.matches(':hover, :focus-visible')) {
      delete tip.dataset.side
      return
    }
    // Customizable selects dispatch the picker's Escape from the focused option.
    if (form.contains(event.target) && !conditions.hidden && !event.target.closest('select,input')) expand(false)
  })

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
    status.classList.remove('loaded')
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
        populate(home)
      }
      if (!after) showFilters()
      const values = Object.fromEntries(new FormData(form))
      values.q = values.q.trim()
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
      grid.append(...data.products.map(p => card(p, categories, values.platform === 'web')))
      showView()
      next = data.next
      more.textContent = t('显示更多', 'Show more')
      more.parentElement.hidden = !next
      empty.hidden = grid.childElementCount !== 0
      const shown = grid.childElementCount
      if (shown) lastMatch = values
      else offerRecovery(values)
      status.textContent = t((next ? '已显示 ' : '共 ') + shown + ' 款', (next ? 'Showing ' : '') + shown + (shown === 1 ? ' app' : ' apps'))
      status.classList.add('loaded')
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
    suggestion.remove()
    clearTimeout(timer)
    if (event.isComposing) return
    // A language link can be followed before the debounced request updates the URL.
    // Keep it current without rewriting browser history on every keystroke.
    const word = fields.q.value.trim()
    for (const link of document.querySelectorAll('[data-language]')) {
      const dest = new URL(link.href)
      if (word) dest.searchParams.set('q', word)
      else dest.searchParams.delete('q')
      link.href = dest.href
    }
    if (!word) update()
    else timer = setTimeout(() => update(), 200)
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
