// Hash fragments don't travel in HTTP requests. Resolve old bookmarks before
// initializing any controls, so button state, language switching and Back agree.
const { page, lang } = document.body.dataset
function expireWeb() {
  let changed = false
  for (const button of document.querySelectorAll('a[data-live-until]')) {
    if (Date.now() < Number(button.dataset.liveUntil)) continue
    const info = document.createElement('span')
    info.className = 'note'
    info.textContent = lang === 'zh' ? '网页入口待重新核对。' : 'Web entry awaiting a fresh check.'
    const card = button.closest('.app-card')
    if (card) {
      changed = true
      card.querySelector('.guest-mark')?.remove()
      card.querySelector('.scope-preview')?.remove()
      card.dataset.platform = card.dataset.platform
        .split(' ')
        .filter((k) => k !== 'web' && k !== 'guest')
        .join(' ')
      card.dataset.guestOrder = '0'
    }
    button.replaceWith(info)
  }
  if (changed) document.dispatchEvent(new Event('previewState'))
}
expireWeb()
window.addEventListener('pageshow', expireWeb)
document.addEventListener('visibilitychange', expireWeb)
document.addEventListener(
  'click',
  (e) => {
    const a = e.target.closest('a[data-live-until]')
    if (a && Date.now() >= Number(a.dataset.liveUntil)) {
      e.preventDefault()
      expireWeb()
    }
  },
  true,
)
const current = new URL(location.href)
const routes = {
  '': {
    'hero-demo': '?try=home',
    'home-demo': 'home/#desktop',
    'explore-layers': 'discover/',
    'main-content': '#main',
    top: '#coast',
    apps: 'apps/',
    'local-agents': 'home/#everyday',
    'ownership-models': 'home/?try=home&surface=runtime&focus=text.generate#desktop',
    'ownership-memory': 'home/#companion',
    'ownership-continuity': 'platform/#permission',
    developers: 'developers/#adapt',
    worlds: 'worlds/',
  },
  home: {
    worlds: 'worlds/',
    'story-world-reel': 'worlds/',
    'local-agent': 'home/#everyday',
    'realm-origin': 'home/#companion',
  },
  apps: { 'apps-catalog': 'apps/#browse', 'create-your-own': 'developers/?tab=task1#adapt' },
  platform: {
    capabilities: 'platform/#lab',
    'platform-capability-sample': 'platform/#lab',
    integrations: 'platform/#permission',
    domains: 'home/#companion',
    topology: 'platform/#continuity',
    trust: 'trust/',
    'mind-tab-context': 'home/?try=home#desktop',
    'mind-tab-projection': 'examples/avatar/',
    'mind-tab-memory': 'home/#companion',
    'mind-tab-delegation': 'platform/#permission',
    'mind-tab-utopia': 'home/#everyday',
  },
  developers: {
    'story-sheet': 'developers/#readers',
    'scene-demo': 'developers/#readers',
    architecture: 'developers/#readers',
    'scene-orbit': 'developers/#relay',
    'scene-splitz': 'developers/#code',
    'scene-callout': 'developers/#readers',
    'scene-marquee': 'apps/',
    'start-with-ai': 'developers/#adapt',
    surfaces: 'developers/#tools',
  },
  download: {
    'release-main': 'download/#main',
    'download-desktop': 'download/#packages',
    'download-resources': 'download/#resources',
    'download-onboarding-heading': 'download/#setup',
    'preview-warning': 'download/#check',
    'preview-scope': 'download/#main',
  },
}
for (const prefix of ['download', 'installer', 'requirements'])
  for (const [from, to] of Object.entries({ windows: 'windows', macos: 'mac', linux: 'check' }))
    routes.download[prefix + '-' + from] = 'download/#' + to
const hash = current.hash.slice(1).replace(/^(ownership-\w+)-step$/, '$1')
const old = Object.hasOwn(routes, page) && Object.hasOwn(routes[page], hash) ? routes[page][hash] : null
if (old) {
  const dest = new URL('/' + lang + '/' + old, location.origin)
  if (dest.pathname !== current.pathname) {
    for (const key of ['sample', 'frame'])
      if (current.searchParams.has(key)) dest.searchParams.set(key, current.searchParams.get(key))
    location.replace(dest.href)
  } else {
    dest.searchParams.forEach((v, k) => current.searchParams.set(k, v))
    current.hash = dest.hash
    history.replaceState(history.state, '', current)
    if (current.hash)
      requestAnimationFrame(() =>
        document.getElementById(current.hash.slice(1))?.scrollIntoView({ block: 'start' }),
      )
  }
}
const params = current.searchParams
if (page === 'apps') {
  const set = (key, value) => {
    if (!params.has(key)) params.set(key, value)
  }
  const alias = { 'nimi-official': 'native', 'open-source-adapted': 'adapted' }
  if (Object.hasOwn(alias, params.get('origin'))) params.set('origin', alias[params.get('origin')])
  const transfer = { desktop: 'desktop', 'hosted-web': 'web', bundled: 'bundled' }
  if (Object.hasOwn(transfer, params.get('carrier'))) {
    set('platform', transfer[params.get('carrier')])
    params.delete('carrier')
  }
  if (['mac', 'windows'].includes(params.get('platform'))) {
    set('os', params.get('platform') === 'mac' ? 'macos' : 'windows')
    params.delete('platform')
  }
  if (params.has('after') || params.has('limit')) {
    document.querySelector('[data-page-change]').hidden = false
    params.delete('after')
    params.delete('limit')
  }
  history.replaceState(history.state, '', current)
}
const bridge = document.querySelector('[data-home-return]')
if (bridge && params.getAll('from').length === 1 && params.get('from') === bridge.dataset.homeReturn)
  bridge.hidden = false
if (page.startsWith('apps/')) {
  const back = document.querySelector('.product-header .back')
  // Restrict return context to the same-origin catalog; it never carries drafts or credentials.
  const entry = params.get('catalog') || history.state?.catalog
  if (entry && back) {
    const dest = new URL('/' + lang + '/apps/', location.origin),
      values = new URLSearchParams(entry)
    for (const k of [
      'q',
      'genre',
      'platform',
      'os',
      'cap',
      'origin',
      'tag',
      'setup',
      'sort',
      'layout',
      'ids',
    ])
      if (values.has(k)) dest.searchParams.set(k, values.get(k))
    dest.hash = 'app-' + page.slice(5)
    back.href = dest.href
    if (params.has('catalog')) {
      const cleaned = new URLSearchParams(dest.search)
      params.delete('catalog')
      history.replaceState({ ...history.state, catalog: cleaned.toString() }, '', current)
    }
  }
}
