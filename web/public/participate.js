import './arrivals.js'
import { installDesk, openDesk, writeDesk, finishDesk } from './desk.js'
import { I } from './icons.js'

const $ = (q, p = document) => p.querySelector(q)
const all = (q, p = document) => [...p.querySelectorAll(q)]
const { lang, page } = document.body.dataset
const t = (zh, en) => (lang === 'zh' ? zh : en)
function uri(route) {
  const [p, hash] = route.split('#')
  return '/' + lang + '/' + p + '/' + (hash ? '#' + hash : '')
}
const title = (name) => t('样例试玩 · ', 'Sample preview · ') + name
const selected = (key) => new URL(location.href).searchParams.get(key)
const plain = (s) => {
  const a = document.createElement('span')
  a.textContent = s
  return a.innerHTML
}
function focusOf(view) {
  const key = selected('focus')
  if (!key || !data || !Object.hasOwn(data, key)) return
  if ((view === 'runtime' && data[key].type === 'cap') || (view === 'apps' && data[key].type === 'app'))
    return key
}
const target = (id, kind, view) =>
  kind === 'cast'
    ? '/window.html?' + new URLSearchParams({ lang, app: 'nimi.zhiyu', person: data[id].person })
    : '/window.html?' +
      new URLSearchParams({
        lang,
        ...(kind === 'home' && focusOf(view) ? { focus: focusOf(view) } : {}),
        [kind === 'cap' ? 'cap' : kind === 'home' ? 'view' : 'app']:
          kind === 'home' ? view || 'home' : id,
      })
const surfaces = ['home', 'apps', 'runtime', 'explore', 'integrations', 'cloud', 'chat']
const cast = (name, attrs, label = name) =>
  `<button type="button" class="stage-btn" title="${label}" aria-label="${label}" ${attrs}>${I(name)}</button>`
const stage = document.createElement('dialog')
stage.className = 'preview-dialog'
stage.setAttribute('aria-labelledby', 'play-title')
document.body.append(stage)
let data,
  active,
  lastTrigger,
  lifecycle = 0,
  reviewed = null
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
function makeFrame(where, id, kind, name, view) {
  const iframe = document.createElement('iframe')
  iframe.className = 'live'
  iframe.title = title(name)
  iframe.setAttribute('allow', "camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'")
  iframe.referrerPolicy = 'no-referrer'
  iframe.src = target(id, kind, view)
  const wait = document.createElement('div')
  wait.className = 'warming'
  wait.setAttribute('role', 'status')
  wait.innerHTML = `<b>${t('正在打开', 'Opening')} ${plain(name)}…</b>`
  where.replaceChildren(wait, iframe)
  setTimeout(() => {
    if (!wait.isConnected) return
    wait.innerText = t(
      '暂时没能打开。请检查连接。',
      'Could not open the preview. Check your connection.',
    )
    const retry = document.createElement('button')
    retry.className = 'line'
    retry.textContent = t('再试一次', 'Retry')
    retry.onclick = () => makeFrame(where, id, kind, name, view)
    wait.append(retry)
  }, 12000)
  return iframe
}
function shut() {
  ++lifecycle
  const viewed = active === 'home' && nested ? data[nested] : null
  stage.close()
  finishDesk()
  if (viewed && lastTrigger?.isConnected) {
    let next = $('#from-home')
    if (!next) {
      next = document.createElement('a')
      next.id = 'from-home'
      next.className = 'line'
    }
    next.href = uri(viewed.path)
    next.textContent = t('刚刚看过 · ', 'Just opened · ') + viewed.name + ' →'
    const holder = lastTrigger.closest(
      '.intro,.desk-poster,.play-start .actions,.launch-home div,.actions',
    )
    const reference = holder?.classList.contains('intro') ? $('small', holder) : holder || lastTrigger
    reference.after(next)
  }
  stage.replaceChildren()
  stage.classList.remove('pan')
  active = null
  reviewed = null
  if (lastTrigger?.isConnected) lastTrigger.focus({ preventScroll: true })
  else if (lastTrigger?.hasAttribute('data-resume'))
    $('.local-work [data-resume]')?.focus({ preventScroll: true })
  lastTrigger = null
}
function leave() {
  if (!stage.open) return
  shut()
  if (history.state?.playPreview) {
    history.back()
    return
  }
  const clean = new URL(location.href)
  clean.searchParams.delete('try')
  clean.searchParams.delete('surface')
  clean.searchParams.delete('focus')
  history.replaceState(history.state, '', clean)
  document.dispatchEvent(new Event('previewState'))
  document.querySelectorAll('[data-language]').forEach((a) => {
    const u = new URL(a.href)
    u.search = clean.search
    a.href = u
  })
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
  nested = key !== active ? key : ''
  $('#play-title', stage).textContent = nested && active === 'home' ? 'Home / ' + item.name : item.name
  $('.stage-hint', stage).textContent =
    reviewed !== null
      ? t(
          '本站副本 · 修改暂存在本标签页，可下载 Markdown。',
          'Local copy · Edits stay in this tab. Download Markdown to keep them.',
        )
      : item.tip
  const dest = $('[data-detail]', stage)
  dest.href = uri(item.path) + (page === item.path && item.released ? '#install' : '')
  dest.innerHTML =
    plain(
      item.type === 'cap'
        ? t('能力与应用', 'Use cases')
        : item.type === 'cast'
          ? t('人物档案', 'Profile')
          : item.type === 'home'
            ? t('进入指南', 'Home guide')
            : item.released
              ? t('详情与获取', 'Get app')
              : t('示例说明', 'About'),
    ) + I('right')
}
async function show(id, view = 'home') {
  const turn = ++lifecycle
  if (!stage.open) {
    stage.innerHTML = `<div class="stage-top"><h2 id="play-title">${t('载入试玩', 'Loading preview')}</h2>${cast('close', 'data-end', t('退出试玩', 'Close preview'))}</div>`
    $('[data-end]', stage).onclick = leave
    stage.showModal()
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
        show(id, view)
      }
      stage.append(retry)
    }
    return
  }
  if (turn !== lifecycle) return
  if (!owns(id)) {
    $('#play-title').textContent = t('找不到这个示例', 'Preview not found')
    stage.insertAdjacentHTML(
      'beforeend',
      `<a href="${uri('play')}" class="pill">${t('浏览试玩间', 'All previews')}</a>`,
    )
    return
  }
  const item = data[id]
  active = id
  stage.dataset.mode = item.type
  const isCap = item.type === 'cap'
  stage.innerHTML = `<div class="stage-top">
 <span class="stage-sample">${I('play')} ${t('样例试玩', 'Demo')}</span>
 <h2 id="play-title">${plain(item.name)}</h2>
 <div class="stage-controls">
 ${cast('link', 'data-share', t('复制试玩链接', 'Copy preview link'))}
 ${cast('refresh', 'data-reload', t('重新试玩', 'Start over'))}
 ${!isCap ? cast('monitor', 'data-pan aria-pressed="false"', t('切换宽屏视图', 'Toggle wide view')) : ''}
 ${cast('close', 'data-end', t('退出试玩', 'Close preview'))}
 </div></div>
 <div class="stage-bed"></div>
 <div class="stage-info"><p class="stage-hint"></p><a class="line" data-detail></a></div>
 <div role="status" class="stage-status"></div>`
  const bed = $('.stage-bed')
  setDetail(id)
  makeFrame(bed, id, item.type, item.name, view)
  const close = $('[data-end]', stage)
  close.onclick = leave
  close.focus({ preventScroll: true })
  const reload = $('[data-reload]', stage)
  reload.onclick = () => {
    if (!reload.hasAttribute('data-confirm')) {
      reload.dataset.confirm = ''
      reload.title = t('再按一次确认', 'Press again to confirm')
      $('.stage-status', stage).textContent = t(
        '再按一次会清空这次试玩。',
        'Press again to reset this preview.',
      )
      setTimeout(() => {
        if (reload.isConnected) {
          delete reload.dataset.confirm
          $('.stage-status', stage).textContent = ''
          reload.title = reload.getAttribute('aria-label')
        }
      }, 3200)
      return
    }
    delete reload.dataset.confirm
    $('.stage-status', stage).textContent = ''
    setDetail(id)
    makeFrame(bed, id, item.type, item.name, view)
  }
  if (!isCap)
    $('[data-pan]', stage).onclick = (e) =>
      e.currentTarget.setAttribute('aria-pressed', String(stage.classList.toggle('pan')))
  $('[data-share]', stage).onclick = async () => {
    const link = new URL(location.href)
    link.search = ''
    link.hash = ''
    if (reviewed !== null) link.pathname = uri(item.path)
    if (nested) link.pathname = uri(data[nested].path)
    link.searchParams.set('try', nested || id)
    if (!nested && item.type === 'home' && view !== 'home') {
      link.searchParams.set('surface', view)
      if (focusOf(view)) link.searchParams.set('focus', focusOf(view))
    }
    if (reviewed?.minutes) {
      link.pathname = uri('collections/fieldnotes')
      link.search = ''
      link.searchParams.set('west', reviewed.minutes)
      link.hash = 'field'
    }
    const notice = $('.stage-status', stage)
    try {
      await navigator.clipboard.writeText(link.href)
      notice.textContent = t('已复制入口，不含操作记录。', 'Copied without your session.')
    } catch {
      const input = document.createElement('input')
      input.value = link.href
      input.readOnly = true
      input.setAttribute('aria-label', t('试玩链接', 'Preview link'))
      notice.replaceChildren(input)
      input.select()
    }
    setTimeout(() => notice.replaceChildren(), 4300)
  }
}
export function reviewedCopy(btn, value) {
  const id =
    page === 'create'
      ? 'io.github.nimiplatform.note-gen'
      : page === 'collections/fieldnotes'
        ? 'io.github.nimiplatform.open-notebook'
        : null
  if (!id || !value || stage.open) return
  const minutes = page === 'collections/fieldnotes' ? Number($('#west').value) : null
  const [title, ...body] = value.split('\n\n')
  startCopy(btn, {
    app: id,
    minutes,
    index: 0,
    pages: minutes
      ? [{ title: title.replace(/^# /, ''), body: body.join('\n\n') }]
      : [{ title: '', body: value }],
  })
}
function startCopy(btn, record) {
  if (stage.open) return
  reviewed = record
  lastTrigger = btn
  history.pushState({ playPreview: true }, '', location.href)
  show(record.app, 'home')
}
installDesk(startCopy)
function begin(trigger) {
  const id = trigger.dataset.try,
    view = trigger.dataset.surface || 'home'
  const loc = new URL(location.href)
  loc.searchParams.set('try', id)
  if (trigger.dataset.focus) loc.searchParams.set('focus', trigger.dataset.focus)
  else loc.searchParams.delete('focus')
  if (view !== 'home') loc.searchParams.set('surface', view)
  lastTrigger = trigger
  all('audio').forEach((sound) => sound.pause())
  history.pushState({ playPreview: true }, '', loc)
  show(id, view)
}
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-try]')
  if (trigger) {
    e.preventDefault()
    begin(trigger)
  }
})
function sync() {
  if (ownerKey()) show(ownerKey(), surfaces.includes(selected('surface')) ? selected('surface') : 'home')
  else if (stage.open) shut()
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
  if (
    inModal &&
    e.data.type === 'download-reply' &&
    (active === 'home' || active === 'nimi.zhiyu' || data[active]?.type === 'cast')
  ) {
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
  const editor = 'io.github.nimiplatform.' + e.data.app
  if (
    inModal &&
    ['note-gen', 'open-notebook'].includes(e.data.app) &&
    (active === editor || active === 'home')
  ) {
    if (e.data.type === 'editor-ready') {
      openDesk(editor, reviewed)
      if (reviewed?.app === active && active === editor) {
        const { minutes, pages, index } = reviewed
        e.source.postMessage(
          { channel: 'nimi-demo', type: 'draft-copy', app: e.data.app, minutes, pages, index },
          location.origin,
        )
      }
    } else if (e.data.type === 'work-edited') {
      const message = writeDesk(editor, e.data)
      if (message) $('.stage-hint', stage).textContent = message
    }
  }
  if (e.data.type === 'ready') $('.warming', target.parentElement)?.remove()
  if (e.data.type === 'exit') {
    if (inModal) leave()
    else if (document.body.classList.contains('lab-expanded')) zoomLab(false)
    else $('.instrument-picks select')?.focus({ preventScroll: true })
  }
  if (
    inModal &&
    e.data.type === 'public-person' &&
    (active === 'nimi.zhiyu' ||
      data[active]?.type === 'cast' ||
      (active === 'home' && (nested === 'nimi.zhiyu' || data[nested]?.type === 'cast')))
  ) {
    const person = Object.keys(data).find(
      (id) => data[id].type === 'cast' && data[id].person === e.data.detail,
    )
    setDetail(person || 'nimi.zhiyu')
  }
  if (inModal && e.data.type === 'active' && active === 'home')
    setDetail(owns(e.data.detail) ? e.data.detail : 'home')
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
  zoom.innerHTML = I(wide ? 'close' : 'expand') + (wide ? t('收起', 'Restore') : t('放大', 'Expand'))
  zoom.setAttribute('aria-expanded', wide)
  // Keep the iframe mounted; reparenting a live document resets all the controls.
  for (const e of all('body > header,body > footer,main > :not(.lab-band),.lab-band .section-head'))
    e.inert = wide
  zoom.focus({ preventScroll: true })
  if (!wide) lab.scrollIntoView({ block: 'center' })
}
if (lab) {
  const samples = JSON.parse($('#lab-info').textContent)
  const modelRoutes = JSON.parse($('#routes-data').textContent)
  const chooser = $('[data-option]', lab)
  const choice = $('select', lab),
    buttons = all('[data-sample-key]', lab)
  function paint(id, save = false) {
    const obj = samples[id]
    if (!obj) return
    $('.lab-words h3').textContent = obj.name
    $('.lab-words p').textContent = obj.body
    $('.try-tip', lab).textContent = obj.tip
    const model = modelRoutes[id]
    chooser.dataset.option = id
    chooser.hidden = !model.models.length && !model.providers.length
    chooser.innerHTML =
      I('monitor') +
      t('本地模型 ', 'Local ') +
      model.models.length +
      '　' +
      t('云服务 ', 'Cloud ') +
      model.providers.length +
      I('right')
    const use = $('.use-examples', lab)
    use.replaceChildren()
    if (obj.uses.length) use.append(t('有此声明　', 'Declared by '))
    for (const app of obj.uses) {
      const a = document.createElement('a')
      a.href = uri(app.path)
      a.textContent = app.name
      use.append(a)
    }
    $('[data-lab-link]').href = uri('capabilities#' + id)
    choice.value = buttons.some((b) => b.dataset.sampleKey === id) ? '' : id
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sampleKey === id)))
    makeFrame($('.lab-frame'), id, 'cap', obj.name)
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
        paint(Object.hasOwn(samples, selected('sample')) ? selected('sample') : 'vision.locate')
      }
    },
    { rootMargin: '350px' },
  )
  observer.observe(lab)
  buttons.forEach((btn) => (btn.onclick = () => paint(btn.dataset.sampleKey, true)))
  choice.onchange = () => paint(choice.value || 'vision.locate', true)
  $('[data-zoom-lab]').onclick = () => zoomLab(!document.body.classList.contains('lab-expanded'))
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('lab-expanded')) zoomLab(false)
  })
}

// Keep controls close on long shelves. A link to the list includes the chosen layout.
if (page === 'apps') {
  const shelf = $('.app-grid'),
    picker = $('.layout-switch')
  const media = matchMedia('(max-width:640px)')
  function choose(mode) {
    shelf.classList.toggle('rows-mode', mode === 'list')
    all('[data-layout]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.layout === mode)),
    )
  }
  const layout = () => choose(selected('layout') || (media.matches ? 'list' : 'grid'))
  layout()
  media.addEventListener('change', layout)
  all('[data-layout]').forEach(
    (b) =>
      (b.onclick = () => {
        const loc = new URL(location.href)
        loc.searchParams.set('layout', b.dataset.layout)
        history.replaceState(history.state, '', loc)
        document.dispatchEvent(new Event('previewState'))
        choose(b.dataset.layout)
      }),
  )
  $('.list-meta').append(picker)
}
if ($('[data-browser]')) {
  const top = $('[data-browser] .filters')
  const filter = document.createElement('button')
  filter.className = 'jump-filter'
  filter.hidden = true
  filter.innerHTML = I('filter') + ' ' + t('筛选', 'Filters')
  document.body.append(filter)
  const tray = $('.tray')
  const refresh = () => {
    const y = tray && !tray.hidden ? tray.getBoundingClientRect().top : Infinity
    filter.hidden =
      top.getBoundingClientRect().bottom > 25 ||
      $('[data-browser]').getBoundingClientRect().bottom < 100 ||
      y < innerHeight - 90
  }
  if (tray)
    new MutationObserver(refresh).observe(tray, { attributes: true, attributeFilter: ['hidden'] })
  addEventListener('resize', refresh)
  refresh()
  addEventListener('scroll', refresh, { passive: true })
  filter.onclick = () => {
    top.scrollIntoView({ block: 'start' })
    $('input', top).focus({ preventScroll: true })
  }
}
