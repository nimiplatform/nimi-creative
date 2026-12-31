import './arrivals.js'
import { I } from './icons.js'

const $ = (q, p = document) => p.querySelector(q)
const all = (q, p = document) => [...p.querySelectorAll(q)]
const { lang, page } = document.body.dataset
const t = (zh, en) => (lang === 'zh' ? zh : en)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function uri(route) {
  const [p, hash] = route.split('#')
  return '/' + lang + '/' + (p ? p + '/' : '') + (hash ? '#' + hash : '')
}
const title = (name) => t('界面演示 · ', 'UI tour · ') + name
const selected = (key) => new URL(location.href).searchParams.get(key)
const safeId = (val) => (typeof val === 'string' && /^[a-z0-9._-]+$/i.test(val) ? val : '')
const plain = (s) => {
  const a = document.createElement('span')
  a.textContent = s
  return a.innerHTML
}
const surfaces = [
  'home',
  'explore',
  'apps',
  'runtime',
  'cloud',
  'connect',
  'integrations',
  'chat',
  'downloads',
  'messages',
  'settings',
  'diagnostics',
]
function focusOf(view, explicitFocus) {
  const key = explicitFocus !== undefined ? explicitFocus : selected('focus')
  if (!key) return ''
  if (data) {
    if (!Object.hasOwn(data, key)) return ''
    if ((view === 'runtime' && data[key].type === 'cap') || (view === 'apps' && data[key].type === 'app'))
      return key
    return ''
  }
  return (view === 'runtime' || view === 'apps') && safeId(key) ? key : ''
}
function nestedAppOf() {
  const key = selected('app')
  if (!key || !data || !Object.hasOwn(data, key)) return ''
  return data[key].type === 'app' ? key : ''
}
const target = (id, kind, view, appId = '', person = '', focus) => {
  if (kind === 'cap') return '/window.html?' + new URLSearchParams({ lang, cap: id })
  const params = new URLSearchParams({ lang })
  if (appId) {
    params.set('view', 'apps')
    params.set('app', appId)
    if (person) params.set('person', person)
  } else {
    const effectiveView = view || 'home'
    params.set('view', effectiveView)
    const focused = focusOf(effectiveView, focus)
    if (focused) params.set('focus', focused)
  }
  return '/window.html?' + params
}
const cast = (name, attrs, label = name) =>
  `<button type="button" class="stage-btn" title="${label}" aria-label="${label}" ${attrs}>${I(name)}</button>`
function syncLangLinks(loc) {
  all('[data-language]').forEach((a) => {
    const u = new URL(a.href)
    u.search = loc.search
    a.href = u
  })
}
function setStatus(notice, content, duration = 4300) {
  if (!notice) return
  clearTimeout(notice._statusTimer)
  clearTimeout(notice._fadeTimer)
  if (!content) {
    if (reducedMotion() || !notice.childNodes.length) {
      notice.classList.remove('is-leaving')
      notice.replaceChildren()
      return
    }
    notice.classList.add('is-leaving')
    notice._fadeTimer = setTimeout(() => {
      notice.classList.remove('is-leaving')
      notice.replaceChildren()
    }, 160)
    return
  }
  notice.classList.remove('is-leaving')
  if (typeof content === 'string') notice.textContent = content
  else notice.replaceChildren(content)
  if (duration > 0) {
    notice._statusTimer = setTimeout(() => setStatus(notice, null, 0), duration)
  }
}
function dismissWarming(parent) {
  if (!parent) return
  const wait = $('.warming', parent)
  const posterWrap = $('.home-poster-pic', parent) || $('.home-poster', parent)
  const overlay = $('.home-facade-overlay', parent)
  if (wait?._timeout) clearTimeout(wait._timeout)
  if (reducedMotion()) {
    wait?.remove()
    posterWrap?.remove()
    overlay?.remove()
    return
  }
  if (wait && !wait.classList.contains('is-ready')) {
    wait.classList.add('is-ready')
    setTimeout(() => wait.remove(), 170)
  }
  if (posterWrap && !posterWrap.classList.contains('is-ready')) {
    posterWrap.classList.add('is-ready')
    setTimeout(() => posterWrap.remove(), 280)
  }
  overlay?.remove()
}

const stage = document.createElement('dialog')
stage.className = 'preview-dialog'
stage.setAttribute('aria-labelledby', 'play-title')
stage.tabIndex = -1
document.body.append(stage)
let data,
  active,
  activeView = 'home',
  lastTrigger,
  lifecycle = 0
async function registry() {
  if (!data) {
    const response = await fetch('/' + lang + '/previews.json')
    if (!response.ok) throw Error('no registry')
    data = await response.json()
  }
  return data
}
const owns = (key) => data && Object.hasOwn(data, key)
const ownerKey = () => selected('try')
let nested = ''
const previewDraftApps = new Set(['note-gen', 'open-notebook'])
const previewDraftKey = (app) => 'nimi:home-preview-notes:1:' + app
const previewDrafts = new Map()
const validDraft = (d) =>
  d &&
  previewDraftApps.has(d.app) &&
  Array.isArray(d.pages) &&
  d.pages.length > 0 &&
  d.pages.every((p) => typeof p?.title === 'string' && typeof p?.body === 'string') &&
  Number.isInteger(d.index) &&
  d.index >= 0 &&
  d.index < d.pages.length
function readDraft(app) {
  if (!previewDraftApps.has(app)) return null
  if (previewDrafts.has(app)) return previewDrafts.get(app)
  try {
    const parsed = JSON.parse(sessionStorage.getItem(previewDraftKey(app)) || 'null')
    if (validDraft(parsed) && parsed.app === app) {
      previewDrafts.set(app, parsed)
      return parsed
    }
  } catch {}
  return null
}
function saveDraft(d) {
  const item = {
    app: d.app,
    pages: d.pages.map((p) => ({ title: p.title, body: p.body })),
    index: d.index,
  }
  previewDrafts.set(d.app, item)
  try {
    sessionStorage.setItem(previewDraftKey(d.app), JSON.stringify(item))
  } catch {}
}
function clearDrafts() {
  previewDrafts.clear()
  for (const app of previewDraftApps) {
    try {
      sessionStorage.removeItem(previewDraftKey(app))
    } catch {}
  }
}
function makeFrame(where, id, kind, name, view, appId = '', person = '', focus, keepPoster = false) {
  const iframe = document.createElement('iframe')
  iframe.className = 'live'
  iframe.title = title(name)
  iframe.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'")
  iframe.referrerPolicy = 'no-referrer'
  iframe.src = target(id, kind, view, appId, person, focus)
  const wait = document.createElement('div')
  wait.className = 'warming'
  wait.setAttribute('role', 'status')
  wait.innerHTML = `<b>${t('正在打开', 'Opening')} ${plain(name)}…</b>`
  if (keepPoster) {
    const overlay = $('.home-facade-overlay', where)
    if (overlay) {
      if (reducedMotion()) overlay.remove()
      else {
        overlay.classList.add('is-leaving')
        setTimeout(() => overlay.remove(), 180)
      }
    }
    all('iframe.live, .warming', where).forEach((node) => node.remove())
    where.append(wait, iframe)
  } else {
    where.replaceChildren(wait, iframe)
  }
  wait._timeout = setTimeout(() => {
    if (!wait.isConnected) return
    const inHomeStage = Boolean(where.closest('[data-home-stage]'))
    if (inHomeStage) $('[data-home-live-state]', homeStage)?.classList.remove('is-warming')
    wait.innerText = t(
      '暂时没能打开。请检查连接。',
      'Could not open the preview. Check your connection.',
    )
    const retry = document.createElement('button')
    retry.className = 'line'
    retry.textContent = t('再试一次', 'Retry')
    retry.onclick = () => {
      if (inHomeStage) setHomeLiveState('warming')
      const next = makeFrame(where, id, kind, name, view, appId, person, focus, keepPoster)
      if (inHomeStage) inlineState.frame = next
    }
    wait.append(retry)
  }, 12000)
  return iframe
}
function shut() {
  const turn = ++lifecycle
  const viewed = active === 'home' && nested && data[nested]?.released ? data[nested] : null
  const trigger = lastTrigger
  active = null
  nested = ''
  lastTrigger = null
  const finish = () => {
    if (stage.open) stage.close()
    delete stage.dataset.closing
    if (viewed && trigger?.isConnected) {
      let next = $('#from-home')
      if (!next) {
        next = document.createElement('a')
        next.id = 'from-home'
        next.className = 'line'
      }
      next.href = uri(viewed.path)
      next.textContent = t('刚刚看过 · ', 'Just viewed · ') + viewed.name + ' →'
      const holder = trigger.closest('.intro,.desk-poster,.launch-home div,.actions')
      const reference = holder?.classList.contains('intro') ? $('small', holder) : holder || trigger
      reference.after(next)
    }
    stage.replaceChildren()
    stage.classList.remove('pan')
    if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    if (!ownerKey()) observeHomeViewport()
  }
  if (!stage.open || reducedMotion()) {
    finish()
    return
  }
  stage.dataset.closing = ''
  setTimeout(() => {
    if (turn !== lifecycle) return
    finish()
  }, 185)
}
function leave() {
  if (!stage.open || 'closing' in stage.dataset) return
  shut()
  if (history.state?.playPreview) {
    history.back()
    return
  }
  const clean = new URL(location.href)
  clean.searchParams.delete('try')
  clean.searchParams.delete('surface')
  clean.searchParams.delete('focus')
  clean.searchParams.delete('app')
  history.replaceState(history.state, '', clean)
  document.dispatchEvent(new Event('previewState'))
  syncLangLinks(clean)
  observeHomeViewport()
}
stage.oncancel = (e) => {
  e.preventDefault()
  leave()
}
stage.addEventListener('click', (e) => {
  if (e.target !== stage) return
  const r = stage.getBoundingClientRect()
  if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom) leave()
})
const setDetail = (key) => {
  const item = data[key]
  if (!item) return
  nested = active === 'home' && key !== 'home' ? key : ''
  $('#play-title', stage).textContent =
    nested && active === 'home'
      ? 'Nimi Home / ' + item.name
      : key === 'home'
        ? 'Nimi Home'
        : item.name
  const hint = $('.stage-hint', stage)
  const dest = $('[data-detail]', stage)
  if (item.type === 'cap') {
    hint.textContent = item.tip
    if (page === 'capabilities') {
      const row = document.getElementById(key)
      const link = row?.querySelector('[data-cap-apps]')
      const featured = row?.querySelector('.cap-app')
      const action = $('[data-task-app]', stage)
      action.hidden = !featured
      if (featured) {
        action.href = featured.href
        action.textContent = t('查看 ', 'View ') + featured.querySelector('strong').textContent
      } else if (!link) {
        hint.textContent += ' ' + t('本站暂无应用声明支持这项能力。', 'No listed app declares this capability.')
      }
      dest.hidden = !link
      if (link) {
        dest.href = link.href
        dest.replaceChildren(...Array.from(link.childNodes, (node) => node.cloneNode(true)))
      }
      return
    }
    dest.hidden = false
    dest.href = uri(item.path)
    dest.innerHTML = plain(t('能力与应用', 'Use cases')) + I('right')
  } else if (nested) {
    hint.textContent = item.released
      ? item.tip
      : item.tip + t('（示例应用，暂未列入当前发行目录）', ' (Sample app, not yet in the release catalog)')
    if (item.released) {
      dest.hidden = false
      dest.href = uri(item.path)
      dest.innerHTML = plain(t('查看应用介绍', 'View app details')) + I('right')
    } else {
      dest.hidden = true
      dest.removeAttribute('href')
      dest.textContent = ''
    }
  } else {
    hint.textContent = item.tip
    dest.hidden = false
    dest.href = uri(page === 'home' ? 'download' : 'home')
    dest.innerHTML =
      plain(page === 'home' ? t('下载 Nimi Home', 'Download Nimi Home') : t('了解 Nimi Home', 'About Nimi Home')) +
      I('right')
  }
}
async function show(rawId, view = 'home', explicitApp = '') {
  const turn = ++lifecycle
  delete stage.dataset.closing
  if (inlineState.observer) {
    inlineState.observer.disconnect()
    inlineState.observer = null
  }
  if (!stage.open) {
    stage.innerHTML = `<div class="stage-top"><h2 id="play-title">${t('载入界面演示', 'Loading UI tour')}</h2><div class="stage-controls">${cast('close', 'data-end', t('关闭界面演示', 'Close UI tour'))}</div></div>`
    $('[data-end]', stage).onclick = leave
    stage.showModal()
    stage.focus({ preventScroll: true })
  }
  try {
    await registry()
  } catch {
    if (turn === lifecycle) {
      $('#play-title').textContent = t('无法加载示例', 'Preview unavailable')
      const retry = document.createElement('button')
      retry.className = 'pill'
      retry.textContent = t('重试', 'Retry')
      retry.onclick = () => {
        retry.remove()
        show(rawId, view, explicitApp)
      }
      stage.append(retry)
    }
    return
  }
  if (turn !== lifecycle) return
  if (!owns(rawId)) {
    $('#play-title').textContent = t('找不到这个示例', 'Preview not found')
    stage.insertAdjacentHTML(
      'beforeend',
      `<a href="${uri('home')}" class="pill">${t('了解 Nimi Home', 'About Nimi Home')}</a>`,
    )
    return
  }
  const requested = data[rawId]
  const isCap = requested.type === 'cap'
  // Every app or cast preview opens inside the Nimi Home frame, never standalone.
  let appId = ''
  let person = ''
  if (!isCap) {
    if (requested.type === 'cast') {
      appId = 'nimi.zhiyu'
      person = requested.person || ''
    } else if (requested.type === 'app') {
      appId = rawId
    } else if (explicitApp && owns(explicitApp) && data[explicitApp].type === 'app') {
      appId = explicitApp
    } else if (nestedAppOf()) {
      appId = nestedAppOf()
    }
  }
  const id = isCap ? rawId : 'home'
  const effectiveView = appId ? 'apps' : view
  active = id
  activeView = effectiveView
  stage.dataset.mode = isCap ? 'cap' : 'home'
  const startKey = appId || id
  stage.innerHTML = `<div class="stage-top">
 <span class="stage-sample">${I('monitor')} ${isCap ? t('预设演示', 'Preset demo') : t('界面演示', 'UI tour')}</span>
 <h2 id="play-title">${plain(startKey === 'home' ? 'Nimi Home' : data[startKey].name)}</h2>
 <div class="stage-controls">
 ${!isCap ? `<a class="stage-download" href="${uri('download')}">${t('下载 Nimi Home', 'Download Nimi Home')}</a>` : ''}
 ${cast('link', 'data-share', t('复制演示链接', 'Copy tour link'))}
 ${cast('refresh', 'data-reload', t('重置演示', 'Reset tour'))}
 ${!isCap ? cast('monitor', 'data-pan aria-pressed="false"', t('切换宽屏视图', 'Toggle wide view')) : ''}
 ${cast('close', 'data-end', t('关闭界面演示', 'Close UI tour'))}
 </div></div>
 <div class="stage-bed"></div>
 <div class="stage-info"><p class="stage-hint"></p>${isCap && page === 'capabilities' ? `<button class="line" data-back-to-list>${t('返回目录', 'Back to list')}</button><a class="line" data-task-app hidden></a>` : ''}<a class="line" data-detail></a></div>
 <div role="status" class="stage-status"></div>`
  const backToList = $('[data-back-to-list]', stage)
  if (backToList) backToList.onclick = leave
  const bed = $('.stage-bed')
  setDetail(startKey)
  makeFrame(
    bed,
    id,
    isCap ? 'cap' : 'home',
    startKey === 'home' ? 'Nimi Home' : data[startKey].name,
    effectiveView,
    appId,
    person,
  )
  const close = $('[data-end]', stage)
  close.onclick = leave
  stage.focus({ preventScroll: true })
  const reload = $('[data-reload]', stage)
  reload.onclick = () => {
    const notice = $('.stage-status', stage)
    if (!reload.hasAttribute('data-confirm')) {
      reload.dataset.confirm = ''
      reload.title = t('再按一次确认', 'Press again to confirm')
      setStatus(
        notice,
        t('再按一次会重置这次界面演示。', 'Press again to reset this UI tour.'),
        3200,
      )
      setTimeout(() => {
        if (reload.isConnected && reload.hasAttribute('data-confirm')) {
          delete reload.dataset.confirm
          reload.title = reload.getAttribute('aria-label') || ''
        }
      }, 3200)
      return
    }
    delete reload.dataset.confirm
    reload.title = reload.getAttribute('aria-label') || ''
    setStatus(notice, null, 0)
    if (!isCap) clearDrafts()
    setDetail(startKey)
    makeFrame(bed, id, isCap ? 'cap' : 'home', data[startKey].name, effectiveView, appId, person)
  }
  if (!isCap)
    $('[data-pan]', stage).onclick = (e) =>
      e.currentTarget.setAttribute('aria-pressed', String(stage.classList.toggle('pan')))
  $('[data-share]', stage).onclick = async () => {
    const link = new URL(location.href)
    link.search = ''
    link.hash = ''
    if (isCap) {
      link.searchParams.set('try', id)
    } else {
      // Always share inside the Nimi Home preview environment; never escape to standalone app pages.
      link.pathname = uri('home')
      link.searchParams.set('try', 'home')
      if (nested) {
        link.searchParams.set('app', nested)
      } else if (activeView !== 'home') {
        link.searchParams.set('surface', activeView)
        if (focusOf(activeView)) link.searchParams.set('focus', focusOf(activeView))
      }
    }
    const notice = $('.stage-status', stage)
    try {
      await navigator.clipboard.writeText(link.href)
      setStatus(notice, t('已复制入口，不含操作记录。', 'Copied without your session.'), 4300)
    } catch {
      const input = document.createElement('input')
      input.value = link.href
      input.readOnly = true
      input.setAttribute('aria-label', t('演示链接', 'Tour link'))
      setStatus(notice, input, 4300)
      input.select()
    }
  }
}

// Inline Nimi Home stage (/home/#desktop auto-mount & Homepage / viewport auto-mount).
const homeStage = $('[data-home-stage]')
const defaultHomeHint = homeStage ? $('.stage-hint', homeStage)?.textContent || '' : ''
const inlineState = {
  mounted: false,
  ready: false,
  surface: 'home',
  focus: '',
  app: '',
  lastSyncedSurface: 'home',
  pendingSurface: null,
  expectSurface: '',
  expectTimer: null,
  frame: null,
  observer: null,
}
function setHomeLiveState(state) {
  if (!homeStage) return
  const pill = $('[data-home-live-state]', homeStage)
  if (!pill) return
  const label = $('span', pill)
  const warming = state === 'warming'
  pill.classList.toggle('is-warming', warming)
  pill.classList.toggle('is-live', !warming)
  if (label) {
    label.textContent = warming
      ? t('正在唤醒…', 'Starting…')
      : t('实时交互演示', 'Live interactive')
  }
}
function observeHomeViewport() {
  if (
    !homeStage ||
    homeStage.dataset.homeAuto !== 'viewport' ||
    inlineState.mounted ||
    inlineState.observer ||
    stage.open
  )
    return
  inlineState.observer = new IntersectionObserver(
    ([entry]) => {
      if (
        entry.isIntersecting &&
        entry.intersectionRatio >= 0.19 &&
        !inlineState.mounted &&
        !stage.open
      ) {
        mountHomeStage({ surface: inlineState.surface, focus: inlineState.focus, app: inlineState.app })
      }
    },
    { rootMargin: '0px', threshold: 0.2 },
  )
  inlineState.observer.observe(homeStage)
}
function setHomeTabs(surface) {
  if (!homeStage) return
  const tabs = all('[data-home-surface]', homeStage)
  if (!tabs.length) return
  tabs.forEach((btn) => {
    const key = btn.dataset.homeSurface || btn.dataset.surface
    btn.setAttribute('aria-pressed', String(key === surface))
  })
}
function setInlineDetail(key) {
  if (!homeStage || !data) return
  const item = data[key]
  if (!item) return
  const isNested = key !== 'home'
  inlineState.app = isNested ? key : ''
  const heading = $('[data-home-title], #home-stage-title', homeStage)
  if (heading) {
    heading.textContent = isNested ? 'Nimi Home / ' + item.name : 'Nimi Home'
  }
  const hint = $('.stage-hint', homeStage)
  const dest = $('[data-detail]', homeStage)
  if (isNested) {
    if (hint) {
      hint.textContent = item.released
        ? item.tip
        : item.tip + t('（示例应用，暂未列入当前发行目录）', ' (Sample app, not yet in the release catalog)')
    }
    if (dest) {
      if (item.released) {
        dest.hidden = false
        dest.href = uri(item.path)
        dest.innerHTML = plain(t('查看应用介绍', 'View app details')) + I('right')
      } else {
        dest.hidden = true
        dest.removeAttribute('href')
        dest.textContent = ''
      }
    }
  } else {
    if (hint) hint.textContent = defaultHomeHint || item.tip
    if (dest) {
      dest.hidden = false
      dest.href = uri(page === 'home' ? 'download' : 'home#desktop')
      dest.innerHTML =
        plain(
          page === 'home'
            ? t('下载 Nimi Home', 'Download Nimi Home')
            : t('深入了解 Nimi Home', 'Explore Nimi Home'),
        ) + I('right')
    }
  }
}
function applyInlineActive(rawId) {
  const nextApp = rawId || ''
  inlineState.app = nextApp
  const update = () => {
    if (inlineState.app !== nextApp) return
    setInlineDetail(owns(nextApp) ? nextApp : 'home')
  }
  if (data) update()
  else registry().then(update).catch(() => {})
}
function syncHomeUrl(surface, focus = '', app = '') {
  if (page !== 'home') return
  const loc = new URL(location.href)
  if (app) {
    loc.searchParams.set('try', 'home')
    loc.searchParams.set('app', app)
    loc.searchParams.delete('surface')
    loc.searchParams.delete('focus')
  } else if (surface && surface !== 'home') {
    loc.searchParams.set('try', 'home')
    loc.searchParams.set('surface', surface)
    if (focus) loc.searchParams.set('focus', focus)
    else loc.searchParams.delete('focus')
    loc.searchParams.delete('app')
  } else {
    if (loc.searchParams.get('try') === 'home') loc.searchParams.delete('try')
    loc.searchParams.delete('surface')
    loc.searchParams.delete('focus')
    loc.searchParams.delete('app')
  }
  inlineState.lastSyncedSurface = surface || 'home'
  if (loc.href === location.href) return
  history.replaceState(history.state, '', loc)
  document.dispatchEvent(new Event('previewState'))
  syncLangLinks(loc)
}
function sendSurfaceToHome(surface, focus = '', app = '') {
  const payload = {
    channel: 'nimi-demo',
    type: 'set-surface',
    surface,
    focus: focus || '',
    app: app || '',
  }
  if (!inlineState.ready || !inlineState.frame?.contentWindow) {
    inlineState.pendingSurface = payload
    return
  }
  inlineState.pendingSurface = null
  inlineState.frame.contentWindow.postMessage(payload, location.origin)
}
function mountHomeStage({ surface = 'home', focus = '', app = '', forceReload = false } = {}) {
  if (!homeStage) return
  const frameBox = $('.home-frame', homeStage)
  if (!frameBox) return
  const appId = app || ''
  const effectiveView = appId ? 'apps' : surfaces.includes(surface) ? surface : 'home'
  const effectiveFocus = appId ? '' : focus || ''
  inlineState.surface = effectiveView
  inlineState.focus = effectiveFocus
  inlineState.app = appId
  inlineState.lastSyncedSurface = effectiveView
  setHomeTabs(effectiveView)
  if (inlineState.observer) {
    inlineState.observer.disconnect()
    inlineState.observer = null
  }
  homeStage.classList.add('is-hydrated')
  homeStage.dataset.homeHydrated = '1'
  if (inlineState.mounted && !forceReload && inlineState.frame?.isConnected) {
    inlineState.expectSurface = effectiveView
    clearTimeout(inlineState.expectTimer)
    inlineState.expectTimer = setTimeout(() => (inlineState.expectSurface = ''), 500)
    sendSurfaceToHome(effectiveView, effectiveFocus, appId)
    return
  }
  inlineState.mounted = true
  inlineState.ready = false
  inlineState.pendingSurface = null
  setHomeLiveState('warming')
  const label = appId && owns(appId) ? data[appId].name : 'Nimi Home'
  inlineState.frame = makeFrame(
    frameBox,
    'home',
    'home',
    label,
    effectiveView,
    appId,
    '',
    effectiveFocus,
    true,
  )
  registry()
    .then(() => {
      const currentKey = inlineState.app && owns(inlineState.app) ? inlineState.app : 'home'
      setInlineDetail(currentKey)
    })
    .catch(() => {})
}
function zoomHome(wide) {
  if (!homeStage) return
  if (wide && !inlineState.mounted) {
    mountHomeStage({ surface: inlineState.surface, focus: inlineState.focus, app: inlineState.app })
  }
  document.body.classList.toggle('home-expanded', wide)
  const zoom = $('[data-zoom-home]', homeStage)
  if (zoom) {
    const label = wide ? t('收起', 'Done') : t('放大', 'Expand')
    zoom.innerHTML = (wide ? '' : I('expand')) + '<span>' + label + '</span>'
    zoom.setAttribute('aria-expanded', String(wide))
    zoom.setAttribute(
      'aria-label',
      wide ? t('退出全屏', 'Exit fullscreen') : t('放大界面演示', 'Expand UI tour'),
    )
    zoom.title = label
  }
  // Keep the iframe mounted; reparenting a live document resets its state.
  const ancestors = new Set()
  for (let cur = homeStage; cur && cur !== document.body; cur = cur.parentElement) ancestors.add(cur)
  for (const el of all('body > header, body > footer')) el.inert = wide
  for (let cur = homeStage.parentElement; cur && cur !== document.body; cur = cur.parentElement) {
    for (const sibling of cur.children) {
      if (!ancestors.has(sibling)) sibling.inert = wide
    }
  }
  zoom?.focus({ preventScroll: true })
  if (!wide) homeStage.scrollIntoView({ block: 'center' })
}
if (homeStage) {
  const frameBox = $('.home-frame', homeStage)
  if (frameBox) {
    frameBox.addEventListener('click', () => {
      if (!inlineState.mounted) {
        mountHomeStage({ surface: inlineState.surface, focus: inlineState.focus, app: inlineState.app })
      }
    })
  }
  all('[data-home-surface]', homeStage).forEach((btn) => {
    btn.onclick = () => {
      const nextSurface = btn.dataset.homeSurface || btn.dataset.surface || 'home'
      setHomeTabs(nextSurface)
      inlineState.surface = nextSurface
      inlineState.focus = ''
      inlineState.app = ''
      if (data) setInlineDetail('home')
      syncHomeUrl(nextSurface)
      if (!inlineState.mounted) {
        mountHomeStage({ surface: nextSurface })
      } else {
        inlineState.expectSurface = nextSurface
        clearTimeout(inlineState.expectTimer)
        inlineState.expectTimer = setTimeout(() => (inlineState.expectSurface = ''), 500)
        sendSurfaceToHome(nextSurface, '', '')
      }
    }
  })
  const zoomBtn = $('[data-zoom-home]', homeStage)
  if (zoomBtn) {
    zoomBtn.onclick = () => zoomHome(!document.body.classList.contains('home-expanded'))
  }
  const reloadBtn = $('[data-reload]', homeStage)
  if (reloadBtn) {
    reloadBtn.onclick = () => {
      if (!inlineState.mounted) {
        mountHomeStage({ surface: inlineState.surface, focus: inlineState.focus, app: inlineState.app })
        return
      }
      const notice = $('.stage-status', homeStage)
      if (!reloadBtn.hasAttribute('data-confirm')) {
        reloadBtn.dataset.confirm = ''
        reloadBtn.title = t('再按一次确认', 'Press again to confirm')
        setStatus(
          notice,
          t('再按一次会重置这次界面演示。', 'Press again to reset this UI tour.'),
          3200,
        )
        setTimeout(() => {
          if (reloadBtn.isConnected && reloadBtn.hasAttribute('data-confirm')) {
            delete reloadBtn.dataset.confirm
            reloadBtn.title = reloadBtn.getAttribute('aria-label') || ''
          }
        }, 3200)
        return
      }
      delete reloadBtn.dataset.confirm
      reloadBtn.title = reloadBtn.getAttribute('aria-label') || ''
      setStatus(notice, null, 0)
      clearDrafts()
      mountHomeStage({
        surface: inlineState.surface,
        focus: inlineState.focus,
        app: inlineState.app,
        forceReload: true,
      })
    }
  }
  const shareBtn = $('[data-share]', homeStage)
  if (shareBtn) {
    shareBtn.onclick = async () => {
      const link = new URL(location.href)
      link.search = ''
      link.hash = ''
      link.pathname = uri('home')
      link.searchParams.set('try', 'home')
      if (inlineState.app) {
        link.searchParams.set('app', inlineState.app)
      } else if (inlineState.surface && inlineState.surface !== 'home') {
        link.searchParams.set('surface', inlineState.surface)
        if (inlineState.focus) link.searchParams.set('focus', inlineState.focus)
      }
      const notice = $('.stage-status', homeStage)
      try {
        await navigator.clipboard.writeText(link.href)
        setStatus(notice, t('已复制入口，不含操作记录。', 'Copied without your session.'), 4300)
      } catch {
        const input = document.createElement('input')
        input.value = link.href
        input.readOnly = true
        input.setAttribute('aria-label', t('演示链接', 'Tour link'))
        setStatus(notice, input, 4300)
        input.select()
      }
    }
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
    if (document.body.classList.contains('home-expanded')) {
      e.preventDefault()
      zoomHome(false)
    } else if (homeStage.contains(document.activeElement)) {
      const zoom = $('[data-zoom-home]', homeStage)
      if (zoom && document.activeElement !== zoom) {
        e.preventDefault()
        zoom.focus({ preventScroll: true })
      }
    }
  })
}

function begin(trigger) {
  const id = trigger.dataset.try,
    view = trigger.dataset.surface || 'home',
    appId = trigger.dataset.app || '',
    focus = trigger.dataset.focus || ''
  if (page === 'home' && homeStage && id === 'home') {
    all('audio').forEach((sound) => sound.pause())
    syncHomeUrl(appId ? 'apps' : view, focus, appId)
    mountHomeStage({ surface: view, focus, app: appId })
    $('#desktop')?.scrollIntoView({ block: 'start' })
    return
  }
  const loc = new URL(location.href)
  loc.searchParams.set('try', id)
  if (focus) loc.searchParams.set('focus', focus)
  else loc.searchParams.delete('focus')
  if (appId) loc.searchParams.set('app', appId)
  else loc.searchParams.delete('app')
  if (view !== 'home') loc.searchParams.set('surface', view)
  else loc.searchParams.delete('surface')
  lastTrigger = trigger
  all('audio').forEach((sound) => sound.pause())
  history.pushState({ playPreview: true }, '', loc)
  show(id, view, appId)
}
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-try]')
  if (trigger) {
    e.preventDefault()
    begin(trigger)
  }
})
function homeQueryState() {
  const tryVal = selected('try')
  const rawSurface = selected('surface')
  const rawApp = selected('app')
  const rawFocus = selected('focus')
  const hasParams = tryVal === 'home' || Boolean(rawSurface) || Boolean(rawApp) || Boolean(rawFocus)
  const app = safeId(rawApp || '')
  const surface = app ? 'apps' : surfaces.includes(rawSurface) ? rawSurface : 'home'
  const focus = app ? '' : safeId(rawFocus || '')
  return { hasParams, surface, focus, app }
}
function sync() {
  const key = ownerKey()
  if (page === 'home' && homeStage) {
    if (key && key !== 'home') {
      show(key, surfaces.includes(selected('surface')) ? selected('surface') : 'home', selected('app') || '')
      return
    }
    if (stage.open && !('closing' in stage.dataset)) shut()
    const q = homeQueryState()
    if (q.hasParams) {
      mountHomeStage({ surface: q.surface, focus: q.focus, app: q.app })
      $('#desktop')?.scrollIntoView({ block: 'start' })
    } else if (homeStage.dataset.homeAuto === '1' && !inlineState.mounted && !inlineState.observer) {
      inlineState.observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !inlineState.mounted) {
            mountHomeStage({ surface: 'home' })
          }
        },
        { rootMargin: '200px' },
      )
      inlineState.observer.observe(homeStage)
    }
    return
  }
  if (key) {
    if (inlineState.observer) {
      inlineState.observer.disconnect()
      inlineState.observer = null
    }
    show(key, surfaces.includes(selected('surface')) ? selected('surface') : 'home', selected('app') || '')
  } else {
    if (stage.open && !('closing' in stage.dataset)) shut()
    if (homeStage && homeStage.dataset.homeAuto === 'viewport') {
      observeHomeViewport()
    }
  }
}
window.addEventListener('popstate', sync)
window.addEventListener('pageshow', (e) => {
  if (e.persisted) sync()
})
sync()
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.data?.channel !== 'nimi-demo') return
  const target = all('iframe.live').find((f) => f.contentWindow === e.source)
  if (!target) return
  const inModal = stage.contains(target)
  const inHomeStage = Boolean(target.closest('[data-home-stage]'))
  const isHomeFrame = (inModal && active === 'home') || inHomeStage
  if (isHomeFrame && e.data.type === 'download-reply') {
    // Keep the download in the outer document. The embedded window cannot navigate to a Blob.
    const text = e.data.detail
    if (typeof text !== 'string' || !text.trim()) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    a.download = 'Nimi-' + t('我的回信', 'my-reply') + '.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    return
  }
  if (isHomeFrame && e.data.type === 'work-edited') {
    if (validDraft(e.data)) saveDraft(e.data)
    return
  }
  if (isHomeFrame && e.data.type === 'editor-ready') {
    const draft = readDraft(e.data.app)
    if (draft)
      target.contentWindow?.postMessage(
        {
          channel: 'nimi-demo',
          type: 'draft-copy',
          app: draft.app,
          pages: draft.pages,
          index: draft.index,
        },
        location.origin,
      )
    return
  }
  if (e.data.type === 'ready') {
    dismissWarming(target.parentElement)
    if (inHomeStage) {
      inlineState.ready = true
      setHomeLiveState('live')
      if (inlineState.pendingSurface && target.contentWindow) {
        const queued = inlineState.pendingSurface
        inlineState.pendingSurface = null
        target.contentWindow.postMessage(queued, location.origin)
      }
    }
    return
  }
  if (e.data.type === 'exit') {
    if (inModal) leave()
    else if (inHomeStage) {
      if (document.body.classList.contains('home-expanded')) zoomHome(false)
      else {
        const targetBtn =
          $('[data-zoom-home]', homeStage) ||
          $('[data-reload]', homeStage) ||
          $('[data-share]', homeStage)
        targetBtn?.focus({ preventScroll: true })
      }
    } else if (document.body.classList.contains('lab-expanded')) {
      if ($('#model-drawer')?.open) return
      zoomLab(false)
    } else $('[data-sample-key][aria-pressed="true"]')?.focus({ preventScroll: true })
    return
  }
  if (isHomeFrame && e.data.type === 'surface') {
    const payload =
      typeof e.data.detail === 'string'
        ? { surface: e.data.detail }
        : e.data.detail && typeof e.data.detail === 'object'
          ? e.data.detail
          : {}
    const nextSurface = surfaces.includes(payload.surface) ? payload.surface : ''
    if (inModal && nextSurface) {
      activeView = nextSurface
    } else if (inHomeStage && nextSurface) {
      if (inlineState.expectSurface && nextSurface !== inlineState.expectSurface) return
      if (inlineState.expectSurface && nextSurface === inlineState.expectSurface) {
        inlineState.expectSurface = ''
        clearTimeout(inlineState.expectTimer)
      }
      inlineState.surface = nextSurface
      if (typeof payload.focus === 'string') inlineState.focus = payload.focus
      if (typeof payload.app === 'string' && payload.app !== inlineState.app) {
        applyInlineActive(payload.app)
      }
      setHomeTabs(nextSurface)
      if (!inlineState.app && nextSurface !== inlineState.lastSyncedSurface) {
        syncHomeUrl(nextSurface, inlineState.focus, '')
      }
    }
    return
  }
  if (isHomeFrame && e.data.type === 'active') {
    if (inModal) setDetail(owns(e.data.detail) ? e.data.detail : 'home')
    else if (inHomeStage) applyInlineActive(e.data.detail)
  }
})
if (page === 'capabilities' && location.hash === '#lab' && !selected('try')) {
  const url = new URL(uri('platform#lab'), location.origin)
  if (selected('sample')) url.searchParams.set('sample', selected('sample'))
  location.replace(url)
}
const lab = $('[data-lab]')
function zoomLab(wide) {
  if (!lab) return
  document.body.classList.toggle('lab-expanded', wide)
  const zoom = $('[data-zoom-lab]', lab)
  zoom.title = wide ? t('收起样例', 'Restore sample') : t('放大样例', 'Expand sample')
  zoom.setAttribute('aria-label', zoom.title)
  zoom.innerHTML = I(wide ? 'close' : 'expand')
  zoom.setAttribute('aria-expanded', wide)
  // Keep the iframe mounted; reparenting a live document resets all the controls.
  for (const e of all(
    'body > header,body > footer,main > :not(.lab-band):not(#model-drawer),.lab-band .section-head',
  ))
    e.inert = wide
  zoom.focus({ preventScroll: true })
  if (!wide) lab.scrollIntoView({ block: 'center' })
}
if (lab) {
  const samples = JSON.parse($('#lab-info').textContent)
  const modelRoutes = JSON.parse($('#routes-data').textContent)
  const chooser = $('[data-option]', lab)
  const catalog = $('[data-lab-apps]', lab)
  const buttons = all('[data-sample-key]', lab)
  const groups = all('[data-cap-group]', lab)
  const tabs = all('[data-cap-tab]', lab)
  const picks = $('.instrument-picks', lab)
  function revealSelection() {
    // In landscape the expanded picker becomes a single vertical sidebar.
    if (picks.scrollHeight > picks.clientHeight) {
      $('[data-sample-key][aria-pressed=true]', picks)?.scrollIntoView({ block: 'nearest' })
      return
    }
    // Only move the row, so loading a shared sample never scrolls the page.
    for (const item of all('[aria-pressed=true]', picks)) {
      const row = item.parentElement
      if (row.scrollWidth <= row.clientWidth) continue
      const inset = row.firstElementChild.offsetLeft
      const left = item.offsetLeft - row.scrollLeft
      if (left < inset || left + item.offsetWidth > row.clientWidth - inset)
        row.scrollLeft = item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2
    }
  }
  let settleTimer = 0
  function paint(id, save = false) {
    const obj = samples[id]
    if (!obj) return
    $('.lab-words h3').textContent = obj.name
    $('.lab-words p').textContent = obj.body
    $('.try-tip', lab).textContent = obj.tip
    const model = modelRoutes[id]
    chooser.dataset.option = id
    chooser.hidden = false
    chooser.innerHTML = I(model.localLabel ? 'monitor' : 'cloud') + plain(model.summary) + I('chevron')
    catalog.hidden = !model.hasApps
    catalog.href = '/' + lang + '/apps/?cap=' + id + '#browse'
    $('[data-lab-link]', lab).href = uri('capabilities#' + id)
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sampleKey === id)))
    const activeGroup = buttons.find((b) => b.dataset.sampleKey === id)?.closest('[data-cap-group]')
    const gid = activeGroup?.dataset.capGroup || ''
    groups.forEach((g) => g.classList.toggle('is-active', g === activeGroup))
    tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.capTab === gid)))
    revealSelection()
    makeFrame($('.lab-frame'), id, 'cap', obj.name)
    if (save && !reducedMotion()) {
      const words = $('.lab-words', lab)
      if (words) {
        clearTimeout(settleTimer)
        words.classList.remove('is-settling')
        void words.offsetWidth
        words.classList.add('is-settling')
        settleTimer = setTimeout(() => words.classList.remove('is-settling'), 200)
      }
    }
    if (save) {
      const loc = new URL(location.href)
      loc.searchParams.set('sample', id)
      loc.hash = 'lab'
      history.replaceState(history.state, '', loc)
      document.dispatchEvent(new Event('previewState'))
      all('[data-language]').forEach((a) => {
        const u = new URL(a.href)
        u.search = loc.search
        u.hash = 'lab'
        a.href = u
      })
    }
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !$('.live', lab)) {
        observer.disconnect()
        paint(Object.hasOwn(samples, selected('sample')) ? selected('sample') : lab.dataset.defaultSample)
      }
    },
    { rootMargin: '350px' },
  )
  observer.observe(lab)
  new ResizeObserver(revealSelection).observe(picks)
  buttons.forEach((btn) => (btn.onclick = () => paint(btn.dataset.sampleKey, true)))
  tabs.forEach(
    (tab) =>
      (tab.onclick = () => {
        const group = groups.find((g) => g.dataset.capGroup === tab.dataset.capTab)
        const current = group?.querySelector('[data-sample-key][aria-pressed="true"]')
        const first = current || group?.querySelector('[data-sample-key]')
        if (first) paint(first.dataset.sampleKey, true)
      }),
  )
  $('[data-zoom-lab]').onclick = () => zoomLab(!document.body.classList.contains('lab-expanded'))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('lab-expanded')) {
      if ($('#model-drawer')?.open || e.target?.closest?.('#model-drawer')) return
      zoomLab(false)
    }
  })
}

// Keep controls close on long shelves.
if ($('[data-browser]')) {
  const top = $('[data-browser] .filters')
  const filter = document.createElement('button')
  filter.className = 'jump-filter'
  filter.hidden = true
  filter.innerHTML = I('filter') + ' ' + t('筛选', 'Filters')
  document.body.append(filter)
  const tray = $('.tray')
  const refresh = () => {
    const trayVisible = Boolean(tray && !tray.hidden)
    const trayRect = trayVisible ? tray.getBoundingClientRect() : null
    const trayNear = Boolean(trayRect && trayRect.bottom > 0 && trayRect.top < innerHeight - 106)
    filter.hidden =
      top.getBoundingClientRect().bottom > 25 ||
      $('[data-browser]').getBoundingClientRect().bottom < 100 ||
      trayNear ||
      (trayVisible && innerWidth <= 640)
  }
  if (tray)
    new MutationObserver(refresh).observe(tray, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true,
    })
  addEventListener('resize', refresh)
  refresh()
  addEventListener('scroll', refresh, { passive: true })
  filter.onclick = () => {
    top.scrollIntoView({ block: 'start' })
    $('input[type=search]', top).focus({ preventScroll: true })
  }
}
