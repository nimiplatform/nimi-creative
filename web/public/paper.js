// Same editor runs in the public page and in its disconnected, self-contained copy.
// Never execute or parse imported HTML. The versioned marker is the only input.
;(() => {
  const root = document.getElementById('paper-work')
  const q = (sel) => root.querySelector(sel)
  const lang = root.dataset.lang
  const t = (zh, en) => (lang === 'zh' ? zh : en)
  const box = q('#paper-text')
  const memo = q('#paper-note')
  const keep = q('[data-keep]')
  const privacy = q('#pw-privacy')
  const count = q('#paper-count')
  const saved = q('[data-saved]')
  const formatHint = keep.getAttribute('aria-describedby')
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
  const starters = [
    '散学那天，最后一架纸飞机落在了',
    'On the last day of school, our paper plane landed',
  ]
  const original = {
    text: t(...starters),
    note: '',
    checked: false,
    route: 'cloud',
    v: 1,
  }
  const offlineLabel = t(
    '修改后请下载新副本，原文件不变。',
    'Download a new copy after editing. The original file stays unchanged.',
  )
  const liveLabel = t(
    '仅在当前标签页暂存，关闭前请下载。',
    'Edits stay in this tab. Download before closing.',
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
      // Old v1 readers require a boolean even though the editor no longer marks proofs.
      checked: false,
      route: root.dataset.service,
    })
  }
  const feedback = (msg) => {
    q('[data-feedback]').textContent = msg
  }
  const fileFeedback = (msg) => {
    q('[data-file-feedback]').textContent = msg
  }
  const opening = q('[data-opening]')
  const proceed = q('[data-continue]')
  const handoff = q('#pw-handoff')
  const copy = q('[data-copy]')
  const launch = q('[data-open-note]')
  const copyStatus = q('[data-copy-status]')
  const inspire = q('[data-inspire]')
  // Use only the live guest URL for the reviewed version. The offline file never queries the catalog.
  if (!standalone && launch) {
    const version = q('[data-note-version]').dataset.noteVersion
    const refreshNoteGen = async () => {
      const offers = document.querySelectorAll('[data-note-guest]')
      for (const el of offers) {
        el.hidden = true
        if (el.tagName === 'A') el.removeAttribute('href')
      }
      const app = await import('./desktop.js')
        .then(({ readApp }) => readApp('note-gen'))
        .catch(() => null)
      if (!app?.guest || app.web !== version) return
      for (const el of offers) {
        if (el.tagName === 'A') el.href = app.guest
        el.hidden = false
      }
    }
    refreshNoteGen()
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) {
        setCopied(false)
        refreshNoteGen()
      }
    })
  }
  function expand(control, panel, open) {
    control.setAttribute('aria-expanded', String(open))
    panel.hidden = !open
  }
  function setCopied(done, message = '') {
    copy.textContent = done ? t('重新复制', 'Copy again') : t('复制这段文字', 'Copy caption')
    const canLaunch = done && launch && !launch.hidden
    copy.classList.toggle('pw-primary', !canLaunch)
    launch?.classList.toggle('pw-primary', !!canLaunch)
    copyStatus.textContent = message
  }
  const usePlane = q('[data-use-plane]')
  if (usePlane) usePlane.onclick = () => {
    try {
      sessionStorage.setItem('nimi:draft:1:from-plane', box.value)
      location.assign(usePlane.dataset.usePlane)
    } catch {
      q('[data-plane-status]').textContent = t('无法暂存，请先复制这句话。', 'Storage unavailable. Copy your line first.')
    }
  }
  function showLetter() {
    const caption = box.value.trim()
    const ready = caption !== '' && !starters.includes(caption)
    q('[data-write]').hidden = ready
    proceed.hidden = !ready
    if (usePlane) usePlane.hidden = !ready
    if (!ready) expand(proceed, handoff, false)
    const line = ready ? box.value : ''
    if (opening.textContent !== line) {
      opening.textContent = line
      setCopied(false)
    }
  }
  function view() {
    const phase = root.dataset.service
    const state = {
      cloud: [
        t('云端 · 图文模型', 'Cloud · Image and text'),
        t('试试暂停云端 AI。', 'Try pausing cloud AI.'),
        t(
          '看看刚写的图注、便签和之前的建议会怎样。',
          'See what happens to your caption, private note and earlier suggestion.',
        ),
        t('暂停云端 AI', 'Pause cloud AI'),
      ],
      off: [
        t('云端已停用', 'Cloud unavailable'),
        t('这页还在你手里。', 'You still have the page.'),
        t(
          '不能再请云端看图。图注和便签还能改，已写好的建议仍可读。试试只会处理文字的本机模型。',
          'Image requests have stopped. You can still edit the page and read the earlier suggestion. Try the text-only model.',
        ),
        t('试试本机文字模型', 'Try a local text model'),
      ],
      local: [
        t('本机 · 文字模型', 'Local · Text only'),
        t('换一个模型，接着写。', 'Keep writing with another model.'),
        t(
          '这个本机模型只能读文字，看不到插画。试试把它根据题名写的这句加到图注里。',
          'This local model can read text but can’t see the illustration. Try adding its line based on the title.',
        ),
        t('恢复云端示例', 'Restore cloud example'),
      ],
    }[phase]
    for (const [i, key] of ['machine', 'question', 'explain', 'toggle'].entries())
      q('[data-' + key + ']').textContent = state[i]
    q('[data-revisit]').hidden = phase === 'cloud'
    q('.pw-new').hidden = phase !== 'local'
  }
  function render() {
    q('[data-undo]').hidden = undo?.kind !== 'append'
    q('[data-undo-ending]').hidden = undo?.kind !== 'ending'
    q('[data-append]').disabled = undo?.kind === 'append'
    showLetter()
    q('.pw-print').textContent = box.value
    q('[data-glimpse]').textContent = box.value || t('图注空白', 'Empty caption')
    const remaining = box.maxLength - box.value.length
    count.hidden = remaining > 40
    count.textContent = count.hidden ? '' : box.value.length + ' / ' + box.maxLength
    const hasNote = !!memo.value.trim()
    privacy.hidden = !hasNote
    keep.setAttribute('aria-describedby', hasNote ? formatHint + ' pw-privacy' : formatHint)
    const label = standalone
      ? offlineLabel
      : storage
        ? liveLabel
        : t(
            '浏览器没有暂存这页。关闭前请下载副本。',
            'Tab storage unavailable. Download a copy before leaving.',
          )
    if (saved.textContent !== label) saved.textContent = label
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
    root.dataset.service = proof.route
    undo = null
    expand(inspire, q('#pw-ideas'), false)
    expand(proceed, handoff, false)
    setCopied(false)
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
    save()
  })
  memo.addEventListener('input', () => {
    changed()
    save()
  })
  function focusCaption() {
    box.focus({ preventScroll: true })
    box.setSelectionRange(box.value.length, box.value.length)
    box.scrollIntoView({ block: 'center' })
  }
  q('[data-write]').onclick = q('[data-revisit]').onclick = focusCaption
  inspire.onclick = () => expand(inspire, q('#pw-ideas'), q('#pw-ideas').hidden)
  for (const ending of root.querySelectorAll('[data-ending]')) {
    ending.onclick = () => {
      changed()
      clearAppendHighlight()
      if (undo?.kind !== 'ending') undo = { text: box.value, kind: 'ending' }
      box.value = original.text + (lang === 'zh' ? '' : ' ') + ending.textContent
      expand(inspire, q('#pw-ideas'), false)
      save()
      focusCaption()
    }
  }
  proceed.onclick = () => {
    expand(proceed, handoff, handoff.hidden)
    if (!handoff.hidden) handoff.scrollIntoView({ block: 'nearest' })
  }
  copy.onclick = async () => {
    const text = box.value
    try {
      await navigator.clipboard.writeText(text)
      if (text !== box.value) return
      setCopied(true, t('已复制图注，不含便签。', 'Caption copied without the private note.'))
    } catch {
      if (text !== box.value) return
      const range = document.createRange()
      range.selectNodeContents(opening)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      setCopied(
        false,
        t(
          '请手动复制选中的图注，或选择「只保存文字 .md」。',
          'Copy the selected caption by hand or choose “Save text only .md”.',
        ),
      )
    }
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
    undo = { text: box.value, kind: 'append' }
    box.value = next
    save()
    if (!reducedMotion()) {
      clearAppendHighlight()
      void box.offsetWidth
      box.classList.add('is-appended')
      appendTimer = setTimeout(clearAppendHighlight, 520)
    }
    q('[data-undo]').focus({ preventScroll: true })
  }
  q('[data-undo]').onclick = q('[data-undo-ending]').onclick = () => {
    if (!undo) return
    const { text } = undo
    clearAppendHighlight()
    changed()
    undo = null
    box.value = text
    save()
    focusCaption()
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
  keep.onclick = () => {
    try {
      exportFile('text/html', 'html', asDocument())
      fileFeedback(
        standalone
          ? t(
              '已请求下载新副本。原文件没有改动。',
              'New copy requested. Your original file is unchanged.',
            )
          : t(
              '已请求下载。试试断开网络，用电脑浏览器打开下载的 HTML，改一个字，再下载一份新副本。',
              'Download requested. Try going offline, opening the HTML in a desktop browser, changing a word and downloading a new copy.',
            ),
      )
    } catch {
      fileFeedback(
        t('无法下载。请先复制图注和便签。', 'Download unavailable. Copy the caption and note first.'),
      )
    }
  }
  q('[data-markdown]').onclick = () => {
    try {
      exportFile('text/markdown', 'md', '# ' + kit.title + '\n\n' + box.value + '\n')
      fileFeedback(
        t(
          '已请求下载 .md 文件，内含标题和图注。可在笔记应用中导入。',
          'Download requested. Import the .md file with the title and caption into your notes app.',
        ),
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
