// Imported inside journeys.mjs to repeat each operation on Chromium, WebKit and Firefox.
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function participate({ p, go, click, check, test, wait, awaitURL, mobile, name }) {
  const press = (locator) => locator.first()[mobile ? 'tap' : 'click']()
  const frame = p.frameLocator('.preview-dialog iframe')
  const panel = p.locator('.preview-dialog')
  const close = async () => {
    await click('[data-end]')
    await panel.waitFor({ state: 'hidden' })
    await p.waitForURL((u) => !u.searchParams.has('try'))
  }
  const file = async (sel) => {
    const dl = p.waitForEvent('download').catch(() => null)
    await sel()
    const item = await dl
    assert.ok(item)
    return fs.readFile(await item.path())
  }
  await test('home-session', async () => {
    await go('zh/')
    await click('.intro [data-try="home"]')
    await frame.locator('.demo-home-frame').waitFor()
    // Default 3-step Zhiyu guide should no longer block Nimi Home preview.
    assert.equal(await frame.locator('.tour-strip').count(), 0)
    assert.equal(await frame.locator('.story-continuity-bar').count(), 0)
    if (mobile) await frame.locator('select').first().selectOption({ label: '应用' })
    else await press(frame.getByRole('button', { name: '应用', exact: true }))
    await press(frame.locator('[data-view-key="catalog:io.github.nimiplatform.note-gen"]'))
    await frame.locator('.kp-note').waitFor()
    await check('#play-title', /Nimi Home \/ NoteGen/i)
    assert.match(await p.locator('[data-detail]').getAttribute('href'), /\/zh\/apps\/note-gen\//)
    if (!mobile) await check('.stage-download', /下载 Nimi Home/)
    // Verify preview dialog has no horizontal clipping and outer controls stay fully inside viewport.
    const layout = await p.evaluate(() => {
      const d = document.querySelector('.preview-dialog')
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
        end: box('[data-end]'),
        share: box('[data-share]'),
        detail: box('[data-detail]'),
      }
    })
    assert.ok(layout.overflow <= 1, 'Preview dialog clipped horizontally: ' + JSON.stringify(layout))
    for (const key of ['end', 'share', 'detail']) {
      const r = layout[key]
      assert.ok(
        r && r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= layout.vw + 1 && r.top >= -1 && r.bottom <= layout.vh + 1,
        'Control out of viewport (' + key + '): ' + JSON.stringify(layout),
      )
    }
    // Verify Home preview internal session note persistence across closing and reopening the app.
    const noteBox = frame.locator('.kp-note textarea')
    await noteBox.fill('Home session note kept across close.')
    await click('[data-share]')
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
    await press(frame.locator('.demo-window-explicit-close'))
    await frame.locator('[data-view-key="catalog:io.github.nimiplatform.note-gen"]').first().waitFor()
    await press(frame.locator('[data-view-key="catalog:io.github.nimiplatform.note-gen"]').first())
    await waitNoteValue('Home session note kept across close.')
    await press(frame.locator('.demo-window-explicit-close'))
    await frame.locator('[data-view-key="catalog:nimi.zhiyu"]').first().waitFor()
    // Unlisted sample stays explorable inside Home with no get-app CTA.
    await press(frame.locator('[data-view-key="catalog:nimi.zhiyu"]').first())
    await frame.locator('[data-demo-app-id="nimi.zhiyu"]').waitFor()
    await p.locator('[data-detail]').waitFor({ state: 'hidden' })
    await check('#play-title', /Nimi Home \/ 织羽/)
    await press(frame.locator('.demo-window-explicit-close'))
    await close()
    assert.equal(await p.locator('.local-work').count(), 0)
    assert.equal(await p.locator('#work-return').count(), 0)
    // Re-opening the shared link keeps the visitor inside Nimi Home preview and restores tab note.
    await p.goto(shared)
    await waitNoteValue('Home session note kept across close.')
    await press(frame.locator('.demo-window-explicit-close'))
    await frame.locator('[data-view-key="catalog:nimi.zhiyu"]').first().waitFor()
    await close()
  })
  await test('observation', async () => {
    await go('zh/collections/fieldnotes/#field')
    await check('.bird-data strong', /^18$/)
    await click('[data-duration="30"]')
    await check('.bird-data strong', /^6$/)
    await click('[data-copy="field"]')
    assert.match(await p.evaluate(() => window.testCopy), /west=30#field/)
    await click('.change-lang')
    await awaitURL(/en\/collections\/fieldnotes\/\?west=30/)
    assert.equal(await p.inputValue('#west'), '30')
  })
  await test('app-boundaries', async () => {
    await go('zh/apps/')
    assert.equal(await p.locator('.app-card [data-try]').count(), 0)
    await go('zh/apps/note-gen/')
    assert.equal(await p.locator('[data-try]').count(), 0)
    assert.equal(
      await p.locator('.product-intro .actions a.pill').first().getAttribute('href'),
      'https://note-gen.nimi.xyz/',
    )
    await go('zh/apps/open-notebook/')
    assert.equal(await p.locator('[data-try]').count(), 0)
    assert.equal(await p.locator('.product-intro .actions a.pill').first().getAttribute('href'), '#install')
    await go('zh/apps/odd-bureau/')
    assert.equal(
      await p.locator('.product-intro .actions a.pill').first().getAttribute('href'),
      'https://odd-bureau.nimi.xyz/',
    )
    await check('.start-spec', /主电脑/)
    await go('zh/apps/deeptutor/')
    assert.equal(
      await p.locator('.product-intro .actions a.pill').first().getAttribute('href'),
      'https://deeptutor.nimi.xyz/',
    )
    await check('.start-spec', /暂未上架桌面安装包/)
    await go('zh/play/')
    await p.waitForURL(/\/zh\/home\/\?try=home/)
    await frame.locator('.demo-home-frame').waitFor()
    await close()
  })
  await test('lab', async () => {
    await go('zh/platform/#lab')
    const lab = p.frameLocator('.lab-frame iframe')
    await press(lab.getByText('玳瑁眼镜', { exact: true }))
    assert.match(await lab.locator('.platform-locate-readout').innerText(), /0.729/)
    await click('[data-zoom-lab]')
    assert.match(await lab.locator('.platform-locate-readout').innerText(), /0.729/)
    await click('[data-zoom-lab]')
    await click('[data-sample-key="image.upscale"]')
    await lab.locator('input[type=range]').press('End')
    assert.equal(await lab.locator('input[type=range]').inputValue(), '94')
    await p.selectOption('[name=sample]', 'video.face_swap')
    await press(lab.locator('.frame-change'))
    await lab.locator('input[type=range]').press('Home')
    assert.equal(await lab.locator('input[type=range]').inputValue(), '6')
    await p.selectOption('[name=sample]', 'audio.separate')
    await press(lab.locator('.signal button'))
    assert.equal(await lab.locator('.signal button').first().getAttribute('aria-pressed'), 'false')
    await click('.change-lang')
    await awaitURL(/en\/platform\/\?sample=audio\.separate/)
    await lab.locator('.signal button').first().waitFor()
  })
  await test('task-fit', async () => {
    await go('zh/discover/#tasks')
    await click('a[href*="/tasks/character/"]')
    await awaitURL(/tasks\/character/)
    await check('.route-choices h2', /角色工坊/)
    assert.equal(await p.locator('.route-choices [data-try]').count(), 0)
    await click('a[href*="/compare/"]')
    await p.waitForURL(/compare/)
    await wait('[data-verdict] div')
    await p.selectOption('.task-picker [name=device]', 'mac')
    await check('[data-verdict]', /没有对应发行版/)
    const known = p.locator('.slot-options input[value="text.generate"]')
    assert.ok(await known.isChecked())
    await click('.slot-clear')
    assert.equal(await known.isChecked(), false)
    await click('.slot-options input[value="text.generate"]')
    await check('.matches', /自然朗读/)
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
