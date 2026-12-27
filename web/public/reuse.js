import { currentSamples, desktopFit } from './desktop.js'
const box = document.querySelector('#reuse')
if (box) {
  const { list, names } = JSON.parse(box.querySelector('#pair-info').textContent)
  const t = (zh, en) => (document.body.dataset.lang === 'zh' ? zh : en)
  const $ = (s) => box.querySelector(s)
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  function pulseClass(el, cls, ms) {
    if (!el || reducedMotion()) return
    clearTimeout(el._animTimer)
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
    el._animTimer = setTimeout(() => {
      el.classList.remove(cls)
      el._animTimer = 0
    }, ms)
  }
  const root = '/' + document.body.dataset.lang + '/'
  const path = new URL(location.href)
  const select = [...box.querySelectorAll('select')]
  const slots = [...box.querySelectorAll('.duet-slot')]
  const share = $('[data-copy="reuse"]')
  const compare = $('.duet-links a')
  const lookup = (id) => list.find((a) => a.id === id)
  const start = ['open-notebook', 'note-gen']
  const current = start.map((s, i) => lookup(path.searchParams.get(['first', 'next'][i])) || lookup(s))
  const auto = $('[type="checkbox"]')
  const invalid =
    ['first', 'next'].some((k) => path.searchParams.has(k) && !lookup(path.searchParams.get(k))) ||
    (current[0] === current[1] && path.searchParams.has('next'))
  if (invalid) {
    $('[data-unlisted]').textContent = t(
      '原组合已不可选，请核对下方替代项。',
      'This pair is unavailable. Check the suggested alternatives below.',
    )
    $('[data-unlisted]').hidden = false
  }
  if (current[0] === current[1]) current[1] = lookup(current[0].id === start[1] ? start[0] : start[1])
  if (auto) auto.checked = path.searchParams.get('defaults') === '1'
  let check = 0
  async function show(changed = false) {
    const run = ++check
    const download = $('.duet-intro .pill')
    // Keep the controls in place without acting on the previous pair while checking.
    delete box.dataset.ready
    share.disabled = true
    download.removeAttribute('href')
    compare.removeAttribute('href')
    for (const [i, field] of select.entries()) {
      field.value = current[i].id
      for (const opt of field.options) opt.disabled = opt.value === current[1 - i].id
    }
    const active = await currentSamples(current)
    if (run !== check) return
    $('.duet-pad').hidden = false
    const ready = active.length === 2
    for (const block of box.querySelectorAll('.duet-result, .duet-links, .duet-toggle, [data-rule]'))
      block.hidden = !ready
    if (!ready) {
      download.hidden = true
      $('[data-caveat]').hidden = true
      $('[data-unlisted]').textContent = t('暂时无法核实所选版本。请换一款应用，或到应用商店查看当前版本。', 'These releases could not be verified. Choose another app or check the current catalog.')
      $('[data-unlisted]').hidden = false
      for (const slot of slots) {
        slot.querySelector('a').hidden = true
        slot.querySelector('small').hidden = true
      }
      return
    }
    const [a, b] = current
    const shared = b.need.filter((x) => a.need.includes(x))
    const extra = b.need.filter((x) => !a.need.includes(x))
    const commonOS = desktopFit(current).common.length > 0
    const label = (keys) => keys.map((k) => names[k]).join(t('、', ', '))
    const query = new URLSearchParams({ first: a.id, next: b.id })
    if (auto?.checked) query.set('defaults', '1')
    current.forEach((app, i) => {
      const slot = slots[i]
      const link = slot.querySelector('a')
      link.hidden = false
      slot.querySelector('small').hidden = false
      link.href = root + 'apps/' + app.id + '/'
      link.querySelector('img').src = app.icon
      link.querySelector('span').textContent = app.name
      const systems = desktopFit([app]).common
      slot.querySelector('small').textContent =
        'v' +
        app.version +
        (systems.length === 1 ? ' · ' + (systems[0] === 'mac' ? 'Mac' : 'Windows') : '')
    })
    $('[data-shared]').textContent = !commonOS
      ? t('没有共同的桌面平台', 'No common desktop platform')
      : shared.length
        ? t('两款都用得上', 'Both use') + ' · ' + label(shared)
        : !b.need.length
          ? t('第二款没有列出必需模型', 'No required model listed for the second app')
          : t('必需能力没有重合', 'No overlap in required capabilities')
    const tips = {
      'note-gen': t(
        '把引文复制到 NoteGen，请同一个模型帮你检查措辞。写作没有新增的必需能力。',
        'Copy the quote into NoteGen. The same model can review your wording. Writing needs no additional capability.',
      ),
      meetily: t(
        '总结可用文字模型。要把录音变成文字，另需语音转写。',
        'The text model can summarize. To turn audio into words, add speech transcription.',
      ),
      presenton: t(
        '大纲与正文可用同一个文字模型。如需自动配图，再按需准备图像生成。',
        'The same text model can draft outlines and slides. Add image generation if you want generated visuals.',
      ),
      overtone: t(
        '写词与编排可用同一个文字模型。如需生成伴奏或人声，再按需准备音乐与音频能力。',
        'The same text model can help with lyrics and structure. Add music and audio capabilities when generating tracks.',
      ),
    }
    $('[data-extra]').textContent = !commonOS
      ? t('请重新选择适合这台电脑的版本。', 'Choose editions for the same computer.')
      : a.id === 'open-notebook' && tips[b.id]
        ? tips[b.id]
        : !b.need.length
          ? t('查看可选项，确认要用的功能。', 'Check optional requirements for the feature you want.')
          : extra.length
            ? t('另外核对', 'Also check') + ' · ' + label(extra)
            : t(
                '没有新增的必需能力。可选功能另计。',
                'No extra required capabilities. Optional features have separate needs.',
              )
    const needsAccount = current.filter((a) => a.separate).map((a) => a.name)
    $('[data-caveat]').hidden = !needsAccount.length
    $('[data-caveat]').textContent =
      needsAccount.join(' · ') + t(' 另需第三方账号。', ' requires a separate third-party account.')
    $('[data-rule]').textContent = auto?.checked
      ? t(
          '首次打开时，相容的默认选择可以填入空项，已保存的选择保留。在应用内的模型设置确认后，用一句短文试试。',
          'Compatible defaults can fill empty model settings on first open. Saved choices stay put. Confirm in the app’s model settings, then try a small task.',
        )
      : t(
          '在第二款应用内的模型设置逐项选择即可；模型不会自动读取第一款应用的文稿。',
          'Choose each model in the second app’s model settings. Your first app’s files stay separate.',
        )
    download.href = root + 'download/?app=' + a.id + '&next=' + b.id
    download.hidden = !commonOS
    compare.href = root + 'compare/?ids=' + a.id + ',' + b.id
    if (changed) {
      $('[data-unlisted]').hidden = true
      const dest = new URL(location.href)
      for (const k of ['first', 'next', 'defaults']) dest.searchParams.delete(k)
      query.forEach((v, k) => dest.searchParams.set(k, v))
      dest.hash = 'reuse'
      history.replaceState(history.state, '', dest)
      document.dispatchEvent(new Event('previewState'))
    }
    share.disabled = false
    box.dataset.ready = 'true'
  }
  select.forEach(
    (el, i) =>
      (el.onchange = () => {
        current[i] = lookup(el.value)
        show(true)
        pulseClass($('.duet-wire i'), 'is-pulsing', 280)
        pulseClass(slots[i].querySelector('img'), 'is-fresh', 200)
        pulseClass($('.duet-result'), 'is-fresh', 200)
      }),
  )
  if (auto) auto.onchange = () => show(true)
  show()
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) show()
  })
}
