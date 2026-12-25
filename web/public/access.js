const $ = (q, p = document) => p.querySelector(q)
const lang = document.body.dataset.lang,
  t = (zh, en) => (lang === 'zh' ? zh : en)
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function pulse(el, cls, ms) {
  if (!el || reducedMotion()) return
  clearTimeout(el._pulseTimer)
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
  el._pulseTimer = setTimeout(() => {
    el.classList.remove(cls)
    el._pulseTimer = 0
  }, ms)
}
function permissions(board) {
  const routes = [...board.querySelectorAll('[data-route]')],
    grant = $('[data-grant]', board),
    deny = $('[data-deny]', board),
    word = $('[data-word]', board),
    scopeMap = $('.scope-map', board)
  let cloud = false,
    permit = 'waiting',
    delivered = false,
    entry = true
  const render = () => {
    const allowed = permit === 'yes'
    routes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === Number(cloud))))
    $('[data-endpoint]', board).textContent = cloud ? t('服务商', 'Provider') : t('本机', 'Local')
    $('[data-badge]', board).textContent = {
      waiting: t('待确认', 'Pending'),
      yes: t('已授权', 'Granted'),
      no: t('已拒绝', 'Declined'),
      revoked: t('已撤回', 'Revoked'),
    }[permit]
    $('[data-badge]', board).dataset.state = permit
    const message = allowed
      ? t('已允许翻译这一份 PDF。', 'Access to this PDF only. ')
      : permit === 'no'
        ? t('已拒绝。本次没有发送材料。', 'Declined. Nothing was sent this time. ')
        : permit === 'revoked'
          ? t('已撤回。下次需重新确认。', 'Revoked. The next request needs consent. ')
          : t('等待确认。', 'Waiting for approval. ')
    $('.outcome', board).textContent =
      message +
      (cloud
        ? t(
            '使用云端需要把正文交给提供方，可能产生费用。',
            'Cloud use sends the text to your provider and may cost money. ',
          )
        : t('使用本机模型，没有云端接口费用。', 'Local processing has no cloud API fee. ')) +
      (delivered && !allowed ? t('已交付的译文仍在。', 'The earlier translation remains.') : '')
    $('.translation', board).hidden = !delivered
    grant.textContent = allowed
      ? t('撤回翻译权限', 'Revoke translation access')
      : t('模拟授权并翻译', 'Allow & translate')
    deny.hidden = allowed || permit === 'no'
    $('[data-word-status]', board).textContent = entry
      ? t('独立授权', 'Granted separately')
      : t('已撤回', 'Revoked')
    $('[data-word-status]', board).dataset.state = entry ? 'yes' : 'revoked'
    $('[data-definition]', board).textContent = entry
      ? t(
          'pools 在这里指退潮后留下的小水池。工具拿到一个词，读不到 PDF。',
          '“Pools” means small bodies of water. The glossary sees the word, without access to the PDF.',
        )
      : t(
          '不能再读取新选词。翻译器的权限没有变化。',
          'New selections are blocked. The translator’s permission is unchanged.',
        )
    word.textContent = entry
      ? t('撤回选词权限', 'Revoke word access')
      : t('重新允许选词', 'Allow selected words')
  }
  routes.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (cloud === !!i) return
        cloud = !!i
        permit = permit === 'yes' ? 'revoked' : 'waiting'
        render()
        pulse(scopeMap, 'is-pulsing', 340)
      }),
  )
  grant.onclick = () => {
    permit = permit === 'yes' ? 'revoked' : 'yes'
    delivered = true
    render()
    pulse(scopeMap, 'is-pulsing', 340)
  }
  deny.onclick = () => {
    permit = 'no'
    render()
    pulse(scopeMap, 'is-pulsing', 340)
    grant.focus({ preventScroll: true })
  }
  word.onclick = () => {
    entry = !entry
    render()
  }
  $('[data-reset-flow]', board).onclick = () => {
    const hadChange = cloud || delivered || permit !== 'waiting'
    cloud = delivered = false
    permit = 'waiting'
    entry = true
    render()
    if (hadChange) pulse(scopeMap, 'is-pulsing', 340)
  }
  render()
}
if ($('#routing')) permissions($('#routing'))
const dlg = $('#model-drawer')
if (dlg) {
  const data = JSON.parse($('#routes-data').textContent)
  const query = $('input', dlg),
    buttons = [...dlg.querySelectorAll('[data-list]')]
  let current,
    kind,
    trigger,
    closeTimer = 0,
    drawerTurn = 0
  function closeDrawer() {
    if (!dlg.open || 'closing' in dlg.dataset) return
    const seq = ++drawerTurn
    clearTimeout(closeTimer)
    if (reducedMotion()) {
      delete dlg.dataset.closing
      dlg.close()
      return
    }
    dlg.dataset.closing = ''
    closeTimer = setTimeout(() => {
      closeTimer = 0
      if (seq !== drawerTurn) return
      delete dlg.dataset.closing
      if (dlg.open) dlg.close()
    }, 180)
  }
  function update() {
    const local = kind === 'models',
      values = current[kind],
      box = $('.model-lines', dlg)
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.list === kind)))
    $('.model-hint', dlg).textContent = local
      ? t(
          '按本机硬件和能力检查。未列安装方式的条目请到 Home 核对。',
          'Check hardware and model files in Home. Some entries list no installer.',
        )
      : t(
          '服务商条目不保证账号已开通。请核对地区、额度、费用和数据处理方式。',
          'Check regional availability, quota, pricing and data terms with your provider.',
        )
    const match = values.filter((x) =>
      (x.name || x).toLowerCase().includes(query.value.trim().toLowerCase()),
    )
    box.replaceChildren(
      ...match.map((x) => {
        const row = document.createElement('div')
        row.setAttribute('role', 'listitem')
        const b = document.createElement('b')
        b.textContent = x.name || x
        row.append(b)
        if (x.byo) {
          const badge = document.createElement('span')
          badge.textContent = t('待核对', 'Check setup')
          row.append(badge)
        }
        return row
      }),
    )
    $('.model-count', dlg).textContent = !values.length
      ? t('参考资料中没有对应条目。', 'No entries in this reference.')
      : !match.length
        ? t('换个名称试试。', 'Try another search.')
        : t('共 ' + match.length + ' 项', match.length + ' results')
  }
  document.addEventListener('click', (event) => {
    const b = event.target.closest('[data-option]')
    if (!b || !Object.hasOwn(data, b.dataset.option)) return
    const id = b.dataset.option
    trigger = b
    current = data[id]
    kind = current.models.length ? 'models' : 'providers'
    $('#model-title').textContent = current.title
    $('code', dlg).textContent = id
    buttons[0].textContent = t('本地模型 ', 'Local ') + current.models.length
    buttons[1].textContent = t('云服务商 ', 'Cloud ') + current.providers.length
    const uses = $('.model-usage', dlg)
    uses.hidden = !current.uses.length
    $('.tags', uses).replaceChildren(
      ...current.uses.map((a) => {
        const link = document.createElement('a')
        link.href = '/' + lang + '/' + a.path + '/'
        link.textContent = a.name
        link.className = 'tag'
        return link
      }),
    )
    const dest = $('[data-model-apps]')
    dest.hidden = uses.hidden
    dest.href = '/' + lang + '/apps/?cap=' + id
    const preview = $('[data-model-home]')
    preview.hidden = !current.sample
    preview.href =
      '/' + lang + '/home/?try=home&surface=runtime&focus=' + encodeURIComponent(id) + '#desktop'
    ++drawerTurn
    clearTimeout(closeTimer)
    closeTimer = 0
    delete dlg.dataset.closing
    query.value = ''
    update()
    if (!dlg.open) dlg.showModal()
    dlg.scrollTop = 0
  })
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        kind = b.dataset.list
        query.value = ''
        update()
      }),
  )
  query.oninput = update
  $('[data-model-close]').onclick = closeDrawer
  dlg.oncancel = (e) => {
    e.preventDefault()
    closeDrawer()
  }
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) {
      const r = dlg.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        closeDrawer()
    }
  })
  dlg.onclose = () => {
    clearTimeout(closeTimer)
    closeTimer = 0
    delete dlg.dataset.closing
    trigger?.focus({ preventScroll: true })
  }
}
const chooser = $('.decision-sheet')
if (chooser) {
  const groups = Array.from(chooser.querySelectorAll('.mode-set'))
  const out = chooser.querySelectorAll('[data-computation]')
  function choose(group, key, animate = true) {
    for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.compute === key))
    const [primary, override] = groups.map(
      (el) => el.querySelector('[aria-pressed=true]').dataset.compute,
    )
    const modes = [primary, override === 'auto' ? primary : override]
    modes.forEach((mode, i) => {
      const item = out[i]
      const prev = item.dataset.computeMode
      item.dataset.computeMode = mode
      const action = i ? t('整理笔记', 'Organize notes') : t('总结选段', 'Summarize an excerpt')
      item.textContent =
        action +
        ' → ' +
        (mode === 'cloud'
          ? t('交给所选云服务商', 'Your cloud provider')
          : t('本机文字模型', 'Local text model'))
      if (animate && prev && prev !== mode) pulse(item, 'is-updated', 260)
    })
    $('.route-result', chooser).textContent =
      (override === 'auto'
        ? t('两款应用采用同一方案。', 'Both apps use the same route. ')
        : t('NoteGen 保留自己的选择。', 'NoteGen keeps its own choice. ')) +
      (modes.includes('cloud')
        ? t(
            '云端处理需要发送相关文字，可能产生费用。',
            'Cloud processing sends the relevant text to a provider and may cost money.',
          )
        : t(
            '本例的文字推理留在电脑上。应用仍可能有其他网络请求。',
            'Text inference stays here in this example. Apps may still use the network.',
          ))
  }
  for (const group of groups)
    for (const b of group.children) b.onclick = () => choose(group, b.dataset.compute, true)
  $('[data-route-clear]', chooser).onclick = () => {
    choose(groups[0], 'local', true)
    choose(groups[1], 'auto', true)
  }
  choose(groups[0], 'local', false)
}
