// Release drills. Never change the checked-in publication data or the served build.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
fs.mkdirSync('output', { recursive: true })
const root = fs.mkdtempSync('output/edition-')
const get = (file) => fs.readFileSync(root + '/' + file, 'utf8')
const change = (file, fn) => {
  const data = JSON.parse(get(file))
  fn(data)
  fs.writeFileSync(root + '/' + file, JSON.stringify(data))
}
const build = (reason) => {
  const run = spawnSync(process.execPath, ['tools/build.mjs'], { cwd: root, encoding: 'utf8' })
  if (reason) {
    assert.notEqual(run.status, 0)
    assert.match(run.stderr, reason)
  } else assert.equal(run.status, 0, run.stderr)
}
const digest = () =>
  createHash('sha256')
    .update(
      ['zh/apps/', 'en/apps/', 'zh/apps/open-notebook/', 'en/apps/open-notebook/']
        .map((p) => get('dist/' + p + 'index.html'))
        .join(''),
    )
    .digest('hex')
const ok = []
try {
  for (const name of ['src', 'content', 'tools', 'engine/preview-map.json'])
    fs.cpSync(name, root + '/' + name, { recursive: true })
  for (const name of ['engine/apps', 'engine/dist', 'public'])
    fs.symlinkSync(path.resolve(name), root + '/' + name, 'dir')
  const app = 'content/apps/open-notebook.json'
  const zh = 'dist/zh/apps/open-notebook/index.html'
  const target = 'https://open-notebook.nimi.xyz/'
  build()
  assert.ok(get(zh).includes(target))
  const remove = 'io.github.nimiplatform.chatbox'
  change('engine/preview-map.json', (m) => delete m.previews[remove])
  for (const lang of ['zh', 'en']) {
    change('content/' + lang + '/connections.json', (a) => delete a.cast['tang-long'].demo)
    change('content/' + lang + '/portraits.json', (a) => a.reverse())
  }
  build()
  for (const lang of ['zh', 'en']) {
    const pub = 'dist/' + lang + '/'
    const detail = get(pub + 'apps/chatbox/index.html')
    assert.ok(detail.includes('https://chatbox.nimi.xyz/'))
    assert.ok(!detail.includes('data-try="' + remove + '"'))
    const registry = JSON.parse(get(pub + 'previews.json'))
    assert.ok(!registry[remove] && !registry['meet:tang-long'])
    assert.ok(!get(pub + 'characters/tang-long/index.html').includes('data-try="meet:tang-long"'))
  }
  ok.push(
    'published edition without preview',
    'profile without chat',
    'portrait order independent of address',
  )
  change(app, (a) => {
    a.web = null
    a.distribution_modes = ['desktop']
  })
  build()
  for (const lang of ['zh', 'en']) {
    const html = get('dist/' + lang + '/apps/open-notebook/index.html')
    assert.ok(
      html.includes('href="#install"') &&
        html.includes('data-try="io.github.nimiplatform.open-notebook"'),
    )
    assert.ok(!html.includes(target) && !html.includes('data-home-return'))
  }
  ok.push('withdraw web version only')
  change('content/editions.json', (e) => (e['note-gen'].verified = false))
  build()
  for (const lang of ['zh', 'en']) {
    const html = get('dist/' + lang + '/apps/note-gen/index.html')
    assert.ok(html.includes('href="#install"') && !html.includes('https://note-gen.nimi.xyz/'))
    assert.ok(!get('dist/' + lang + '/index.html').includes('https://note-gen.nimi.xyz/'))
  }
  ok.push('pause a guest action and retain desktop')
  change('content/editions.json', (e) => (e['note-gen'].verified = true))
  const guestFile = 'content/guest-tasks.json'
  const realVersion = JSON.parse(get(guestFile))['note-gen'].version
  change(guestFile, (d) => (d['note-gen'].version = 'different'))
  build(/guest scope needs review/)
  change(guestFile, (d) => (d['note-gen'].version = realVersion))
  ok.push('reject a stale guest description for a different release')
  change('content/editions.json', (e) => {
    e['note-gen'].verified = true
    e['note-gen'].checked = '2020-01-01T00:00:00Z'
  })
  build()
  assert.ok(!get('dist/en/apps/note-gen/index.html').includes('https://note-gen.nimi.xyz/'))
  ok.push('suppress expired web observation')
  change('content/releases/index.json', (e) => (e.withdrawn = true))
  build()
  assert.ok(!get('dist/zh/download/index.html').includes('data-installer href'))
  ok.push('suppress a withdrawn Home release')
  const retained = digest()
  change(app, (a) => (a.blocked = true))
  build(/Publication on hold/)
  assert.equal(retained, digest())
  ok.push('reject blocked application')
  change(app, (a) => (a.blocked = false))
  change('content/en/connections.json', (a) => (a.settings.d10.name = 'bad localized reference'))
  build(/Unpaired setting|localized world/)
  assert.equal(retained, digest())
  assert.ok(!fs.readdirSync(root + '/output').length)
  ok.push('reject inconsistent translation and retain last build')
  console.log(ok)
  fs.writeFileSync('output/lifecycle.json', JSON.stringify(ok, null, 2))
} finally {
  fs.rmSync(root, { recursive: true, force: true })
}
