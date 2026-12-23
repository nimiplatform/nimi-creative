// Independent verifier and synchronizer for root Philosophy & Vision mother texts across Web and Docs.
// Keeps mother bytes 100% verbatim, validates symmetric anchors and chapter structure, and blocks rollback.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const rawArgs = process.argv.slice(2)
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs
const source = args.find((a) => !a.startsWith('--'))
if (!source) throw Error('Provide the Schema v2 handoff directory containing latest.json')
const approve = args.includes('--apply')

const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const sha256 = (b) => createHash('sha256').update(b).digest('hex')

const latest = readJson(path.join(source, 'latest.json'))
assert.equal(latest.schema, 2, 'Expected Schema v2 handoff latest.json')
const base = path.resolve(source, latest.snapshot)
assert.ok(base.startsWith(path.resolve(source, 'snapshots') + path.sep), 'Invalid snapshot path')

const mmBuf = fs.readFileSync(path.join(base, 'manuscripts/manifest.json'))
const mm = JSON.parse(mmBuf)
assert.equal(mm.domainDigest, latest.domains?.manuscripts?.domainDigest, 'manuscripts domainDigest mismatch')

const EXPECTED_PHILOSOPHY_ANCHORS = [
  'thesis',
  'theses',
  't1',
  't2',
  't3',
  't4',
  't5',
  't6',
  'foundation',
  'late-binding',
  'continuity-dimensions',
  'delegation',
  'multi-party',
  'principles',
  'p1',
  'p2',
  'p3',
  'p4',
  'p5',
  'p6',
  'p7',
  'p8',
  'evolution',
  'layers',
  'open-tech',
  'self-test',
]

const targets = [
  { key: 'en/philosophy', mother: 'PHILOSOPHY.md', webFile: 'content/en/philosophy.md', docsFile: '../docs/docs/philosophy.md' },
  { key: 'zh/philosophy', mother: 'PHILOSOPHY.zh-CN.md', webFile: 'content/zh/philosophy.md', docsFile: '../docs/docs/zh/philosophy.md' },
  { key: 'en/vision', mother: 'VISION.md', webFile: 'content/en/vision.md', docsFile: null },
  { key: 'zh/vision', mother: 'VISION.zh-CN.md', webFile: 'content/zh/vision.md', docsFile: null },
]

const verifiedBuffers = new Map()
for (const item of targets) {
  const meta = mm.files?.[item.mother]
  assert.ok(meta, 'Missing mother entry in manuscripts/manifest.json: ' + item.mother)
  const buf = fs.readFileSync(path.join(base, meta.path))
  assert.equal(buf.length, meta.bytes, 'Byte size mismatch: ' + item.mother)
  assert.equal(sha256(buf), meta.sha256, 'SHA-256 mismatch: ' + item.mother)
  const text = buf.toString('utf8')

  if (item.key.endsWith('/philosophy')) {
    const anchors = [...text.matchAll(/^#{2,3}\s+.+ \{#([a-z0-9-]+)\}$/gm)].map((m) => m[1])
    assert.deepEqual(anchors, EXPECTED_PHILOSOPHY_ANCHORS, `Anchor set mismatch in ${item.mother}`)
    assert.ok(!/^## Source Basis\s*$/m.test(text), `${item.mother} must not contain legacy Docs Source Basis footer`)
  } else {
    const h2Count = [...text.matchAll(/^## /gm)].length
    const h3Count = [...text.matchAll(/^### /gm)].length
    assert.equal(h2Count, 6, `${item.mother} expected 6 major chapters, got ${h2Count}`)
    assert.equal(h3Count, 10, `${item.mother} expected 10 subsections, got ${h3Count}`)
  }
  verifiedBuffers.set(item.key, { buf, sha256: meta.sha256, repoPath: meta.repoPath })
}

const webMeta = readJson('content/manuscripts.json')
const docsMeta = readJson('../docs/tools/manuscripts.json')

if (webMeta.asOf && Date.parse(webMeta.asOf) > Date.parse(mm.generatedAt)) {
  throw Error(`Refusing to roll back manuscripts using older snapshot (${mm.generatedAt} < ${webMeta.asOf})`)
}

const diff = targets.map((t) => ({
  key: t.key,
  repoPath: verifiedBuffers.get(t.key).repoPath,
  from: webMeta.sha256[t.key],
  to: verifiedBuffers.get(t.key).sha256,
  changed: webMeta.sha256[t.key] !== verifiedBuffers.get(t.key).sha256,
}))

console.log(
  JSON.stringify(
    {
      snapshot: latest.id,
      sourceRevision: mm.sourceRevision,
      domainDigest: mm.domainDigest,
      generatedAt: mm.generatedAt,
      diff,
    },
    null,
    2,
  ),
)

if (!approve) {
  console.log('Dry-run verification passed. Pass --apply to write verbatim mother texts and digest locks.')
} else {
  for (const item of targets) {
    const { buf } = verifiedBuffers.get(item.key)
    fs.writeFileSync(item.webFile, buf)
    if (item.docsFile) fs.writeFileSync(item.docsFile, buf)
  }

  const nextWebMeta = {
    revision: webMeta.revision,
    sourceSnapshot: latest.id,
    sourceRevision: mm.sourceRevision,
    domainDigest: mm.domainDigest,
    asOf: mm.generatedAt,
    motherPaths: Object.fromEntries(targets.map((t) => [t.key, verifiedBuffers.get(t.key).repoPath])),
    sha256: Object.fromEntries(targets.map((t) => [t.key, verifiedBuffers.get(t.key).sha256])),
  }
  const nextDocsMeta = {
    revision: docsMeta.revision,
    sourceSnapshot: latest.id,
    sourceRevision: mm.sourceRevision,
    domainDigest: mm.domainDigest,
    asOf: mm.generatedAt,
    motherPaths: {
      'zh/philosophy': verifiedBuffers.get('zh/philosophy').repoPath,
      'en/philosophy': verifiedBuffers.get('en/philosophy').repoPath,
    },
    sha256: {
      'zh/philosophy': verifiedBuffers.get('zh/philosophy').sha256,
      'en/philosophy': verifiedBuffers.get('en/philosophy').sha256,
    },
  }
  fs.writeFileSync('content/manuscripts.json', JSON.stringify(nextWebMeta, null, 2) + '\n')
  fs.writeFileSync('../docs/tools/manuscripts.json', JSON.stringify(nextDocsMeta, null, 2) + '\n')
  console.log('Applied root Philosophy & Vision mother texts verbatim to Web and Docs.')
}
