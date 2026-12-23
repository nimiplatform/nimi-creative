// Destructive cases only touch newly opened, isolated browser contexts.
import { chromium } from 'playwright'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
const root = process.env.BASE_URL || 'http://localhost:4414'
const results = []
async function example(name, f) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    acceptDownloads: true,
  })
  try {
    p.setDefaultTimeout(6000)
    await f(p)
    results.push(name)
    console.log('OK', name)
  } finally {
    await p.close()
  }
}
try {
  await example('storage-denied', async (p) => {
    await p.addInitScript(() =>
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new Error('disabled')
        },
      }),
    )
    await p.goto(root + '/zh/create/?tab=story#draft')
    await p.locator('[data-pane=story] input').fill('留在纸上的小雨')
    await p.getByText(/无法暂存/).waitFor()
    const [d] = await Promise.all([
      p.waitForEvent('download'),
      p.locator('[data-pane=story] [type=submit]').tap(),
    ])
    const body = await fs.readFile(await d.path(), 'utf8')
    assert.ok(body.includes('留在纸上的小雨'))
    assert.ok(!decodeURIComponent(p.url()).includes('小雨'))
  })
  await example('unavailable-preview', async (p) => {
    await p.goto(root + '/zh/play/?q=Readest&try=missing')
    await p.getByText('找不到这个示例').waitFor()
    await p.locator('[data-end]').tap()
    assert.equal(await p.locator('[name=q]').inputValue(), 'Readest')
    assert.equal(new URL(p.url()).searchParams.has('try'), false)
  })
  await example('registry-offline', async (p) => {
    await p.route('**/previews.json', (r) => r.abort(), { times: 1 })
    await p.goto(root + '/en/?try=home')
    await p.getByText('Preview unavailable').waitFor()
    await p.getByRole('button', { name: 'Retry' }).tap()
    await p.frameLocator('.preview-dialog iframe').locator('.demo-home-frame').waitFor()
    await p.locator('[data-end]').tap()
  })
  await example('failed-interactive-chapter', async (p) => {
    await p.route('**/exhibits/readers-*.js', (route) => route.abort(), { times: 1 })
    await p.goto(root + '/en/developers/#readers')
    await p.locator('[data-exhibit=readers] a').tap()
    await p.locator('[data-dual-a-summarize]').waitFor()
  })
  await example('clipboard-denied-and-reset', async (p) => {
    await p.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await p.goto(root + '/zh/apps/note-gen/?try=io.github.nimiplatform.note-gen')
    const note = p.frameLocator('.preview-dialog iframe').locator('.kp-note textarea')
    await note.fill('draft held here only')
    await p.locator('[data-share]').tap()
    assert.equal(await p.getByLabel('试玩链接', { exact: true }).inputValue(), p.url())
    await p.locator('[data-reload]').tap()
    assert.equal(await note.inputValue(), 'draft held here only')
    await p.locator('[data-reload]').tap()
    await note.waitFor()
    assert.ok(!(await note.inputValue()).includes('draft held here only'))
  })
  await example('reject-corrupt-draft', async (p) => {
    await p.goto(root + '/en/create/?tab=character#draft')
    const title = p.locator('[data-pane=character] input')
    await title.fill('Orion')
    await p.setInputFiles('[data-import]', {
      name: 'broken.md',
      mimeType: 'text/markdown',
      buffer: Buffer.from('<!-- nimi-draft-v1 {} -->\ninvalid'),
    })
    await p.getByText(/Unrecognized Markdown/).waitFor()
    assert.equal(await title.inputValue(), 'Orion')
    await p.locator('[data-pane=character] [data-erase]').tap()
    await p.locator('[data-undo]').tap()
    assert.equal(await title.inputValue(), 'Orion')
  })
} finally {
  await browser.close()
  await fs.mkdir('output', { recursive: true })
  await fs.writeFile('output/recovery.json', JSON.stringify(results, null, 2))
}
