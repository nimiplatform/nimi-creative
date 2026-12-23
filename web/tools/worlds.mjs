import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const browser = await chromium.launch()
try {
  await Promise.all(
    ['zh', 'en'].map(async (l) => {
      const p = await browser.newPage({
        reducedMotion: 'reduce',
        viewport: { width: 1330, height: 930 },
      })
      p.setDefaultTimeout(4500)
      let voice = ''
      await p.route('**/*', (r) => {
        if (r.request().resourceType() === 'media' || r.request().url().endsWith('.mp3')) {
          voice = r.request().url()
          return r.abort()
        }
        return r.continue()
      })
      await p.goto('http://localhost:3000/home?lang=' + l)
      const reel = p.locator('#story-world-reel')
      await reel.waitFor()
      const all = []
      for (let i = 0; i < 36; i++) {
        const hero = await reel.locator('.is-front img').getAttribute('src')
        const buttons = p.locator('.story-world-preview-people button')
        const voices = {}
        if (l === 'zh') {
          for (let b = 0; b < (await buttons.count()); b++) {
            const btn = buttons.nth(b)
            voice = ''
            await btn.evaluate((el) => el.click())
            for (let t = 0; t < 12 && !voice; t++) await p.waitForTimeout(40)
            voices[await btn.locator('strong').innerText()] = voice
          }
        }
        await p
          .getByText(l === 'zh' ? '走进这个世界' : 'Enter this world', { exact: true })
          .first()
          .evaluate((el) => el.click())
        const d = p.locator('[role=dialog]')
        await d.locator('h1').waitFor({ state: 'attached' })
        const info = await d.evaluate((el) => {
          const ps = [...el.querySelectorAll('p')].map((x) => x.innerText)
          return {
            name: el.querySelector('h1').innerText,
            tag: ps[0],
            intro: ps[1],
            story: ps[3],
            image: el.querySelector('img[src*="/explore/"]').getAttribute('src'),
            people: [...el.querySelectorAll('button:has(h3)')].map((btn) => ({
              name: btn.querySelector('h3').innerText,
              tag: btn.querySelector('small')?.innerText,
              story: btn.querySelector('p').innerText,
              image: btn.querySelector('img').getAttribute('src'),
            })),
          }
        })
        if (hero !== info.image || all.some((w) => w.image === info.image))
          throw Error(l + ' mismatch ' + i + hero + info.image)
        if (l === 'zh') for (const c of info.people) c.voice = voices[c.name]
        all.push(info)
        console.log(l, i, info.name, info.people.length, Object.keys(voices).length)
        await d.locator('.demo-window-explicit-close').evaluate((el) => el.click())
        await d.waitFor({ state: 'detached' })
        await reel.locator('.story-app-showcase-arrow--next').evaluate((el) => el.click())
        await p.waitForFunction(
          (a) => document.querySelector('#story-world-reel .is-front img')?.getAttribute('src') !== a,
          hero,
        )
        await p.waitForTimeout(145)
      }
      await fs.writeFile('content/' + l + '/worlds.json', JSON.stringify(all, null, 2) + '\n')
    }),
  )
} finally {
  await browser.close()
}
