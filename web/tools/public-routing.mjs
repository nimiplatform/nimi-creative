// No filesystem or framework dependencies. Call only after identifying the request URL.
// 'service' always passes through to the original service without rewriting any parameters.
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
  const legacyApps = ['zhiyu', 'polyagent', 'vane', 'videolingo']
  const slug = key.split('/')[1]
  if (key === 'apps/' + slug && legacyApps.includes(slug) && !exists('/' + locale + '/' + key + '/'))
    key = 'examples/' + slug
  const canonical = '/' + locale + '/' + (key ? key + '/' : '')
  if (!exists(canonical)) return { type: 'asset' }
  search.delete('lang')
  search.delete('locale')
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
