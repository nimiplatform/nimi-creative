import './arrivals.js'
import { desktopFit } from './desktop.js'
import { I } from './icons.js'
const $ = (q, p = document) => p.querySelector(q),
  list = (q, p = document) => [...p.querySelectorAll(q)]
const { lang: l, page } = document.body.dataset
const t = (zh, en) => (l === 'zh' ? zh : en)
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\s.'_’\u0300-\u036f-]/g, '')
const url = (path) => {
  if (path.startsWith('#')) return '/' + l + '/' + path
  const [route, ...rest] = path.split(/(?=[?#])/)
  return '/' + l + '/' + (route ? route + '/' : '') + rest.join('')
}
const params = new URLSearchParams(location.search)
window.addEventListener('popstate', () => {
  const u = new URL(location.href)
  for (const k of ['try', 'surface', 'focus', 'sample', 'layout']) {
    if (u.searchParams.has(k)) params.set(k, u.searchParams.get(k))
    else params.delete(k)
  }
  translate()
})
document.addEventListener('previewState', () => {
  for (const k of ['try', 'surface', 'focus', 'sample', 'layout']) {
    const v = new URL(location.href).searchParams.get(k)
    if (v) params.set(k, v)
    else params.delete(k)
  }
  translate()
})
document.addEventListener('publicContext', () => {
  const u = new URL(location.href)
  for (const k of ['step', 'snippet', 'habitat', 'sky', 'scene', 'work', 'route', 'world', 'frame']) {
    if (u.searchParams.has(k)) params.set(k, u.searchParams.get(k))
    else params.delete(k)
  }
  translate()
})
if (!page && location.hash.startsWith('#visit/')) {
  const id = location.hash.slice(7)
  const legacy = {
    wenxi: 'characters/wen-xi',
    nora: 'characters/nora',
    heguan: 'characters/heguan',
    post: 'worlds/whalebone-post',
  }
  if (Object.hasOwn(legacy, id)) location.replace(url(legacy[id]))
  else if (/^[a-z0-9-]+$/.test(id)) location.replace(url('apps/' + id))
}
function remember(key, value) {
  if ((params.get(key) || '') === String(value || '')) return
  if (value) params.set(key, value)
  else params.delete(key)
  const q = params.toString()
  history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash)
  translate()
}
function el(tag, txt, cls = '') {
  const node = document.createElement(tag)
  node.textContent = txt
  node.className = cls
  return node
}
function select(buttons, n) {
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === n))
}
const notice = $('#notice')
let timer,
  chapter = '',
  cited = ''
function report(text) {
  clearTimeout(timer)
  notice.textContent = text
  timer = setTimeout(() => (notice.textContent = ''), 2400)
}
function translate() {
  for (const a of list('[data-language]')) {
    const dest = new URL(a.href)
    dest.search = location.search
    if (page.startsWith('apps/') && history.state?.catalog)
      dest.searchParams.set('catalog', history.state.catalog)
    dest.hash = cited || chapter || location.hash
    a.href = dest.href
  }
}
const bar = $('.mast'),
  trigger = $('.menu'),
  menu = $('#menu'),
  modal = $('#modal')
function expand(value) {
  trigger.setAttribute('aria-expanded', value)
  menu.hidden = !value
  bar.classList.toggle('open', value)
}
trigger.onclick = () => expand(menu.hidden)
document.addEventListener('click', (e) => {
  if (!menu.hidden && !e.composedPath().includes(trigger)) expand(false)
})
document.addEventListener('focusin', (e) => {
  if (!menu.hidden && !bar.contains(e.target)) expand(false)
})
window.addEventListener('resize', () => {
  if (innerWidth > 1100) expand(false)
})
function dialog(title, cls, content) {
  modal.className = cls
  modal.innerHTML =
    `<div class="modal-top"><h2 id="dialog-name"></h2><button type="button" class="circle" aria-label="${t('关闭', 'Close')}" data-close>${I('close')}</button></div>` +
    content
  $('#dialog-name').textContent = title
  $('[data-close]').onclick = () => modal.close()
  modal.showModal()
  modal.scrollTop = 0
}
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return
  const r = modal.getBoundingClientRect()
  if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
    modal.close()
})
let clipboardSerial = 0
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('[data-step],[data-tab]')) {
      clipboardSerial++
      notice.textContent = ''
    }
  },
  true,
)
async function copy(text, trigger) {
  const seq = ++clipboardSerial
  const current = () =>
    seq === clipboardSerial && (!trigger || (trigger.isConnected && !trigger.closest('[hidden]')))
  try {
    await navigator.clipboard.writeText(text)
    if (current()) report(t('已复制', 'Copied'))
  } catch {
    if (!current()) return
    dialog(t('请选择并复制', 'Select and copy'), 'manual', '<textarea readonly></textarea>')
    const box = $('textarea', modal)
    box.value = text
    box.select()
  }
}
document.addEventListener('click', (e) => {
  const copyLink = e.target.closest('[data-copy]'),
    btn = e.target.closest('[data-clipboard]')
  if (copyLink) {
    e.preventDefault()
    const dest = new URL(location.href)
    dest.searchParams.delete('from') // A private return intent must not travel with a public app link.
    if (page === 'create') dest.search = location.search
    if (copyLink.dataset.copy) {
      dest.hash = copyLink.dataset.copy
      if (copyLink.matches('.fragment')) {
        cited = dest.hash
        history.replaceState(null, '', dest.href)
        translate()
        copyLink.parentElement.scrollIntoView({ behavior: 'instant', block: 'start' })
      }
    }
    copy(dest.href)
  }
  if (btn) copy(document.getElementById(btn.dataset.clipboard).innerText, btn)
})
function anchor() {
  const target = document.getElementById(decodeURIComponentSafe(location.hash.slice(1)))
  if (!target) return
  if (target.tagName === 'DETAILS') target.open = true
  let parent = target.parentElement?.closest('details')
  while (parent) {
    parent.open = true
    parent = parent.parentElement?.closest('details')
  }
}
function decodeURIComponentSafe(val) {
  try {
    return decodeURIComponent(val)
  } catch {
    return ''
  }
}
window.addEventListener('hashchange', () => {
  anchor()
  if (cited && cited !== location.hash) cited = ''
  translate()
})
anchor()
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]')
  if (a?.hash && a.hash === location.hash) anchor()
})
for (const d of list('details.product-fold,.help-list details,.life-check-list details')) {
  d.addEventListener('toggle', () => {
    if (!d.open && location.hash === '#' + d.id) {
      history.replaceState(history.state, '', location.pathname + location.search)
      translate()
    }
  })
}
translate()
const readingBook = page === 'philosophy' || page === 'vision'
const heads = list('.manuscript h2[id],.manuscript h3[id]'),
  toc = list('.toc a')
function scroll() {
  bar.classList.toggle('scrolled', scrollY > 52)
  if (heads.length) {
    $('.jump-contents').hidden =
      scrollY < innerHeight || scrollY > $('.longread').offsetHeight - innerHeight + 150
    $('.progress').style.transform =
      'scaleX(' +
      Math.min(1, scrollY / Math.max(1, $('.longread').offsetHeight - innerHeight + 110)) +
      ')'
    if (cited) {
      const box = document.getElementById(cited.slice(1)).getBoundingClientRect()
      if (box.bottom < 40 || box.top > innerHeight + 8) {
        cited = ''
        translate()
      }
    }
    // Adjacent headings can both fit above the previous 32% threshold. Match
    // the scroll inset used by native anchors so a chapter stays selected.
    const line = readingBook
      ? parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 2
      : Math.min(innerHeight * 0.32, 245)
    // Focusing the sticky language link can scroll a touch viewport. Keep a
    // deliberately opened title while it remains visible, even near the page end.
    const target = readingBook && heads.find((h) => '#' + h.id === location.hash)
    const box = target && target.getBoundingClientRect()
    const here =
      box && box.bottom > bar.getBoundingClientRect().bottom && box.top < innerHeight
        ? target
        : heads.filter((h) => h.getBoundingClientRect().top <= line).at(-1)
    const value = here ? '#' + here.id : ''
    if (chapter !== value) {
      chapter = value
      translate()
      for (const a of toc) {
        a.classList.toggle('current', a.hash === value)
        if (a.hash === value && a.closest('.margin')) {
          const b = a.getBoundingClientRect(),
            p = a.parentElement,
            r = p.getBoundingClientRect()
          if (b.top < r.top || b.bottom > r.bottom) p.scrollTop += b.top - r.top - 60
        }
      }
    }
  }
}
scroll()
window.addEventListener('scroll', scroll, { passive: true })
if ($('.mobile-toc')) {
  const jump = $('.jump-contents')
  jump.onclick = () => {
    const toc = $('.mobile-toc')
    toc.open = true
    toc.scrollIntoView({ behavior: 'instant' })
    $('summary', toc).focus({ preventScroll: true })
  }
  $('.mobile-toc nav').onclick = (e) => {
    const a = e.target.closest('a')
    if (!a) return
    e.preventDefault()
    $('.mobile-toc').open = false
    const target = document.getElementById(a.hash.slice(1))
    location.hash = a.hash
    target.scrollIntoView({ block: 'start' })
  }
  const resizeText = (large) => {
    document.body.classList.toggle('large', large)
    $('[data-size]').textContent = large ? 'Aa −' : 'Aa +'
    $('[data-size]').setAttribute('aria-pressed', String(large))
  }
  try {
    resizeText(sessionStorage.getItem('nimi:read-large') === 'yes')
  } catch {}
  $('[data-size]').onclick = (e) => {
    const large = !document.body.classList.contains('large')
    const id = (chapter || location.hash).slice(1)
    const ref = id ? document.getElementById(id) : null
    const original = ref?.getBoundingClientRect().top
    resizeText(large)
    try {
      sessionStorage.setItem('nimi:read-large', large ? 'yes' : 'no')
    } catch {}
    document.fonts.ready.then(() => {
      if (ref && original != null) {
        scrollBy({ top: ref.getBoundingClientRect().top - original, behavior: 'instant' })
        return
      }
      if (id && heads.some((h) => h.id === id))
        document.getElementById(id).scrollIntoView({ behavior: 'instant' })
    })
  }
}
for (const box of list('.story-branches details')) {
  box.ontoggle = () => {
    if (box.open) {
      history.replaceState(null, '', '#' + box.id)
      translate()
    } else if (location.hash === '#' + box.id) {
      history.replaceState(null, '', location.pathname)
      translate()
    }
  }
}
function segmented(group) {
  const buttons = list('[data-tab]', group),
    panes = list('[data-pane]', group)
  function go(n) {
    select(buttons, n)
    panes.forEach((p, i) => (p.hidden = i !== n))
    remember('tab', buttons[n].dataset.tab)
  }
  buttons.forEach((b, i) => (b.onclick = () => go(i)))
  buttons.forEach((b) =>
    b.addEventListener('keydown', (e) => {
      const delta = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (!delta) return
      e.preventDefault()
      const next = buttons[(buttons.indexOf(b) + delta + buttons.length) % buttons.length]
      next.focus()
      next.click()
    }),
  )
  const n = buttons.findIndex((b) => b.dataset.tab === params.get('tab'))
  if (n >= 0) go(n)
}
for (const tabs of list('.tabs:has([data-tab])')) segmented(tabs.parentElement)
const groups = {
  site: t('网站', 'Site'),
  docs: t('手册', 'Docs'),
  apps: t('应用', 'Apps'),
  characters: t('角色', 'Characters'),
  worlds: t('世界', 'Worlds'),
  caps: t('能力', 'Capabilities'),
  reading: t('阅读', 'Reading'),
  examples: t('示例', 'Demos'),
}
let entries
async function data(file) {
  const r = await fetch('/' + l + '/' + file + '.json')
  if (!r.ok) throw Error(r.status)
  return r.json()
}
async function setupIndex(root, mini = false) {
  const input = $('input', root),
    box = $('.results', root)
  if (!mini && !input.value) input.value = params.get('q') || ''
  const feedback = $('.search-summary', root)
  let pending = false
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      pending = true
    }
  }
  try {
    entries = await (entries ?? data('search'))
  } catch {
    feedback.textContent = t('暂时无法载入搜索。', 'Search is unavailable. ')
    const retry = el('button', t('重新加载', 'Retry'), 'line')
    retry.type = 'button'
    retry.onclick = () => {
      feedback.replaceChildren()
      setupIndex(root, mini)
    }
    feedback.append(' ', retry)
    return
  }
  let group = mini ? '' : params.get('group') || ''
  if (!Object.hasOwn(groups, group)) group = ''
  if (!mini) {
    for (const [k, name] of Object.entries({ '': t('全部', 'All'), ...groups })) {
      const tab = el('button', name)
      tab.type = 'button'
      tab.dataset.group = k
      $('[data-groups]', root).append(tab)
      tab.onclick = () => {
        group = k
        update()
      }
    }
  }
  const suggestions = [
    'download',
    'apps',
    'play',
    'help',
    'characters/wen-xi',
    'home',
    'vision',
    'developers',
    'works/bookshop',
  ]
  function update() {
    const original = normalize(input.value)
    const q =
      original.replace(/^(?:我想|我要|我该|请问|怎样|怎么|如何|哪里可以|能不能)+/u, '') || original
    const routes = {
      登录: 'home',
      登陆: 'home',
      账号: 'home',
      注册: 'home',
      login: 'home',
      signin: 'home',
      home: 'home',
      主电脑: 'home',
      下载: 'download',
      下载软件: 'download',
      安装: 'download',
      安装包: 'download',
      install: 'download',
      download: 'download',
      权限: 'trust',
      授权: 'trust',
      许可: 'sources',
      离开: 'trust#change-shutdown',
      离开nimi: 'trust#change-shutdown',
      停服: 'trust#change-shutdown',
      leavenimi: 'trust#change-shutdown',
      shutdown: 'trust#change-shutdown',
      账号失效: 'trust#change-identity',
      换电脑: 'trust#change-computer',
      纸飞机: 'works/paper-plane',
      paperplane: 'works/paper-plane',
      退出: 'help#exit-2',
      解绑: 'help#exit-2',
      费用: 'help#model-cost',
      找回草稿: 'help#local-notes',
      找回笔记: 'help#local-notes',
      pricing: 'help#model-cost',
      试玩: 'play',
      演示: 'play',
      play: 'play',
      demo: 'play',
      playground: 'play',
      文档: '@docs/',
      docs: '@docs/',
      手册: '@docs/',
      离线: '@docs/guide/connection#offline',
      断网: '@docs/guide/connection#offline',
      offline: '@docs/guide/connection#offline',
      模型: '@docs/guide/models',
      models: '@docs/guide/models',
      没有独立显卡: '@docs/guide/models#hardware',
      读书: 'tasks/paper',
      读论文: 'tasks/paper',
      笔记: 'apps/note-gen',
      试聊: 'characters',
      找角色: 'characters',
      工具: 'apps',
    }
    const direct = Object.hasOwn(routes, q) ? routes[q] : null
    if (!mini) {
      remember('q', input.value.trim())
      remember('group', group)
      list('[data-group]', root).forEach((b) =>
        b.setAttribute('aria-pressed', b.dataset.group === group),
      )
    }
    const words = input.value
      .toLowerCase()
      .trim()
      .split(/\s+/u)
      .filter(
        (x) =>
          x.length > 1 &&
          !['the', 'to', 'for', 'my', 'with', 'an', 'is', 'do', 'how', 'can'].includes(x),
      )
      .map(normalize)
    const rows = entries
      .filter((r) => !group || group === r.group)
      .map((r) => {
        const title = normalize(r.title),
          alias = normalize(r.alias || '')
        const score = !q
          ? mini
            ? suggestions.length - suggestions.indexOf(r.path)
            : 1
          : r.path === direct
            ? 24
            : title === q || alias === q
              ? 20
              : title.startsWith(q) || alias.startsWith(q)
                ? 15
                : title.includes(q) || alias.includes(q)
                  ? 10
                  : normalize(r.tags + ' ' + r.kind + ' ' + r.path).includes(q)
                    ? r.path.startsWith('tasks/') || r.path.startsWith('help#')
                      ? 9
                      : 6
                    : normalize(r.desc).includes(q)
                      ? 3
                      : words.length > 1 &&
                          words.every((w) =>
                            normalize([r.title, r.tags, r.alias, r.desc].join(' ')).includes(w),
                          )
                        ? 2
                        : 0
        return [r, score]
      })
      .filter(([r, score]) => score > 0 && (!mini || q || suggestions.includes(r.path)))
      .sort((a, b) => b[1] - a[1])
    box.replaceChildren()
    feedback.textContent =
      !q && mini
        ? t('常用入口', 'Quick links')
        : rows.length
          ? t('找到 ' + rows.length + ' 项', rows.length + (rows.length === 1 ? ' result' : ' results'))
          : t(
              '没有结果。试试另一种说法，或清除筛选。',
              'No matches. Try a different term or clear the filters.',
            )
    for (const [r] of rows.slice(0, mini ? 7 : rows.length)) {
      const a = el('a', '')
      a.href =
        r.group === 'docs'
          ? 'https://docs.nimi.ai/' + (l === 'zh' ? 'zh/' : '') + r.path.slice('@docs/'.length)
          : url(r.path)
      if (r.art) {
        const img = el('img', '')
        img.src = r.art
        img.alt = ''
        img.loading = 'lazy'
        a.append(img)
      } else {
        const ico = el('span', '', r.group)
        ico.innerHTML = I(r.group === 'reading' ? 'book' : r.group === 'caps' ? 'burst' : 'star')
        a.append(ico)
      }
      const copy = el('div', '')
      copy.append(el('strong', r.title), el('small', r.desc))
      a.append(copy, el('b', groups[r.group]))
      if (a.pathname === location.pathname)
        a.onclick = () => {
          if (modal.open) modal.close()
        }
      box.append(a)
    }
    if (mini)
      $('[data-more]', root).href = url('search') + '?q=' + encodeURIComponent(input.value.trim())
    box.scrollTop = 0
  }
  input.oninput = update
  input.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      $('a', box)?.click()
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      $('a', box)?.focus()
    }
  }
  update()
  if (pending && input.isConnected) $('a', box)?.click()
}
if ($('[data-index]')) setupIndex($('[data-index]'))
function search() {
  if (page === 'search') {
    $('[data-index] input').focus()
    return
  }
  expand(false)
  dialog(
    t('搜索 Nimi', 'Search Nimi'),
    'finder',
    `<div class="query">${I('search')}<input type="search" aria-label="${t('搜索', 'Search')}" placeholder="${t('应用、人物、世界、文章…', 'Apps, characters, worlds, essays…')}" autocomplete="off"></div><p class="search-summary" role="status"></p><div class="results"></div><a href="${url('search')}" data-more class="line">${t('完整搜索', 'See all results')}${I('right')}</a>`,
  )
  $('input', modal).focus()
  setupIndex(modal, true)
}
$('[data-finder]').onclick = (e) => {
  if (!e.metaKey && !e.ctrlKey) {
    e.preventDefault()
    search()
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.hidden) {
    expand(false)
    trigger.focus()
  }
  if (
    (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) &&
    !document.querySelector('dialog[open]') &&
    !document.body.classList.contains('lab-expanded') &&
    !e.target.matches('input,textarea,select')
  ) {
    e.preventDefault()
    search()
  }
})
for (const browser of list('[data-browser]')) {
  const form = $('form', browser)
  const items = list('[data-item]', browser)
  const catalog = page === 'apps'
  const more = $('.more-filters', form),
    advanced = $('#conditions', form)
  if (more)
    more.onclick = () =>
      more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true'))
  let previousOrder = null
  const update = () => {
    const fields = Array.from(new FormData(form))
    const query = normalize(form.elements.namedItem('q')?.value || '')
    const topic =
      catalog &&
      query &&
      Array.from(form.elements.namedItem('tag').options).find(
        (o) => o.value && normalize(o.textContent) === query,
      )?.value
    if (catalog) {
      const sort = form.elements.namedItem('sort').value
      const guest = form.elements.namedItem('platform').value === 'guest'
      browser.classList.toggle('show-guest', guest)
      browser.classList.toggle('custom-order', !!sort || !!query)
      const signature = JSON.stringify([guest, sort, query])
      if (previousOrder !== signature) {
        const order = items.slice()
        if (sort === 'name')
          order.sort((a, b) => $('h3', a).textContent.localeCompare($('h3', b).textContent, l))
        if (sort === 'updated')
          order.sort(
            (a, b) =>
              Date.parse(b.dataset.updated) - Date.parse(a.dataset.updated) ||
              a.dataset.id.localeCompare(b.dataset.id),
          )
        if (!sort && !query && guest) {
          const rank = (a) => Number(a.dataset.guestOrder) || Infinity
          order.sort((a, b) => rank(a) - rank(b))
        }
        if (!sort && query) {
          const priority = (a) =>
            /^(笔记|记笔记|notes)$/.test(query) && a.dataset.id === 'note-gen'
              ? 4
              : normalize(a.dataset.name).includes(query)
                ? 3
                : /读书|读懂一篇论文|论文|readapaper|readabook/.test(query) &&
                    a.dataset.id === 'open-notebook'
                  ? 2
                  : 0
          order.sort((a, b) => priority(b) - priority(a))
        }
        $('.app-grid').append(...order)
        previousOrder = signature
      }
      const active = list('select', advanced).filter((e) => e.value).length
      $('span', more).textContent = active ? ' · ' + active : ''
      if (active) more.setAttribute('aria-expanded', 'true')
      for (const entry of list('select', form))
        entry.parentElement.classList.toggle('chosen', !!entry.value)
    }
    for (const [name, v] of fields) remember(name, v)
    let n = 0
    for (const it of items) {
      it.hidden = !fields.every(
        ([k, v]) =>
          !v ||
          k === 'sort' ||
          (k === 'q'
            ? topic
              ? it.dataset.tag.split(' ').includes(topic)
              : normalize(it.dataset.text).includes(normalize(v))
            : (it.dataset[k] || '').split(' ').includes(v)),
      )
      if (!it.hidden) n++
    }
    if (catalog) {
      const context = new URLSearchParams(fields.filter(([, v]) => v))
      for (const key of ['ids', 'layout']) if (params.has(key)) context.set(key, params.get(key))
      for (const it of items) {
        const a = $('a', it),
          to = new URL(a.href)
        if (context.size) to.searchParams.set('catalog', context.toString())
        else to.searchParams.delete('catalog')
        a.href = to.href
      }
    }
    $('[data-total]', browser).textContent = t('共 ' + n + ' 项', n + (n === 1 ? ' result' : ' results'))
    $('.empty', browser).hidden = n !== 0
  }
  for (const field of form.elements)
    if (field.name) {
      field.value = params.get(field.name) || ''
      if (field.tagName === 'SELECT' && field.selectedIndex < 0) {
        field.value = ''
        remember(field.name, '')
      }
    }
  form.onsubmit = (e) => {
    e.preventDefault()
    update()
    $('input', form)?.blur()
  }
  form.oninput = update
  form.onchange = update
  form.onreset = () => {
    if (more) more.setAttribute('aria-expanded', 'false')
    setTimeout(update)
  }
  if (catalog) {
    document.addEventListener('previewState', () => update())
    document.addEventListener('picked', () => update())
  }
  $('[data-reset]', browser).onclick = () => form.reset()
  update()
}
async function compare() {
  const comp = page === 'compare',
    tray = $('.tray')
  const { apps, caps, tasks } = await data('compare')
  const taskSelect = $('[name=task]'),
    deviceSelect = $('.task-picker [name=device]')
  if (comp) {
    taskSelect.value = params.get('task') || ''
    deviceSelect.value = params.get('device') || ''
    taskSelect.onchange = () => {
      remember('task', taskSelect.value)
      if (taskSelect.value) $('.model-check').open = true
      update()
    }
    deviceSelect.onchange = () => {
      remember('device', deviceSelect.value)
      update()
    }
  }
  const prepared = new Set()
  const storageKey = 'nimi:capabilities:1'
  if (comp)
    try {
      for (const key of JSON.parse(sessionStorage.getItem(storageKey) || '[]'))
        if (Object.hasOwn(caps, key)) prepared.add(key)
    } catch {}
  const retain = () => {
    try {
      if (prepared.size) sessionStorage.setItem(storageKey, JSON.stringify([...prepared]))
      else sessionStorage.removeItem(storageKey)
    } catch {}
  }
  const picks = (params.get('ids') || '').split(',')
  let current = [...new Set(picks)]
    .map((id) => apps.find((a) => a.id === id))
    .filter(Boolean)
    .slice(0, 3)
  if (comp && picks.some((id) => id && !current.some((a) => a.id === id))) {
    const warning = el(
      'div',
      t(
        '部分应用已不在这份清单中，或超过三款的比较上限。请核对所选项目。',
        'Some selections are missing or exceed the three-app limit. Check the remaining editions.',
      ),
      'note',
    )
    warning.setAttribute('role', 'status')
    $('.compare-bar').after(warning)
  }
  const has = (a) => current.some((b) => b.id === a)
  const remove = (id) => {
    current = current.filter((a) => a.id !== id)
    update()
  }
  const add = (id) => {
    if (current.length === 3) {
      report(t('最多选三款', 'Compare up to three'))
      return
    }
    if (!has(id) && apps.some((a) => a.id === id)) current.push(apps.find((o) => o.id === id))
    update()
  }
  function update() {
    const ids = current.map((a) => a.id).join(',')
    remember('ids', ids)
    if (comp) {
      const picker = $('[name=add]')
      list('option', picker).forEach((o) => (o.disabled = has(o.value)))
      picker.value = ''
      picker.disabled = current.length === 3
      for (const article of list('[data-compare]')) article.hidden = !has(article.dataset.compare)
      const modelCheck = $('.model-check')
      modelCheck.hidden = !current.length
      const task = tasks.find((t) => t.id === taskSelect.value)
      const additional = (a) => task?.options.find((o) => o.id === a.id)
      const contracts = (a) => [...new Set([...(a.required || []), ...(additional(a)?.requires || [])])]
      const d = deviceSelect.value
      const supported = (a) => !d || a.platforms.includes(d)
      const deviceCopy = (a) =>
        d === 'phone'
          ? t(
              '手机可用本站样例，正式 AI 操作需要主电脑。',
              'Use the sample here. AI operations need a host computer.',
            )
          : !supported(a)
            ? t('所选平台没有对应发行版。', 'No release on this platform.')
            : d === 'web'
              ? t(
                  '需在线主电脑、直连和首次授权。',
                  'Host online, direct connection and initial approval required.',
                )
              : d
                ? t('有对应发行版，还需核对系统版本。', 'Release available. Check your OS version.')
                : ''
      const saveFit = $('[data-save-fit]')
      saveFit.onclick = () => {
        const urlHere = new URL(location.origin + location.pathname)
        for (const k of ['ids', 'device', 'task'])
          if (params.get(k)) urlHere.searchParams.set(k, params.get(k))
        const parts = [
          '# Nimi · ' + (task?.name || t('应用比较', 'App comparison')),
          deviceSelect.selectedOptions[0]?.textContent || '',
          urlHere.href,
          t(
            '勾选表示自行确认的能力。正式使用前请复核系统、模型及授权。',
            'Checks reflect your own selections. Verify the OS, models and permissions before use.',
          ),
        ]
        for (const a of current) {
          const path = new URL(url('apps/' + a.id), location.origin).href
          const details = additional(a)
          parts.push('## ' + a.name, path, a.versions.join(' · '), deviceCopy(a))
          if (task)
            parts.push(details?.reason || t('与这项任务的适用性待核实。', 'Task fit unverified.'))
          parts.push(a.checks.map(([k, v]) => '- ' + k + ' — ' + v).join('\n'))
          const rows = contracts(a).map(
            (k) => '- [' + (prepared.has(k) ? 'x' : ' ') + '] ' + (caps[k] || k) + ' (' + k + ')',
          )
          if (rows.length)
            parts.push(
              t('桌面必需项和所选任务涉及的能力', 'Desktop requirements and capabilities for this task'),
              rows.join('\n'),
            )
        }
        const file = document.createElement('a')
        file.href = URL.createObjectURL(
          new Blob([parts.filter(Boolean).join('\n\n') + '\n'], { type: 'text/markdown;charset=utf-8' }),
        )
        file.download = 'Nimi-' + (task?.id || 'comparison') + '.md'
        file.click()
        setTimeout(() => URL.revokeObjectURL(file.href), 8000)
      }
      const suggestions = $('[data-options]')
      suggestions.replaceChildren()
      if (task) {
        const desc = el('a', t('为什么选这几款？', 'Why these tools?'), 'line')
        desc.href = url('tasks/' + task.id)
        suggestions.append(desc)
        const suggested = task.options.map((o) => apps.find((a) => a.id === o.id))
        if (suggested.some((a) => !has(a.id))) {
          const apply = el('button', t('换成这项任务的推荐组合', 'Compare suggested tools'), 'line')
          apply.onclick = () => {
            current = suggested
            update()
          }
          suggestions.append(apply)
        }
      }
      const bar = $('.compare-tools')
      bar.replaceChildren()
      current.forEach((a) => {
        const b = el('button', a.name)
        b.setAttribute('aria-label', t('移除 ', 'Remove ') + a.name)
        b.insertAdjacentHTML('beforeend', I('close'))
        b.onclick = () => remove(a.id)
        bar.append(b)
      })
      const choices = $('.slot-options')
      const clear = $('.slot-clear')
      choices.replaceChildren()
      for (const k of new Set(current.flatMap(contracts))) {
        const label = el('label', '', 'tick'),
          input = el('input', '')
        input.type = 'checkbox'
        input.value = k
        input.checked = prepared.has(k)
        label.append(input, caps[k] || k)
        choices.append(label)
      }
      function results() {
        const have = list('input:checked', choices).map((i) => i.value)
        clear.hidden = !prepared.size
        $('.matches').replaceChildren(
          ...current.map((a) => {
            const missing = contracts(a).filter((k) => !have.includes(k))
            const e = el('div', '')
            e.append(
              el('b', a.name),
              el(
                'span',
                !supported(a)
                  ? t('当前设备条件不符', 'Device requirements unmet')
                  : !a.required && !additional(a)
                    ? t('没有桌面声明', 'No desktop manifest')
                    : !contracts(a).length
                      ? t('未列必需项', 'No required slots listed')
                      : missing.length
                        ? t('还需核对 ', 'Check ') + missing.map((k) => caps[k] || k).join(' · ')
                        : !a.required
                          ? t('任务能力已选，桌面声明未知', 'Task covered, no desktop manifest')
                          : t('已选能力覆盖必需项', 'Selected capabilities cover required slots'),
              ),
            )
            return e
          }),
        )
      }
      $('[data-verdict]').replaceChildren(
        ...(task || d ? current : []).map((a) => {
          const detail = additional(a)
          const article = el('div', '')
          const ok = supported(a)
          const sentence = deviceCopy(a)
          const taskCopy = detail
            ? detail.reason
            : task
              ? t(
                  '暂无这项任务的直接用例，不能单凭模型判断。',
                  'No verified example for this task. A matching model alone is insufficient.',
                )
              : ''
          article.append(el('b', a.name))
          if (sentence) article.append(el('p', sentence, ok ? 'fit-available' : 'fit-blocked'))
          if (taskCopy) article.append(el('p', taskCopy))
          if (detail && ok)
            article.append(
              el(
                'small',
                t('任务涉及 ', 'For this task · ') + detail.requires.map((k) => caps[k]).join(' · '),
              ),
            )
          const link = el('a', t('看使用条件', 'Requirements'), 'line')
          link.href = url('apps/' + a.id)
          const sample = el('button', t('本站试玩', 'Try sample'), 'line trial')
          sample.dataset.try = a.demo
          sample.setAttribute('aria-haspopup', 'dialog')
          sample.setAttribute('aria-label', t('本站试玩 ', 'Try sample ') + a.name)
          if (a.demo) article.append(sample)
          article.append(link)
          return article
        }),
      )
      choices.onchange = (e) => {
        const box = e.target
        if (box.checked) prepared.add(box.value)
        else prepared.delete(box.value)
        retain()
        results()
      }
      clear.onclick = () => {
        prepared.clear()
        list('input', choices).forEach((i) => (i.checked = false))
        retain()
        results()
        $('input', choices)?.focus()
      }
      results()
      for (const a of current)
        $('.comparison').append(list('[data-compare]').find((o) => o.dataset.compare === a.id))
      const matrix = $('.matrix')
      matrix.hidden = current.length < 2
      if (!matrix.hidden) {
        const header = el('tr', '')
        header.append(el('th', t('发行声明', 'Declarations')))
        for (const a of current) header.append(el('th', a.name))
        const table = $('table', matrix)
        table.replaceChildren(header)
        current[0].checks.forEach(([title], i) => {
          const row = el('tr', '')
          row.append(el('th', title))
          for (const a of current) row.append(el('td', a.checks[i][1]))
          table.append(row)
        })
      }
      const shared = current[0]?.caps
        .filter((c) => current.every((a) => a.caps.includes(c)))
        .map((k) => caps[k])
      const devices = desktopFit(current).common
      $('[data-common]').textContent =
        current.length < 2
          ? t(
              '再添加应用，查看哪些能力和桌面平台相同。',
              'Add apps to see shared capabilities and desktop platforms.',
            )
          : t('共同桌面平台　', 'Desktop overlap  ') +
            (devices.map((d) => (d === 'mac' ? 'macOS' : 'Windows')).join(' / ') || '—') +
            t('。共同声明　', '. Shared capabilities  ') +
            (shared.join(' · ') || '—') +
            t(
              '。具体模型要分别核对，不能据此推断应用可互调。',
              '. Check model support separately. This does not establish an integration.',
            )
    } else {
      tray.hidden = !current.length
      const picked = $('[data-picked]')
      picked.replaceChildren()
      for (const a of current) {
        const b = el('button', '')
        b.setAttribute('aria-label', t('移除 ', 'Remove ') + a.name)
        const img = el('img', '')
        img.src = a.icon
        img.alt = a.name
        b.append(img)
        b.insertAdjacentHTML('beforeend', I('close'))
        b.onclick = () => remove(a.id)
        picked.append(b)
      }
      $('a', tray).href = url('compare') + '?ids=' + ids
      document.dispatchEvent(new Event('picked'))
      list('[data-add]').forEach((b) => b.setAttribute('aria-pressed', has(b.dataset.add)))
    }
  }
  if (comp) {
    if (taskSelect.value) $('.model-check').open = true
    $('[name=add]').onchange = (e) => {
      if (e.target.value) add(e.target.value)
    }
    for (const btn of list('[data-remove]'))
      btn.onclick = () => remove(btn.closest('article').dataset.compare)
  } else {
    $('.clear-picks').onclick = () => {
      current = []
      update()
    }
    list('[data-add]').forEach(
      (b) => (b.onclick = () => (has(b.dataset.add) ? remove(b.dataset.add) : add(b.dataset.add))),
    )
  }
  update()
}
if (page === 'compare' || $('.tray')) beginCompare()
async function beginCompare() {
  try {
    await compare()
  } catch {
    const node = el(
      'div',
      t('暂时无法载入对比资料。', 'Could not load comparison data. '),
      'note compare-retry',
    )
    const retry = el('button', t('重试', 'Retry'), 'line')
    retry.onclick = () => {
      node.remove()
      beginCompare()
    }
    node.append(retry)
    ;($('.compare-bar') || $('.list-meta')).after(node)
  }
}

for (const widget of list('[data-carousel],[data-gallery]')) {
  const cinema = widget.hasAttribute('data-carousel')
  const frames = list(cinema ? 'article' : 'figure', widget)
  const thumbs = list('[data-frame]', widget)
  let n = 0
  function go(next, save = true) {
    n = (next + frames.length) % frames.length
    frames.forEach((f, i) => (f.hidden = i !== n))
    select(thumbs, n)
    if (thumbs.length) {
      const tray = thumbs[n].parentElement
      tray.scrollLeft =
        thumbs[n].offsetLeft - tray.offsetLeft - (tray.clientWidth - thumbs[n].clientWidth) / 2
    }
    if (save) remember('frame', n ? String(n + 1) : '')
  }
  const at = Number(params.get('frame'))
  if (Number.isInteger(at) && at > 0 && at <= frames.length) go(at - 1, false)
  list('[data-dir]', widget).forEach((btn) => (btn.onclick = () => go(n + Number(btn.dataset.dir))))
  thumbs.forEach((btn, i) => (btn.onclick = () => go(i)))
  widget.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      go(n + (e.key === 'ArrowLeft' ? -1 : 1))
      ;(thumbs[n] || $('a', frames[n])).focus({ preventScroll: true })
    }
  })
  let start
  widget.addEventListener(
    'touchstart',
    (e) => {
      start = e.targetTouches.length === 1 && !e.target.closest('.thumbs') ? e.targetTouches[0] : null
    },
    { passive: true },
  )
  widget.addEventListener('touchend', (e) => {
    if (!start) return
    const dx = e.changedTouches[0].clientX - start.clientX
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.changedTouches[0].clientY - start.clientY))
      go(n + (dx < 0 ? 1 : -1))
    start = null
  })
  for (const btn of list('[data-zoom]', widget))
    btn.onclick = () => {
      dialog(
        $('h3', frames[n]).innerText,
        'lightbox',
        `<div class="magnify"><button aria-label="${t('放大或还原', 'Zoom in or out')}" aria-pressed="false"></button></div>`,
      )
      const target = $('.magnify button', modal)
      target.append($('img', btn).cloneNode())
      target.onclick = () =>
        target.setAttribute('aria-pressed', target.getAttribute('aria-pressed') !== 'true')
    }
}
for (const box of list('.listen')) {
  const audio = $('audio', box),
    btn = $('button', box),
    track = $('input', box),
    label = $('time', box)
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
  function sync() {
    const active = !audio.paused
    btn.setAttribute('aria-pressed', active)
    btn.setAttribute('aria-label', active ? t('暂停试听', 'Pause voice') : t('播放声音', 'Play voice'))
    if (audio.duration) {
      label.textContent = fmt(audio.currentTime) + ' / ' + fmt(Math.round(audio.duration))
      track.value = (audio.currentTime / audio.duration) * 100
    }
  }
  audio.ontimeupdate = audio.onloadedmetadata = audio.onpause = audio.onplay = audio.onended = sync
  sync()
  track.oninput = () => {
    if (audio.duration) audio.currentTime = (audio.duration * Number(track.value)) / 100
  }
  btn.onclick = async () => {
    if (!audio.paused) {
      audio.pause()
      return
    }
    list('audio').forEach((a) => a.pause())
    try {
      await audio.play()
    } catch {
      report(t('样音暂时无法播放', 'Voice sample unavailable'))
    }
  }
  window.addEventListener('pagehide', () => audio.pause())
}
function simulate() {
  if ($('.chat-box')) {
    const box = $('.chat-box'),
      setting = list('[data-place]'),
      images = list('.islands img')
    let place = 0,
      step = 0,
      answer = 0
    const ideas = [
      [
        t('两只海鸥', 'Two gulls'),
        t('一艘红帆船', 'A red sailboat'),
        t('用白釉。两只飞得近一点。', 'White glaze. Let them fly close together.'),
        t('它快要回港了，帆尖上还有光。', 'On its way home, catching the last of the light.'),
      ],
      [
        t('一对脚印', 'Footprints'),
        t('一片银杏叶', 'A ginkgo leaf'),
        t('从小路的尽头走进来。', 'Coming in from the end of the trail.'),
        t('叶脉可以直接拓在泥里。', 'We can press the veins straight into the clay.'),
      ],
      [
        t('一支蜡烛', 'A candle'),
        t('一颗星星', 'A star'),
        t('藏在窗帘后面，给晚归的人留着。', 'Behind a curtain for someone coming home late.'),
        t('蘸一点白釉，朝砖坯轻轻一弹。', 'A flick of white glaze against the dark tile.'),
      ],
    ]
    function draw() {
      const set = ideas[place]
      select(setting, place)
      images.forEach((im, i) => (im.hidden = i !== place))
      box.innerHTML = `<b>${step === 2 ? 'Nimi Home' : t('织羽', 'Zhiyu')} · ${t('禾罐', 'Heguan')}</b><p>${step === 0 ? t('这块砖上还空着一角。你想画点什么？', 'There’s a little space left. What should I paint?') : step === 1 ? t('好。', 'All right. ') + set[answer + 2] : t('你刚才选了', 'You picked ') + set[answer] + t('。', '. ') + set[answer + 2]}</p><div class="actions"></div>`
      const actions = $('.actions', box)
      const options =
        step === 0
          ? set.slice(0, 2)
          : step === 1
            ? [t('在 Home 里接着问', 'Ask again in Home')]
            : [t('再试一次', 'Again')]
      options.forEach((s, i) => {
        const btn = el('button', s, i ? 'pill outline' : 'pill')
        btn.onclick = (e) => {
          if (!step) answer = i
          step = (step + 1) % 3
          draw()
          if (!e.detail) $('button', box).focus()
        }
        actions.append(btn)
      })
    }
    setting.forEach(
      (b, i) =>
        (b.onclick = () => {
          place = i
          step = 0
          draw()
        }),
    )
    draw()
  }
  const m = $('[data-memory]')
  if (m) {
    const input = $('input', m),
      label = $('label', m),
      msg = $('[aria-live]', m),
      initial = input.value
    $('[data-save]').onclick = () => {
      msg.textContent = input.value.trim()
        ? t('模拟记忆已更正。原句仍在。', 'Memory corrected. The original remains.')
        : t('请填写内容，或选择遗忘。', 'Enter text or choose Forget.')
    }
    $('[data-forget]').onclick = () => {
      input.value = ''
      label.hidden = $('[data-save]').hidden = $('[data-forget]').hidden = true
      msg.textContent = t('模拟记忆已删除，原对话仍在。', 'Memory removed. The original chat remains.')
    }
    $('[data-restore]').onclick = () => {
      input.value = initial
      label.hidden = $('[data-save]').hidden = $('[data-forget]').hidden = false
      msg.textContent = ''
    }
  }
}
simulate()
