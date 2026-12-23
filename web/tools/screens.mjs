import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const { previews, capabilities } = JSON.parse(await fs.readFile('engine/preview-map.json'))
const base = process.env.BASE_URL || 'http://localhost:4414'
const run = await chromium.launch()
const queue = ['zh', 'en'].flatMap((lang) =>
  [
    'view=home',
    ...Object.keys(previews).map((id) => 'app=' + id),
    ...Object.keys(capabilities).map((id) => 'cap=' + id),
  ].map((entry) => ({ lang, entry })),
)
const folder = 'output/participate'
await fs.mkdir(folder, { recursive: true })
const result = {}
try {
  const context = await run.newContext({ reducedMotion: 'reduce' })
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const p = await context.newPage()
      let errors = []
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)))
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push([r.status(), r.url().split('/').pop()])
      })
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 100))
      })
      while (queue.length) {
        const { lang, entry } = queue.shift()
        const key = lang + '-' + entry
        errors = []
        const info = (result[key] = { errors })
        try {
          const w = lang === 'en' ? 390 : 1200
          await p.setViewportSize({ width: w, height: w < 500 ? 712 : 720 })
          await p.goto(base + '/window.html?lang=' + lang + '&' + entry)
          await p.waitForFunction(
            () =>
              document.querySelector('#root')?.innerText.length > 16 &&
              !document.querySelector('.tour-load-state'),
            null,
            { timeout: 6500 },
          )
          await p.waitForTimeout(250)
          const data = await p.evaluate(() => ({
            text: document.body.innerText.slice(0, 660),
            actions: [...document.querySelectorAll('button:not([disabled]),[role=tab]')]
              .filter((e) => e.offsetWidth)
              .map((e) => e.ariaLabel || e.innerText.slice(0, 32))
              .filter(Boolean)
              .slice(0, 18),
            wide: document.documentElement.scrollWidth - innerWidth,
            height: document.body.scrollHeight,
          }))
          Object.assign(info, data)
          await p.screenshot({ path: folder + '/' + key + '.jpg', quality: 78 })
          if (data.wide > 1 || errors.length) console.log(key, errors.slice(0, 2), data.wide)
        } catch (e) {
          errors.push(e.message.slice(0, 120))
          console.log(key, e.message.slice(0, 100))
        }
      }
    }),
  )
} finally {
  await fs.writeFile(folder + '/screens.json', JSON.stringify(result, null, 2))
  await run.close()
}
if (Object.values(result).some((r) => r.errors.length || r.wide > 1))
  throw Error('Review demo frames in output/participate/screens.json')
