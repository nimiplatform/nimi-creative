import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
const exec = promisify(execFile)
const json = async (f) => JSON.parse(await fs.readFile('content/' + f + '.json'))
const records = {},
  src = {}
const asset = (url, key) => {
  if (
    !url ||
    (!/^https:\/\/media\.nimi\.ai\//.test(url) && !/^http:\/\/localhost:3000\/demo\//.test(url))
  )
    throw Error(url)
  if (!src[url]) src[url] = '/media/' + key + '.' + url.split('.').pop()
  return src[url]
}
for (const slug of (await json('revision')).slugs) {
  const a = await json('apps/' + slug)
  const m = a.storefront.media
  const store = (field, item) =>
    Object.fromEntries(
      ['zh', 'en'].map((l) => [
        l,
        asset((item.locales?.[l] || item.default).url, slug + '-' + field + '-' + l),
      ]),
    )
  records[slug] = {
    icon: store('icon', m.icon),
    cover: store('cover', m.capsule_wide),
    hero: store('hero', m.hero_banner),
    screens: m.showcase.map((s, i) => store('screen' + i, s)),
  }
}
const worlds = await json('zh/worlds')
for (const w of worlds) {
  for (const it of [w, ...w.people]) {
    asset('http://localhost:3000' + it.image, it.image.split('/').pop().split('.')[0])
    if (it.voice) asset(it.voice, it.voice.split('/').pop().split('.')[0])
  }
}
await fs.mkdir('public/media', { recursive: true })
const items = Object.entries(src)
console.log(items.length, 'files')
let failed = []
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (items.length) {
      const [url, path] = items.shift()
      const file = 'public' + path
      if ((await fs.stat(file).catch(() => null))?.size > 200) continue
      try {
        await exec('curl', [
          '--fail',
          '-sS',
          '--retry',
          '2',
          '--max-time',
          '40',
          url,
          '-o',
          file + '.tmp',
        ])
        await fs.rename(file + '.tmp', file)
      } catch (e) {
        failed.push(url)
        console.log('FAIL', url)
      }
    }
  }),
)
await fs.writeFile('content/media.json', JSON.stringify({ records, src }, null, 2))
if (failed.length) throw Error('Missing assets: ' + failed.length)
