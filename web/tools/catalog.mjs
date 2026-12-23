// Read only the published feed. A failed or changed snapshot never mutates the reviewed site.
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import fs from 'node:fs/promises'
const source = 'https://nimi.ai/.well-known/nimi-apps'
async function request(key = '') {
  let last
  for (let i = 0; i < 3; i++) {
    try {
      return await once(key)
    } catch (e) {
      last = e
      if (e.name === 'AssertionError') throw e
    }
  }
  throw last
}
async function once(key) {
  const response = await fetch(source + key, {
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(25000),
  })
  assert.ok(response.ok, key + ' ' + response.status)
  return response.json()
}
async function pages() {
  const rows = []
  let first
  const seen = new Set()
  let after = ''
  do {
    assert.ok(!seen.has(after) && seen.size < 100, 'Cursor repeated')
    seen.add(after)
    const page = await request(after ? '?after=' + encodeURIComponent(after) : '')
    first ??= page
    assert.equal(page.schema_version, 2)
    assert.equal(page.revision, first.revision)
    rows.push(...page.products)
    after = page.next
  } while (after)
  return { ...first, products: rows, next: null }
}
const [catalog, home, previous] = await Promise.all([
  pages(),
  request('/home'),
  fs.readFile('content/revision.json', 'utf8').then(JSON.parse),
])
assert.equal(home.revision, catalog.revision)
assert.match(catalog.revision, /^[a-f0-9]{64}$/)
const visible = catalog.products.filter((p) => !p.blocked)
const slugs = visible.map((p) => p.slug)
assert.ok(slugs.length && new Set(slugs).size === slugs.length)
for (const slug of slugs) assert.match(slug, /^[a-z0-9-]+$/)
const pending = visible.slice()
const records = new Map()
const changed = []
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (pending.length) {
      const index = pending.shift()
      const { slug } = index
      const [item, old] = await Promise.all([
        request('/' + slug),
        fs
          .readFile('content/apps/' + slug + '.json', 'utf8')
          .then(JSON.parse)
          .catch((e) => {
            if (e.code !== 'ENOENT') throw e
          }),
      ])
      assert.equal(item.slug, slug)
      assert.ok(!item.blocked && ['published', 'storefront_only'].includes(item.detail_status), slug)
      for (const [key, value] of Object.entries(index)) {
        const detail = structuredClone(item[key])
        if (key === 'web' && detail && !value?.safety_profile) delete detail.safety_profile
        assert.deepEqual(detail, value, slug + ' · ' + key)
      }
      records.set(slug, item)
      if (old && !isDeepStrictEqual(item, old)) changed.push(slug)
    }
  }),
)
const [end, lastHome] = await Promise.all([pages(), request('/home')])
assert.deepEqual(end, catalog, 'The feed changed during capture. Retry.')
assert.equal(lastHome.revision, catalog.revision)
assert.deepEqual(lastHome.taxonomy, home.taxonomy)
await fs.mkdir('output', { recursive: true })
const out = await fs.mkdtemp('output/catalog-')
await fs.mkdir(out + '/apps')
const write = (name, data) =>
  fs.writeFile(out + '/' + name + '.json', JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
const report = {
  revision: catalog.revision,
  count: slugs.length,
  added: slugs.filter((s) => !previous.slugs.includes(s)),
  removed: previous.slugs.filter((s) => !slugs.includes(s)),
  changed: changed.sort(),
}
await Promise.all([
  write('index', catalog),
  write('taxonomy', { revision: catalog.revision, tags: home.taxonomy.tags }),
  write('revision', {
    revision: catalog.revision,
    slugs,
    date: new Date().toISOString().slice(0, 10),
    source,
  }),
  ...slugs.map((s) => write('apps/' + s, records.get(s))),
])
await write('review', report)
console.log(out, report)
