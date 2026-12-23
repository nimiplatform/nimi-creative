// Responsive catalog derivatives. All masters remain intact.
import { select, apps, examples, people, worlds } from '../src/data.mjs'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import fs from 'node:fs/promises'
const exec = promisify(execFile)
const urls = new Map()
function add(file, width, quality) {
  if (!file) return
  const path = '/thumb/' + width + '-' + file.split('/').pop() + '.webp'
  urls.set(path, [file, width, quality])
}
for (const l of ['zh', 'en']) {
  select(l)
  for (const item of [...apps, ...people, ...examples, ...worlds]) {
    add(item.icon || item.art, 124, 85)
    add(item.art, item.worldId ? 400 : 680, 84)
    if (item.hero) add(item.hero, 1050, 89)
  }
}
await fs.mkdir('public/thumb', { recursive: true })
const queue = [...urls]
await Promise.all(
  Array.from({ length: 5 }, async () => {
    while (queue.length) {
      const [url, [master, w, q]] = queue.shift()
      const dest = 'public' + url
      const src = (master.startsWith('/demo/') ? 'engine/apps/web/public' : 'public') + master
      if ((await fs.stat(dest).catch(() => null))?.mtimeMs > (await fs.stat(src)).mtimeMs) continue
      await exec('cwebp', [
        '-quiet',
        '-sharp_yuv',
        '-resize',
        String(w),
        '0',
        '-q',
        String(q),
        src,
        '-o',
        dest,
      ])
    }
  }),
)
console.log(urls.size, 'responsive images')
