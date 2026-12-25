// Same editor runs in the public page and in its disconnected, self-contained copy.
// Never execute or parse imported HTML. The versioned marker is the only input.
;(() => {
  const root = document.getElementById('paper-work')
  const q = (sel) => root.querySelector(sel)
  const lang = root.dataset.lang
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  const box = q('#paper-text'),
    memo = q('#paper-note'),
    mark = q('#paper-check')
  const storeKey = 'nimi:paper-plane:1'
  const kitElement = document.getElementById('paper-kit')
  const standalone = !kitElement
  const kit = standalone
    ? {
        title: document.title,
        lang,
        markup: root.outerHTML,
        css: document.getElementById('paper-styles').textContent,
        js: document.getElementById('paper-logic').textContent,
      }
    : JSON.parse(kitElement.textContent)
  const original = {
    text: t('散学那天，最后一架纸飞机落在了', 'On the last day of school, our paper plane landed'),
    note: t('定稿前，把这一页念给同桌听。', 'Read this to my deskmate before we go to print.'),
    checked: false,
    route: 'cloud',
    v: 1,
  }
  const offlineLabel = t(
    '独立工作副本 · 请下载新副本保留改动，原文件不变。',
    'Offline copy · Download again to keep your changes. The original file stays as it was.',
  )
  const liveLabel = t(
    '暂存在当前标签页。关闭前请下载，分享链接只含原始校样。',
    'Kept in this tab. Download before closing. Sharing links to the original only.',
  )
  let pending = null,
    undo = null,
    storage = !standalone,
    appendTimer = 0
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  function clearAppendHighlight() {
    clearTimeout(appendTimer)
    appendTimer = 0
    box.classList.remove('is-appended')
  }
  // HTML metadata is local. Never include it in the address or clipboard.

  function validate(x) {
    if (
      !x ||
      x.v !== 1 ||
      !['cloud', 'off', 'local'].includes(x.route) ||
      typeof x.checked !== 'boolean'
    )
      throw Error('Invalid proof')
    for (const [field, limit] of [
      ['text', 360],
      ['note', 300],
    ]) {
      if (typeof x[field] !== 'string' || x[field].length > limit || /[\u0000\r]/.test(x[field]))
        throw Error('Invalid text')
    }
    return { v: 1, text: x.text, note: x.note, checked: x.checked, route: x.route }
  }
  function snapshot() {
    return validate({
      v: 1,
      text: box.value,
      note: memo.value,
      checked: mark.checked,
      route: root.dataset.service,
    })
  }
  const feedback = (msg) => {
    q('[data-feedback]').textContent = msg
  }
  const fileFeedback = (msg) => {
    q('[data-file-feedback]').textContent = msg
  }
  function view() {
    const phase = root.dataset.service
    const state = {
      cloud: [
        t('云端 · 图文模型', 'Cloud · Image and text'),
        t('如果云端服务停了？', 'What if the cloud goes away?'),
        t(
          '改几个字，勾选校对，再停用这一路服务。',
          'Make an edit, check the caption and turn off this service.',
        ),
        t('模拟停用云端', 'Simulate an outage'),
      ],
      off: [
        t('云端已停用', 'Cloud unavailable'),
        t('这页还在你手里。', 'You still have the page.'),
        t(
          '不能再请云端看图。图注和批注还能改，已写好的建议仍可读。试试只会处理文字的本机模型。',
          'Image requests have stopped. You can still edit the page and read the earlier suggestion. Try the text-only model.',
        ),
        t('换到已就绪的本机模型', 'Use a ready local model'),
      ],
      local: [
        t('本机 · 文字模型', 'Local · Text only'),
        t('可以续写，不能看图。', 'Words work. Images don’t.'),
        t(
          '这次只用题名作提示。换个模型，能做的事情也可能跟着变。',
          'This example uses only the title as a prompt. A different model may support different tasks.',
        ),
        t('恢复云端示例', 'Restore cloud example'),
      ],
    }[phase]
    for (const [i, key] of ['machine', 'question', 'explain', 'toggle'].entries())
      q('[data-' + key + ']').textContent = state[i]
    q('[data-revisit]').hidden = phase === 'cloud'
    q('.pw-new').hidden = phase !== 'local'
    q('[data-undo]').hidden = !undo
    q('[data-append]').disabled = !!undo
  }
  function render() {
    q('.pw-print').textContent = box.value
    q('[data-glimpse]').textContent = box.value || t('图注空白', 'Empty caption')
    q('#paper-count').textContent = box.value.length + ' / ' + box.maxLength
    q('.pw-page').classList.toggle('is-read', mark.checked)
    q('[data-saved]').textContent = standalone
      ? offlineLabel
      : storage
        ? liveLabel
        : t(
            '浏览器没有暂存这页。关闭前请下载副本。',
            'Tab storage unavailable. Download a copy before leaving.',
          )
  }
  function save() {
    if (!standalone) {
      try {
        sessionStorage.setItem(storeKey, JSON.stringify(snapshot()))
        storage = true
      } catch {
        storage = false
      }
    }
    render()
  }
  function restore(item) {
    const proof = validate(item)
    clearAppendHighlight()
    box.value = proof.text
    memo.value = proof.note
    mark.checked = proof.checked
    root.dataset.service = proof.route
    undo = null
    view()
    render()
  }
  try {
    const saved = standalone
      ? decodeURIComponent(document.querySelector('meta[name="nimi-paper-work"]').content)
      : sessionStorage.getItem(storeKey)
    if (saved) restore(JSON.parse(saved))
    else restore(original)
  } catch {
    storage = false
    if (!standalone) restore(original)
    else {
      view()
      render()
    }
    feedback(
      t('没能自动恢复。请保留原文件。', 'Could not restore automatically. Keep the original file.'),
    )
  }
  function cancel() {
    pending = null
    q('.pw-confirm').hidden = true
  }
  function changed() {
    feedback('')
    fileFeedback('')
    cancel()
  }
  box.addEventListener('input', () => {
    clearAppendHighlight()
    changed()
    undo = null
    mark.checked = false
    q('[data-undo]').hidden = true
    q('[data-append]').disabled = false
    save()
  })
  memo.addEventListener('input', () => {
    changed()
    save()
  })
  mark.onchange = () => {
    changed()
    save()
  }
  q('[data-revisit]').onclick = () => {
    box.focus()
    box.scrollIntoView({ block: 'center' })
  }
  q('[data-toggle]').onclick = () => {
    changed()
    root.dataset.service = { cloud: 'off', off: 'local', local: 'cloud' }[root.dataset.service]
    view()
    save()
  }
  q('[data-append]').onclick = () => {
    changed()
    const next = box.value.trim()
      ? box.value + (lang === 'zh' ? '' : ' ') + q('[data-phrase]').textContent
      : q('[data-phrase]').textContent
    if (next.length > box.maxLength) {
      feedback(t('图注空间不足，原文未改动。', 'Not enough room. Your caption is unchanged.'))
      return
    }
    undo = snapshot()
    box.value = next
    mark.checked = false
    view()
    save()
    if (!reducedMotion()) {
      clearAppendHighlight()
      void box.offsetWidth
      box.classList.add('is-appended')
      appendTimer = setTimeout(clearAppendHighlight, 520)
    }
    q('[data-undo]').focus({ preventScroll: true })
  }
  q('[data-undo]').onclick = () => {
    if (!undo) return
    const { text, checked } = undo
    clearAppendHighlight()
    changed()
    undo = null
    box.value = text
    mark.checked = checked
    view()
    save()
    box.focus()
  }
  function exportFile(type, ext, body) {
    const link = document.createElement('a')
    const url = URL.createObjectURL(new Blob([body], { type: type + ';charset=utf-8' }))
    link.href = url
    link.download = 'Nimi-Paper-Plane-17.' + ext
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 20000)
  }
  function escape(s) {
    return s
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  }
  function asDocument() {
    const data = snapshot()
    const html = kit.markup.replace(
      /(<textarea\b[^>]*\bid="paper-(text|note)"[^>]*>)[\s\S]*?(<\/textarea>)/g,
      (_, start, k, end) => start + escape(data[k]) + end,
    )
    const encoding = encodeURIComponent(JSON.stringify(data))
    const security =
      "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
    // All code, illustration and style are first-party constants. No user text enters the script.
    return (
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${security}"><meta name="nimi-paper-work" content="${encoding}"><title>${escape(kit.title)}</title><style id="paper-styles">${kit.css}</style></head><body class="pw-offline"><main><h1>${t('毕业纪念册　/　独立工作副本', 'Yearbook　/　Offline working copy')}</h1><p>${offlineLabel}</p>${html}</main><script id="paper-logic">${kit.js}</scr` +
      `ipt></body></html>`
    )
  }
  q('[data-keep]').onclick = () => {
    try {
      exportFile('text/html', 'html', asDocument())
      fileFeedback(
        t(
          '已请求下载 HTML。请在下载目录确认文件，再试着打开。',
          'HTML requested. Find the file in Downloads and try opening it.',
        ),
      )
    } catch {
      fileFeedback(
        t('无法下载。请先复制图注和批注。', 'Download unavailable. Copy the caption and note first.'),
      )
    }
  }
  q('[data-markdown]').onclick = () => {
    try {
      exportFile('text/markdown', 'md', '# ' + kit.title + '\n\n' + box.value + '\n')
      fileFeedback(
        t('已请求下载正文，不含批注和插画。', 'Text requested without the note or illustration.'),
      )
    } catch {
      fileFeedback(t('请在图注里手动复制文字。', 'Copy your words from the caption field.'))
    }
  }
  q('[data-print]').onclick = () => {
    render()
    window.print()
  }
  function confirmChange(action, message, button) {
    pending = action
    feedback('')
    q('[data-prompt]').textContent = message
    q('[data-ok]').textContent = button
    q('.pw-confirm').hidden = false
    q('[data-cancel]').focus()
  }
  q('[data-ok]').onclick = () => {
    const action = pending
    cancel()
    fileFeedback('')
    if (action) action()
    box.focus()
  }
  q('[data-cancel]').onclick = () => {
    cancel()
    box.focus()
  }
  q('[data-clear]').onclick = () =>
    confirmChange(
      () => {
        restore(original)
        if (!standalone) {
          try {
            sessionStorage.removeItem(storeKey)
          } catch {
            storage = false
          }
        }
        render()
        feedback(
          t('已还原。此前下载的文件仍在原处。', 'Sample restored. Existing downloads are untouched.'),
        )
      },
      t(
        '还原会清除这页的改动。需要保留时，请先下载工作副本。',
        'Resetting clears this page. Download a copy first to keep your changes.',
      ),
      t('清除并还原', 'Clear and reset'),
    )
  const input = q('[data-infile]')
  q('[data-import-proof]').onclick = () => {
    cancel()
    input.click()
  }
  input.onchange = async () => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      if (file.size > 2500000) throw Error()
      // Do not render uploaded markup or read an imported script.
      const raw = await file.text()
      const match = raw.match(/<meta name="nimi-paper-work" content="([^"]{1,15000})">/)
      if (!match) throw Error()
      const state = validate(JSON.parse(decodeURIComponent(match[1])))
      const excerpt = state.text.slice(0, 45)
      confirmChange(
        () => {
          restore(state)
          save()
          feedback(t('已载入副本。', 'Copy loaded.'))
        },
        t('用这份副本替换当前页？', 'Replace this page with the saved copy?') + '  ' + excerpt,
        t('载入副本', 'Load copy'),
      )
    } catch {
      feedback(
        t(
          '无法读取这份校样，请使用本页下载的 HTML。当前编辑未改动。',
          'Use an HTML copy downloaded here. Your current edits are unchanged.',
        ),
      )
    }
  }
})()
