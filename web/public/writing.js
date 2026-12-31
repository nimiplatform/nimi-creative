import { cardLines, download } from './card-tools.js'
import { noteLaunch, openingKey } from './note-launch.js'

const root = document.querySelector('.write-grid')
const $ = (selector) => root.querySelector(selector)
const zh = document.body.dataset.lang === 'zh'
const t = (cn, en) => (zh ? cn : en)
const prompts = [...root.querySelectorAll('[data-prompt-id]')]
const promptId = (index) => prompts[index % prompts.length].dataset.promptId
const indexOf = (id) => prompts.findIndex((el) => el.dataset.promptId === id)
const picker = $('[data-prompt-picker]')
const title = $('#write-title')
const body = $('#write-body')
const updateLaunch = noteLaunch(root, body, title)
const note = $('#write-note')
const manual = $('[data-manual-text]')
const fileInput = $('input[type=file]')
const key = 'nimi:draft:1:write'
const transfer = 'nimi:draft:1:from-plane'
const saved = $('#write-save')
const hint = saved.textContent
const status = (text = '') => {
  $('[data-write-status]').textContent = text
}
const blank = (prompt = promptId(0)) => ({
  title: '',
  body: '',
  note: '',
  prompt,
  folded: false,
  date: Date.now(),
})
const empty = (page) => !page.title && !page.body && !page.note
let pages = [blank()]
let current = 0
let deleted
let stored = true
const sheet = () => pages[current]
const date = () => new Date(sheet().date)
const dateLabel = () =>
  date().toLocaleDateString(zh ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: zh ? 'numeric' : 'short',
    day: 'numeric',
  })
const fileName = (extension) => {
  const name = title.value
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .slice(0, 68)
  return (name || dateLabel().replace(/\W+/g, '-').replace(/-$/, '') + '-' + (current + 1)) + extension
}
function storageState(ok) {
  stored = ok
  const pageHint =
    pages.length > 1
      ? t(
          '只在当前标签页暂存，关闭前请逐页下载。',
          'Kept in this tab only. Download each page before closing.',
        )
      : hint
  const message = ok
    ? pageHint
    : t(
        '无法暂存本次修改。离开前请下载文字稿，单独复制便签。',
        'Changes are not saved. Download your writing and copy the note before leaving.',
      )
  if (saved.textContent !== message) saved.textContent = message
}
function persist() {
  try {
    if (pages.length === 1 && empty(sheet()) && !sheet().folded && sheet().prompt === promptId(0))
      sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify({ pages, current }))
    storageState(true)
  } catch {
    storageState(false)
  }
}
function grow() {
  // Keep the baseline grid intact as a paragraph wraps, including after a resize.
  body.style.height = '0px'
  body.style.height = body.scrollHeight + 'px'
}
function actions() {
  updateLaunch()
  manual.hidden = true
  manual.value = ''
  $('[data-drop-page]').hidden = pages.length === 1 && empty(sheet())
  $('[data-restore-page]').hidden = !deleted
  $('.write-further').hidden = !body.value.trim()
}
function showPrompt() {
  const page = sheet()
  picker.value = page.prompt
  picker.hidden = page.folded
  for (const el of prompts) el.hidden = el.dataset.promptId !== page.prompt
  const toggle = $('[data-fold-prompt]')
  $('#write-letter').hidden = $('[data-next-prompt]').hidden = page.folded
  toggle.textContent = page.folded ? t('展开', 'Show') : t('收起', 'Hide')
  toggle.setAttribute('aria-expanded', String(!page.folded))
}
function showPage(message) {
  const page = sheet()
  title.value = page.title
  body.value = page.body
  note.value = page.note
  $('time').textContent = dateLabel()
  $('time').dateTime = date().toISOString()
  $('.sheet-pages').hidden = pages.length === 1
  $('[data-prev-page]').disabled = current === 0
  $('[data-next-page]').disabled = current === pages.length - 1
  $('[data-page-number]').textContent = t(
    '第 ' + (current + 1) + ' 页，共 ' + pages.length + ' 页',
    'Page ' + (current + 1) + ' of ' + pages.length,
  )
  showPrompt()
  actions()
  grow()
  status(message)
}
function showAndSave(message) {
  showPage(message)
  persist()
}
function addPage(page, message) {
  if (empty(sheet())) pages[current] = page
  else current = pages.push(page) - 1
  showAndSave(message)
}
function restore() {
  let message
  try {
    const cache = sessionStorage.getItem(key)
    if (cache) {
      const data = JSON.parse(cache)
      if (
        !Array.isArray(data.pages) ||
        !Number.isInteger(data.current) ||
        !data.pages[data.current] ||
        !data.pages.every(
          (p) =>
            p &&
            [p.title, p.body, p.note].every((v) => typeof v === 'string') &&
            typeof p.folded === 'boolean' &&
            indexOf(p.prompt) >= 0 &&
            Number.isFinite(new Date(p.date).getTime()),
        )
      )
        throw Error('Invalid writing draft')
      pages = data.pages
      current = data.current
      if (!empty(sheet())) message = t('已恢复本标签页的草稿。', 'Draft restored in this tab.')
    } else {
      pages = [blank()]
      current = 0
    }
    const text = sessionStorage.getItem(transfer)
    if (text) {
      addPage(
        { ...blank('plane'), body: text },
        t(
          '已把纪念册中的文字带到这一页。原页和便签都留在纪念册里。',
          'Your line is here. The original page and note are still in the yearbook.',
        ),
      )
      sessionStorage.removeItem(transfer)
      return
    }
    if (entry.searchParams.get('from') === 'opening') {
      entry.searchParams.delete('from')
      history.replaceState(history.state, '', entry)
      const opening = JSON.parse(sessionStorage.getItem(openingKey))
      if (typeof opening?.body === 'string' && opening.body.trim() && indexOf(opening.prompt) >= 0) {
        addPage(
          { ...blank(opening.prompt), body: opening.body },
          t('已带入你在「随手写」写的文字。', 'Your opening from Write is here.'),
        )
        if (stored) sessionStorage.removeItem(openingKey)
        return
      }
    }
  } catch {
    storageState(false)
  }
  showPage(message)
  storageState(stored)
}
const entry = new URL(location.href)
restore()
// A prompt link chooses the initial prompt once. Later changes belong to this sheet.
const requested = entry.searchParams.get('prompt')
if (indexOf(requested) >= 0) {
  sheet().prompt = requested
  sheet().folded = false
  showPrompt()
  persist()
  entry.searchParams.delete('prompt')
  history.replaceState(history.state, '', entry)
}
window.addEventListener('pageshow', (event) => {
  if (event.persisted && stored) {
    deleted = null
    restore()
  }
})
window.addEventListener('resize', grow)
document.fonts.ready.then(grow)
for (const [field, el] of Object.entries({ title, body, note })) {
  el.addEventListener('input', () => {
    sheet()[field] = el.value
    if (el === body) grow()
    actions()
    status()
    persist()
  })
}
function choosePrompt(id) {
  sheet().prompt = id
  showPrompt()
  persist()
}
picker.onchange = () => choosePrompt(picker.value)
$('[data-next-prompt]').onclick = () => choosePrompt(promptId(indexOf(sheet().prompt) + 1))
$('[data-fold-prompt]').onclick = () => {
  sheet().folded = !sheet().folded
  showPrompt()
  persist()
}
$('[data-new-sheet]').onclick = () => {
  if (!empty(sheet()))
    addPage(
      blank(promptId(indexOf(sheet().prompt) + 1)),
      t('上一页还在，可随时翻回。', 'Your previous page is still here.'),
    )
  body.focus()
}
function turn(step) {
  current += step
  showAndSave()
  body.focus()
}
$('[data-prev-page]').onclick = () => turn(-1)
$('[data-next-page]').onclick = () => turn(1)
$('[data-drop-page]').onclick = () => {
  if (!empty(sheet()) && !window.confirm(t('删除这一页和它的便签？', 'Delete this page and its note?')))
    return
  deleted = { page: sheet(), at: current }
  pages.splice(current, 1)
  if (!pages.length) pages.push(blank())
  current = Math.min(current, pages.length - 1)
  showAndSave(t('已删除。离开前可撤销。', 'Deleted. Undo before leaving.'))
}
$('[data-restore-page]').onclick = () => {
  if (pages.length === 1 && empty(sheet())) pages.pop()
  current = Math.min(deleted.at, pages.length)
  pages.splice(current, 0, deleted.page)
  deleted = null
  showAndSave(t('已恢复这一页。', 'Page restored.'))
}
function ready() {
  if (body.value.trim() || title.value.trim()) return true
  status(
    t('先在纸上写一句吧。便签只留在这里。', 'Write something on the page first. The note stays here.'),
  )
  body.focus()
  return false
}
$('[data-copy-text]').onclick = async () => {
  if (!ready()) return
  const page = sheet()
  const text = () => [title.value, body.value].filter(Boolean).join('\n\n')
  const value = text()
  const current = () => page === sheet() && value === text()
  try {
    await navigator.clipboard.writeText(value)
    if (!current()) return
    manual.hidden = true
    manual.value = ''
    status(t('已复制文字，不含便签。', 'Copied without the note.'))
  } catch {
    if (!current()) return
    manual.value = value
    manual.hidden = false
    manual.focus()
    manual.select()
    status(
      t('请手动复制选中的文字，或下载文字稿。', 'Copy the selection manually or download the text.'),
    )
  }
}
$('[data-save-text]').onclick = () => {
  if (!ready()) return
  const md = (title.value ? '# ' + title.value + '\n\n' : '') + body.value
  download(new Blob([md], { type: 'text/markdown;charset=utf-8' }), fileName('.md'))
  status(
    t(
      '已请求下载 .md，可用“打开文字稿”继续写。',
      'Download requested. Use Open text to reopen the .md file.',
    ),
  )
}
$('[data-read-text]').onclick = () => fileInput.click()
fileInput.onchange = async () => {
  const file = fileInput.files[0]
  fileInput.value = ''
  if (!file) return
  try {
    if (!/\.(md|txt)$/i.test(file.name) || file.size > 2 * 1024 * 1024) throw Error()
    const text = new TextDecoder('utf-8', { fatal: true })
      .decode(await file.arrayBuffer())
      .replace(/\r\n?/g, '\n')
    if (!text.trim() || text.includes('\0')) throw Error()
    if (text.startsWith('<!-- nimi-draft-v1 ')) {
      status(
        t(
          '这是创作卡片，请到下方“做一张创作卡片”中打开本站草稿。',
          'Use Open a saved draft in Make an idea card below for this file.',
        ),
      )
      return
    }
    const heading = /\.md$/i.test(file.name) && text.match(/^# ([^\n]+)\n\n/)
    const page = blank(sheet().prompt)
    page.body = text
    if (heading) {
      page.title = heading[1]
      page.body = text.slice(heading[0].length)
    }
    addPage(page, t('文字稿已打开。', 'Opened your writing.'))
    body.focus()
  } catch {
    status(
      t(
        '原文未改动。请选有内容的 UTF-8 .md 或 .txt 文件，最大 2 MB。',
        'Nothing changed. Choose a nonempty UTF-8 .md or .txt file up to 2 MB.',
      ),
    )
  }
}

const dialog = $('.write-card')
const canvas = $('canvas')
const ctx = canvas.getContext('2d')
const caption = $('.write-card small')
const saveCard = $('[data-save-card]')
let art = 0
let plain = false
let version = 0
async function renderCard() {
  const drawing = ++version
  const image = prompts[art].querySelector('img')
  saveCard.disabled = true
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  caption.textContent = ''
  $('[data-card-plain]').setAttribute('aria-pressed', String(plain))
  $('[data-card-art]').disabled = plain
  try {
    if (!plain) image.loading = 'eager'
    await Promise.all([document.fonts.ready, plain || image.decode()])
  } catch {
    if (drawing !== version) return
    caption.textContent = t(
      '插画未加载，可以换一张或选择纯文字。',
      'Art unavailable. Try another image or choose Text only.',
    )
    return
  }
  if (drawing !== version) return
  const ink = '#203e50'
  ctx.fillStyle = '#d8e9e3'
  ctx.fillRect(0, 0, 960, 1200)
  ctx.fillStyle = '#fffdf2'
  ctx.fillRect(44, 44, 872, 1112)
  ctx.font = '700 31px DM, Han, sans-serif'
  ctx.fillStyle = ink
  ctx.fillText('Nimi   /   ' + t('手记', 'Notes'), 105, 143)
  ctx.textAlign = 'right'
  ctx.fillText(dateLabel(), 855, 143)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#acc1bc'
  ctx.fillRect(105, 180, 750, 2)
  let y = 274
  let excerpt = false
  const draw = (value, font, height, limit) => {
    if (!value.trim()) return
    ctx.fillStyle = ink
    ctx.font = font
    const { rows, clipped } = cardLines(ctx, value.slice(0, 3000), 750, limit)
    if (clipped || value.length > 3000) excerpt = true
    for (const row of rows) {
      ctx.fillText(row, 105, y, 750)
      y += height
    }
    y += 22
  }
  draw(title.value, '800 60px DM, Han, sans-serif', 78, 2)
  draw(body.value, '500 41px DM, Han, sans-serif', 67, Math.floor(((plain ? 1070 : 775) - y) / 67) + 1)
  if (!plain) {
    const scale = Math.min(750 / image.naturalWidth, 276 / image.naturalHeight)
    const w = scale * image.naturalWidth,
      h = scale * image.naturalHeight
    ctx.drawImage(image, 855 - w, 1080 - h, w, h)
  }
  caption.textContent = excerpt
    ? t('卡片只展示节选。下载文字稿可保留全文。', 'Excerpt only. Download the text for the full draft.')
    : t('卡片不含便签或灵感提示。', 'Your note and prompt stay off the card.')
  saveCard.disabled = false
}
$('[data-make-card]').onclick = () => {
  if (!ready()) return
  art = indexOf(sheet().prompt)
  plain = false
  dialog.showModal()
  renderCard()
}
$('[data-dismiss]').onclick = () => dialog.close()
$('[data-card-art]').onclick = () => {
  art = (art + 1) % prompts.length
  renderCard()
}
$('[data-card-plain]').onclick = () => {
  plain = !plain
  renderCard()
}
saveCard.onclick = () => {
  canvas.toBlob((blob) => {
    if (blob) download(blob, fileName('.png'))
    caption.textContent = blob
      ? t('已请求下载卡片。', 'Card download requested.')
      : t('无法生成卡片，请下载文字稿。', 'Save the text instead. Card unavailable.')
  })
}
