import { chromium } from 'playwright'
import fs from 'node:fs/promises'
const base = process.env.BASE_URL || 'http://localhost:4414'
const dir = 'proofs'
await fs.mkdir(dir, { recursive: true })
const b = await chromium.launch()
const scenes = [
  ['zh/', 'coast'],
  ['zh/home/?habitat=polar-station&sky=changed#everyday', 'island'],
  ['zh/developers/#readers', 'readers'],
  ['en/developers/#relay', 'relay'],
  ['zh/platform/#permission', 'consent'],
  ['zh/capabilities/#text.embed', 'options'],
  ['en/worlds/?world=whalebone-post#worlds', 'reel'],
  ['en/', 'coast-en'],
  ['zh/discover/', 'discover'],
  ['zh/play/', 'play'],
  ['en/worlds/deepblue-observatories/', 'observatory'],
  ['zh/apps/open-notebook/#install', 'acquire'],
  ['en/apps/realm-world-studio/#permissions', 'requirements'],
  ['zh/help/#web-failure', 'connection-help'],
  ['zh/download/?app=voicestudio', 'incompatible'],
  ['en/home/', 'home-guide'],
  ['zh/search/?q=模型费用', 'find-help'],
  ['zh/collections/fieldnotes/?west=30#field', 'observation'],
  ['zh/collections/fieldnotes/?west=30#field', 'egrets'],
  ['zh/?try=home', 'home-sample'],
  ['zh/home/?try=home&surface=apps', 'home-apps'],
  ['en/characters/wen-xi/?try=meet%3Awen-xi', 'meet'],
  ['zh/platform/#lab', 'lab'],
  ['en/platform/?sample=text.generate#lab', 'lab-en'],
  ['zh/tasks/character/', 'task'],
  [
    'zh/compare/?task=character&device=mac&ids=realm-persona-studio,realm-world-studio,io-github-nimiplatform-ai-pose-gallery-zh',
    'fit',
  ],
  ['zh/create/?tab=story&from=works/bookshop#draft', 'draft'],
  ['en/developers/?tab=task3#adapt', 'guest-brief'],
  ['zh/apps/', 'catalog'],
  ['zh/apps/open-notebook/', 'notebook'],
  ['en/apps/realm-world-studio/', 'studio'],
  ['zh/worlds/', 'atlas'],
  ['zh/characters/wen-xi/', 'wen-xi'],
  ['en/worlds/whalebone-post/', 'post'],
  ['en/characters/', 'characters'],
  ['zh/compare/?ids=note-gen,open-notebook,meetily', 'compare'],
  ['zh/create/', 'create'],
  ['zh/platform/', 'platform'],
  ['en/developers/', 'developers'],
  ['zh/download/', 'download'],
  ['en/vision/', 'vision'],
  ['zh/philosophy/#p5', 'philosophy'],
  ['zh/about/', 'about'],
  ['zh/works/bookshop/', 'story'],
]
try {
  await Promise.all(
    [true, false].map(async (mobile) => {
      const page = await b.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        deviceScaleFactor: mobile ? 2 : 1,
        isMobile: mobile,
        hasTouch: mobile,
        reducedMotion: 'reduce',
      })
      const shot = async (key, fullPage = false) =>
        page.screenshot({
          path: dir + '/' + key + (mobile ? '-phone' : '') + '.jpg',
          quality: 88,
          fullPage,
          scale: fullPage ? 'css' : 'device',
        })
      for (const [route, name] of scenes) {
        if (
          mobile &&
          ![
            'island',
            'readers',
            'relay',
            'consent',
            'options',
            'reel',
            'play',
            'observatory',
            'connection-help',
            'incompatible',
            'acquire',
            'observation',
            'egrets',
            'home-apps',
            'meet',
            'lab',
            'task',
            'fit',
            'draft',
            'catalog',
            'coast',
            'coast-en',
            'atlas',
            'wen-xi',
            'notebook',
            'create',
            'vision',
            'download',
          ].includes(name)
        )
          continue
        await page.goto(base + '/' + route)
        await page.evaluate(() => document.fonts.ready)
        await page.evaluate(() =>
          Promise.all(
            [...document.images]
              .filter(
                (i) => i.getBoundingClientRect().top <= innerHeight && i.getBoundingClientRect().width,
              )
              .map((i) => i.decode()),
          ),
        )
        if (name === 'island') await page.locator('[data-weather]').waitFor()
        if (name === 'readers') await page.locator('#readers .rw-ai button').first().waitFor()
        if (name === 'options') await page.locator('[data-option="text.embed"]').first().click()
        if (name === 'consent') {
          await page.locator('[data-grant]').click()
          await page.locator('#permission').evaluate((el) => el.scrollIntoView())
        }
        if (name === 'incompatible') {
          await page.selectOption('[name=device]', 'mac')
          await page.selectOption('[name=version]', 'yes')
          await page.locator('#return-app').evaluate((e) => e.scrollIntoView())
        }
        if (name === 'observation') {
          await page.locator('[data-record]').click()
          const frame = page.frameLocator('.preview-dialog iframe')
          await frame.locator('.nb-notes input').waitFor()
          await page.waitForFunction(() =>
            document
              .querySelector('dialog iframe')
              ?.contentDocument.querySelector('.nb-notes textarea')
              ?.value.includes('西岸 6'),
          )
          if (!mobile) await frame.locator('.nb-chat form button').click()
        }
        if (name === 'philosophy') await page.locator('#p5').evaluate((e) => e.scrollIntoView())
        if (['home-apps', 'home-sample', 'meet'].includes(name)) {
          const frame = page.frameLocator(
            name === 'home-apps' ? '[data-home-stage] iframe.live' : '.preview-dialog iframe',
          )
          await frame
            .locator(name === 'meet' ? '.demo-zhiyu-discovery h2' : '.demo-home-frame')
            .first()
            .waitFor()
          await frame.locator('.tour-load-state').waitFor({ state: 'detached' })
          if (name === 'home-apps')
            await frame.locator('[data-view-key="catalog:nimi.zhiyu"]').first().waitFor()
          await page.waitForTimeout(550)
        }
        if (name.startsWith('lab')) {
          const lab = page.frameLocator('.lab-frame iframe')
          await lab.locator('[data-sample]').waitFor()
          await page.locator('#lab').evaluate((e) => e.scrollIntoView())
          if (name === 'lab') await lab.getByText('玳瑁眼镜', { exact: true }).click()
          await page.waitForTimeout(550)
        }
        if (name === 'fit') {
          await page.locator('[data-verdict] .trial').first().waitFor()
          await page.locator('.slot-options [value="text.generate"]').check()
          await page.locator('.task-picker').evaluate((e) => e.scrollIntoView())
        }
        if (name === 'draft') {
          const story = page.locator('[data-pane=story]')
          await story.locator('input').fill('雨停以前')
          await story
            .locator('textarea')
            .first()
            .fill('木桌上只剩一把伞。最后一位客人没有拿走它，反而给伞柄系上了一根细细的金线。')
          await story.locator('textarea').last().fill('沿着它走到街角，灯塔第一次把光照向了陆地。')
          await page.locator('[data-theme="3"]').click()
          if (!mobile) {
            const [image] = await Promise.all([
              page.waitForEvent('download'),
              page.locator('[data-export-card]').click(),
            ])
            await image.saveAs(dir + '/idea.png')
            const [draft] = await Promise.all([
              page.waitForEvent('download'),
              story.locator('[type=submit]').click(),
            ])
            await draft.saveAs(dir + '/idea.md')
          }
          await page.locator(mobile ? '.draft' : '#draft').evaluate((e) => e.scrollIntoView())
        }
        await page.mouse.move(0, 0)
        await page.waitForTimeout(240)
        await shot(name)
        if (name === 'coast') {
          await page.locator('.shift').click()
          await page.mouse.move(0, 0)
          await shot('night')
          await page.locator('.shift').click()
          await page.evaluate(() =>
            Promise.all(
              [...document.images]
                .filter((i) => i.getBoundingClientRect().width)
                .map((i) => {
                  i.loading = 'eager'
                  return i.decode()
                }),
            ),
          )
          await shot('full', true)
        }
      }
      await page.close()
    }),
  )
} finally {
  await b.close()
}
