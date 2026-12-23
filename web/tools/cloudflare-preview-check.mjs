// Offline contract verification for the isolated Cloudflare Web preview Worker.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import worker from './cloudflare-preview.mjs'

const dist = path.resolve('dist')
assert.ok(fs.existsSync(path.join(dist, 'routes.json')), 'Build web/dist before running preview check')

const types = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
  '.xml': 'application/xml',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const seenHeaders = []
const env = {
  ASSETS: {
    async fetch(req) {
      seenHeaders.push(new Headers(req.headers))
      const u = new URL(req.url)
      const file = path.resolve(dist, '.' + decodeURIComponent(u.pathname))
      if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        return new Response(null, { status: 404 })
      }
      if (req.headers.has('If-None-Match')) {
        return new Response(null, { status: 304, headers: { ETag: req.headers.get('If-None-Match') } })
      }
      const buf = fs.readFileSync(file)
      if (req.headers.has('Range')) {
        const m = req.headers.get('Range').match(/^bytes=(\d+)-(\d+)$/)
        const slice = buf.subarray(Number(m[1]), Number(m[2]) + 1)
        return new Response(slice, {
          status: 206,
          headers: {
            'Content-Type': types[path.extname(file)] || 'application/octet-stream',
            'Content-Range': `bytes ${m[1]}-${m[2]}/${buf.length}`,
          },
        })
      }
      return new Response(req.method === 'HEAD' ? null : buf, {
        status: 200,
        headers: { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' },
      })
    },
  },
}

const origin = 'https://nimi-web-preview.example.workers.dev'
const visit = (p, init = {}) => worker.fetch(new Request(origin + p, init), env)

// 1. Guard: strictly refuses production nimi.ai hostnames
assert.equal((await worker.fetch(new Request('https://nimi.ai/zh/'), env)).status, 503)
assert.equal((await worker.fetch(new Request('https://www.nimi.ai/zh/'), env)).status, 503)

// 2. Language negotiation & legacy redirects on preview host
const rootEn = await visit('/', { headers: { 'Accept-Language': 'en-US,en;q=0.9' } })
assert.equal(rootEn.status, 302)
assert.equal(rootEn.headers.get('Location'), origin + '/en/')
assert.equal(rootEn.headers.get('X-Robots-Tag'), 'noindex')

const legacyHtml = await visit('/terms.html?lang=en&ref=check')
assert.equal(legacyHtml.status, 302)
assert.equal(legacyHtml.headers.get('Location'), origin + '/en/terms/?ref=check')

// 3. Service boundaries & retired 410
for (const svc of ['/account', '/account/connect', '/login', '/register', '/api/v1', '/.well-known/nimi-apps']) {
  const r = await visit(svc)
  assert.equal(r.status, 404, svc)
  assert.equal(r.headers.get('Cache-Control'), 'no-store', svc)
  assert.equal(r.headers.get('X-Robots-Tag'), 'noindex', svc)
}
assert.equal((await visit('/blueyard.html')).status, 410)
assert.equal((await visit('/zh/', { method: 'POST' })).status, 405)

// 4. Cookie stripping, framing headers, noindex, Range & 404 fallback
seenHeaders.length = 0
const zhPage = await visit('/zh/', { headers: { Cookie: 'secret=1' } })
assert.equal(zhPage.status, 200)
assert.equal(zhPage.headers.get('X-Frame-Options'), 'DENY')
assert.equal(zhPage.headers.get('X-Robots-Tag'), 'noindex')
assert.ok(seenHeaders.every((h) => !h.has('Cookie')), 'Cookies must never reach static assets')

const win = await visit('/window.html')
assert.equal(win.status, 200)
assert.equal(win.headers.get('X-Frame-Options'), 'SAMEORIGIN')
assert.ok(win.headers.get('Content-Security-Policy').includes("frame-ancestors 'self'"))

const rangeRes = await visit('/demo/explore/heguan-voice.mp3', { headers: { Range: 'bytes=0-15' } })
assert.equal(rangeRes.status, 206)

const missing = await visit('/zh/nonexistent-page/')
assert.equal(missing.status, 404)
assert.ok((await missing.text()).includes('404'))

console.log('Cloudflare isolated Web preview Worker contract checks passed')
