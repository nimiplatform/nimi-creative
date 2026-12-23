// Public entry points and negative cases. Use only the local candidate.
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const origin = process.env.BASE_URL || 'http://localhost:4414'
const b = await chromium.launch(),
  checks = []
const test = async (name, fn) => {
  const p = await b.newPage({
    viewport: { width: 360, height: 812 },
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  const errors = []
  try {
    p.setDefaultTimeout(6000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (r) => {
      if (/^https?:/.test(r.request().url()) && new URL(r.request().url()).origin !== origin) {
        errors.push('external')
        return r.abort()
      }
      return r.continue()
    })
    await fn(p, (path) => p.goto(origin + '/' + path))
    assert.deepEqual(errors, [])
    checks.push(name)
    console.log('OK', name)
  } catch (e) {
    console.error('FAIL', name, p.url(), e.message.slice(0, 280))
    throw e
  } finally {
    await p.close()
  }
}
try {
  await test('legacy-urls', async (p, go) => {
    for (const [before, after] of [
      ['apps/note-gen?lang=en', 'en/apps/note-gen/'],
      ['?lang=zh', 'zh/'],
      ['platform?lang=zh', 'zh/platform/'],
      ['zh/help?lang=en', 'en/help/'],
      ['en/download?app=voicestudio', 'en/download/?app=voicestudio'],
    ]) {
      await go(before)
      assert.equal(p.url(), origin + '/' + after)
    }
    assert.equal((await go('en/apps/not-a-published-edition/')).status(), 404)
    await go('zh/capabilities/?sample=image.upscale#lab')
    await p.waitForURL(/platform\/\?sample=image.upscale#lab/)
    await p.frameLocator('.lab-frame iframe').locator('[data-sample="image.upscale"]').waitFor()
  })
  await test('support-and-task-queries', async (p, go) => {
    for (const [q, path] of [
      ['登录', 'home/'],
      ['怎么做角色', 'tasks/character/'],
      ['怎么找回草稿', 'help/#local-notes'],
      ['model fees', 'help/#model-cost'],
      ['连接不上', 'help/#connection'],
      ['video captions', 'tasks/captions/'],
    ]) {
      await go('zh/search/?q=' + encodeURIComponent(q))
      const first = p.locator('.results a').first()
      assert.equal(await first.getAttribute('href'), '/zh/' + path)
      await first.tap()
      await p.waitForURL(origin + '/zh/' + path)
      if (path.includes('#')) assert.ok(await p.locator('details:target').evaluate((d) => d.open))
    }
  })
  await test('installer-for-one-app', async (p, go) => {
    await go('en/download/?app=voicestudio')
    await p.locator('#return-app a[href="#next"]').waitFor()
    assert.equal(await p.locator('#mac [data-installer]:visible').count(), 0)
    await p.selectOption('[name=device]', 'mac')
    await p.selectOption('[name=version]', 'yes')
    assert.equal(await p.locator('[data-installer]:visible').count(), 0)
    await p.selectOption('[name=device]', 'windows')
    await p.selectOption('[name=version]', 'yes')
    assert.equal(await p.locator('#windows [data-installer]:visible').count(), 1)
    await p.locator('#windows summary').tap()
    assert.match(await p.locator('#digest-windows').innerText(), /^[a-f0-9]{64}$/)
    await p.locator('[name=offline]').check()
    assert.equal(await p.locator('[data-installer]:visible').count(), 0)
    await go('en/download/?app=deeptutor')
    assert.match(await p.locator('#return-app').innerText(), /Web edition only/)
    await go('zh/download/?app=unknown')
    assert.match(await p.locator('#return-app').innerText(), /没有找到/)
  })
  await test('expired-update-manifest', async (p, go) => {
    await p.addInitScript(() => (Date.now = () => Date.parse('2099-01-01T00:00:00Z')))
    await go('zh/download/')
    assert.equal(await p.locator('[data-installer]:visible').count(), 0)
    assert.ok((await p.locator('#expired a').getAttribute('href')).endsWith('/releases'))
  })
  await test('search-index-retry', async (p, go) => {
    await p.route('**/search.json', (r) => r.abort(), { times: 1 })
    await go('en/search/?q=NOTEGEN')
    await p.getByText('Retry', { exact: true }).tap()
    assert.equal(await p.locator('.results a').first().getAttribute('href'), '/en/apps/note-gen/')
  })
  await test('compare-retry-and-retired-id', async (p, go) => {
    await p.route('**/compare.json', (r) => r.abort(), { times: 1 })
    await go('en/compare/?ids=retired,note-gen')
    await p.getByText('Retry', { exact: true }).tap()
    await p.locator('[data-compare=note-gen]').waitFor()
    await p.getByText(/Some selections are missing/).waitFor()
  })
  await test('editions-and-section-links', async (p, go) => {
    await go('en/apps/moneyprinterturbo/#source')
    await p.locator('#source[open]').waitFor()
    const table = await p.locator('#install').innerText()
    assert.match(table, /0.1.4/)
    assert.match(table, /0.1.3/)
    await p.locator('.change-lang').tap()
    await p.waitForURL(/zh.*#source/)
    assert.ok(await p.locator('#source').evaluate((d) => d.open))
    await p.locator('a[href="#permissions"]').first().tap()
    await p.locator('details#permissions[open]').waitFor()
    assert.ok(await p.locator('#permissions').evaluate((d) => d.getBoundingClientRect().top >= 55))
  })
  await test('note-export-private-and-delete', async (p, go) => {
    await go('en/apps/note-gen/')
    await p.locator('.touchpoint button').tap()
    const frame = p.frameLocator('.preview-dialog iframe')
    await frame.locator('.kp-note textarea').fill('An observation that belongs to this tab.')
    await p.getByText(/Saved in this tab. Resume/).waitFor()
    await p.locator('[data-end]').tap()
    await p.waitForURL((u) => !u.searchParams.has('try'))
    await p.locator('.change-lang').tap()
    await p.waitForURL(/zh\/apps/)
    await p.locator('[data-resume]').tap()
    await p.waitForFunction(() =>
      document
        .querySelector('.live')
        .contentDocument.querySelector('.kp-note textarea')
        ?.value.includes('belongs to this tab'),
    )
    await p.locator('[data-end]').tap()
    await p.locator('.preview-dialog').waitFor({ state: 'hidden' })
    p.once('dialog', (d) => d.accept())
    await p.locator('[data-drop-note]').tap()
    await p.reload()
    assert.equal(await p.locator('[data-resume]').count(), 0)
    assert.ok(!p.url().includes('observation'))
  })
  await test('blocked-storage-preserves-in-page-edit', async (p, go) => {
    await p.addInitScript(() =>
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new Error('denied')
        },
      }),
    )
    await go('en/apps/note-gen/')
    await p.locator('.touchpoint button').tap()
    await p.frameLocator('.preview-dialog iframe').locator('.kp-note textarea').fill('Still available')
    await p
      .locator('.stage-hint')
      .getByText(/Storage unavailable/)
      .waitFor()
    await p.locator('[data-end]').tap()
    const [file] = await Promise.all([p.waitForEvent('download'), p.locator('[data-get-note]').tap()])
    assert.equal(await fs.readFile(await file.path(), 'utf8'), 'Still available')
  })
  await test('developer-task-references', async (p, go) => {
    for (const lang of ['zh', 'en']) {
      await go(lang + '/developers/#adapt')
      for (const [i, id] of ['audit', 'adapt', 'create', 'acceptance-web', 'release'].entries()) {
        await p.locator('[data-tab="task' + i + '"]').tap()
        const pane = p.locator('[data-pane="task' + i + '"]')
        assert.ok((await pane.locator('a').first().getAttribute('href')).endsWith('/' + id + '.md'))
        assert.ok((await pane.locator('[id^=instruction]').innerText()).includes('/' + id + '.md'))
        assert.equal(await pane.locator('pre').count(), i === 0 ? 0 : 1)
      }
    }
  })
} finally {
  await b.close()
  await fs.mkdir('output', { recursive: true })
  await fs.writeFile('output/handoff.json', JSON.stringify(checks, null, 2))
}
