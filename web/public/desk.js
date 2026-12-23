// Only the two reviewed local editors can send this shape. Never put a copy in a link.
const lang = document.body.dataset.lang,
  t = (zh, en) => (lang === 'zh' ? zh : en)
const page = document.body.dataset.page
const prefix = 'nimi:work:1:'
const notes = 'io.github.nimiplatform.note-gen',
  book = 'io.github.nimiplatform.open-notebook'
const label = (app) => (app === notes ? 'NoteGen' : 'Open Notebook')
const belongs = (app) => [notes, book].includes(app)
const valid = (x) =>
  x &&
  belongs(x.app) &&
  Array.isArray(x.pages) &&
  x.pages.length > 0 &&
  x.pages.every((p) => typeof p?.title === 'string' && typeof p?.body === 'string') &&
  Number.isInteger(x.index) &&
  x.index >= 0 &&
  x.index < x.pages.length &&
  (!x.minutes ||
    (Number.isInteger(x.minutes) && x.minutes >= 10 && x.minutes <= 40 && x.minutes % 5 === 0))
const records = new Map()
let activeRecord, lastEdit, openCopy
const name = (item) =>
  item.pages[0].title ||
  item.pages[0].body.split('\n')[0].replace(/^# /, '').trim() ||
  t('未命名', 'Untitled')
function saveFile(item) {
  const text = item.pages
    .map((p) => (p.title ? '# ' + p.title + '\n\n' : '') + p.body)
    .join('\n\n---\n\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
  link.download = label(item.app) + '-' + item.id.slice(-6) + '.md'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 6000)
}
const panel = document.createElement('div')
panel.className = 'local-work'
panel.hidden = true
function button(label, fn, attr) {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'line'
  b.textContent = label
  b.onclick = fn
  b.setAttribute(attr, '')
  return b
}
function redraw() {
  const rows = Array.from(records.values())
    .filter(
      (r) =>
        page === 'play' ||
        (page === 'create' && r.app === notes) ||
        (page === 'collections/fieldnotes' && r.minutes) ||
        (page === 'apps/note-gen' && r.app === notes) ||
        (page === 'apps/open-notebook' && r.app === book) ||
        r.id === lastEdit ||
        r.volatile,
    )
    .sort((a, b) => b.time - a.time)
  panel.hidden = !rows.length
  panel.replaceChildren()
  if (!rows.length) return
  const title = document.createElement('b')
  title.textContent = t('此标签页的试玩笔记', 'Notes from this tab')
  const info = document.createElement('p')
  info.textContent = rows.some((x) => x.volatile)
    ? t('无法暂存。离开本页前请下载。', 'Storage is unavailable. Download before leaving this page.')
    : t(
        '关掉标签页前请下载。分享链接不包含笔记。',
        'Download before closing this tab. Shared links omit your notes.',
      )
  panel.append(title, info)
  for (const r of rows) {
    const row = document.createElement('div')
    row.setAttribute('role', 'group')
    row.setAttribute('aria-label', label(r.app) + ' · ' + name(r).slice(0, 70))
    const heading = document.createElement('strong')
    heading.textContent = label(r.app) + ' · ' + name(r).slice(0, 70)
    const stamp = document.createElement('small')
    stamp.textContent =
      new Date(r.time).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) +
      (r.minutes ? ' · ' + r.minutes + ' min' : '')
    const edit = button(t('继续编辑', 'Resume'), () => openCopy(edit, r), 'data-resume')
    const remove = button(
      t('移除', 'Remove'),
      () => {
        if (
          !confirm(
            t(
              '从当前标签页移除这份试玩笔记？已下载的文件和创作原稿不受影响。',
              'Remove this preview note from this tab? Downloads and original drafts are unchanged.',
            ),
          )
        )
          return
        try {
          sessionStorage.removeItem(prefix + r.id)
        } catch {
          if (!r.volatile) return
        }
        records.delete(r.id)
        document.getElementById('work-return')?.remove()
        redraw()
      },
      'data-drop-note',
    )
    row.append(
      heading,
      stamp,
      edit,
      button(t('下载', 'Download'), () => saveFile(r), 'data-get-note'),
      remove,
    )
    panel.append(row)
  }
}
function load() {
  for (const [k, v] of records) if (!v.volatile) records.delete(k)
  try {
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i)
      if (!k?.startsWith(prefix)) continue
      try {
        const r = JSON.parse(sessionStorage.getItem(k))
        if (valid(r) && Number.isFinite(r.time) && k === prefix + r.id && !records.has(r.id))
          records.set(r.id, r)
      } catch {}
    }
  } catch {}
  redraw()
}
export function installDesk(resume) {
  openCopy = resume
  const target =
    document.querySelector('.carry') ||
    document.querySelector('.egrets') ||
    document.querySelector('.product-intro') ||
    document.querySelector('.play-start')
  if (target) target.after(panel)
  else document.querySelector('main').prepend(panel)
  load()
  addEventListener('pageshow', (e) => {
    if (e.persisted) load()
  })
  addEventListener('beforeunload', (e) => {
    if ([...records.values()].some((r) => r.volatile)) {
      e.preventDefault()
      e.returnValue = true
    }
  })
}
export function openDesk(app, copy) {
  if (!belongs(app)) return
  activeRecord =
    copy?.id && copy.app === app
      ? copy
      : { app, id: crypto.randomUUID(), minutes: app === book ? copy?.minutes : null }
}
export function writeDesk(app, payload) {
  if (activeRecord?.app !== app || !valid({ ...payload, app, minutes: activeRecord.minutes })) return
  const { id, minutes } = activeRecord
  const item = {
    id,
    app,
    minutes,
    time: Date.now(),
    pages: payload.pages.map((p) => ({ title: p.title, body: p.body })),
    index: payload.index,
  }
  try {
    sessionStorage.setItem(prefix + id, JSON.stringify(item))
  } catch {
    item.volatile = true
  }
  lastEdit = id
  records.set(id, item)
  return item.volatile
    ? t('无法暂存。请在离开页面前下载。', 'Storage unavailable. Download before leaving this page.')
    : t(
        '修改已暂存在此标签页。关闭试玩后可继续编辑。',
        'Saved in this tab. Resume after closing the preview.',
      )
}
export function finishDesk() {
  activeRecord = null
  redraw()
  if (!lastEdit || !records.has(lastEdit)) return
  if (
    !['create', 'collections/fieldnotes', 'play', 'apps/note-gen', 'apps/open-notebook'].includes(page)
  ) {
    const section = document.querySelector('main')
    section.prepend(panel)
  }
  const current = lastEdit
  lastEdit = null
  // A brief, keyboard-accessible way back even after a long scroll.
  const id = 'work-return'
  document.getElementById(id)?.remove()
  const tip = document.createElement('aside')
  tip.id = id
  const hint = document.createElement('span')
  hint.textContent = records.get(current).volatile
    ? t('仅在本页，请下载', 'Download before leaving')
    : t('已保留试玩笔记', 'Preview note kept')
  const link = button(
    t('查看笔记', 'Find note'),
    () => {
      tip.remove()
      panel.scrollIntoView({ block: 'center' })
      panel.querySelector('button')?.focus({ preventScroll: true })
    },
    'data-find-note',
  )
  tip.append(
    hint,
    link,
    button(t('关闭', 'Dismiss'), () => tip.remove(), 'data-hide'),
  )
  document.body.append(tip)
  setTimeout(() => {
    if (!tip.contains(document.activeElement)) tip.remove()
  }, 5900)
}
