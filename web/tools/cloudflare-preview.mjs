// Isolated public preview Worker for Nimi Web (Cloudflare Workers Static Assets).
// Reuses the production-neutral publicRoute/pageHeaders contract without holding any
// account credentials or binding to production nimi.ai domains.
import { pageHeaders, publicRoute } from './public-routing.mjs'

const FORBIDDEN_PRODUCTION_HOSTS = new Set([
  'nimi.ai',
  'www.nimi.ai',
  'web.nimi.ai',
  'nimi.xyz',
  'www.nimi.xyz',
])

const routeCache = new WeakMap()

async function loadKnownRoutes(assets, origin) {
  let known = routeCache.get(assets)
  if (known) return known
  const res = await assets.fetch(new Request(new URL('/routes.json', origin)))
  if (!res.ok) throw new Error('Missing /routes.json in static assets bundle')
  known = new Set(await res.json())
  routeCache.set(assets, known)
  return known
}

function detectLanguage(request) {
  const header = request.headers.get('Accept-Language') || ''
  for (const part of header.split(',')) {
    const tag = part.split(';')[0].trim().toLowerCase()
    if (tag.startsWith('zh')) return 'zh'
    if (tag.startsWith('en')) return 'en'
  }
  return 'zh'
}

function plain(status, body) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  })
}

export default {
  async fetch(request, env) {
    const u = new URL(request.url)
    try {
      if (FORBIDDEN_PRODUCTION_HOSTS.has(u.hostname.toLowerCase())) {
        return plain(503, 'Preview worker is strictly isolated from production nimi.ai')
      }
      if (!['GET', 'HEAD'].includes(request.method)) {
        return plain(405, 'Method Not Allowed')
      }
      let decodedPath
      try {
        decodedPath = decodeURIComponent(u.pathname)
      } catch {
        return plain(400, 'Bad Request')
      }

      const known = await loadKnownRoutes(env.ASSETS, u.origin)
      const action = publicRoute(u, (p) => known.has(p), detectLanguage(request))

      if (action.type === 'service') {
        return plain(
          404,
          request.method === 'HEAD'
            ? null
            : 'Service route unavailable in standalone public preview (owned by Nimi main repo)',
        )
      }
      if (action.type === 'gone') {
        return plain(410, request.method === 'HEAD' ? null : '410 · Gone')
      }
      if (action.type === 'redirect') {
        const dest = new URL(action.location, u.origin)
        return new Response(null, {
          status: action.status,
          headers: {
            Location: dest.href,
            'Cache-Control': 'private, no-store',
            'X-Robots-Tag': 'noindex',
          },
        })
      }

      const key = action.type === 'page' ? action.path + 'index.html' : u.pathname
      const forwardHeaders = new Headers()
      for (const name of ['Range', 'If-Range', 'If-None-Match', 'If-Modified-Since', 'Accept']) {
        if (request.headers.has(name)) forwardHeaders.set(name, request.headers.get(name))
      }

      let res = await env.ASSETS.fetch(
        new Request(new URL(key, u.origin), { method: request.method, headers: forwardHeaders }),
      )
      let status = res.status
      if (status === 404) {
        const notFound = await env.ASSETS.fetch(
          new Request(new URL('/404.html', u.origin), { method: request.method }),
        )
        if (notFound.ok) res = notFound
        status = 404
      }

      const out = new Headers(res.headers)
      for (const [k, v] of Object.entries(pageHeaders(decodedPath))) out.set(k, v)
      out.set('X-Robots-Tag', 'noindex')
      const fingerprinted = /^\/(experience-assets|exhibits)\/.+-[A-Za-z0-9_-]{8,}\.[a-z]+$/.test(key)
      out.set(
        'Cache-Control',
        status >= 400
          ? 'no-store'
          : fingerprinted
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=0, must-revalidate',
      )
      return new Response(request.method === 'HEAD' ? null : res.body, { status, headers: out })
    } catch (error) {
      console.error(
        JSON.stringify({
          message: 'web_preview_worker_error',
          method: request.method,
          path: u.pathname,
          error: error instanceof Error ? error.message : String(error),
        }),
      )
      return plain(500, 'Preview Worker Error')
    }
  },
}
