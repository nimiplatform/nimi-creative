// Production host adapter. Inject the existing signed-in app and directory handlers.
// This module never receives credentials to store and never starts an app session.
import { pageHeaders, publicRoute } from './public-routing.mjs'
const aliases = new Set(['www.nimi.ai', 'web.nimi.ai', 'nimi.xyz', 'www.nimi.xyz'])
const unavailable = (code = 503) =>
  new Response(null, { status: code, headers: { 'Cache-Control': 'no-store' } })
const safe = (value, name) => {
  if (!value) throw Error('No ' + name + ' handler')
  return value
}
export function portal({ paths, assets, account, directory, language, withdrawn = [] }) {
  const known = new Set(paths),
    retired = new Set(withdrawn)
  const exists = (p) => known.has(p)
  return async (request) => {
    const u = new URL(request.url)
    if (!['GET', 'HEAD'].includes(request.method)) return unavailable(405)
    if (aliases.has(u.host)) {
      u.host = 'nimi.ai'
      u.protocol = 'https:'
      return Response.redirect(u, 308)
    }
    if (u.origin !== 'https://nimi.ai') return unavailable(404)
    let path
    try {
      path = decodeURIComponent(u.pathname)
    } catch {
      return unavailable(400)
    }
    if (/^\/api(\/|$)/.test(path)) return unavailable(404)
    if (/^\/(login|register|account)(\/|$)/.test(path)) {
      if (!account) return unavailable()
      // Preserve all upstream headers, including the account/connect referrer policy.
      return account(request)
    }
    if (/^\/\.well-known(\/|$)/.test(path)) return directory ? directory(request) : unavailable()
    if (retired.has(path)) return unavailable(410)
    const action = publicRoute(u, exists, language?.(request) || 'zh')
    if (action.type === 'service') return unavailable()
    if (action.type === 'gone') return unavailable(410)
    if (action.type === 'redirect') {
      const dest = new URL(action.location, u.origin)
      if (retired.has(dest.pathname)) return unavailable(410)
      return new Response(null, {
        status: action.status,
        headers: { Location: dest.href, 'Cache-Control': 'private, no-store' },
      })
    }
    const key = action.type === 'page' ? action.path + 'index.html' : u.pathname
    // Only public cache validators and byte ranges go to the asset reader.
    const headers = new Headers()
    for (const name of ['Range', 'If-Range', 'If-None-Match', 'If-Modified-Since'])
      if (request.headers.has(name)) headers.set(name, request.headers.get(name))
    const response = await safe(assets, 'asset')(key, { method: request.method, headers })
    if (!response) return unavailable(404)
    const out = new Headers(response.headers)
    for (const [name, value] of Object.entries(pageHeaders(path))) out.set(name, value)
    out.set('Strict-Transport-Security', 'max-age=31536000')
    const fingerprint = /^\/(experience-assets|exhibits)\/.+-[A-Za-z0-9_-]{8,}\.[a-z]+$/.test(key)
    out.set(
      'Cache-Control',
      response.status >= 400
        ? 'no-store'
        : fingerprint
          ? 'public, max-age=31536000, immutable'
          : /^\/(demo|story|art|media|thumb)\//.test(key)
            ? 'public, max-age=300, must-revalidate'
            : 'public, max-age=0, must-revalidate',
    )
    return new Response(request.method === 'HEAD' ? null : response.body, {
      status: response.status,
      headers: out,
    })
  }
}
