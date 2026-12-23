// Collect the declarative bootstrap from catalog-approved public entry points only.
// Do not load application scripts. A matching shell is not a completed guest task.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { isDeepStrictEqual as same } from 'node:util'
import { readBoundedResponse } from '../src/release/product-update-contract.mjs'
const dir = process.argv[2]
if (!dir) throw Error('Provide the folder from capture:catalog')
const read = (name) => JSON.parse(fs.readFileSync(name + '.json'))
const report = read(dir + '/review')
const old = read('content/editions')
const listing = read(dir + '/index')
assert.equal(listing.revision, report.revision)
const queue = listing.products.filter((p) => !p.blocked && p.web)
const results = {},
  pending = [],
  unconfirmed = []
async function observe() {
  while (queue.length) {
    const app = queue.shift()
    const slug = app.slug
    assert.match(slug, /^[a-z0-9-]+$/)
    assert.equal(app.web.url, 'https://' + slug + '.nimi.xyz/')
    try {
      const response = await fetch(app.web.url, {
        redirect: 'error',
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(20000),
      })
      assert.ok(response.ok)
      const page = new TextDecoder().decode(await readBoundedResponse(response, 1024 * 1024))
      const meta = JSON.parse(
        page.match(/<script\b[^>]*id=["']nimi-shell-bootstrap["'][^>]*>([^<]+)<\/script>/i)?.[1] ||
          'null',
      )
      assert.ok(
        meta && meta.appId === app.app_id && meta.slug === slug && meta.clientId === app.web.client_id,
      )
      const record = {
        id: app.app_id,
        version: app.web.version,
        access: meta.accessMode,
        mode: meta.remoteAccess?.mode,
        shell: meta.shellVersion,
        slots: meta.aiSlots.map(({ slotId, capabilityContract, required, label }) => ({
          slotId,
          capabilityContract,
          required,
          label,
        })),
      }
      const prior = old[slug]
      const keep =
        prior?.verified &&
        Object.keys(record).every((k) => same(record[k], prior[k])) &&
        Date.now() - Date.parse(prior.checked) < 30 * 86400000
      results[slug] = {
        ...record,
        verified: !!keep,
        observation: keep ? prior.observation : 'unavailable',
        checked: keep ? prior.checked : null,
      }
      if (!keep) pending.push(slug)
    } catch {
      unconfirmed.push(slug)
    }
  }
}
await Promise.all(Array.from({ length: 4 }, observe))
const result = {
  catalog: listing.revision,
  checked: new Date().toISOString(),
  results,
  pending,
  unconfirmed,
}
fs.writeFileSync(dir + '/entry-review.json', JSON.stringify(result, null, 2) + '\n', { flag: 'wx' })
console.log(
  Object.keys(results).length,
  'public declarations.',
  pending.length,
  'task reviews due.',
  unconfirmed.length,
  'unconfirmed.',
)
if (unconfirmed.length) process.exitCode = 1
