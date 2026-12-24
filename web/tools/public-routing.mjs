// No filesystem or framework dependencies. Call only after identifying the request URL.
// 'service' always passes through to the original service without rewriting any parameters.
const examplePreviews = {
  zhiyu: 'nimi.zhiyu',
  utopia: 'nimi.utopia',
  harness: 'nimi.harness',
  avatar: 'nimi.avatar',
  lab: 'nimi.lab',
  polyagent: 'nimi.polyagent',
  airi: 'io.github.nimiplatform.airi',
  'anything-llm': 'io.github.nimiplatform.anything-llm',
  dsh: 'ai.nimi.dsh',
  dyad: 'io.github.nimiplatform.dyad',
  'langcore-live2d-studio': 'langcore-live2d-studio',
  mealie: 'io.github.nimiplatform.mealie',
  'open-design': 'io.github.nimiplatform.open-design',
  pdfmathtranslate: 'io.github.nimiplatform.pdfmathtranslate',
  'reactive-resume': 'io.github.nimiplatform.reactive-resume',
  readest: 'io.github.nimiplatform.readest',
  'resume-matcher': 'io.github.nimiplatform.resume-matcher',
  shinsekai: 'io.github.nimiplatform.shinsekai',
  vane: 'nimiplatform.vane',
  videolingo: 'ai.nimi.videolingo',
  weknora: 'io.github.nimiplatform.weknora',
}
export function publicRoute(url, exists, preferred = 'zh') {
  const path = decodeURIComponent(url.pathname)
  if (/^\/(login|register|account|api|\.well-known)(\/|$)/.test(path)) return { type: 'service' }
  if (/^\/(?:zh\/|en\/)?blueyard(?:\.html)?\/?$/.test(path)) return { type: 'gone' }
  const alias = path.match(
    /^\/(?:(zh|en)\/)?([a-z0-9_-]+(?:\/[a-z0-9_-]+)*|)(?:\.html|\/index\.html|\/)?$/i,
  )
  if (!alias) return { type: 'asset' }
  const search = new URLSearchParams(url.search)
  const language = (value) =>
    /^zh(?:-|$)/i.test(value) ? 'zh' : /^en(?:-|$)/i.test(value) ? 'en' : null
  const explicit = language(search.get('lang')) || language(search.get('locale'))
  const locale = explicit || alias[1] || language(preferred) || 'zh'
  let key = path.endsWith('/index.html') ? alias[2].replace(/\/index$/, '') : alias[2]
  if (key === 'index') key = ''
  if (key === 'zh' || key === 'en') {
    return { type: 'redirect', location: '/' + (explicit || key) + '/' + url.search, status: 308 }
  }
  search.delete('lang')
  search.delete('locale')
  // Retired /play/ and /examples/* routes resolve into Nimi Home preview or formal app pages.
  if (key === 'play') {
    if (!search.has('try')) search.set('try', 'home')
    return {
      type: 'redirect',
      location: '/' + locale + '/home/' + (search.size ? '?' + search : ''),
      status: 308,
    }
  }
  if (key === 'examples') {
    search.set('try', 'home')
    search.set('surface', 'apps')
    return { type: 'redirect', location: '/' + locale + '/home/?' + search, status: 308 }
  }
  const slug = key.split('/')[1]
  if (key === 'examples/' + slug) {
    if (exists('/' + locale + '/apps/' + slug + '/')) {
      return {
        type: 'redirect',
        location: '/' + locale + '/apps/' + slug + '/' + (search.size ? '?' + search : ''),
        status: 308,
      }
    }
    if (Object.hasOwn(examplePreviews, slug)) {
      search.set('try', 'home')
      search.set('app', examplePreviews[slug])
      return { type: 'redirect', location: '/' + locale + '/home/?' + search, status: 308 }
    }
  }
  const legacyApps = ['zhiyu', 'polyagent', 'vane', 'videolingo']
  if (key === 'apps/' + slug && legacyApps.includes(slug) && !exists('/' + locale + '/' + key + '/')) {
    search.set('try', 'home')
    search.set('app', examplePreviews[slug])
    return { type: 'redirect', location: '/' + locale + '/home/?' + search, status: 308 }
  }
  const canonical = '/' + locale + '/' + (key ? key + '/' : '')
  if (!exists(canonical)) return { type: 'asset' }
  const next = canonical + (search.size ? '?' + search : '')
  if (next !== url.pathname + url.search)
    return { type: 'redirect', location: next, status: !alias[1] || explicit ? 302 : 308 }
  return { type: 'page', path: canonical }
}
export function pageHeaders(path) {
  const frame = path === '/window.html'
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'X-Frame-Options': frame ? 'SAMEORIGIN' : 'DENY',
    'Content-Security-Policy':
      "base-uri 'self'; object-src 'none'; frame-src 'self'; frame-ancestors " +
      (frame ? "'self'" : "'none'"),
    ...(frame ? { 'X-Robots-Tag': 'noindex' } : {}),
  }
}
