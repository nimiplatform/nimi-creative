// Receive Schema v2 developer engineering basis & toolchain versions for Nimi Docs.
// Never overwrites human-authored Markdown tutorials or Philosophy manuscripts automatically.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const rawArgs = process.argv.slice(2);
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
const source = args.find((a) => !a.startsWith('--'));
if (!source) throw Error('Provide the handoff directory containing latest.json');
const approve = args.includes('--apply');

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const hash = (b) => createHash('sha256').update(b).digest('hex');

const latest = read(path.join(source, 'latest.json'));
assert.equal(latest.schema, 2, 'Expected Schema v2 handoff latest.json');
const base = path.resolve(source, latest.snapshot);
assert.ok(base.startsWith(path.resolve(source, 'snapshots') + path.sep), 'Invalid snapshot path');

const invRaw = fs.readFileSync(path.join(base, 'inventory.json'));
if (latest.inventorySha256) assert.equal(hash(invRaw), latest.inventorySha256, 'inventory.json SHA-256 mismatch');
const invParsed = JSON.parse(invRaw);
const inventoryMap = new Map(
  Array.isArray(invParsed)
    ? invParsed.map((e) => [e.path, e.sha256])
    : Array.isArray(invParsed.files)
      ? invParsed.files.map((e) => [e.path, e.sha256])
      : Object.entries(invParsed),
);

function readVerifiedJson(relPath) {
  const buf = fs.readFileSync(path.join(base, relPath));
  const expected = inventoryMap.get(relPath);
  assert.ok(expected, 'Unlisted file in inventory.json: ' + relPath);
  assert.equal(hash(buf), expected, 'SHA-256 mismatch: ' + relPath);
  return JSON.parse(buf);
}

const currentVersions = read('versions.json');
const currentBasis = read('source-basis.json');
const currentManuscripts = read('tools/manuscripts.json');

const impact = {
  schema: 2,
  snapshot: latest.id,
  sourceRevision: latest.sourceRevision,
  generatedAt: latest.generatedAt,
  packageChanges: {},
  basisSummary: null,
  impactedDocsTopics: [],
  manuscriptsToReview: [],
};

let nextVersions = null;
let nextBasis = null;

const selected = new Set(latest.selectedDomains || Object.keys(latest.domains || {}));
if (selected.has('developer')) {
  const devManifest = readVerifiedJson('developer/manifest.json');
  assert.equal(devManifest.domainDigest, latest.domains.developer.domainDigest, 'developer domainDigest mismatch');
  assert.ok(devManifest.publicVersionsVerified, 'Developer package versions must be npm-verified');

  nextVersions = readVerifiedJson('developer/versions.json');
  assert.deepEqual(nextVersions, latest.packages);
  for (const [pkg, ver] of Object.entries(nextVersions)) {
    if (currentVersions[pkg] !== ver) {
      impact.packageChanges[pkg] = { from: currentVersions[pkg] ?? null, to: ver };
    }
  }

  nextBasis = readVerifiedJson('developer/docs-basis.json');
  impact.basisSummary = nextBasis.summary;
  impact.impactedDocsTopics = nextBasis.impactedTopics || [];

  // Ensure no active authority rule or source object currently bound by Creative Docs pages disappeared silently.
  for (const authId of Object.keys(currentBasis.authority || {})) {
    if (!nextBasis.authority?.[authId]) {
      impact.impactedDocsTopics.push({ type: 'missing-authority', id: authId });
    }
  }
  for (const objPath of Object.keys(currentBasis.objects || {})) {
    if (!nextBasis.objects?.[objPath]) {
      impact.impactedDocsTopics.push({ type: 'missing-source-object', path: objPath });
    }
  }
}

if (selected.has('manuscripts') && fs.existsSync(path.join(base, 'manuscripts/manifest.json'))) {
  const mm = readVerifiedJson('manuscripts/manifest.json');
  assert.equal(mm.domainDigest, latest.domains.manuscripts.domainDigest, 'manuscripts domainDigest mismatch');
  for (const [localKey, remoteName] of [
    ['en/philosophy', 'PHILOSOPHY.md'],
    ['zh/philosophy', 'PHILOSOPHY.zh-CN.md'],
  ]) {
    const remoteSha = mm.files?.[remoteName]?.sha256;
    if (remoteSha && remoteSha !== currentManuscripts.sha256?.[localKey]) {
      impact.manuscriptsToReview.push({
        key: localKey,
        motherFile: mm.files[remoteName].repoPath || remoteName,
        fromSha256: currentManuscripts.sha256?.[localKey] || null,
        toSha256: remoteSha,
      });
    }
  }
}

console.log(JSON.stringify(impact, null, 2));

if (!approve) {
  fs.mkdirSync('output', { recursive: true });
  fs.writeFileSync('output/impact.json', JSON.stringify(impact, null, 2) + '\n');
  console.log('Review output/impact.json. Rerun with --apply to update structured versions.json & source-basis.json.');
} else {
  if (nextVersions) {
    fs.writeFileSync('versions.json', JSON.stringify(nextVersions, null, 2) + '\n');
  }
  if (nextBasis) {
    fs.writeFileSync('source-basis.json', JSON.stringify(nextBasis, null, 2) + '\n');
  }
  console.log('Updated structured Docs engineering facts (versions.json, source-basis.json). Editorial Markdown was untouched.');
}
