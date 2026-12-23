const lang = document.body.dataset.lang
const t = (zh, en) => (lang === 'zh' ? zh : en)
const nodes = (s, p = document) => [...p.querySelectorAll(s)]
function remember(k, v) {
  const u = new URL(location.href)
  if (v) u.searchParams.set(k, v)
  else u.searchParams.delete(k)
  history.replaceState(history.state, '', u)
  document.dispatchEvent(new Event('publicContext'))
}
for (const group of nodes('[data-stepper]')) {
  const picks = nodes('[data-step]', group),
    panels = nodes('[data-step-panel]', group),
    key = group.dataset.stepper
  function apply(btn, save = true) {
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)))
    panels.forEach((p) => (p.hidden = p.dataset.stepPanel !== btn.dataset.step))
    if (save) remember(key, btn.dataset.step)
  }
  const value = new URL(location.href).searchParams.get(key)
  for (const [i, b] of picks.entries()) {
    if (b.dataset.step === value) apply(b, false)
    b.onclick = () => apply(b)
    b.onkeydown = (e) => {
      const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!delta) return
      e.preventDefault()
      const next = picks[(i + delta + picks.length) % picks.length]
      next.focus()
      apply(next)
    }
  }
}
for (const div of nodes('[data-exhibit]')) {
  const id = div.dataset.exhibit
  const moduleUrl = div.dataset.module || ''
  let started = false
  let watch = null
  async function mount() {
    if (started) return
    started = true
    watch?.disconnect()
    try {
      div.setAttribute('aria-busy', 'true')
      if (!/^\/exhibits\/(readers|everyday)-[A-Za-z0-9_-]{6,}\.js$/u.test(moduleUrl)) {
        throw new Error('Invalid exhibit module path')
      }
      const mod = await import(moduleUrl)
      mod.mount(div, lang)
    } catch {
      const retry = document.createElement('a')
      retry.href = location.pathname + location.search + '#' + id
      retry.className = 'line'
      retry.onclick = () => location.reload()
      retry.textContent = t('示例未能载入。重新加载', 'Example unavailable. Reload this page')
      div.replaceChildren(retry)
    } finally {
      div.setAttribute('aria-busy', 'false')
    }
  }
  const checkHash = () => {
    if (location.hash === '#' + id) mount()
  }
  watch = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) mount()
    },
    { rootMargin: '480px' },
  )
  watch.observe(div)
  addEventListener('hashchange', checkHash)
  checkHash()
}
