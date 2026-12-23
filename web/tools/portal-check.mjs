import { portal } from './portal.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const paths = JSON.parse(fs.readFileSync('dist/routes.json'))
let calls = 0
const serve = portal({
  paths,
  language: () => 'en',
  withdrawn: ['/zh/apps/archive/'],
  directory: (r) =>
    new Response(null, {
      status: r.headers.has('If-None-Match') ? 304 : 200,
      headers: { ETag: '"directory"' },
    }),
  account: (r) =>
    new Response(r.url, {
      headers: { 'Referrer-Policy': 'strict-origin', 'Cache-Control': 'no-store' },
    }),
  assets: (key, options) => {
    calls++
    assert.equal(options.headers.has('Cookie'), false)
    assert.ok(fs.existsSync('dist' + key), key)
    return new Response(null, {
      status: options.headers.has('If-None-Match') ? 304 : options.headers.has('Range') ? 206 : 200,
    })
  },
})
const visit = (path, init = {}) => serve(new Request('https://nimi.ai' + path, init))
assert.equal((await visit('/')).headers.get('Location'), 'https://nimi.ai/en/')
assert.equal((await visit('/api/anything')).status, 404)
assert.equal((await visit('/account/connect')).headers.get('Referrer-Policy'), 'strict-origin')
assert.equal((await visit('/account/apps?lang=zh')).headers.get('Cache-Control'), 'no-store')
assert.equal(
  (await visit('/.well-known/nimi-apps', { headers: { 'If-None-Match': '"directory"' } })).status,
  304,
)
assert.equal((await visit('/zh/apps/archive/')).status, 410)
assert.equal(
  (await serve(new Request('https://www.nimi.ai/terms.html?lang=en'))).headers.get('Location'),
  'https://nimi.ai/terms.html?lang=en',
)
assert.equal((await serve(new Request('https://note-gen.nimi.xyz/'))).status, 404)
assert.equal((await visit('/zh/', { method: 'POST' })).status, 405)
assert.equal(calls, 0)
assert.equal(
  (await visit('/zh/', { headers: { Cookie: 'test-marker' } })).headers.get('X-Frame-Options'),
  'DENY',
)
assert.equal((await visit('/window.html')).headers.get('X-Frame-Options'), 'SAMEORIGIN')
assert.equal((await visit('/sitemap.xml', { headers: { 'If-None-Match': '"index"' } })).status, 304)
assert.equal(
  (await visit('/demo/explore/heguan-voice.mp3', { headers: { Range: 'bytes=1-5' } })).status,
  206,
)
console.log('Public routes, handoff, validators and range checks passed')
