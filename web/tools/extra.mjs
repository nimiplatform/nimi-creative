import fs from 'node:fs/promises'
import { chromium } from 'playwright'
const src = 'http://localhost:3000'
const b = await chromium.launch()
try {
  const files = {}
  const local = (u) => {
    if (!u.startsWith('/story/') && !u.startsWith('/demo/')) throw Error(u)
    return (files[u] ??= '/extras/' + u.split('/').slice(-2).join('-'))
  }
  await fs.mkdir('public/extras', { recursive: true })
  for (const l of ['zh', 'en']) {
    const p = await b.newPage({ viewport: { width: 1340, height: 864 }, reducedMotion: 'reduce' })
    await p.route('**/*', (r) => (r.request().resourceType() === 'media' ? r.abort() : r.continue()))
    p.setDefaultTimeout(4500)
    await p.goto(src + '/?lang=' + l)
    await p.getByRole('button', { name: /55/ }).first().click()
    const first = p.locator('[role=dialog]').first()
    const items = JSON.parse(await fs.readFile('content/' + l + '/examples.json'))
    for (const e of items) {
      local(e.art)
      if (!e.shots?.length) {
        const btn = first.locator('[data-view-key="catalog:' + e.id + '"]')
        await btn.waitFor({ state: 'attached' })
        await btn.evaluate((el) => el.click())
        const d = p.locator('[role=dialog]').nth(1)
        await d.waitFor()
        await p.waitForTimeout(600)
        await d.screenshot({ path: 'public/extras/' + l + '-' + e.id + '.jpg', quality: 87 })
        console.log(e.id, (await d.innerText()).slice(0, 120).replaceAll('\n', ' '))
        await d
          .locator('.demo-window-explicit-close')
          .first()
          .evaluate((el) => el.click())
        await d.waitFor({ state: 'detached' })
      } else e.shots.forEach((i) => local(i.image))
    }
    for (const c of JSON.parse(await fs.readFile('content/' + l + '/portraits.json')).filter(
      (c) => c.name,
    ))
      local(c.image)
  }
  const queue = Object.entries(files)
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const [url, name] = queue.shift()
        const res = await fetch(src + url)
        if (!res.ok || !res.headers.get('Content-Type').startsWith('image/')) throw Error(url)
        await fs.writeFile('public' + name, Buffer.from(await res.arrayBuffer()))
      }
    }),
  )
  await fs.writeFile('content/extras.json', JSON.stringify(files, null, 2))
} finally {
  await b.close()
}
