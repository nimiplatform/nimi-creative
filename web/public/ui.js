import './arrivals.js'
import { desktopFit } from './desktop.js'
import { I } from './icons.js'
const $ = (q, p = document) => p.querySelector(q),
  list = (q, p = document) => [...p.querySelectorAll(q)]
const { lang: l, page } = document.body.dataset
const t = (zh, en) => (l === 'zh' ? zh : en)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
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
  for (const k of ['try', 'surface', 'focus', 'app', 'sample', 'layout']) {
    if (u.searchParams.has(k)) params.set(k, u.searchParams.get(k))
    else params.delete(k)
  }
  translate()
})
document.addEventListener('previewState', () => {
  for (const k of ['try', 'surface', 'focus', 'app', 'sample', 'layout']) {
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
let noticeTimer,
  noticeFadeTimer,
  chapter = '',
  cited = ''
function clearNotice(instant = false) {
  clearTimeout(noticeTimer)
  clearTimeout(noticeFadeTimer)
  if (instant || reducedMotion() || !notice.textContent) {
    notice.classList.remove('is-leaving')
    notice.textContent = ''
    return
  }
  notice.classList.add('is-leaving')
  noticeFadeTimer = setTimeout(() => {
    notice.classList.remove('is-leaving')
    notice.textContent = ''
  }, 160)
}
function report(text) {
  clearTimeout(noticeTimer)
  clearTimeout(noticeFadeTimer)
  notice.classList.remove('is-leaving')
  notice.textContent = text
  noticeTimer = setTimeout(() => clearNotice(), 2400)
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
let modalLifecycle = 0,
  modalTrigger = null
function closeModal({ restoreFocus = true } = {}) {
  if (!modal.open || 'closing' in modal.dataset) return
  const turn = ++modalLifecycle
  const triggerEl = restoreFocus ? modalTrigger : null
  const finish = () => {
    delete modal.dataset.closing
    if (modal.open) modal.close()
    if (triggerEl?.isConnected && triggerEl !== document.body)
      triggerEl.focus({ preventScroll: true })
    if (turn === modalLifecycle) modalTrigger = null
  }
  if (reducedMotion()) {
    finish()
    return
  }
  modal.dataset.closing = ''
  setTimeout(() => {
    if (turn !== modalLifecycle) return
    finish()
  }, 185)
}
function dialog(title, cls, content) {
  modalLifecycle++
  delete modal.dataset.closing
  if (!modal.open && document.activeElement instanceof HTMLElement)
    modalTrigger = document.activeElement
  modal.className = cls
  modal.innerHTML =
    `<div class="modal-top"><h2 id="dialog-name"></h2><button type="button" class="circle" aria-label="${t('关闭', 'Close')}" data-close>${I('close')}</button></div>` +
    content
  $('#dialog-name').textContent = title
  $('[data-close]', modal).onclick = () => closeModal()
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  closeModal()
})
modal.addEventListener('close', () => {
  delete modal.dataset.closing
})
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return
  const r = modal.getBoundingClientRect()
  if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
    closeModal()
})
let clipboardSerial = 0
const copyOriginals = new WeakMap()
const copyTimers = new WeakMap()
function markCopied(btn) {
  if (!btn || !btn.isConnected) return
  if (!copyOriginals.has(btn)) copyOriginals.set(btn, btn.innerHTML)
  clearTimeout(copyTimers.get(btn))
  const original = copyOriginals.get(btn)
  const hadText = btn.textContent.trim().length > 0
  const iconFirst = btn.firstChild?.nodeType === 1 && btn.firstChild.matches('i[data-i]')
  btn.classList.add('is-copied')
  if (!hadText) {
    btn.innerHTML = I('check')
  } else if (iconFirst) {
    btn.innerHTML = `${I('check')}<span>${t('已复制', 'Copied')}</span>`
  } else {
    btn.innerHTML = `<span>${t('已复制', 'Copied')}</span>${I('check')}`
  }
  copyTimers.set(
    btn,
    setTimeout(() => {
      if (btn.isConnected && copyOriginals.has(btn)) btn.innerHTML = original
      btn.classList.remove('is-copied')
      copyOriginals.delete(btn)
      copyTimers.delete(btn)
    }, 1600),
  )
}
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest('[data-step],[data-tab]')) {
      clipboardSerial++
      clearNotice(true)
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
    if (current()) {
      report(t('已复制', 'Copied'))
      markCopied(trigger)
    }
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
    copy(dest.href, copyLink)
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
          if (b.top < r.top || b.bottom > r.bottom)
            p.scrollTo({
              top: p.scrollTop + (b.top - r.top - 60),
              behavior: reducedMotion() ? 'auto' : 'smooth',
            })
        }
      }
    }
  }
}
scroll()
window.addEventListener('scroll', scroll, { passive: true })
function smoothJumpTo(hash, closeMobileToc = false) {
  const id = decodeURIComponentSafe(hash.slice(1))
  const target = id ? document.getElementById(id) : null
  if (!target) return false
  if (closeMobileToc && $('.mobile-toc')) $('.mobile-toc').open = false
  if (reducedMotion()) {
    if (location.hash !== hash) location.hash = hash
    target.scrollIntoView({ block: 'start', behavior: 'auto' })
    return true
  }
  const startY = scrollY
  if (location.hash !== hash) location.hash = hash
  window.scrollTo({ top: startY, behavior: 'instant' })
  target.scrollIntoView({ block: 'start', behavior: 'smooth' })
  return true
}
for (const nav of list('.margin .toc')) {
  nav.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    const a = e.target.closest('a[href^="#"]')
    if (!a) return
    if (smoothJumpTo(a.hash, false)) e.preventDefault()
  })
}
for (const backTop of list('.read-next a[href="#main"]')) {
  backTop.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return
    if (smoothJumpTo('#main', false)) e.preventDefault()
  })
}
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
    smoothJumpTo(a.hash, true)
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
  if (!mini && input) {
    if (!input.value) input.value = params.get('q') || ''
    const fullPlaceholder = input.placeholder
    const shortPlaceholder = t('搜应用、角色、世界、文档…', 'Search apps, worlds, docs…')
    const syncPlaceholder = () => {
      input.placeholder = innerWidth <= 520 ? shortPlaceholder : fullPlaceholder
    }
    syncPlaceholder()
    window.addEventListener('resize', syncPlaceholder)
  }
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
    'apps',
    'home',
    'platform#lab',
    'download',
    'capabilities',
    'worlds',
    'developers',
    'help',
  ]
  const PAGE_SIZE = 24
  let shown = PAGE_SIZE
  let lastFilterKey = ''
  let moreBox = null
  if (!mini) {
    moreBox = el('div', '', 'search-more')
    moreBox.hidden = true
    box.after(moreBox)
  }
  const searchRank = (r) =>
    typeof r.curatedRank === 'number' ? r.curatedRank : r.sensitiveAdult ? 9000 : 1500
  function update(keepScroll = false) {
    const original = normalize(input.value)
    const q =
      original.replace(/^(?:我想|我要|我该|请问|怎样|怎么|如何|哪里可以|能不能)+/u, '') || original
    const filterKey = q + '\0' + group
    if (filterKey !== lastFilterKey) {
      shown = PAGE_SIZE
      lastFilterKey = filterKey
    }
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
      权限: 'platform#permission',
      授权: 'platform#permission',
      permission: 'platform#permission',
      permissions: 'platform#permission',
      能力: 'platform#lab',
      ai能力: 'platform#lab',
      能力实验室: 'platform#lab',
      多模态: 'platform#lab',
      capabilitylab: 'platform#lab',
      ailab: 'platform#lab',
      能力目录: 'capabilities',
      capabilities: 'capabilities',
      平台: 'platform',
      platform: 'platform',
      对比: 'compare',
      比较: 'compare',
      compare: 'compare',
      画图: 'apps/next-ai-draw-io',
      流程图: 'apps/next-ai-draw-io',
      diagram: 'apps/next-ai-draw-io',
      flowchart: 'apps/next-ai-draw-io',
      ppt: 'apps/presenton',
      幻灯片: 'apps/presenton',
      slides: 'apps/presenton',
      会议: 'apps/meetily',
      会议纪要: 'apps/meetily',
      meeting: 'apps/meetily',
      音乐: 'apps/overtone',
      编曲: 'apps/overtone',
      music: 'apps/overtone',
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
      试玩: 'home#desktop',
      演示: 'home#desktop',
      play: 'home#desktop',
      demo: 'home#desktop',
      playground: 'home#desktop',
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
    const allowAdult =
      /(?:silly|tavern|pose|18|成人|合成)/i.test(input.value) ||
      /(?:silly|tavern|pose|18|成人|合成)/i.test(q)
    const rows = entries
      .filter((r) => !group || group === r.group)
      .map((r) => {
        const title = normalize(r.title),
          alias = normalize(r.alias || '')
        const sugIdx = suggestions.indexOf(r.path)
        const rawScore = !q
          ? mini
            ? sugIdx >= 0
              ? suggestions.length - sugIdx
              : 0
            : !group && sugIdx >= 0
              ? 20 + suggestions.length - sugIdx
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
        const score =
          rawScore > 0 && r.sensitiveAdult && !allowAdult ? Math.max(0.5, rawScore - 8) : rawScore
        return [r, score]
      })
      .filter(([r, score]) => score > 0 && (!mini || q || suggestions.includes(r.path)))
      .sort((a, b) => b[1] - a[1] || searchRank(a[0]) - searchRank(b[0]))
    const limit = mini ? (q ? 8 : suggestions.length) : shown
    const visible = rows.slice(0, limit)
    box.replaceChildren()
    feedback.textContent =
      !q && mini
        ? t('常用入口', 'Quick links')
        : !q && !group && !mini && rows.length > visible.length
          ? t(
              '常用入口与精选 · 显示前 ' + visible.length + ' / 共 ' + rows.length + ' 项',
              'Quick links & featured · Showing ' + visible.length + ' of ' + rows.length,
            )
          : rows.length
            ? !mini && rows.length > visible.length
              ? t(
                  '找到 ' + rows.length + ' 项（显示前 ' + visible.length + ' 项）',
                  'Showing ' + visible.length + ' of ' + rows.length + ' results',
                )
              : t(
                  '找到 ' + rows.length + ' 项',
                  rows.length + (rows.length === 1 ? ' result' : ' results'),
                )
            : t(
                '没有结果。试试另一种说法，或清除筛选。',
                'No matches. Try a different term or clear the filters.',
              )
    for (const [r] of visible) {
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
      const heading = el('strong', r.title)
      if (r.sensitiveAdult) heading.append(' ', el('b', '18+', 'age'))
      copy.append(heading, el('small', r.desc))
      a.append(copy, el('b', groups[r.group]))
      if (a.pathname === location.pathname)
        a.onclick = () => {
          if (modal.open) closeModal({ restoreFocus: false })
        }
      box.append(a)
    }
    if (moreBox) {
      const remaining = rows.length - visible.length
      if (remaining > 0) {
        moreBox.hidden = false
        const nextBtn = el(
          'button',
          t('显示更多（剩余 ' + remaining + ' 项）', 'Show more (' + remaining + ' more)'),
          'pill outline',
        )
        nextBtn.type = 'button'
        nextBtn.onclick = () => {
          shown += PAGE_SIZE
          update(true)
        }
        const allBtn = el('button', t('显示全部', 'Show all'), 'line')
        allBtn.type = 'button'
        allBtn.onclick = () => {
          shown = rows.length
          update(true)
        }
        moreBox.replaceChildren(nextBtn, allBtn)
      } else {
        moreBox.hidden = true
        moreBox.replaceChildren()
      }
    }
    if (mini)
      $('[data-more]', root).href = url('search') + '?q=' + encodeURIComponent(input.value.trim())
    if (keepScroll !== true) box.scrollTop = 0
  }
  input.oninput = () => update()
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
  const finderPlaceholder =
    innerWidth <= 520
      ? t('搜应用、角色、世界…', 'Search apps, worlds…')
      : t('应用、人物、世界、文章…', 'Apps, characters, worlds, essays…')
  dialog(
    t('搜索 Nimi', 'Search Nimi'),
    'finder',
    `<div class="query">${I('search')}<input type="search" aria-label="${t('搜索', 'Search')}" placeholder="${finderPlaceholder}" autocomplete="off"></div><p class="search-summary" role="status"></p><div class="results"></div><a href="${url('search')}" data-more class="line">${t('完整搜索', 'See all results')}${I('right')}</a>`,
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
    !document.querySelector('dialog[open]:not([data-closing])') &&
    !document.body.classList.contains('lab-expanded') &&
    !document.body.classList.contains('home-expanded') &&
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
  const pageLimit = page === 'apps' ? 18 : page === 'worlds' || page === 'characters' ? 12 : 0
  let showAllBtn = pageLimit
    ? $('[data-show-all-apps], [data-show-all-worlds], [data-show-all-people]', browser)
    : null
  const moreWrap = pageLimit
    ? showAllBtn?.closest('[data-catalog-more]') || $('[data-catalog-more]', browser) || null
    : null
  if (!showAllBtn && moreWrap) showAllBtn = $('button', moreWrap)
  let expanded = false
  if (catalog && /^#app-[a-z0-9-]+$/i.test(location.hash)) {
    const targetCard = $(location.hash, browser)
    if (targetCard && items.indexOf(targetCard) >= pageLimit) expanded = true
  }
  const more = $('.more-filters', form),
    advanced = $('#conditions', form)
  const sceneButtons = catalog ? list('[data-scene-filter]', browser) : []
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
      const curPlatform = form.elements.namedItem('platform').value
      const curGenre = form.elements.namedItem('genre').value
      browser.classList.toggle('show-guest', guest)
      browser.classList.toggle('custom-order', !!sort || !!query)
      for (const btn of sceneButtons) {
        const f = btn.dataset.sceneFilter
        const activeScene = !f
          ? !curPlatform && !curGenre && !query
          : f === 'platform=' + curPlatform || f === 'genre=' + curGenre
        btn.setAttribute('aria-pressed', String(activeScene))
      }
      const signature = JSON.stringify([guest, sort, query])
      if (previousOrder !== signature) {
        const order = items.slice()
        const rankOf = (x) => {
          const v = x.dataset.curatedRank
          return v !== undefined && v !== '' ? Number(v) : 2000
        }
        const curated = (a, b) =>
          rankOf(a) - rankOf(b) || $('h3', a).textContent.localeCompare($('h3', b).textContent, l)
        if (sort === 'name')
          order.sort((a, b) => $('h3', a).textContent.localeCompare($('h3', b).textContent, l))
        else if (sort === 'updated')
          order.sort(
            (a, b) =>
              Date.parse(b.dataset.updated) - Date.parse(a.dataset.updated) || curated(a, b),
          )
        else if (guest && !query) {
          const rank = (a) => Number(a.dataset.guestOrder) || Infinity
          order.sort((a, b) => rank(a) - rank(b) || curated(a, b))
        } else if (query) {
          const priority = (a) => {
            if (/^(记|写)?(笔记|notes)$/.test(query) && a.dataset.id === 'note-gen') return 4
            if (/会议|meeting/.test(query) && a.dataset.id === 'meetily') return 4
            if (/画图|流程图|架构图|flowchart|diagram/.test(query) && a.dataset.id === 'next-ai-draw-io')
              return 4
            if (/ppt|幻灯片|演示文稿|slides/.test(query) && a.dataset.id === 'presenton') return 4
            if (/音乐|编曲|写歌|配乐|music/.test(query) && a.dataset.id === 'overtone') return 4
            if (/^(聊天|对话|ai聊天|ai对话|chat)$/.test(query) && a.dataset.id === 'nextchat') return 4
            if (normalize(a.dataset.name).includes(query)) return 3
            if (/读书|读懂一篇论文|论文|readapaper|readabook/.test(query) && a.dataset.id === 'open-notebook')
              return 2
            return 0
          }
          order.sort((a, b) => priority(b) - priority(a) || curated(a, b))
        } else {
          order.sort(curated)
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
    for (const [name, v] of fields) if (name !== 'sensitive') remember(name, v)
    const hasFilter = fields.some(([k, v]) => Boolean(v && k !== 'sensitive'))
    const currentItems = catalog ? list('[data-item]', browser) : items
    const matched = []
    for (const it of currentItems) {
      const matchesFilters = fields.every(
        ([k, v]) =>
          !v ||
          k === 'sort' ||
          k === 'sensitive' ||
          (k === 'q'
            ? topic
              ? it.dataset.tag.split(' ').includes(topic)
              : normalize(it.dataset.text).includes(normalize(v))
            : (it.dataset[k] || '').split(' ').includes(v)),
      )
      if (matchesFilters) matched.push(it)
      it.hidden = !matchesFilters
    }
    const reserved = $('details.reserved-caps', browser)
    if (reserved) {
      const reservedMatches = list('[data-item]:not([hidden])', reserved).length
      reserved.hidden = hasFilter && reservedMatches === 0
      if (hasFilter && reservedMatches > 0) reserved.open = true
    }
    const n = matched.length
    const capped = Boolean(
      pageLimit && (showAllBtn || moreWrap) && !expanded && !hasFilter && n > pageLimit,
    )
    if (capped) {
      for (let i = pageLimit; i < matched.length; i++) matched[i].hidden = true
    }
    if (pageLimit) {
      if (moreWrap) moreWrap.hidden = !capped
      if (showAllBtn) {
        showAllBtn.hidden = !capped
        showAllBtn.textContent =
          page === 'apps'
            ? t('展开全部 ' + n + ' 款应用', 'Show all ' + n + ' apps')
            : page === 'worlds'
              ? t('展开全部 ' + n + ' 个世界', 'Show all ' + n + ' worlds')
              : t('展开全部 ' + n + ' 位角色', 'Show all ' + n + ' characters')
      }
    }
    if (catalog) {
      const context = new URLSearchParams(fields.filter(([k, v]) => v && k !== 'sensitive'))
      for (const key of ['ids', 'layout']) if (params.has(key)) context.set(key, params.get(key))
      for (const it of items) {
        const a = $('a', it),
          to = new URL(a.href)
        if (context.size) to.searchParams.set('catalog', context.toString())
        else to.searchParams.delete('catalog')
        a.href = to.href
      }
    }
    $('[data-total]', browser).textContent = capped
      ? t('精选 ' + pageLimit + ' / 共 ' + n + ' 项', 'Featured ' + pageLimit + ' of ' + n)
      : t('共 ' + n + ' 项', n + (n === 1 ? ' result' : ' results'))
    $('.empty', browser).hidden = n !== 0
  }
  let revealTimer = 0
  if (showAllBtn) {
    showAllBtn.onclick = () => {
      const previouslyHidden = new Set(list('[data-item]', browser).filter((it) => it.hidden))
      expanded = true
      update()
      if (!reducedMotion()) {
        const revealed = list('[data-item]:not([hidden])', browser).filter((it) =>
          previouslyHidden.has(it),
        )
        if (revealed.length) {
          clearTimeout(revealTimer)
          revealed.forEach((card, i) => {
            card.style.setProperty('--stagger', Math.min(i * 14, 180) + 'ms')
            card.classList.add('is-revealed')
          })
          revealTimer = setTimeout(() => {
            revealed.forEach((card) => {
              card.classList.remove('is-revealed')
              card.style.removeProperty('--stagger')
            })
          }, 450)
        }
      }
    }
  }
  for (const field of form.elements)
    if (field.name) {
      if (field.type === 'checkbox') {
        field.checked = params.get(field.name) === field.value
      } else {
        field.value = params.get(field.name) || ''
        if (field.tagName === 'SELECT' && field.selectedIndex < 0) {
          field.value = ''
          remember(field.name, '')
        }
      }
    }
  for (const btn of sceneButtons) {
    btn.onclick = () => {
      form.elements.namedItem('platform').value = ''
      form.elements.namedItem('genre').value = ''
      form.elements.namedItem('q').value = ''
      const f = btn.dataset.sceneFilter
      if (f) {
        const [k, v] = f.split('=')
        if (form.elements.namedItem(k)) form.elements.namedItem(k).value = v
      } else {
        expanded = false
      }
      update()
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
    expanded = false
    const reserved = $('details.reserved-caps', browser)
    if (reserved) reserved.open = false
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
      const presetBox = $('.compare-presets')
      if (presetBox) presetBox.hidden = current.length > 0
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
      const isGuestWeb = (a) =>
        a.guest || /(网页直开|免登录网页版|browser-ready|no-login web)/i.test(a.checks?.[0]?.[1] || '')
      const deviceCopy = (a) =>
        d === 'phone'
          ? isGuestWeb(a)
            ? t(
                '支持网页直开，可在手机浏览器先体验基础功能；连接个人 AI 模型需要主电脑。',
                'Browser-ready: try basic features on your phone. Personal AI models require a host computer.',
              )
            : a.platforms.includes('web')
              ? t(
                  '网页版需登录并连接已运行 Nimi Home 的主电脑，仅用手机无法独立运行。',
                  'Web edition requires signing in and connecting to a host computer running Nimi Home.',
                )
              : t(
                  '仅提供电脑桌面版，需要在 macOS 或 Windows 主电脑上通过 Nimi Home 安装。',
                  'Desktop-only app. Install via Nimi Home on a supported macOS or Windows computer.',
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
                    ? t('没有桌面声明', 'No desktop declaration')
                    : !contracts(a).length
                      ? t('未列必需项', 'No required models listed')
                      : missing.length
                        ? t('还需核对 ', 'Check ') + missing.map((k) => caps[k] || k).join(' · ')
                        : !a.required
                          ? t('任务能力已选，桌面声明未知', 'Task covered, no desktop declaration')
                          : t('已选能力覆盖必需项', 'Selected capabilities cover required capabilities'),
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
          const link = el('a', t('查看应用', 'View app'), 'line')
          link.href = url('apps/' + a.id)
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
      const isEmptyCell = (val) => {
        const s = String(val ?? '').trim()
        return !s || s === '—' || s === '-' || s === '未列出' || /^none listed$/i.test(s)
      }
      const matrix = $('.matrix')
      matrix.hidden = current.length < 2
      if (!matrix.hidden) {
        const header = el('tr', '')
        header.append(el('th', t('发行声明', 'Declarations')))
        for (const a of current) header.append(el('th', a.name))
        const table = $('table', matrix)
        table.replaceChildren(header)
        let visibleRows = 0
        current[0].checks.forEach(([title], i) => {
          const values = current.map((a) => a.checks[i]?.[1] ?? '')
          if (values.every(isEmptyCell)) return
          const row = el('tr', '')
          row.append(el('th', title))
          for (const val of values) row.append(el('td', val))
          table.append(row)
          visibleRows++
        })
        if (visibleRows === 0) matrix.hidden = true
        requestAnimationFrame(() => matrix._syncScroll?.())
      } else {
        matrix.classList.remove('has-scroll-right')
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
      const picked = $('[data-picked]', tray)
      picked.replaceChildren()
      for (const a of current) {
        const b = el('button', '')
        b.type = 'button'
        b.setAttribute('aria-label', t('移除 ', 'Remove ') + a.name)
        const img = el('img', '')
        img.src = a.icon
        img.alt = a.name
        b.append(img)
        b.insertAdjacentHTML('beforeend', I('close'))
        b.onclick = () => remove(a.id)
        picked.append(b)
      }
      let summary = $('[data-tray-summary]', tray)
      if (!summary) {
        summary = el('span', '', 'tray-summary')
        summary.dataset.traySummary = ''
        picked.after(summary)
      }
      const names = current.map((a) => a.name).join(t('、', ', '))
      summary.textContent = current.length
        ? t('已选 ' + current.length + '/3：' + names, 'Selected ' + current.length + '/3: ' + names)
        : ''
      const compareLink = $('a', tray)
      compareLink.href = url('compare') + '?ids=' + ids
      compareLink.innerHTML =
        (current.length ? t('开始对比', 'Compare now') : t('查看对比', 'Compare')) + I('right')
      document.dispatchEvent(new Event('picked'))
      list('[data-add]').forEach((b) => b.setAttribute('aria-pressed', has(b.dataset.add)))
    }
  }
  if (comp) {
    const matrix = $('.matrix')
    const matrixWrap = matrix ? $('.table-wrap', matrix) : null
    if (matrix && matrixWrap) {
      const hint = el(
        'span',
        t('左右滑动查看全部应用 →', 'Swipe horizontally to compare all apps →'),
        'matrix-hint',
      )
      hint.hidden = true
      matrixWrap.before(hint)
      const syncScroll = () => {
        if (matrix.hidden) return
        const scrollable = matrixWrap.scrollWidth > matrixWrap.clientWidth + 2
        const moreRight = matrixWrap.scrollLeft + matrixWrap.clientWidth < matrixWrap.scrollWidth - 2
        hint.hidden = !scrollable
        matrix.classList.toggle('has-scroll-right', scrollable && moreRight)
      }
      matrixWrap.addEventListener('scroll', syncScroll, { passive: true })
      window.addEventListener('resize', syncScroll)
      matrix._syncScroll = syncScroll
    }
    if (taskSelect.value) $('.model-check').open = true
    const presetBox = $('.compare-presets')
    if (presetBox) {
      for (const btn of list('[data-compare-preset]', presetBox)) {
        btn.onclick = () => {
          const nextIds = (btn.dataset.comparePreset || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
          const nextApps = [...new Set(nextIds)]
            .map((id) => apps.find((a) => a.id === id))
            .filter(Boolean)
            .slice(0, 3)
          if (nextApps.length) {
            const apply = () => {
              current = nextApps
              update()
            }
            if (typeof document.startViewTransition === 'function' && !reducedMotion()) {
              try {
                document.startViewTransition(apply)
              } catch {
                apply()
              }
            } else {
              apply()
            }
          }
        }
      }
    }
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
    const prev = n
    const delta = next - prev
    n = (next + frames.length) % frames.length
    if (save && n === prev) return
    widget.style.setProperty(
      '--slide-dx',
      !save || reducedMotion() ? '0px' : (delta < 0 ? -12 : 12) + 'px',
    )
    frames.forEach((f, i) => (f.hidden = i !== n))
    select(thumbs, n)
    if (thumbs.length) {
      const tray = thumbs[n].parentElement
      const left =
        thumbs[n].offsetLeft - tray.offsetLeft - (tray.clientWidth - thumbs[n].clientWidth) / 2
      tray.scrollTo({ left, behavior: !save || reducedMotion() ? 'auto' : 'smooth' })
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
  let raf = 0
  const stopRaf = () => {
    if (raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }
  const updateProgress = () => {
    if (audio.duration && Number.isFinite(audio.duration)) {
      const pct = Math.min(100, Math.max(0, (audio.currentTime / audio.duration) * 100))
      label.textContent = fmt(audio.currentTime) + ' / ' + fmt(Math.round(audio.duration))
      track.value = pct
      track.style.setProperty('--progress', pct.toFixed(2) + '%')
    } else {
      track.style.setProperty('--progress', '0%')
    }
  }
  const tick = () => {
    raf = 0
    if (audio.paused || audio.ended || !box.isConnected) return
    updateProgress()
    raf = requestAnimationFrame(tick)
  }
  function sync() {
    const active = !audio.paused && !audio.ended
    box.classList.toggle('is-playing', active)
    btn.setAttribute('aria-pressed', String(active))
    btn.setAttribute('aria-label', active ? t('暂停试听', 'Pause voice') : t('播放声音', 'Play voice'))
    updateProgress()
    if (active) {
      if (!raf) raf = requestAnimationFrame(tick)
    } else {
      stopRaf()
    }
  }
  audio.ontimeupdate = audio.onloadedmetadata = audio.onpause = audio.onplay = audio.onended = sync
  sync()
  track.oninput = () => {
    const pct = Math.min(100, Math.max(0, Number(track.value) || 0))
    track.style.setProperty('--progress', pct.toFixed(2) + '%')
    if (audio.duration && Number.isFinite(audio.duration)) {
      audio.currentTime = (audio.duration * pct) / 100
      label.textContent = fmt(audio.currentTime) + ' / ' + fmt(Math.round(audio.duration))
    }
  }
  btn.onclick = async () => {
    if (!audio.paused) {
      audio.pause()
      return
    }
    list('audio').forEach((a) => {
      if (a !== audio) a.pause()
    })
    try {
      await audio.play()
    } catch {
      report(t('样音暂时无法播放', 'Voice sample unavailable'))
    }
  }
  window.addEventListener('pagehide', () => {
    stopRaf()
    audio.pause()
  })
}
function simulate() {
  if ($('.chat-box')) {
    const box = $('.chat-box'),
      demo = $('#heguan-demo') || box.closest('section'),
      setting = list('[data-place]'),
      images = list('.islands img')
    let place = 0,
      step = 0,
      answer = 0,
      freshTimer = 0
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
    function draw(animate = false) {
      const set = ideas[place]
      if (demo) demo.dataset.placeTone = String(place)
      select(setting, place)
      if (images.length > 1) images.forEach((im, i) => (im.hidden = i !== place))
      box.innerHTML = `<b>${step === 2 ? 'Nimi Home' : t('对话示例', 'Chat sample')} · ${t('禾罐', 'Heguan')}</b><p>${step === 0 ? t('这块砖上还空着一角。你想画点什么？', 'There’s a little space left. What should I paint?') : step === 1 ? t('好。', 'All right. ') + set[answer + 2] : t('你刚才选了', 'You picked ') + set[answer] + t('。', '. ') + set[answer + 2]}</p><div class="actions"></div>`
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
          draw(true)
          if (!e.detail) $('button', box).focus()
        }
        actions.append(btn)
      })
      if (animate && !reducedMotion()) {
        clearTimeout(freshTimer)
        box.classList.remove('is-fresh')
        void box.offsetWidth
        box.classList.add('is-fresh')
        freshTimer = setTimeout(() => box.classList.remove('is-fresh'), 240)
      }
    }
    setting.forEach(
      (b, i) =>
        (b.onclick = () => {
          place = i
          step = 0
          draw(true)
        }),
    )
    draw(false)
  }
  const m = $('[data-memory]')
  if (m) {
    const input = $('input', m),
      label = $('label', m),
      saveBtn = $('[data-save]', m),
      forgetBtn = $('[data-forget]', m),
      restoreBtn = $('[data-restore]', m),
      msg = $('[aria-live]', m),
      initial = input.value
    saveBtn.onclick = () => {
      msg.textContent = input.value.trim()
        ? t('模拟记忆已更正。原句仍在。', 'Memory corrected. The original remains.')
        : t('请填写内容，或选择遗忘。', 'Enter text or choose Forget.')
    }
    forgetBtn.onclick = () => {
      input.value = ''
      input.disabled = true
      input.placeholder = t('已遗忘 · 原对话仍在', 'Forgotten · Original chat remains')
      label.setAttribute('aria-disabled', 'true')
      m.classList.add('is-forgotten')
      saveBtn.hidden = forgetBtn.hidden = true
      msg.textContent = t('模拟记忆已删除，原对话仍在。', 'Memory removed. The original chat remains.')
    }
    restoreBtn.onclick = () => {
      input.disabled = false
      input.placeholder = ''
      input.value = initial
      label.removeAttribute('aria-disabled')
      m.classList.remove('is-forgotten')
      saveBtn.hidden = forgetBtn.hidden = false
      msg.textContent = ''
    }
  }
}
simulate()
const ambientTargets = list('#future, .banner .ornament, .start-here .ornament, .fiction .dusk')
if (ambientTargets.length && typeof IntersectionObserver === 'function') {
  const ambientObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-paused', !entry.isIntersecting)
    }
  })
  for (const target of ambientTargets) ambientObserver.observe(target)
}
