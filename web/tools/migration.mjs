// Legacy destinations and complete, public-only journeys. Requires a local preview.
import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { publicRoute } from './public-routing.mjs'
const host = process.env.BASE_URL || 'http://localhost:4414'
assert.match(host, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/)
fs.mkdirSync('output', { recursive: true })
const engines = { chromium, webkit, firefox }
const log = [],
  failed = []
const get = (p) => JSON.parse(fs.readFileSync(p))
const published = get('content/revision.json').slugs.map((s) => get('content/apps/' + s + '.json'))
const listedMacWeb = get('dist/zh/compare.json').apps.filter(
  (a) => a.platforms.includes('web') && a.platforms.includes('mac'),
).length
const legacy = get('docs/public-site-audit/evidence.json').cases
const expected = [
  'zh/',
  'zh/',
  'en/',
  'zh/',
  'zh/worlds/',
  'en/home/#everyday',
  'zh/apps/#browse',
  'zh/apps/',
  'zh/apps/',
  'zh/apps/',
  'en/apps/',
  'zh/apps/open-notebook/',
  'zh/home/?try=home&app=nimi.zhiyu',
  'en/home/?try=home&app=nimiplatform.vane',
  'zh/home/?try=home&app=nimi.polyagent',
  'zh/home/?try=home&app=ai.nimi.videolingo',
  'zh/platform/#lab',
  'en/platform/#permission',
  'zh/home/#companion',
  'zh/developers/#adapt',
  'en/developers/#readers',
  'zh/download/#windows',
  'en/download/',
  'en/terms/',
  'zh/privacy/',
  'zh/terms/',
  'en/privacy/',
  'zh/code-signing/#verification',
  'zh/code-signing/#verification',
  410,
  410,
  'zh/',
  'en/home/#companion',
  'zh/apps/',
]
assert.equal(legacy.length, expected.length)
const companion = [
  ['/#ownership-models', 'zh/home/#desktop'],
  ['/#ownership-continuity', 'zh/platform/#permission'],
  ['/home#realm-origin', 'zh/home/#companion'],
  ['/apps#create-your-own', 'zh/developers/#adapt'],
  ['/developers#scene-orbit', 'zh/developers/#relay'],
  ['/developers#surfaces', 'zh/developers/#tools'],
  ['/developers#proof', 'zh/developers/#proof'],
  ['/platform#topology', 'zh/platform/#continuity'],
  ['/platform#trust', 'zh/trust/'],
  ['/download#download-macos', 'zh/download/#mac'],
  ['/download#download-linux', 'zh/download/#check'],
  ['/platform.html?locale=en-US#mind-tab-projection', 'en/home/?try=home&app=nimi.avatar#desktop'],
  ['/play/', 'zh/home/?try=home'],
  ['/zh/examples/stage/', 'zh/apps/stage/'],
  ['/en/examples/open-pencil/', 'en/apps/open-pencil/'],
]
async function checkCards(p, expected) {
  const cards = p.locator('.app-card:visible')
  await cards.nth(Math.min(18, expected) - 1).waitFor()
  // Returning to a card may already have loaded several pages.
  for (let offset = await cards.count(); offset < expected; offset += 18) {
    await p.locator('[data-load-page]').click()
    await cards.nth(offset).waitFor()
  }
  assert.equal(await cards.count(), expected)
  assert.equal(await p.locator('[data-load-page]').isVisible(), false)
}
async function oldLinks(p) {
  const cases = legacy.map(({ original }, i) => [original, expected[i]]).concat(companion)
  for (const [from, to] of cases) {
    try {
      if (to === 410) {
        assert.equal((await p.request.get(host + from)).status(), 410)
        log.push({ from, status: 410 })
        continue
      }
      await p.goto(host + from, { waitUntil: 'domcontentloaded' })
      await p.waitForURL(
        (u) => (to.includes('?') ? u.pathname + u.search + u.hash : u.pathname + u.hash) === '/' + to,
        { waitUntil: 'domcontentloaded' },
      )
      await p.locator('main h1').first().waitFor()
      if (to.includes('#')) await p.locator(':target').first().waitFor({ state: 'attached' })
      if (from.endsWith('#hero-demo'))
        await p.frameLocator('.preview-dialog iframe.live').locator('.demo-home-frame').waitFor()
      if (from.endsWith('#ownership-models')) {
        await p.frameLocator('[data-home-stage] iframe.live').locator('.demo-home-frame').waitFor()
        assert.match(
          await p.locator('[data-home-stage] iframe.live').getAttribute('src'),
          /focus=text\.generate/,
        )
      }
      if (to.includes('app='))
        await p.frameLocator('[data-home-stage] iframe.live').locator('[data-demo-app-id]').waitFor()
      if (from.includes('from=')) await p.locator('[data-home-return]').waitFor()
      const count = from.includes('carrier=')
        ? listedMacWeb
        : from.includes('origin=')
          ? published.filter((a) => a.origin === 'open-source-adapted').length
          : from.includes('tag=')
            ? published.filter((a) => a.tag_ids.includes('notes')).length
            : from.includes('q=')
              ? 1
              : 0
      if (count) await checkCards(p, count)
      log.push({ from, to: p.url().slice(host.length), count: count || undefined })
    } catch (e) {
      failed.push([from, p.url(), e.message.slice(0, 270)])
      console.error(failed.at(-1))
    }
  }
  console.log('Legacy destinations', cases.length, 'failures', failed.length)
}
for (const path of [
  '/account',
  '/account/apps/open-notebook?lang=en',
  '/login',
  '/register',
  '/api/test',
  '/.well-known/nimi-apps',
]) {
  assert.equal(publicRoute(new URL(host + path), () => true).type, 'service')
}
for (const name of (process.env.ENGINES || 'chromium,webkit').split(',')) {
  const b = await engines[name].launch(
    process.env.EXE ? { executablePath: process.env.EXE } : {},
  )
  try {
    for (const mobile of name === 'firefox' ? [false] : [false, true]) {
      const env = name + '-' + (mobile ? 'phone' : 'desktop')
      const p = await b.newPage({
        viewport: mobile ? { width: 360, height: 812 } : { width: 1390, height: 900 },
        ...(mobile ? { isMobile: true, hasTouch: true } : {}),
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      })
      p.setDefaultTimeout(7500)
      const issues = []
      p.on('pageerror', (error) => issues.push(error.message))
      await p.route('**/*', (r) => {
        const url = r.request().url()
        if (/^https?:/.test(url) && new URL(url).origin !== host) {
          issues.push('remote ' + url)
          return r.abort()
        }
        return r.continue()
      })
      await p.addInitScript(() =>
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async (t) => (window.lastCopy = t) },
        }),
      )
      const at = (q) => p.locator(q).first()
      const click = (q) => at(q)[mobile ? 'tap' : 'click']()
      const attr = (q, k) => at(q).getAttribute(k)
      const go = (path) => p.goto(host + '/' + path, { waitUntil: 'load' })
      const current = () => new URL(p.url())
      const test = async (task, fn) => {
        try {
          await fn()
          assert.ok(
            await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
            'Page overflow',
          )
          assert.deepEqual(issues, [])
          log.push({ env, task })
          console.log('OK', env, task)
        } catch (e) {
          failed.push([env, task, p.url(), e.message.slice(0, 450)])
          console.error(failed.at(-1))
        }
        issues.length = 0
      }
      if (name === 'chromium' && !mobile) {
        await test('host contract', async () => {
          for (const [path, code] of [
            ['/account', 404],
            ['/login', 404],
            ['/register', 404],
            ['/en/no-such-page/', 404],
            ['/zh/apps/', 200],
            ['/window.html', 200],
          ]) {
            const res = await p.request.get(host + path)
            assert.equal(res.status(), code)
            if (code === 200) {
              const headers = res.headers()
              assert.equal(headers['x-frame-options'], path === '/window.html' ? 'SAMEORIGIN' : 'DENY')
              assert.ok(
                headers['content-security-policy'].includes(
                  path === '/window.html' ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
                ),
              )
            }
          }
          const sample = get('dist/zh/previews.json')
          assert.ok(sample.home)
          const file = host + '/demo/explore/heguan-voice.mp3'
          assert.equal((await p.request.get(file, { headers: { Range: 'bytes=2-6' } })).status(), 206)
          assert.equal(
            (await p.request.get(file, { headers: { Range: 'bytes=90000000-' } })).status(),
            416,
          )
        })
        await oldLinks(p)
      }
      await test('section search', async () => {
        for (const [lang, q, dest] of [
          ['zh', '双窗口', 'developers/#readers'],
          ['en', 'Vercel AI SDK', 'developers/#code'],
          ['zh', '撤回授权', 'platform/#permission'],
          ['zh', '极光', 'home/#everyday'],
        ]) {
          await go(lang + '/search/?q=' + encodeURIComponent(q))
          await click('.results a[href$="' + dest + '"]')
          await p.waitForURL((u) => u.pathname + u.hash === '/' + lang + '/' + dest)
        }
      })
      await test('catalog context and return', async () => {
        await go('apps?lang=zh&carrier=hosted-web&os=macos&sort=updated')
        const cards = p.locator('.app-card:visible')
        await checkCards(p, listedMacWeb)
        const dates = await cards.evaluateAll((a) => a.map((i) => Date.parse(i.dataset.updated)))
        assert.ok(dates.every(Number.isFinite))
        assert.deepEqual(
          dates,
          [...dates].sort((a, b) => b - a),
        )
        await click('#app-open-notebook a')
        await at('.product-header').waitFor()
        await p.waitForURL(
          (u) => u.pathname.endsWith('/open-notebook/') && !u.searchParams.has('catalog'),
        )
        assert.match(
          new URL(await attr('[data-language]', 'href')).searchParams.get('catalog'),
          /platform=web/,
        )
        await click('.product-header .back')
        await p.waitForURL(/#app-open-notebook$/, { waitUntil: 'load' })
        await at('#app-open-notebook').waitFor()
        await checkCards(p, listedMacWeb)
        const defaultCap = Math.min(18, published.length)
        await click('.catalog-find .catalog-clear')
        const filters = new URL(p.url()).searchParams
        assert.equal(filters.get('sort'), 'updated')
        assert.ok(!filters.has('platform') && !filters.has('os'))
        await p.waitForFunction(
          (n) => document.querySelectorAll('.app-card:not([hidden])').length === n,
          defaultCap,
        )
        if (published.length > defaultCap) await checkCards(p, published.length)
        await go('en/apps/?after=old&limit=4&tag=notes')
        await at('[data-page-change]').waitFor()
        await checkCards(p, published.filter((a) => a.tag_ids.includes('notes')).length)
      })
      await test('explicit return and private intent', async () => {
        for (const q of ['from=another', 'from=open-notebook&from=other', 'from=https://example.com']) {
          await go('en/apps/open-notebook/?' + q)
          assert.equal(await at('[data-home-return]').isVisible(), false)
        }
        await go('en/apps/open-notebook/?from=open-notebook')
        await at('[data-home-return]').waitFor()
        assert.equal(
          new URL(await attr('[data-home-return]', 'href'), p.url()).pathname,
          '/account/apps/open-notebook',
        )
        assert.equal(await p.locator('.product-header [data-i="link"]').count(), 0)
        assert.equal(current().search, '')
        await click('#install a[href="#permissions"]')
        await at('#permissions[open]').waitFor()
        // Reload this history entry. Playwright's Firefox reload can start a new navigation.
        await Promise.all([p.waitForEvent('load'), p.evaluate(() => location.reload())])
        await at('[data-home-return]').waitFor()
        await click('.change-lang')
        await p.waitForURL(/\/zh\/apps\/open-notebook\/#permissions$/)
        await at('[data-home-return]').waitFor()
        const shared = current().pathname.slice(1) + current().hash
        await go('zh/apps/voicestudio/?from=voicestudio')
        assert.equal(await p.locator('[data-home-return]').count(), 0)
        await go(shared)
        assert.equal(await at('[data-home-return]').isVisible(), false)
      })
      await test('Home preview contained via /home/', async () => {
        await go('zh/home/#desktop')
        const frame = p.frameLocator('[data-home-stage] iframe.live')
        await frame.locator('.demo-home-frame').waitFor()
        assert.equal(await p.locator('#desktop .home-surface-tabs').count(), 0)
        const appsBtn = mobile
          ? frame.locator('[data-mobile-nav-surface="apps"]')
          : frame.getByRole('button', { name: '应用', exact: true })
        await appsBtn.first()[mobile ? 'tap' : 'click']()
        await frame.locator('.demo-apps-workspace').waitFor()
        await p.waitForFunction(() => new URL(location.href).searchParams.get('surface') === 'apps')
        await click('#desktop [data-share]')
        assert.match(await p.evaluate(() => window.lastCopy), /\/zh\/home\/\?try=home&surface=apps/)
        assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
        assert.equal(current().pathname, '/zh/home/')
      })
      await test('two independent grants', async () => {
        await go('zh/platform/#permission')
        const read = () => attr('[data-badge]', 'data-state')
        await click('[data-deny]')
        assert.equal(await read(), 'no')
        await click('[data-grant]')
        assert.equal(await read(), 'yes')
        await click('[data-word]')
        assert.equal(await read(), 'yes')
        await click('[data-route=cloud]')
        assert.equal(await read(), 'revoked')
        assert.ok(await at('.translation').isVisible())
        assert.match(await at('.permit-board .outcome').textContent(), /费用/)
        await click('[data-word]')
        await click('[data-grant]')
        await click('[data-grant]')
        assert.equal(await attr('[data-word-status]', 'data-state'), 'yes')
        await click('[data-reset-flow]')
        assert.equal(await read(), 'waiting')
        assert.ok(!(await at('.translation').isVisible()))
      })
      await test('model choices and sample configuration', async () => {
        await go('en/capabilities/#text.embed')
        const key = '[data-option="text.embed"]'
        await click(key)
        await at('#model-drawer input').fill('Nomic')
        assert.ok((await p.locator('.model-lines [role=listitem]').count()) > 0)
        await click('[data-list=providers]')
        assert.equal(await at('#model-drawer input').inputValue(), '')
        await p.keyboard.press('Escape')
        await at('#model-drawer').waitFor({ state: 'hidden' })
        if (!mobile && name === 'chromium')
          assert.ok(await at(key).evaluate((b) => b === document.activeElement))
        await click(key)
        await click('[data-model-home]')
        const frame = p.frameLocator('[data-home-stage] iframe.live')
        await frame.locator('.demo-home-frame').waitFor()
        await frame.getByText(/Nomic Embed Text/).first().waitFor()
        assert.match(await frame.locator('body').innerText(), /Nomic Embed Text/)
      })
      const reader = p.locator('#readers')
      const readerAction = (label) =>
        reader.getByRole('button', { name: label, exact: true })[mobile ? 'tap' : 'click']()
      const webReader = reader.getByRole('article', { name: '网页版阅读器' })
      const desktop = reader.getByRole('article', { name: '桌面版阅读器' })
      const field = webReader.getByRole('textbox', { name: '我的批注' })
      const note = '我想知道邮差每天几点过海。'
      const saved = desktop.getByText(note, { exact: true })
      const emptyDesktop = desktop.getByText('这页还没有批注')
      const startAI = '用我的 AI 总结选段'
      const localResult = webReader.getByText('选段摘要 · 本地模型')
      const cloudResult = webReader.getByText('选段摘要 · 云端模型')
      const saveNote = '保存到主电脑'
      await test('personal AI first, no note required', async () => {
        await go('zh/developers/#readers')
        await desktop.getByText('网页未连接').waitFor()
        assert.match(await desktop.innerText(), /本地模型\s*已就绪/)
        assert.match(await desktop.innerText(), /云端模型\s*已配置/)
        assert.equal(await field.count(), 0)
        assert.equal(await webReader.locator('mark').innerText(), await p.locator('#code blockquote').innerText())
        await readerAction(startAI)
        await readerAction('模拟登录')
        await readerAction('授权连接')
        assert.equal(await localResult.count(), 0)
        await readerAction('总结选段')
        await localResult.waitFor()
        assert.match(await desktop.innerText(), /摘要已返回网页/)
        assert.ok(await emptyDesktop.isVisible())

        // Typing a draft must neither clear the summary nor send the draft with the next request.
        await readerAction('添加批注')
        await field.fill(note)
        assert.ok(await localResult.isVisible())
        await readerAction('云端模型')
        assert.equal(await localResult.count(), 0)
        assert.match(await desktop.innerText(), /云端模型\s*已选用/)
        assert.match(await webReader.innerText(), /可能计费/)
        assert.match(await desktop.innerText(), /批注不随请求发送/)
        await readerAction('总结选段')
        await cloudResult.waitFor()
        assert.equal(await field.inputValue(), note)
        assert.ok(await emptyDesktop.isVisible())
        assert.match(await webReader.innerText(), /两种模型都试过了/)
        assert.ok(await webReader.getByRole('link', { name: '查看这段代码' }).isVisible())
        await readerAction(saveNote)
        await saved.waitFor()
        assert.ok(await cloudResult.isVisible())
        await readerAction('编辑批注')
        await field.fill('改成另一条批注')
        await readerAction('取消')
        assert.ok(await cloudResult.isVisible())
        assert.ok(await saved.isVisible())
        await readerAction('重新演示')
        assert.equal(await field.count(), 0)
        assert.equal(await cloudResult.count(), 0)
        assert.ok(await emptyDesktop.isVisible())
      })
      await test('save a guest note without AI, then reuse the connection', async () => {
        await p.reload()
        await readerAction('添加批注')
        await field.fill(note)
        await readerAction(saveNote)
        await readerAction('模拟登录')
        assert.ok(await webReader.getByText('已登录').isVisible())
        assert.ok(await emptyDesktop.isVisible())
        await readerAction('暂不连接')
        assert.ok(await webReader.getByText(note).isVisible())
        assert.ok(await emptyDesktop.isVisible())
        await readerAction(saveNote)
        await readerAction('授权连接')
        assert.ok(await emptyDesktop.isVisible())
        await readerAction('确认保存到主电脑')
        await saved.waitFor()
        if (mobile) {
          const box = await saved.boundingBox()
          assert.ok(box && box.y >= 0 && box.y + box.height <= p.viewportSize().height)
        }
        assert.equal(await webReader.getByRole('button', { name: '本地模型' }).count(), 0)
        assert.doesNotMatch(await desktop.innerText(), /已选用|摘要已返回网页/)
        await readerAction(startAI)
        await readerAction('总结选段')
        await localResult.waitFor()
        await readerAction('断开连接')
        assert.ok(await saved.isVisible())
        assert.ok(await webReader.getByText('已保存到主电脑').isVisible())
        assert.equal(await reader.getByRole('button', { name: '云端模型' }).count(), 0)
        await readerAction('编辑批注')
        await field.fill('再查一次潮汐表。')
        await readerAction('完成编辑')
        await readerAction('更新主电脑上的批注')
        await readerAction('授权连接')
        assert.ok(await saved.isVisible())
        await readerAction('确认保存到主电脑')
        await desktop.getByText('再查一次潮汐表。').waitFor()
        assert.equal(await saved.count(), 0)
        assert.ok(await localResult.isVisible())
      })
      await test('guest draft survives AI consent and stays private', async () => {
        await p.reload()
        await readerAction('添加批注')
        await readerAction('填入示例批注')
        const draft = await field.inputValue()
        assert.ok(draft)
        await readerAction(startAI)
        await readerAction('模拟登录')
        await readerAction('暂不连接')
        assert.equal(await field.inputValue(), draft)
        await readerAction(startAI)
        await readerAction('授权连接')
        await readerAction('总结选段')
        await localResult.waitFor()
        assert.equal(await field.inputValue(), draft)
        assert.ok(await emptyDesktop.isVisible())
      })
      if (name === 'chromium' && !mobile)
        await test('cancel an in-flight summary', async () => {
          await p.emulateMedia({ reducedMotion: 'no-preference' })
          await go('en/developers/#readers')
          for (const label of ['Summarize with my AI', 'Simulate sign-in', 'Allow connection', 'Summarize passage']) {
            await readerAction(label)
          }
          await reader.getByRole('button', { name: 'Summarizing…' }).waitFor()
          await readerAction('Cloud model')
          await p.waitForTimeout(1300)
          assert.equal(await reader.getByText(/Passage summary/).count(), 0)
          assert.ok(await reader.getByText('Awaiting a request').isVisible())
          await readerAction('Summarize passage')
          await readerAction('Disconnect')
          await p.waitForTimeout(1300)
          assert.equal(await reader.getByText(/Passage summary/).count(), 0)
          await p.emulateMedia({ reducedMotion: 'reduce' })
        })
      await test('example code and relay', async () => {
        await go('en/developers/?snippet=vercel#code')
        await click('[data-clipboard=stream-example]')
        assert.match(await p.evaluate(() => window.lastCopy), /sdk-adapter-vercel-ai/)
        assert.match(await p.evaluate(() => window.lastCopy), /one sentence.*selectedPassage/)
        await click('[data-step=sdk]')
        await click('[data-clipboard=sample]')
        assert.doesNotMatch(await p.evaluate(() => window.lastCopy), /sdk-adapter-vercel-ai/)
        assert.match(await p.evaluate(() => window.lastCopy), /one sentence.*selectedPassage/)
        for (const step of [2, 3, 4, 1]) {
          await click('.relay [data-step="' + step + '"]')
          assert.equal(await attr('.relay-view:visible', 'data-step-panel'), String(step))
        }
      })
      await test('public weather and private choices', async () => {
        await go('zh/home/?habitat=polar-station#everyday')
        const report = () => at('.life-report').innerText()
        const before = await report()
        await click('[data-weather]')
        assert.notEqual(await report(), before)
        await click('.life-toggle')
        assert.match(await at('.life-status').innerText(), /便签/)
        await click('.life-clock button:last-child')
        await click('.life-toggle + .life-toggle')
        assert.match(await at('.life-status').innerText(), /免打扰[\s\S]*各自回屋/)
        const dest = new URL(await attr('[data-language]', 'href'))
        assert.equal(dest.searchParams.get('sky'), 'changed')
        assert.equal(dest.searchParams.size, 2)
        await p.goto(dest.href)
        await at('[data-weather][aria-pressed=true]').waitFor()
        assert.equal(await attr('.life-toggle', 'aria-checked'), 'false')
        await click('.life-picks button:first-child')
        assert.notEqual(current().searchParams.get('habitat'), 'polar-station')
      })
      await test('world address, keyboard and swipe', async () => {
        await go('zh/worlds/?frame=2')
        assert.match(await attr('.world-reel .feature a', 'href'), /carp-lanterns/)
        await click('[data-dir="1"] span')
        assert.equal(current().searchParams.get('world'), 'cloudvein-oceans')
        await at('.reel-strip').press('ArrowLeft')
        assert.equal(current().searchParams.has('frame'), false)
        assert.equal(current().searchParams.get('world'), 'carp-lanterns')
        assert.match(await attr('[data-language]', 'href'), /world=carp-lanterns/)
        const box = await at('.reel-strip').boundingBox()
        await p.mouse.move(box.x + box.width * 0.64, box.y + 120)
        await p.mouse.down()
        await p.mouse.move(box.x + box.width * 0.28, box.y + 124, { steps: 7 })
        await p.mouse.up()
        await p.waitForURL(url => url.searchParams.get('world') === 'cloudvein-oceans')
        assert.equal(current().searchParams.get('world'), 'cloudvein-oceans')
        await click('.world-reel .feature a')
        await p.waitForURL(/worlds\/cloudvein-oceans\//)
        await click('.world-title .back')
        await p.waitForURL(/world=cloudvein-oceans#worlds/)
        await click('.reel-cast a')
        await p.waitForURL(/characters\//)
      })
      await p.close()
    }
  } finally {
    await b.close()
  }
}
fs.writeFileSync(
  'output/migration-' + (process.env.ENGINES || 'chromium,webkit') + '.json',
  JSON.stringify({ log, failed }, null, 2),
)
assert.equal(failed.length, 0)
