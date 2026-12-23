// Preflight for a NEW listing already reviewed in a complete public batch.
// Does not rewrite an existing media record or assign addresses.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const [dir, slug] = process.argv.slice(2)
assert.match(slug, /^[a-z0-9-]+$/)
const read = (p) => JSON.parse(fs.readFileSync(p + '.json'))
const app = read(dir + '/apps/' + slug)
assert.ok(!app.blocked && app.slug === slug && read(dir + '/review').added.includes(slug))
const media = read('content/media')
assert.ok(!media.records[slug])
const data = app.storefront.media
const queue = new Map()
function fields(item, name) {
  return Object.fromEntries(
    ['zh', 'en'].map((lang) => {
      const address = (item.locales?.[lang] || item.default).url
      const match = address.match(
        /^https:\/\/media\.nimi\.ai\/([a-zA-Z0-9.-]+)\/([a-f0-9]{64})\.(png|webp|jpg|jpeg)$/,
      )
      assert.ok(match && match[1] === app.app_id, 'Verify public source')
      if (!media.src[address]) {
        const relative = '/media/' + slug + '-' + name + '-' + lang + '.' + match[3]
        assert.ok(!fs.existsSync('public' + relative))
        media.src[address] = relative
        queue.set(address, { relative, hash: match[2] })
      }
      return [lang, media.src[address]]
    }),
  )
}
media.records[slug] = {
  icon: fields(data.icon, 'icon'),
  cover: fields(data.capsule_wide, 'cover'),
  hero: fields(data.hero_banner, 'hero'),
  screens: data.showcase.map((item, i) => fields(item, 'screen' + i)),
}
await Promise.all(
  [...queue].map(async ([address, job]) => {
    let error
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(address, {
          redirect: 'error',
          credentials: 'omit',
          signal: AbortSignal.timeout(23000),
        })
        assert.ok(response.ok && response.headers.get('content-type').startsWith('image/'))
        const bytes = Buffer.from(await response.arrayBuffer())
        assert.ok(bytes.length > 0 && bytes.length < 25 * 1024 * 1024)
        assert.equal(
          createHash('sha256').update(bytes).digest('hex'),
          job.hash,
          'Public media digest changed',
        )
        job.bytes = bytes
        return
      } catch (e) {
        error = e
      }
    }
    throw error
  }),
)
if (process.argv.includes('--apply')) {
  for (const { relative, bytes } of queue.values())
    fs.writeFileSync('public' + relative, bytes, { flag: 'wx' })
  fs.writeFileSync('content/media.json', JSON.stringify(media, null, 2) + '\n')
}
console.log(slug, queue.size, 'verified assets')
