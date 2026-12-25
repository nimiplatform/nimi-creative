const $ = (q, p = document) => p.querySelector(q)
const list = (q, p = document) => Array.from(p.querySelectorAll(q))
const l = document.body.dataset.lang,
  t = (zh, en) => (l === 'zh' ? zh : en)
const root = $('.workshop')
const canvas = $('canvas', root),
  ctx = canvas.getContext('2d')
const state = $('.save-state', root),
  caption = $('.card-caption', root)
const themeButtons = list('[data-theme]', root)
const types = list('[data-tab]', root).map((b) => b.dataset.tab)
const pane = (k) => $('[data-pane="' + k + '"]', root)
const inputs = (k) => list('input,textarea', pane(k))
const values = (k) => inputs(k).map((x) => x.value)
const hasText = (k) => values(k).some((x) => x.trim())
const headings = (k) => list('label', pane(k)).map((el) => el.firstChild.textContent.trim())
const tab = (k) => $('[data-tab="' + k + '"]', root)
const palettes = [
  ['#ffdf7c', '#fffbed', '#191910', '#e95423'],
  ['#ffc9bb', '#fff5ee', '#292033', '#c44031'],
  ['#a8e8d4', '#f4ffed', '#102922', '#166f64'],
  ['#252651', '#37386a', '#fffaf0', '#ffd768'],
]
const q = new URLSearchParams(location.search)
const initial = types.includes(q.get('tab')) ? q.get('tab') : types[0]
const source = q.get('from') || ''
const assets = { character: 'island-1', world: 'island-2', story: 'bookshop', tool: 'kit' }
const images = {},
  models = {},
  backups = {}
const key = (k) => 'nimi:draft:1:' + k
const live = () => $('.draft [data-pane]:not([hidden])').dataset.pane
const info = $('[data-inspiration]')
let saved = true,
  request = 0,
  clipped = false,
  origins = {},
  activeKind = live()
function settlePreview() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  canvas.getAnimations().forEach((a) => a.cancel())
  canvas.animate(
    [
      { opacity: 0.86, transform: 'translateY(4px) scale(0.992)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  )
}
const status = (text) => {
  state.textContent = text
}
const storageFailure = () =>
  status(
    t(
      '无法暂存。切换语言或离开前，请先下载草稿。',
      'Storage unavailable. Download your draft before leaving or switching languages.',
    ),
  )
const valid = (item) =>
  item &&
  types.includes(item.kind) &&
  Number.isInteger(item.theme) &&
  item.theme >= 0 &&
  item.theme < palettes.length &&
  typeof item.source === 'string' &&
  item.source.length < 155 &&
  Array.isArray(item.fields) &&
  item.fields.length === 3 &&
  item.fields.every((v, i) => typeof v === 'string' && v.length <= inputs(item.kind)[i].maxLength)
const snapshot = (k) => ({ ...models[k], fields: values(k) })
function store(k) {
  try {
    if (!hasText(k) && models[k].theme === 0) sessionStorage.removeItem(key(k))
    else sessionStorage.setItem(key(k), JSON.stringify(snapshot(k)))
    saved = true
  } catch {
    saved = false
    storageFailure()
  }
}
function set(o) {
  if (!valid(o)) throw Error('Invalid draft')
  models[o.kind] = { kind: o.kind, theme: o.theme, source: o.source }
  inputs(o.kind).forEach((field, i) => (field.value = o.fields[i]))
}
function noteText() {
  const [title, a, b] = values(live())
  return ['# ' + (title || t('未命名', 'Untitled')), a, b].filter(Boolean).join('\n\n')
}
function renderContext() {
  const k = live()
  const m = models[k]
  if (!hasText(k) && k === initial && !m.source && Object.hasOwn(origins, source)) m.source = source
  info.replaceChildren()
  if (Object.hasOwn(origins, m.source)) {
    const link = document.createElement('a')
    link.href = '/' + l + '/' + m.source + '/'
    link.className = 'line'
    link.textContent = origins[m.source]
    info.append(t('灵感来自　', 'Inspired by　'), link)
  }
  if (k === initial && Object.hasOwn(origins, source) && m.source !== source) {
    const btn = document.createElement('button')
    btn.className = 'line'
    btn.textContent = t('将灵感来源设为 ', 'Use as inspiration: ') + origins[source]
    btn.onclick = () => {
      m.source = source
      persist()
    }
    info.append(btn)
  }
  $('[data-undo]').hidden = !backups[k]
  themeButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === m.theme)))
}
const wrap = (value, width, max) => {
  let line = '',
    rows = []
  const tokens = value.trim().match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*|\r?\n|./gu) || []
  for (const token of tokens) {
    if (rows.length >= max) {
      clipped = true
      break
    }
    if (token === '\n') {
      rows.push(line)
      line = ''
      continue
    }
    if (ctx.measureText(line + token).width <= width) {
      line += token
      continue
    }
    if (line) rows.push(line.trimEnd())
    line = token.trimStart()
    if (ctx.measureText(line).width > width) {
      const chars = Array.from(line)
      line = ''
      for (const c of chars) {
        if (ctx.measureText(line + c).width > width) {
          rows.push(line)
          line = ''
        }
        line += c
      }
    }
  }
  if (line) rows.push(line.trimEnd())
  // A short final line in Chinese is often the last character and a full stop.
  // Rebalance adjacent lines only within a paragraph and keep punctuation attached.
  if (!value.includes('\n')) {
    for (let i = rows.length - 1; i > 0; i--) {
      const prev = Array.from(rows[i - 1])
      if (!prev.some((c) => /\p{Script=Han}/u.test(c))) continue
      while (
        prev.length > 4 &&
        (/^[，。？！、：；）」”》]/.test(rows[i]) || Array.from(rows[i]).length < 5)
      ) {
        let count = 1
        while (count < prev.length && /[，。？！、：；）」”》]/.test(prev.at(-count))) count++
        const piece = prev.slice(-count).join('')
        if (
          count === prev.length ||
          /[a-z0-9]/i.test(piece) ||
          ctx.measureText(piece + rows[i]).width > width
        )
          break
        rows[i] = piece + rows[i]
        prev.splice(-count)
      }
      if (prev.length) rows[i - 1] = prev.join('')
    }
  }
  if (rows.length > max) {
    clipped = true
    rows = rows.slice(0, max)
    rows[max - 1] =
      Array.from(rows[max - 1])
        .slice(0, -1)
        .join('') + '…'
  }
  return rows
}
function paint() {
  const k = live(),
    m = models[k],
    image = images[k]
  const [fill, paper, ink, accent] = palettes[m.theme]
  const [title, body, ending] = values(k),
    labels = headings(k)
  clipped = false
  const box = (x, y, w, h, r, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  const type = (s, w = 600, c = ink) => {
    ctx.font = w + ' ' + s + 'px DM,Han,"PingFang SC",sans-serif'
    ctx.fillStyle = c
    ctx.textBaseline = 'top'
  }
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 960, 1270)
  box(42, 40, 876, 1190, 32, paper)
  type(30, 820)
  ctx.fillText('Nimi   /   ' + tab(k).textContent, 94, 91)
  type(27, 690)
  ctx.textAlign = 'right'
  ctx.fillText('NO. 0' + (1 + types.indexOf(k)), 866, 91)
  ctx.textAlign = 'left'
  ctx.strokeStyle = ink
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(94, 155)
  ctx.lineTo(866, 155)
  ctx.stroke()
  const headline = title.trim() || t('还没取名字', 'Untitled')
  type(72, 900)
  if (ctx.measureText(headline).width > 1250) type(57, 900)
  const lines = wrap(headline, 750, 2)
  lines.forEach((text, i) => ctx.fillText(text, 89, 200 + i * 84))
  let y = lines.length === 1 ? 328 : 400
  for (const [i, value] of [body, ending].entries()) {
    type(26, 720, accent)
    ctx.fillText(labels[i + 1], 94, y, 766)
    y += 48
    type(38, 520)
    const words = wrap(value || '…', 745, 4)
    words.forEach((row, j) => ctx.fillText(row, 94, y + j * 52, 755))
    y += words.length * 52 + 50
  }
  const room = Math.max(154, 1153 - y)
  const h = Math.min(390, room + 14)
  if (image?.complete && image.naturalWidth) {
    const w = (h * image.naturalWidth) / image.naturalHeight
    ctx.save()
    ctx.translate(856 - w / 2, 1182 - h / 2)
    ctx.rotate(k === 'story' ? 0 : -0.052)
    ctx.drawImage(image, -w / 2, -h / 2, w, h)
    ctx.restore()
  }
  type(79, 850, accent)
  ctx.fillText('✳', 89, 1068)
  type(23, 710)
  ctx.fillText(t('创作手记', 'Field notes') + '    ·    nimi.ai', 94, 1163)
  caption.textContent = clipped
    ? t(
        '卡片仅展示节选。下载 Markdown 草稿可保留完整内容。',
        'The card shows an excerpt. Save the Markdown draft for the full text.',
      )
    : t('卡片只放你写的文字与本站插画。', 'The card contains your writing and site artwork.')
}
function paintSoon() {
  cancelAnimationFrame(request)
  request = requestAnimationFrame(() => {
    paint()
    request = 0
  })
}
function persist() {
  const k = live()
  renderContext()
  paintSoon()
  store(k)
  if (saved) status(t('已暂存在当前标签页。', 'Saved in this tab.'))
}
for (const k of types) {
  const image = (images[k] = new Image())
  image.onload = paintSoon
  image.src = '/art/' + assets[k] + '.webp'
  models[k] = {
    theme: 0,
    kind: k,
    source: k === initial && /^(characters|worlds|works|apps)\/[a-z0-9-]+$/.test(source) ? source : '',
  }
  try {
    const cached = sessionStorage.getItem(key(k))
    if (cached) set(JSON.parse(cached))
  } catch {
    saved = false
  }
  const form = $('form', pane(k))
  const plain = () =>
    headings(k)
      .map((label, i) => label + '\n' + values(k)[i])
      .join('\n\n')
  const check = () => {
    if (hasText(k)) return true
    status(t('先写下一句话吧。', 'Write something first.'))
    inputs(k)[0].focus()
    return false
  }
  const md = () => {
    const field = values(k),
      meta = { kind: k, source: models[k].source, theme: models[k].theme }
    const parts = headings(k).map((label, i) => (i ? '## ' : '# ') + label + '\n\n' + field[i])
    let splitter = '<!-- nimi-section -->'
    while (parts.some((s) => s.includes(splitter))) splitter = splitter.replace(' -->', '-x -->')
    return (
      '<!-- nimi-draft-v1 ' +
      JSON.stringify({ ...meta, splitter: splitter.length }) +
      ' -->\n' +
      parts.join('\n\n' + splitter + '\n\n') +
      '\n'
    )
  }
  tab(k).addEventListener('click', () => {
    const switched = k !== activeKind
    activeKind = k
    renderContext()
    paintSoon()
    if (switched) settlePreview()
    if (saved) status(hasText(k) ? t('已恢复当前草稿。', 'Draft restored.') : '')
  })
  form.oninput = persist
  form.onsubmit = (e) => {
    e.preventDefault()
    if (check()) download(new Blob([md()], { type: 'text/markdown;charset=utf-8' }), k + '.md')
  }
  $('[data-print-text]', form).onclick = async () => {
    if (!check()) return
    try {
      await navigator.clipboard.writeText(plain())
      status(t('已复制文字。', 'Text copied.'))
    } catch {
      const field = $('textarea', form)
      field.focus()
      field.select()
      status(
        t(
          '剪贴板不可用，请选中文字手动复制或下载草稿。',
          'Copy unavailable. Select the text or save a draft.',
        ),
      )
    }
  }
  $('[data-erase]', form).onclick = () => {
    if (!hasText(k)) return
    backups[k] = snapshot(k)
    set({ kind: k, theme: 0, source: '', fields: ['', '', ''] })
    persist()
    status(t('已清空，离开前可撤销。', 'Cleared. Undo before leaving.'))
  }
}
$('[data-undo]').onclick = () => {
  const k = live()
  if (backups[k]) {
    const old = snapshot(k)
    set(backups[k])
    backups[k] = old
    persist()
  }
}
function download(blob, name) {
  const a = document.createElement('a')
  a.download = 'Nimi-' + name
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 8000)
}
themeButtons.forEach(
  (b, i) =>
    (b.onclick = () => {
      const k = live()
      const changed = models[k].theme !== i
      models[k].theme = i
      persist()
      if (changed) settlePreview()
    }),
)
$('[data-export-card]').onclick = async () => {
  const k = live()
  if (!hasText(k)) {
    inputs(k)[0].focus()
    status(t('先写一点内容。', 'Start with a few words.'))
    return
  }
  try {
    await Promise.all([document.fonts.ready, images[k].decode()])
    if (k !== live()) return
    paint()
    canvas.toBlob(
      (blob) =>
        blob
          ? download(blob, k + '.png')
          : status(t('无法保存卡片，请先保存文字。', 'Save the text first. Card unavailable.')),
      'image/png',
    )
  } catch {
    status(t('插画未加载，请先下载文字草稿。', 'Artwork unavailable. Save your text first.'))
  }
}
const open = $('[data-import]')
$('[data-open-draft]').onclick = () => open.click()
open.onchange = async () => {
  const file = open.files?.[0]
  if (!file) return
  open.value = ''
  try {
    if (file.size > 50000) throw Error()
    const contents = (await file.text()).replaceAll('\r\n', '\n')
    const line = contents.match(/^<!-- nimi-draft-v1 (\{.*\}) -->\n/)
    if (!line) throw Error()
    const { kind, theme, source: sourceId, splitter } = JSON.parse(line[1])
    if (
      !Number.isInteger(splitter) ||
      splitter < 21 ||
      splitter > 200 ||
      typeof sourceId !== 'string' ||
      (sourceId && !/^(characters|worlds|works|apps)\/[a-z0-9-]+$/.test(sourceId))
    )
      throw Error()
    const separator = '<!-- nimi-section' + '-x'.repeat((splitter - 21) / 2) + ' -->'
    const fields = contents
      .slice(line[0].length)
      .replace(/\n$/, '')
      .split('\n\n' + separator + '\n\n')
      .map((s) => s.replace(/^##? [^\n]+\n\n/, ''))
    const fresh = { kind, theme, source: sourceId, fields }
    if (!valid(fresh)) throw Error()
    if (
      hasText(kind) &&
      !window.confirm(
        t('替换同类型草稿？本页可以撤销。', 'Replace this draft? You can undo on this page.'),
      )
    )
      return
    backups[kind] = snapshot(kind)
    set(fresh)
    tab(kind).click()
    persist()
    if (saved) status(t('草稿已打开。', 'Draft opened.'))
  } catch {
    status(
      t(
        '未能识别本站 Markdown 草稿，原文没有改动。',
        'Unrecognized Markdown draft. Your text is unchanged.',
      ),
    )
  }
}
fetch('/' + l + '/inspiration.json')
  .then((r) => r.json())
  .then((data) => {
    origins = data
    renderContext()
  })
  .catch(() => {})
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return
  for (const k of types)
    try {
      const draft = sessionStorage.getItem(key(k))
      if (draft) set(JSON.parse(draft))
      else if (saved) set({ kind: k, theme: 0, source: '', fields: ['', '', ''] })
    } catch {}
  activeKind = live()
  renderContext()
  paintSoon()
})
renderContext()
paintSoon()
document.fonts.ready.then(paintSoon)
if (!saved) storageFailure()
else if (hasText(live())) status(t('已恢复当前草稿。', 'Draft restored.'))
