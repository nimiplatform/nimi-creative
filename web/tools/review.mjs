import { chromium, webkit, firefox } from 'playwright'
import fs from 'node:fs'
const base = process.env.BASE_URL || 'http://localhost:4414'
const browser = await chromium.launch()
const dir = 'output/playwright'
const issues = []
const routes = [
  'zh/',
  'zh/#reuse',
  'zh/home/?first=voicestudio&next=meetily#reuse',
  'en/apps/?platform=guest#browse',
  'zh/apps/actual/',
  'en/apps/drawnix/',
  'zh/works/paper-plane/',
  'en/works/paper-plane/',
  'zh/trust/#change-shutdown',
  'en/apps/open-pencil/',
  'zh/#tomorrow',
  'en/',
  'zh/apps/',
  'en/apps/open-notebook/',
  'zh/apps/realm-world-studio/',
  'en/characters/wen-xi/',
  'zh/characters/',
  'en/worlds/',
  'zh/worlds/whalebone-post/',
  'zh/create/',
  'en/platform/',
  'zh/developers/',
  'en/philosophy/',
  'zh/vision/',
  'zh/trust/',
  'en/download/',
  'zh/help/',
  'zh/code-signing/',
  'zh/about/',
  'en/home/',
  'zh/discover/',
  'en/compare/?ids=note-gen,open-notebook',
  'zh/search/?q=模型',
  'en/examples/zhiyu/',
  'zh/examples/',
  'zh/works/bookshop/',
  'zh/capabilities/',
  'en/play/',
  'zh/play/',
  'en/collections/fieldnotes/?west=30#field',
  'en/tasks/character/',
  'zh/tasks/paper/',
  'zh/compare/?task=character&device=mac&ids=realm-persona-studio,realm-world-studio',
  'zh/platform/#lab',
  'en/#in-browser',
  'zh/apps/note-gen/',
  'zh/platform/#switch',
  'en/download/?app=open-notebook#next',
  'zh/download/#upgrade',
  'en/apps/?platform=guest#browse',
  'zh/platform/#permission',
  'en/developers/#readers',
  'zh/developers/?snippet=vercel#code',
  'zh/developers/#relay',
  'zh/home/?habitat=polar-station&sky=changed#everyday',
  'en/apps/?tag=notes&origin=adapted',
  'zh/worlds/?world=whalebone-post#worlds',
  'zh/capabilities/#text.generate',
  'en/create/?tab=story&from=works/bookshop#draft',
]
fs.mkdirSync(dir, { recursive: true })
const work = routes.map((path, i) => [path, i])
const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
try {
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: 'reduce',
      })
      p.setDefaultTimeout(12000)
      while (work.length) {
        const [path, n] = work.shift()
        await p.goto(base + '/' + path)
        await p.evaluate(() => document.fonts.ready)
        await p.waitForTimeout(300)
        if (path === 'zh/capabilities/#text.generate')
          await p.locator('[data-option="text.generate"]').first().click()
        await p.screenshot({ path: dir + '/m' + n + '.jpg', quality: 88 })
        if (!process.env.FAST) {
          await p.addScriptTag({ content: axe })
          const result = await p.evaluate(async () => {
            const r = await window.axe.run(document, {
              runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
            })
            return r.violations.map((v) => [
              v.id,
              v.nodes.length,
              v.nodes[0].target,
              v.nodes[0].failureSummary?.slice(0, 170),
            ])
          })
          if (result.length) issues.push([path, result])
        }
        console.log(n, path, issues.length)
      }
    }),
  )
} finally {
  fs.writeFileSync('output/axe.json', JSON.stringify(issues, null, 2))
  await browser.close()
}
if (issues.length) throw Error('Review violations in output/axe.json')
