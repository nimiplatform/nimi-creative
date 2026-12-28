// Public entry points and negative cases. Use only the local candidate.
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const origin = process.env.BASE_URL || 'http://localhost:4414'
const b = await chromium.launch(process.env.EXE ? { executablePath: process.env.EXE } : {}),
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
      ['zh/play/', 'zh/home/?try=home'],
      ['zh/examples/open-pencil/', 'zh/apps/open-pencil/'],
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
  await test('current-editorial-recommendations', async (p, go) => {
    await p.route('**/.well-known/nimi-apps/open-notebook', route => route.fulfill({ status: 410 }))
    await p.route('**/.well-known/nimi-apps/meetily', route => route.fulfill({ status: 404 }))
    await p.route('**/.well-known/nimi-apps/presenton', route => route.fulfill({ status: 503 }))
    await p.route('**/.well-known/nimi-apps/note-gen', async route => {
      const response = await route.fetch()
      const live = await response.json()
      delete live.web.access_mode
      await route.fulfill({ response, json: live })
    })
    await go('zh/')
    await p.locator('[data-recommend="overtone"]').waitFor()
    for (const id of ['open-notebook', 'meetily', 'presenton', 'note-gen'])
      assert.equal(await p.locator('[data-recommend="' + id + '"]:visible').count(), 0)
    assert.equal(await p.locator('#apps-showcase a[href*=".nimi.xyz"]').count(), 0)
    assert.equal(await p.locator('#in-browser a[href*=".nimi.xyz"]').count(), 0)
    assert.equal(await p.locator('.paper-invite').count(), 0)
    assert.ok(await p.locator('#in-browser a[href*="platform=guest"]').isVisible())
    await go('zh/works/paper-plane/')
    await p.locator('.pw-destinations [data-recommend]').first().waitFor()
    assert.equal(await p.locator('.opening-value').isVisible(), false)
    assert.equal(await p.locator('.note-launch a[href]').count(), 0)
    await go('en/apps/')
    const paper = p.locator('#tasks-guide a[href="/en/tasks/paper/"]')
    const icon = paper.locator('img:visible')
    await icon.waitFor()
    assert.equal(await icon.getAttribute('data-recommend'), 'paperless-ai')
    assert.equal(await paper.locator('small').innerText(), 'Paperless-AI')
    await icon.tap()
    await p.waitForURL(origin + '/en/tasks/paper/')
    const compare = p.locator('[data-task-compare]')
    await compare.waitFor()
    assert.equal(await compare.getAttribute('href'), '/en/compare/?task=paper&ids=paperless-ai')
    assert.equal(await p.locator('.route-choices article:visible').count(), 1)
    assert.equal(await p.locator('.route-choices a[href*=".nimi.xyz"]').count(), 0)
    await p.locator('.route-choices .pill:visible').tap()
    await p.waitForURL(origin + '/en/apps/paperless-ai/')
    await p.locator('#permissions summary').tap()
    assert.match(await p.locator('#permissions [data-store="profiles"]').innerText(), /intended_audience/)
  })
  await test('writing-without-clipboard', async (p, go) => {
    await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await go('zh/create/#write')
    await p.fill('#write-title', '原来的标题')
    await p.fill('#write-body', '正文')
    await p.fill('#write-note', '只在便签里')
    const selection = p.locator('[data-manual-text]')
    await p.locator('[data-copy-text]').tap()
    await selection.waitFor()
    assert.equal(await selection.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), '原来的标题\n\n正文')
    await p.fill('#write-note', '只在便签里改过')
    assert.ok(await selection.isHidden())
    assert.equal(await selection.inputValue(), '')
    const manual = p.locator('.note-launch textarea')
    await p.locator('.note-launch button').tap()
    await manual.waitFor()
    assert.equal(await manual.inputValue(), '原来的标题\n\n正文')
    assert.ok(await p.locator('.note-launch a[href="https://note-gen.nimi.xyz/"]').isVisible())
    await go('zh/works/paper-plane/')
    await p.fill('#opening-line', '写在信纸上')
    await p.locator('.note-launch button').tap()
    await manual.waitFor()
    assert.equal(await manual.inputValue(), '写在信纸上')
    await p.locator('.letter-actions a').tap()
    await p.waitForURL(origin + '/zh/create/#write')
    assert.equal(await p.inputValue('#write-body'), '写在信纸上')
    assert.equal(await p.inputValue('#write-note'), '')
    await p.locator('[data-prev-page]').tap()
    assert.equal(await p.inputValue('#write-body'), '正文')
    assert.equal(await p.inputValue('#write-note'), '只在便签里改过')
  })
  await test('writing-unreviewed-edition', async (p, go) => {
    await p.route('**/.well-known/nimi-apps/note-gen', async route => {
      const response = await route.fetch()
      const live = await response.json()
      live.web.version += '-changed'
      await route.fulfill({ response, json: live })
    })
    await go('zh/works/paper-plane/')
    await p.locator('.pw-destinations [data-recommend]').first().waitFor()
    assert.equal(await p.locator('.note-launch a[href]').count(), 0)
    await p.fill('#opening-line', '留在本站')
    await p.locator('.letter-actions a').tap()
    await p.locator('#write-body').waitFor()
    await p.locator('.write-further [data-recommend]:not([hidden])').first().waitFor({ state: 'attached' })
    assert.equal(await p.inputValue('#write-body'), '留在本站')
    assert.equal(await p.locator('.note-launch a[href]').count(), 0)
    assert.ok(await p.locator('[data-save-text]').isVisible())
  })
  await test('reuse-download-during-app-change', async (p, go) => {
    await go('zh/home/#reuse')
    const download = p.locator('#reuse .duet-intro .pill')
    await download.waitFor()
    let pending
    await p.route('**/.well-known/nimi-apps/meetily', async route => {
      pending = {
        visible: await download.isVisible(),
        href: await download.getAttribute('href'),
        compare: await p.locator('#reuse .duet-links a').getAttribute('href'),
      }
      await route.continue()
    })
    await p.locator('#reuse select').nth(1).selectOption('meetily')
    await p.locator('#reuse .duet-intro a[href*="next=meetily"]').waitFor()
    assert.deepEqual(pending, { visible: true, href: null, compare: null })
    assert.equal(await p.locator('#reuse').getByRole('button', { name: /分享|复制链接/ }).count(), 0)
    assert.match(await p.locator('#reuse .duet-links a').getAttribute('href'), /ids=open-notebook,meetily$/)
  })
  await test('withdrawn-sample-and-verified-bundle', async (p, go) => {
    await p.route('**/.well-known/nimi-apps/note-gen', route => route.fulfill({ status: 410 }))
    await go('en/home/#reuse')
    await p.locator('#reuse [data-unlisted]').waitFor()
    assert.equal(await p.locator('#reuse .duet-intro a[href*="download"]').count(), 0)
    await p.locator('#reuse select').nth(1).selectOption('meetily')
    await p.locator('#reuse .duet-intro a[href*="next=meetily"]').waitFor()
    await go('en/compare/?ids=note-gen,open-notebook')
    await p.locator('[data-compare=open-notebook]').waitFor()
    assert.equal(await p.locator('[data-compare=note-gen]:visible').count(), 0)
    await p.route('**/.well-known/nimi-apps/voicestudio', async route => {
      const response = await route.fetch()
      await route.fulfill({ response, json: {
        ...await response.json(), web: null, pc_target_releases: {}, detail_status: 'storefront_only',
        bundled_target: { min_host_version: '0.4.0', installers: [
          { target: 'macos-arm64', version: '0.4.1', url: 'https://install.nimi.ai/new.pkg' },
        ] },
      } })
    })
    await go('en/download/?app=voicestudio')
    await p.locator('#return-app').waitFor()
    assert.match(await p.locator('#return-app').innerText(), /macOS arm64 · Nimi Home v0\.4\.1 includes/)
    assert.doesNotMatch(await p.locator('#return-app').innerText(), /one-click install/)
    assert.match(await p.locator('#windows [data-requirement]').innerText(), /no desktop edition/)
    assert.match(await p.locator('#mac [data-requirement]').innerText(), /does not match/)
    await p.selectOption('[name=device]', 'mac')
    await p.selectOption('[name=version]', 'yes')
    assert.equal(await p.locator('.outcome a[href="#mac"]').count(), 0)
  })
  await test('bundled-filter-uses-directory-availability', async (p, go) => {
    const queries = []
    p.on('request', request => {
      const url = new URL(request.url())
      if (url.pathname === '/.well-known/nimi-apps') queries.push(url.searchParams)
    })
    let available = false
    await p.route('**/.well-known/nimi-apps/home', async route => {
      const response = await route.fetch()
      await route.fulfill({ response, json: { ...await response.json(), has_bundled_apps: available } })
    })
    const bundled = p.locator('[data-filter=platform] [data-value=bundled]')
    await go('zh/apps/?carrier=bundled&os=windows')
    await p.locator('.app-card').first().waitFor()
    await p.locator('.more-filters').tap()
    assert.equal(await bundled.count(), 0)
    assert.equal(queries[0].get('os'), 'windows')
    assert.equal(queries[0].has('carrier'), false)
    assert.equal(new URL(p.url()).searchParams.has('platform'), false)

    available = true
    await go('en/apps/?q=no-matching-app-here')
    await p.locator('.empty').waitFor()
    await p.locator('.more-filters').tap()
    assert.equal(await bundled.innerText(), 'Included with Nimi Home')
    await bundled.tap()
    await p.locator('.empty').waitFor()
    assert.equal(queries.length, 3)
    assert.equal(queries[2].get('carrier'), 'bundled')
    assert.equal(queries[2].get('q'), 'no-matching-app-here')
    assert.equal(await bundled.getAttribute('aria-pressed'), 'true')
  })
  await test('current-catalog-badges', async (p, go) => {
    await go('en/apps/?q=sillytavern')
    await p.locator('#app-sillytavern .age').waitFor()
    await go('zh/search/?q=sillytavern')
    await p.locator('.results a[href*="sillytavern"] .age').waitFor()
    await go('zh/apps/sillytavern/')
    await p.locator('.product-intro .age').waitFor()
    assert.match(await p.locator('.product-intro [data-store="declaration"]').innerText(), /发行方已声明/)
  })
  await test('installer-for-one-app-non-blocking', async (p, go) => {
    await go('en/download/?app=voicestudio')
    await p.locator('#return-app a').first().waitFor()
    // Both installers stay visible; Mac card clearly warns VoiceStudio has no macOS desktop edition.
    assert.equal(await p.locator('#mac [data-installer]:visible').count(), 1)
    assert.equal(await p.locator('#windows [data-installer]:visible').count(), 1)
    assert.match(await p.locator('#mac [data-requirement]').innerText(), /VoiceStudio/)
    await p.selectOption('[name=device]', 'mac')
    await p.selectOption('[name=version]', 'yes')
    assert.match(await p.locator('.outcome').innerText(), /VoiceStudio/)
    assert.equal(await p.locator('[data-installer]:visible').count(), 2)
    await p.selectOption('[name=device]', 'windows')
    await p.selectOption('[name=version]', 'yes')
    assert.ok(await p.locator('#windows.compatible').count())
    await p.locator('#windows summary').tap()
    assert.match(await p.locator('#digest-windows').innerText(), /^[a-f0-9]{64}$/)
    await p.locator('[name=offline]').check()
    assert.match(await p.locator('.outcome').innerText(), /internet/)
    assert.equal(await p.locator('[data-installer]:visible').count(), 2)
    // Exercise loss of the desktop edition while the hosted edition is still available.
    await p.route('**/.well-known/nimi-apps/deeptutor', async route => {
      const response = await route.fetch()
      const live = await response.json()
      assert.ok(live.web)
      await route.fulfill({ response, json: { ...live, pc_targets: [], pc_target_releases: {}, detail_status: 'storefront_only' } })
    })
    await go('en/download/?app=deeptutor')
    await p.locator('#return-app').waitFor()
    assert.match(await p.locator('#return-app').innerText(), /No desktop package/)
    await go('zh/download/?app=unknown')
    await p.locator('#return-app').waitFor()
    assert.match(await p.locator('#return-app').innerText(), /未上架/)
    await go('en/download/?app=note-gen')
    await p.locator('#return-app a[href="https://note-gen.nimi.xyz/"]').waitFor()
    await p.route('**/.well-known/nimi-apps/note-gen', async route => {
      const response = await route.fetch()
      await route.fulfill({ response, json: { ...await response.json(), detail_status: 'pending' } })
    }, { times: 1 })
    await p.reload()
    await p.locator('#return-app').waitFor()
    assert.match(await p.locator('#return-app').innerText(), /unavailable/)
    assert.equal(await p.locator('#return-app a[href*=".nimi.xyz"]').count(), 0)
    await p.route('**/.well-known/nimi-apps/note-gen', route => route.fulfill({ status: 410 }))
    await p.reload()
    await p.locator('#return-app').waitFor()
    assert.match(await p.locator('#return-app').innerText(), /unlisted/)
    assert.equal(await p.locator('#return-app a[href="https://note-gen.nimi.xyz/"]').count(), 0)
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
  await test('catalog-return-without-comparison-and-retry', async (p, go) => {
    await go('en/apps/')
    await p.locator('[data-load-page]').tap()
    const target = p.locator('.app-card').nth(18)
    const id = await target.getAttribute('id')
    await target.locator('> a').tap()
    await p.route('**/compare.json', (r) => r.abort(), { times: 1 })
    await p.locator('.product-header .back').tap()
    await p.locator('#' + id + ' > a:focus').waitFor()
    assert.equal(await p.locator('[data-add]').count(), 0)
    await p.locator('.compare-retry button').tap()
    await p.locator('#' + id + ' [data-add]').tap()
    await p.locator('.tray a').waitFor()
    assert.equal(new URL(p.url()).searchParams.get('ids'), id.slice(4))
  })
  await test('editions-and-section-links', async (p, go) => {
    const mpt = JSON.parse(await fs.readFile('content/apps/moneyprinterturbo.json', 'utf8'))
    await go('en/apps/moneyprinterturbo/#source')
    await p.locator('#source[open]').waitFor()
    const rows = (name) => p.getByRole('table', { name }).locator('tr').evaluateAll(
      rows => rows.map(row => Array.from(row.cells, cell => cell.textContent)),
    )
    assert.deepEqual(await rows('Versions & declarations'), [
      ['Edition', 'Version', 'Publisher declaration'],
      ['Desktop', 'v' + mpt.technical.version, mpt.technical.safety_profile ? 'Provided' : 'Not provided'],
      ['Web', 'v' + mpt.web.version, mpt.web.safety_profile ? 'Provided' : 'Not provided'],
    ])
    await p.locator('.change-lang').tap()
    await p.waitForURL(/zh.*#source/)
    assert.ok(await p.locator('#source').evaluate((d) => d.open))
    assert.deepEqual(await rows('版本与声明'), [
      ['使用方式', '版本号', '发行方声明'],
      ['桌面版', 'v' + mpt.technical.version, mpt.technical.safety_profile ? '已提供' : '未提供'],
      ['网页版', 'v' + mpt.web.version, mpt.web.safety_profile ? '已提供' : '未提供'],
    ])
    await p.locator('a[href="#permissions"]').first().tap()
    await p.locator('details#permissions[open]').waitFor()
    assert.ok(await p.locator('#permissions').evaluate((d) => d.getBoundingClientRect().top >= 55))
  })
  await test('in-preview-markdown-export-without-outer-desk', async (p, go) => {
    await go('en/home/?try=home&app=io.github.nimiplatform.note-gen')
    const frame = p.frameLocator('[data-home-stage] iframe.live')
    await frame.locator('.kp-note textarea').fill('Exported cleanly inside Home preview.')
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      frame.getByText('↓ Markdown', { exact: true }).tap(),
    ])
    assert.equal(await fs.readFile(await file.path(), 'utf8'), 'Exported cleanly inside Home preview.')
    assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
    // No outer-website desk.js recovery panel or toast.
    assert.equal(await p.locator('.local-work').count(), 0)
    assert.equal(await p.locator('#work-return').count(), 0)
  })
  await test('developer-task-references', async (p, go) => {
    await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
    const verifyCopy = async (pane, target) => {
      const button = pane.locator('[data-clipboard="' + target + '"]')
      await button.tap()
      await pane.locator('[data-clipboard="' + target + '"].is-copied').waitFor()
      const copied = await p.evaluate(() => navigator.clipboard.readText())
      assert.equal(copied.replaceAll('\r\n', '\n'), await pane.locator('#' + target).textContent())
    }
    for (const lang of ['zh', 'en']) {
      await go(lang + '/developers/')
      const shortcuts = p.locator('main .banner a')
      assert.deepEqual(
        await shortcuts.evaluateAll((links) => links.map((a) => a.hash)),
        ['#readers', '#code'],
      )
      for (const id of ['readers', 'code']) {
        await p.locator(`.banner a[href="#${id}"]`).tap()
        await p.waitForURL('**/#' + id)
        const heading = await p.locator('#' + id + ' h2').boundingBox()
        const mast = await p.locator('.mast').boundingBox()
        assert.ok(
          heading.y >= mast.y + mast.height && heading.y + heading.height <= p.viewportSize().height,
          lang + ' developer shortcut #' + id,
        )
        if (id === 'readers') await p.goBack()
      }
      for (const [i, id] of ['audit', 'adapt', 'create', 'acceptance-web', 'release'].entries()) {
        await p.locator('[data-tab="task' + i + '"]').tap()
        const pane = p.locator('[data-pane="task' + i + '"]')
        assert.equal(await pane.locator('details[open]').count(), 0)
        await verifyCopy(pane, 'instruction' + i)
        await pane.locator('summary').first().tap()
        assert.ok((await pane.locator('details a').first().getAttribute('href')).endsWith('/' + id + '.md'))
        assert.ok((await pane.locator('[id^=instruction]').innerText()).includes('/' + id + '.md'))
        if (id === 'audit') {
          assert.equal(await pane.locator('pre').count(), 0)
          continue
        }
        assert.equal(await pane.locator('pre').count(), id === 'adapt' ? 2 : 1)
        await pane.locator('summary').last().tap()
        if (id === 'adapt') {
          assert.ok((await pane.innerText()).includes('--adopt --input <file>'))
          assert.equal(
            await pane.locator('#preview' + i).innerText(),
            'pnpm exec nimi-app init --adopt --dry-run --json',
          )
          await verifyCopy(pane, 'preview' + i)
        }
        await verifyCopy(pane, 'cmd' + i)
        if (id === 'create') assert.match(await pane.locator('#cmd2').innerText(), /--carrier managed-web,web /)
        await verifyCopy(pane, 'instruction' + i)
      }
    }
  })
} finally {
  await b.close()
  await fs.mkdir('output', { recursive: true })
  await fs.writeFile('output/handoff.json', JSON.stringify(checks, null, 2))
}
