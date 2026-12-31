// Hash fragments don't travel in HTTP requests. Resolve old bookmarks before
// initializing any controls, so button state, language switching and Back agree.
const { page, lang } = document.body.dataset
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
    'mind-tab-projection': 'home/?try=home&app=nimi.avatar#desktop',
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
export function catalogQuery(values) {
  const clean = new URLSearchParams()
  for (const key of ['q', 'genre', 'platform', 'os', 'cap', 'origin', 'tag', 'setup', 'sort', 'layout', 'pick', 'ids']) {
    if (values.has(key)) clean.set(key, values.get(key))
  }
  return clean.toString()
}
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
if (page.startsWith('apps/')) {
  // Keep return navigation in this tab, out of the URL copied from the address bar.
  const context = {}
  const bridge = document.querySelector('[data-home-return]')
  const from = params.has('from') ? params.getAll('from') : [history.state?.homeReturn]
  if (bridge && from.length === 1 && from[0] === bridge.dataset.homeReturn) {
    bridge.hidden = false
    context.homeReturn = from[0]
  }
  const back = document.querySelector('.product-header .back')
  const entry = params.get('catalog') ?? history.state?.catalog
  if (entry != null && back) {
    const dest = new URL('/' + lang + '/apps/', location.origin)
    const catalog = catalogQuery(new URLSearchParams(entry))
    dest.search = catalog
    dest.hash = 'app-' + page.slice(5)
    back.href = dest.href
    context.catalog = catalog
  }
  if (params.has('catalog') || params.has('from')) {
    params.delete('catalog')
    params.delete('from')
    history.replaceState({ ...history.state, ...context }, '', current)
  }
  if (context.catalog != null || context.homeReturn) {
    // Following a section link creates a new history entry without the return state.
    const keepContext = () => {
      if (history.state?.catalog !== context.catalog || history.state?.homeReturn !== context.homeReturn)
        history.replaceState({ ...history.state, ...context }, '')
    }
    window.addEventListener('popstate', keepContext)
    window.addEventListener('hashchange', keepContext)
  }
}
