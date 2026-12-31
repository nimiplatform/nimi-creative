// Imported inside journeys.mjs to repeat each operation on Chromium, WebKit and Firefox.
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function participate({ p, go, click, check, test, wait, awaitURL, mobile, name }) {
  const press = (locator) => locator.first()[mobile ? 'tap' : 'click']()
  const homeStage = p.locator('[data-home-stage]')
  const homeFrame = p.frameLocator('[data-home-stage] iframe.live')
  const file = async (sel) => {
    const dl = p.waitForEvent('download').catch(() => null)
    await sel()
    const item = await dl
    assert.ok(item)
    return fs.readFile(await item.path())
  }
  await test('home-entries', async () => {
    for (const lang of ['zh', 'en']) {
      await go(lang + '/home/')
      const hero = p.locator('#real-home')
      const actions = hero.locator('.actions a')
      const destinations = await actions.evaluateAll((links) => links.map((a) => a.getAttribute('href')))
      assert.deepEqual(destinations, ['/' + lang + '/download/', '#desktop'])
      const login = hero.locator('a[href*="/account"]')
      assert.ok(await login.isVisible())
      assert.equal(await login.getAttribute('href'), await p.locator('.head-login').getAttribute('href'))

      // Measure the actual click landing before any scroll into the demo frame.
      await press(hero.locator('a[href="#desktop"]'))
      await awaitURL(/#desktop$/)
      await p.locator('[data-home-stage] .warming').waitFor({ state: 'detached' })
      const landing = await p.locator('#desktop').evaluate((section) => {
        const mast = document.querySelector('.mast').getBoundingClientRect()
        const login = document.querySelector('#real-home a[href*="/account"]')
        return {
          top: section.getBoundingClientRect().top,
          height: mast.height,
          bottom: mast.bottom,
          login: login.getBoundingClientRect().bottom,
        }
      })
      // Anchors use the layout viewport. A mobile browser can pan its visual viewport.
      assert.ok(Math.abs(landing.top - landing.height) <= 1, JSON.stringify(landing))
      assert.ok(landing.top >= landing.bottom - 1 && landing.login <= landing.bottom, JSON.stringify(landing))
      await homeFrame.locator('.demo-home-frame').waitFor()

      await go(lang + '/home/')
      await press(hero.locator('p a'))
      await awaitURL((url) => url.pathname === '/' + lang + '/apps/' && url.hash === '#browse')
      await wait('.catalog-chip')
      const desktop = p.locator('[data-filter=platform] [data-value=desktop]')
      assert.equal(await desktop.getAttribute('aria-pressed'), 'true')
    }
  })
  await test('home-session', async () => {
    await go('zh/')
    assert.equal(await p.locator('.intro [data-try="home"]').count(), 0)
    // Top nav (desktop header nav / mobile #menu) exposes dedicated AI 能力 entry.
    const capNav = p.locator(
      mobile ? '#menu a[href="/zh/platform/"]' : 'header nav a[href="/zh/platform/"]',
    )
    assert.equal(await capNav.count(), 1)
    assert.match((await capNav.first().textContent()) || '', /AI 能力/)
    if (mobile) {
      await click('.menu')
      await capNav.first().waitFor()
      await p.keyboard.press('Escape')
      await p.locator('#menu').waitFor({ state: 'hidden' })
    } else {
      assert.equal(await capNav.first().isVisible(), true)
    }
    // Homepage places #home-preview -> #apps-showcase -> #lab -> #why-nimi in order,
    // and starts at y=0 with 0 live iframes (facade + lazy-mounted #lab).
    assert.equal(
      await p.evaluate(() => {
        const preview = document.querySelector('#home-preview')
        const showcase = document.querySelector('#apps-showcase')
        const labSection = document.querySelector('#lab')
        const why = document.querySelector('#why-nimi')
        return Boolean(
          preview &&
            showcase &&
            labSection &&
            why &&
            preview.compareDocumentPosition(showcase) & Node.DOCUMENT_POSITION_FOLLOWING &&
            showcase.compareDocumentPosition(labSection) & Node.DOCUMENT_POSITION_FOLLOWING &&
            labSection.compareDocumentPosition(why) & Node.DOCUMENT_POSITION_FOLLOWING,
        )
      }),
      true,
    )
    assert.equal(await p.locator('iframe.live').count(), 0)
    assert.equal(await p.locator('#home-preview iframe.live').count(), 0)
    assert.equal(await p.locator('.home-facade-overlay').count(), 0)
    assert.equal(await p.locator('#home-preview [data-home-live-state]').count(), 1)
    // Homepage #home-preview auto-mounts inline iframe.live on scroll with zero center overlay or click barrier.
    const facade = p.locator('#home-preview [data-home-stage]')
    await facade.scrollIntoViewIfNeeded()
    assert.equal(await facade.locator('.home-surface-tabs').count(), 0)
    assert.equal(await facade.locator('[data-home-surface]').count(), 0)
    assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
    const previewFrame = p.frameLocator('#home-preview iframe.live')
    await previewFrame.locator('.demo-home-frame').waitFor()
    await p.locator('#home-preview .warming').waitFor({ state: 'detached' })
    await p.locator('#home-preview .home-poster-pic').waitFor({ state: 'detached' })
    assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
    const previewNav = (surface) =>
      mobile
        ? previewFrame.locator(`[data-mobile-nav-surface="${surface}"]`)
        : previewFrame.getByRole('button', { name: surface === 'apps' ? '应用' : '首页', exact: true })
    await press(previewNav('apps'))
    await previewFrame.locator('.demo-apps-workspace').waitFor()
    // Homepage embeds the interactive #lab below #apps-showcase; scrolling into view
    // auto-mounts iframe.live + [data-option="vision.locate"] with zero clicks required.
    const homeLab = p.locator('#lab [data-lab]')
    await homeLab.scrollIntoViewIfNeeded()
    await homeLab.locator('iframe.live').waitFor()
    await homeLab.locator('[data-option="vision.locate"]').waitFor()
    await p
      .frameLocator('#lab [data-lab] iframe.live')
      .locator('[data-sample="vision.locate"]')
      .waitFor()
    assert.equal(await homeLab.locator('iframe.live').count(), 1)

    // /zh/home/#desktop auto-mounts inline [data-home-stage] iframe.live without double nav bars.
    await go('zh/home/#desktop')
    await homeStage.scrollIntoViewIfNeeded()
    await homeFrame.locator('.demo-home-frame').waitFor()
    await p.locator('[data-home-stage] .warming').waitFor({ state: 'detached' })
    assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
    assert.equal(await p.locator('nav.jump').count(), 0)
    assert.equal(await homeStage.locator('.home-surface-tabs').count(), 0)
    assert.equal(await homeStage.locator('[data-home-surface]').count(), 0)
    await check('#home-stage-title', /^Nimi Home$/)
    assert.equal(await homeStage.locator('[data-share]').count(), 1)
    assert.equal(await homeStage.locator('[data-reload]').count(), 1)
    assert.equal(await homeStage.locator('[data-zoom-home]').count(), 1)
    // Default 3-step Zhiyu guide should no longer block Nimi Home preview.
    assert.equal(await homeFrame.locator('.tour-strip').count(), 0)
    assert.equal(await homeFrame.locator('.story-continuity-bar').count(), 0)

    // Inner nav (mobile capsule pill vs desktop rail) switches surfaces with zero iframe reload.
    const innerNav = (surface) =>
      mobile
        ? homeFrame.locator(`[data-mobile-nav-surface="${surface}"]`)
        : homeFrame.getByRole('button', { name: surface === 'apps' ? '应用' : '首页', exact: true })
    await p.evaluate(() => {
      const win = document.querySelector('[data-home-stage] iframe.live')?.contentWindow
      if (win) win.__nimiInlineAlive = 'kept'
    })
    await press(innerNav('apps'))
    await homeFrame.locator('.demo-apps-workspace').waitFor()
    await p.waitForFunction(() => new URL(location.href).searchParams.get('surface') === 'apps')
    assert.equal(
      await p.evaluate(
        () =>
          document.querySelector('[data-home-stage] iframe.live')?.contentWindow
            ?.__nimiInlineAlive,
      ),
      'kept',
    )
    await press(innerNav('home'))
    await homeFrame.locator('.demo-apps-workspace').waitFor({ state: 'detached' })
    await p.waitForFunction(() => !new URL(location.href).searchParams.get('surface'))
    assert.equal(
      await p.evaluate(
        () =>
          document.querySelector('[data-home-stage] iframe.live')?.contentWindow
            ?.__nimiInlineAlive,
      ),
      'kept',
    )

    // [data-zoom-home] toggles fullscreen expand/collapse and Escape restores inline view.
    await press(homeStage.locator('[data-zoom-home]'))
    assert.equal(await p.evaluate(() => document.body.classList.contains('home-expanded')), true)
    assert.equal(await homeStage.locator('[data-zoom-home]').getAttribute('aria-expanded'), 'true')
    await press(homeStage.locator('[data-zoom-home]'))
    assert.equal(await p.evaluate(() => document.body.classList.contains('home-expanded')), false)
    assert.equal(await homeStage.locator('[data-zoom-home]').getAttribute('aria-expanded'), 'false')
    await press(homeStage.locator('[data-zoom-home]'))
    assert.equal(await p.evaluate(() => document.body.classList.contains('home-expanded')), true)
    await p.keyboard.press('Escape')
    await p.waitForFunction(() => !document.body.classList.contains('home-expanded'))
    assert.equal(await homeStage.locator('[data-zoom-home]').getAttribute('aria-expanded'), 'false')
    assert.equal(
      await p.evaluate(
        () =>
          document.querySelector('[data-home-stage] iframe.live')?.contentWindow
            ?.__nimiInlineAlive,
      ),
      'kept',
    )

    // Switch back to Apps via inner nav and open NoteGen inside Home.
    await press(innerNav('apps'))
    await homeFrame.locator('.demo-apps-workspace').waitFor()
    await press(homeFrame.locator('[data-view-key="catalog:io.github.nimiplatform.note-gen"]:visible'))
    await homeFrame.locator('.kp-note').waitFor()
    await check('#home-stage-title', /Nimi Home \/ NoteGen/i)
    assert.match(
      await homeStage.locator('[data-detail]').getAttribute('href'),
      /\/zh\/apps\/note-gen\//,
    )

    // Verify inline stage has no horizontal clipping and outer controls stay inside viewport.
    const checkLayout = async (requireVertical) => {
      const layout = await p.evaluate(() => {
        const d = document.querySelector('[data-home-stage]')
        const vw = window.innerWidth
        const vh = window.innerHeight
        const box = (sel) => {
          const el = d?.querySelector(sel)
          if (!el) return null
          const r = el.getBoundingClientRect()
          return {
            left: r.left,
            right: r.right,
            top: r.top,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          }
        }
        return {
          vw,
          vh,
          overflow: d ? d.scrollWidth - d.clientWidth : 999,
          zoom: box('[data-zoom-home]'),
          share: box('[data-share]'),
          reload: box('[data-reload]'),
          detail: box('[data-detail]'),
        }
      })
      assert.ok(layout.overflow <= 1, 'Home stage clipped horizontally: ' + JSON.stringify(layout))
      for (const key of ['zoom', 'share', 'reload', 'detail']) {
        const r = layout[key]
        assert.ok(
          r &&
            r.width > 0 &&
            r.height > 0 &&
            r.left >= -1 &&
            r.right <= layout.vw + 1 &&
            (!requireVertical || (r.top >= -1 && r.bottom <= layout.vh + 1)),
          'Control out of viewport (' + key + '): ' + JSON.stringify(layout),
        )
      }
    }
    await checkLayout(false)

    // Verify Home preview internal session note persistence across Escape/close and reopen.
    const noteBox = homeFrame.locator('.kp-note textarea')
    await noteBox.fill('Home session note kept across close.')
    await press(homeStage.locator('[data-share]'))
    const shared = await p.evaluate(() => window.testCopy)
    assert.match(shared, /\/zh\/home\/\?try=home&app=io\.github\.nimiplatform\.note-gen$/)
    const waitNoteValue = async (expected) => {
      await noteBox.waitFor()
      await noteBox.evaluate(
        (el, val) =>
          new Promise((resolve, reject) => {
            if (el.value === val) return resolve(true)
            const stop = Date.now() + 2500
            const id = setInterval(() => {
              if (el.value === val) {
                clearInterval(id)
                resolve(true)
              } else if (Date.now() > stop) {
                clearInterval(id)
                reject(new Error('Note value mismatch: ' + el.value))
              }
            }, 25)
          }),
        expected,
      )
    }

    // Pressing Escape inside NoteGen closes NoteGen FIRST while keeping Nimi Home open (and expanded).
    await press(homeStage.locator('[data-zoom-home]'))
    assert.equal(await p.evaluate(() => document.body.classList.contains('home-expanded')), true)
    await checkLayout(true)
    await press(noteBox)
    await noteBox.focus()
    await p.keyboard.press('Escape')
    await homeFrame
      .locator('[data-demo-app-id="io.github.nimiplatform.note-gen"]')
      .waitFor({ state: 'detached' })
    await homeFrame
      .locator('[data-view-key="catalog:io.github.nimiplatform.note-gen"]:visible')
      .first()
      .waitFor()
    assert.equal(await p.evaluate(() => document.body.classList.contains('home-expanded')), true)
    await press(homeStage.locator('[data-zoom-home]'))
    assert.equal(await p.evaluate(() => document.body.classList.contains('home-expanded')), false)

    await press(
      homeFrame.locator('[data-view-key="catalog:io.github.nimiplatform.note-gen"]:visible').first(),
    )
    await waitNoteValue('Home session note kept across close.')
    await press(homeFrame.locator('.demo-window-explicit-close'))
    await homeFrame.locator('[data-view-key="catalog:nimi.zhiyu"]:visible').first().waitFor()
    // Unlisted concept sample stays explorable inside Home with no get-app CTA.
    await press(homeFrame.locator('[data-view-key="catalog:nimi.zhiyu"]:visible').first())
    await homeFrame.locator('[data-demo-app-id="nimi.zhiyu"]').waitFor()
    await homeStage.locator('[data-detail]').waitFor({ state: 'hidden' })
    await check('#home-stage-title', /Nimi Home \/ 织羽/)
    await press(homeFrame.locator('.demo-window-explicit-close'))
    assert.equal(await p.locator('.local-work').count(), 0)
    assert.equal(await p.locator('#work-return').count(), 0)
    // Re-opening the shared link keeps the visitor inside inline Nimi Home preview and restores note.
    await p.goto(shared)
    assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
    await waitNoteValue('Home session note kept across close.')
    await press(homeFrame.locator('.demo-window-explicit-close'))
    await homeFrame.locator('[data-view-key="catalog:nimi.zhiyu"]:visible').first().waitFor()
  })
  await test('observation', async () => {
    await go('zh/collections/fieldnotes/#field')
    await check('.bird-data strong', /^18$/)
    await click('[data-duration="30"]')
    await check('.bird-data strong', /^6$/)
    await awaitURL(/\?west=30#field$/)
    await p.reload()
    await check('.bird-data strong', /^6$/)
    await click('.change-lang')
    await awaitURL(/en\/collections\/fieldnotes\/\?west=30/)
    assert.equal(await p.inputValue('#west'), '30')
  })
  await test('app-boundaries', async () => {
    await go('zh/apps/')
    await wait('#app-note-gen .quick')
    assert.equal(await p.locator('.app-card [data-try]').count(), 0)
    assert.equal(await p.locator('#app-note-gen .quick').getAttribute('href'), 'https://note-gen.nimi.xyz/')
    assert.equal(await p.locator('#app-open-notebook .quick').count(), 0)
    for (const slug of ['note-gen', 'open-notebook', 'odd-bureau', 'deeptutor']) {
      await go('zh/apps/' + slug + '/')
      assert.equal(await p.locator('[data-try]').count(), 0)
      const actions = p.locator('.product-intro .actions')
      assert.equal(await actions.locator('[data-store=web]').getAttribute('href'), 'https://' + slug + '.nimi.xyz/')
      assert.equal(await actions.locator('[data-store=desktop]').getAttribute('href'), '/zh/download/?app=' + slug)
      assert.deepEqual(await actions.locator('a:visible').allTextContents(), ['打开网页版', '下载 Nimi Home'])
      assert.ok(await actions.evaluate(node => {
        const [web, desktop] = node.querySelectorAll('a[href]')
        return web.getBoundingClientRect().bottom <= desktop.getBoundingClientRect().top &&
          node.scrollWidth <= node.clientWidth
      }))
      assert.doesNotMatch(await actions.innerText(), /macos-aarch64|windows-x86_64|desktop-universal|v\d+\./)
      if (slug === 'open-notebook') {
        await check('.product-intro .pitch', /选好资料提问/)
        await check('#web-instructions', /在主电脑上运行 Nimi Home 和 Open Notebook/)
        await check('.product-intro [data-store=versions]', /Mac（Apple 芯片） · Windows x64/)
        assert.ok(await p.locator('.product-origin').isVisible())
      }
      if (slug === 'note-gen') await check('[data-web-access]', /免登录/)
      if (slug === 'odd-bureau') {
        assert.ok(!(await p.locator('.product-origin').isVisible()))
        await check('[data-web-access]', /^需登录$/)
      }
      await check('#web-instructions', /主电脑/)
      assert.ok(await p.locator('#install .edition-table + .permissions-link').isVisible())
    }
    await click('#source summary')
    assert.equal(await p.locator('#source [data-store=source]').getAttribute('href'), 'https://github.com/nimiplatform/DeepTutor')
    await go('zh/apps/voicestudio/')
    assert.deepEqual(await p.locator('.product-edition:visible a').allTextContents(), ['下载 Nimi Home'])
    await check('.product-intro [data-store=versions]', /^Windows x64$/)
    await click('.product-intro [data-store=desktop]')
    await awaitURL(/download\/\?app=voicestudio/)
    await wait('#return-app')
    await check('#return-app', /VoiceStudio/)
    await go('zh/play/')
    await p.waitForURL(/\/zh\/home\/\?try=home/)
    await homeFrame.locator('.demo-home-frame').waitFor()
    assert.equal(await p.locator('.preview-dialog[open]').count(), 0)
  })
  await test('lab', async () => {
    await go('zh/platform/#lab')
    const lab = p.frameLocator('.lab-frame iframe')
    await lab.locator('[data-sample="vision.head_reconstruct"]').waitFor()
    await click('[data-sample-key="vision.locate"]')
    await press(lab.getByText('玳瑁眼镜', { exact: true }))
    assert.match(await lab.locator('.platform-locate-readout').innerText(), /0.729/)
    await click('[data-zoom-lab]')
    assert.equal(await p.evaluate(() => document.body.classList.contains('lab-expanded')), true)
    assert.match(await lab.locator('.platform-locate-readout').innerText(), /0.729/)
    // Use a capability that actually has both model and provider options.
    await click('[data-cap-tab="text"]')
    await click('[data-lab] [data-option="text.generate"]')
    await wait('#model-drawer[open]')
    assert.deepEqual(
      await p.locator('#model-drawer').evaluate((d) => ({ open: d.open, inert: d.inert })),
      { open: true, inert: false },
    )
    await click('#model-drawer [data-list="providers"]')
    assert.equal(
      await p.locator('#model-drawer [data-list="providers"]').getAttribute('aria-pressed'),
      'true',
    )
    await p.keyboard.press('Escape')
    await p.locator('#model-drawer').waitFor({ state: 'hidden' })
    assert.equal(await p.evaluate(() => document.body.classList.contains('lab-expanded')), true)
    await click('[data-zoom-lab]')
    assert.equal(await p.evaluate(() => document.body.classList.contains('lab-expanded')), false)
    await click('[data-cap-tab="image"]')
    await click('[data-sample-key="image.upscale"]')
    await lab.locator('input[type=range]').press('End')
    assert.equal(await lab.locator('input[type=range]').inputValue(), '94')
    await click('[data-cap-tab="video"]')
    await click('[data-sample-key="video.face_swap"]')
    await press(lab.locator('[data-film=paired] .nm-tabs button'))
    await lab.locator('.nm-wipe').press('Home')
    assert.equal(await lab.locator('.nm-wipe').inputValue(), '0')
    await click('[data-cap-tab="music"]')
    await click('[data-sample-key="audio.separate"]')
    await press(lab.locator('.nm-mixer button'))
    assert.equal(await lab.locator('.nm-mixer button').first().getAttribute('aria-pressed'), 'false')
    await click('.change-lang')
    await awaitURL(/en\/platform\/\?sample=audio\.separate/)
    await lab.locator('.nm-mixer button').first().waitFor()
    if (!mobile) {
      // Desktop /zh/platform/ (no #lab hash) places [data-lab] above the fold and auto-mounts
      // the 3D head without manual scrolling.
      await go('zh/platform/')
      assert.equal(await p.evaluate(() => window.scrollY), 0)
      assert.equal(
        await p.locator('header nav a[href="/zh/platform/"]').getAttribute('aria-current'),
        'page',
      )
      const box = await p.locator('[data-lab]').boundingBox()
      assert.ok(
        box && box.y < 360,
        'Expected [data-lab] above the fold on /zh/platform/, got ' + JSON.stringify(box),
      )
      await p.locator('[data-lab] [data-option="vision.head_reconstruct"]').waitFor()
      await lab.locator('[data-sample="vision.head_reconstruct"]').waitFor()
      assert.equal(await p.evaluate(() => window.scrollY), 0)
    }
  })
  await test('task-fit', async () => {
    await go('zh/discover/#tasks')
    await click('a[href*="/tasks/character/"]')
    await awaitURL(/tasks\/character/)
    await check('.route-choices h2', /角色工坊/)
    assert.equal(await p.locator('.route-choices [data-try]').count(), 0)
    await click('[data-task-compare="character"]')
    await p.waitForURL(/compare\/\?task=character&ids=/)
    await wait('[data-verdict] div')
    await p.selectOption('.task-picker [name=device]', 'mac')
    await check('[data-verdict]', /没有对应发行版/)
    const known = p.locator('.slot-options input[value="text.generate"]')
    await known.check()
    assert.ok(await known.isChecked())
    await click('.slot-clear')
    assert.equal(await known.isChecked(), false)
    await click('.slot-options input[value="text.generate"]')
    await check('.matches', /语音合成/)
    const fit = (await file(() => click('[data-save-fit]'))).toString()
    assert.match(fit, /\[x\].*text.generate/)
    assert.match(fit, /\[ \].*audio.synthesize/)
    assert.match(fit, /没有对应发行版/)
    assert.ok(!p.url().includes('text.generate'))
    await click('.change-lang')
    await awaitURL(/en\/compare/)
    await wait('[data-verdict] div')
    await check('[data-verdict]', /No release/)
    assert.equal(await p.inputValue('[name=task]'), 'character')
    assert.equal(await p.locator('.slot-options input[value="text.generate"]').isChecked(), true)
    await click('.slot-clear')
    assert.equal(await p.locator('.slot-options input:checked').count(), 0)
    assert.equal(await p.locator('[data-verdict] [data-try]').count(), 0)
  })
  await test('writing-roundtrip', async () => {
    await go('zh/discover/')
    await click('a[href*="create/?prompt=keys"]')
    await wait('[data-prompt-id="keys"] h2')
    const prompt = p.locator('[data-prompt-picker]')
    assert.equal(await prompt.inputValue(), 'keys')
    const note = '留在自己的纸上'
    const text = '走到街角时，雨停了。\n\nA & B < 4 > 1. ✈'
    await p.fill('#write-body', text)
    await p.fill('#write-note', note)
    await click('[data-next-prompt]')
    assert.equal(await prompt.inputValue(), 'memory')
    await click('.change-lang')
    await awaitURL(/en\/create\//)
    assert.equal(await prompt.inputValue(), 'memory')
    assert.equal(await p.inputValue('#write-body'), text)
    assert.equal(await p.inputValue('#write-note'), note)
    const md = await file(() => click('[data-save-text]'))
    assert.equal(md.toString(), text)
    await click('[data-new-sheet]')
    assert.equal(await p.inputValue('#write-body'), '')
    await p.setInputFiles('.write-page input[type=file]', {
      name: 'rain.md', mimeType: 'text/markdown', buffer: md,
    })
    await p.getByText('Opened your writing.', { exact: true }).waitFor()
    assert.equal(await p.inputValue('#write-body'), text)
    assert.equal(await p.inputValue('#write-note'), '')
    await p.fill('#write-title', 'Rain')
    assert.equal((await file(() => click('[data-save-text]'))).toString(), '# Rain\n\n' + text)
    await click('[data-make-card]')
    await click('[data-card-plain]')
    const png = await file(() => click('[data-save-card]'))
    assert.equal(png.readUInt32BE(16), 960)
    await click('[data-dismiss]')
    await prompt.selectOption('plane')
    await click('[data-prompt-id="plane"] a')
    await wait('#paper-text')
    await p.fill('#paper-text', 'Where the waves begin.')
    await p.fill('#paper-note', 'Private')
    await click('[data-use-plane]')
    await wait('[data-write-status]:not(:empty)')
    assert.equal(await p.inputValue('#write-body'), 'Where the waves begin.')
    assert.equal(await p.inputValue('#write-note'), '')
    await p.reload()
    await click('[data-prev-page]')
    assert.equal(await p.inputValue('#write-title'), 'Rain')
    await click('[data-prev-page]')
    assert.equal(await p.inputValue('#write-note'), note)
    assert.equal(await p.inputValue('#write-body'), text)
    p.once('dialog', (dialog) => dialog.accept())
    await click('[data-drop-page]')
    assert.equal(await p.inputValue('#write-title'), 'Rain')
    await click('[data-restore-page]')
    assert.equal(await p.inputValue('#write-note'), note)
    assert.equal(await p.inputValue('#write-body'), text)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  })
  await test('folio-writing', async () => {
    await go('zh/')
    assert.equal(await p.locator('.paper-invite, #opening-line').count(), 0)
    assert.ok(await p.locator('#apps-showcase #in-browser a[href*="platform=guest"]').isVisible())
    const navWriting = p.locator('.mast a[href*="/works/paper-plane/"]:not([data-language])')
    assert.equal(await navWriting.count(), 0)
    await go('zh/trust/#continuity')
    await click('#continuity a[href="/zh/works/paper-plane/"]')
    await wait('#opening-line')
    assert.match(p.url(), /\/zh\/works\/paper-plane\/$/)
    assert.equal(await navWriting.count(), 0)
    assert.ok(await p.locator('#yearbook').isHidden())
    const editor = '.note-launch a[href="https://note-gen.nimi.xyz/"]'
    const launch = p.locator(editor)
    await launch.waitFor()
    assert.equal(await launch.getAttribute('target'), '_blank')
    assert.match(await launch.getAttribute('rel'), /noreferrer/)
    const landing = async () => {
      const box = await p.locator('#write').evaluate(section => ({
        mast: document.querySelector('.mast').getBoundingClientRect().bottom,
        heading: section.querySelector('.opening-intro').getBoundingClientRect().top,
        action: section.querySelector('.note-launch').getBoundingClientRect().bottom,
        width: section.scrollWidth,
        viewport: [innerWidth, innerHeight],
      }))
      assert.ok(box.heading >= box.mast && box.action <= box.viewport[1] && box.width <= box.viewport[0], JSON.stringify(box))
    }
    await landing()
    const prompt = p.locator('[data-prompt-picker]')
    assert.equal(await prompt.inputValue(), 'today')
    const text = 'I forgot my umbrella.\n我把伞忘在了学校。'
    await p.fill('#opening-line', text)
    await click('[data-next-prompt]')
    assert.equal(await prompt.inputValue(), 'unsent')
    await prompt.selectOption('plane')
    await wait('[data-prompt-id="plane"] h2')
    await click('a[href="#yearbook"]')
    await wait('#paper-text')
    assert.ok(await p.locator('#opening-line').isHidden())
    await click('#yearbook .back')
    await wait('#opening-line')
    assert.equal(await p.inputValue('#opening-line'), text)
    await wait('.note-launch button')
    await click('.change-lang')
    await awaitURL(/en\/works\/paper-plane\/#write$/)
    await wait('.note-launch button')
    await landing()
    assert.equal(await prompt.inputValue(), 'plane')
    assert.equal(await p.inputValue('#opening-line'), text)
    await click('.letter-actions a')
    await awaitURL(/en\/create\/#write$/)
    await wait('.note-launch button')
    assert.equal(await p.inputValue('#write-body'), text)
    assert.equal(await prompt.inputValue(), 'plane')
    assert.equal(await p.inputValue('#write-note'), '')
    assert.equal(await launch.count(), 1)
    await go('zh/works/paper-plane/')
    await launch.waitFor()
    assert.equal(await p.inputValue('#opening-line'), '')
    await click('#write a[href*="platform=guest"]')
    await awaitURL(/apps\/\?platform=guest#browse$/)
    await wait('#app-note-gen')
  })
  await test('creative-roundtrip', async () => {
    await go('zh/works/bookshop/#part-2')
    await click('a[href*="create/?tab=story"]')
    await p.waitForURL(/create/)
    const pane = p.locator('[data-pane=story]')
    const title = pane.locator('input')
    await title.fill('雨停以前')
    const exact = '伞上有一根金线。\\n\\n<!-- nimi-section -->\\n\\n另一头在哪里？'.replaceAll(
      '\\n',
      '\n',
    )
    await pane.locator('textarea').first().fill(exact)
    await pane.locator('textarea').last().fill('沿着它走，灯塔把光照向陆地。')
    await click('[data-theme="3"]')
    await click('.change-lang')
    await awaitURL(/en\/create/)
    await wait('[data-inspiration] a')
    assert.equal(await title.inputValue(), '雨停以前')
    assert.equal(await pane.locator('textarea').first().inputValue(), exact)
    assert.equal(await p.locator('[data-theme="3"]').getAttribute('aria-pressed'), 'true')
    await p.reload()
    assert.equal(await title.inputValue(), '雨停以前')
    const markdown = await file(() => press(pane.locator('[type=submit]')))
    const png = await file(() => click('[data-export-card]'))
    assert.equal(png.readUInt32BE(16), 960)
    if (name === 'chromium' && !mobile) await fs.writeFile('output/participate/card.png', png)
    await press(pane.locator('[data-erase]'))
    await p.setInputFiles('[data-import]', {
      name: 'bad.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('not a draft'),
    })
    await p.getByText(/Unrecognized Markdown/).waitFor()
    assert.equal(await title.inputValue(), '')
    await p.setInputFiles('[data-import]', {
      name: 'note.md',
      mimeType: 'text/markdown',
      buffer: markdown,
    })
    await p.waitForFunction(
      () => document.querySelector('[data-pane=story] input')?.value === '雨停以前',
    )
    assert.equal(await pane.locator('textarea').first().inputValue(), exact)
    assert.ok(!decodeURI(p.url()).includes('雨停'))
  })
}
