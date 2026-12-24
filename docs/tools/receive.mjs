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
const applyBasisOnly = args.includes('--apply-basis-only');
const allowDirtySource = args.includes('--allow-dirty-source');

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const hash = (b) => createHash('sha256').update(b).digest('hex');

const latest = read(path.join(source, 'latest.json'));
assert.equal(latest.schema, 2, 'Expected Schema v2 handoff latest.json');
// Boundary Rule 6: `latest.comparison` is strictly exporter delta history, never current published state.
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

const selected = new Set(latest.selectedDomains || Object.keys(latest.domains || {}));
const workingTreeModified = Boolean(
  latest.workingTreeModified ||
    Object.entries(latest.domains || {}).some(([d, info]) => selected.has(d) && info?.workingTreeModified),
);

const impact = {
  schema: 2,
  snapshot: latest.id,
  offline: Boolean(latest.offline),
  workingTreeModified,
  sourceRevision: latest.sourceRevision,
  generatedAt: latest.generatedAt,
  selectedDomains: [...selected],
  inheritedDomains: latest.inheritedDomains || {},
  publicVersionsVerified: false,
  skillSource: null,
  starterVerified: false,
  packageChanges: {},
  basisSummary: null,
  impactedDocsTopics: [],
  missingBindings: [],
  manuscriptsToReview: [],
  warnings: [...(latest.warnings || [])],
};

let nextVersions = null;
let nextBasis = null;

if (selected.has('developer') && latest.domains?.developer && fs.existsSync(path.join(base, 'developer/manifest.json'))) {
  const devManifest = readVerifiedJson('developer/manifest.json');
  assert.equal(devManifest.domainDigest, latest.domains.developer.domainDigest, 'developer domainDigest mismatch');
  impact.publicVersionsVerified = Boolean(!latest.offline && devManifest.publicVersionsVerified);
  impact.skillSource = devManifest.skillSource || null;
  impact.starterVerified = Boolean(devManifest.starterVerified);

  const candidateVersions = readVerifiedJson('developer/versions.json');
  if (latest.packages) assert.deepEqual(candidateVersions, latest.packages);
  for (const [pkg, ver] of Object.entries(candidateVersions)) {
    if (currentVersions[pkg] !== ver) {
      impact.packageChanges[pkg] = {
        from: currentVersions[pkg] ?? null,
        to: ver,
        npmVerified: impact.publicVersionsVerified,
      };
    }
  }
  if (impact.publicVersionsVerified) {
    nextVersions = candidateVersions;
  }

  nextBasis = readVerifiedJson('developer/docs-basis.json');
  impact.basisSummary = nextBasis.summary;
  // Clone so missing-binding checks never mutate nextBasis.impactedTopics in place.
  impact.impactedDocsTopics = [...(nextBasis.impactedTopics || [])];

  // Ensure no active authority rule or source object currently bound by Creative Docs pages disappeared silently.
  for (const authId of Object.keys(currentBasis.authority || {})) {
    if (!nextBasis.authority?.[authId]) {
      const entry = { type: 'missing-authority', id: authId };
      impact.missingBindings.push(entry);
      impact.impactedDocsTopics.push(entry);
    }
  }
  for (const objPath of Object.keys(currentBasis.objects || {})) {
    if (!nextBasis.objects?.[objPath]) {
      const entry = { type: 'missing-source-object', path: objPath };
      impact.missingBindings.push(entry);
      impact.impactedDocsTopics.push(entry);
    }
  }
}

function resolveManuscriptsDomain() {
  if (selected.has('manuscripts') && fs.existsSync(path.join(base, 'manuscripts/manifest.json'))) {
    const mm = readVerifiedJson('manuscripts/manifest.json');
    assert.equal(mm.domainDigest, latest.domains.manuscripts.domainDigest, 'manuscripts domainDigest mismatch');
    return mm;
  }
  const inherited = latest.inheritedDomains?.manuscripts;
  if (inherited?.inheritedFromSnapshotId) {
    const originBase = path.resolve(source, 'snapshots', inherited.inheritedFromSnapshotId);
    const originManifestPath = path.join(originBase, 'manuscripts/manifest.json');
    const originInvPath = path.join(originBase, 'inventory.json');
    if (fs.existsSync(originManifestPath) && fs.existsSync(originInvPath)) {
      const invParsed = JSON.parse(fs.readFileSync(originInvPath, 'utf8'));
      const invMap = new Map(
        Array.isArray(invParsed)
          ? invParsed.map((e) => [e.path, e.sha256])
          : Array.isArray(invParsed.files)
            ? invParsed.files.map((e) => [e.path, e.sha256])
            : Object.entries(invParsed),
      );
      const buf = fs.readFileSync(originManifestPath);
      assert.equal(hash(buf), invMap.get('manuscripts/manifest.json'), 'Inherited manuscripts/manifest.json SHA-256 mismatch');
      const mm = JSON.parse(buf);
      assert.equal(mm.domainDigest, inherited.domainDigest, 'Inherited manuscripts domainDigest mismatch');
      return mm;
    }
  }
  return null;
}

const mm = resolveManuscriptsDomain();
if (mm) {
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

if (!approve && !applyBasisOnly) {
  fs.mkdirSync('output', { recursive: true });
  fs.writeFileSync('output/impact.json', JSON.stringify(impact, null, 2) + '\n');
  console.log('Review output/impact.json. Rerun with --apply (online verified) or --apply-basis-only (clean-commit source-basis.json only).');
} else {
  if (workingTreeModified && !allowDirtySource) {
    throw Error(
      'Refusing to apply Docs facts from a dirty main-repo working tree (workingTreeModified=true). Commit main-repo changes or pass --allow-dirty-source for local rehearsal.',
    );
  }
  if (impact.missingBindings.length > 0) {
    throw Error(
      `Refusing to overwrite source-basis.json with ${impact.missingBindings.length} unresolved active Docs binding(s): ${JSON.stringify(impact.missingBindings)}`,
    );
  }
  if (approve && !applyBasisOnly) {
    assert.ok(
      selected.has('developer') && impact.publicVersionsVerified,
      'Developer package versions must be npm-verified online before running --apply (use --apply-basis-only to refresh clean repo source-basis.json without altering versions.json)',
    );
  }
  const written = [];
  if (approve && !applyBasisOnly && nextVersions) {
    fs.writeFileSync('versions.json', JSON.stringify(nextVersions, null, 2) + '\n');
    written.push('versions.json');
  }
  if (nextBasis) {
    fs.writeFileSync('source-basis.json', JSON.stringify(nextBasis, null, 2) + '\n');
    written.push('source-basis.json');
  }
  assert.ok(written.length > 0, 'Nothing eligible to apply from selected domains');
  console.log(`Updated structured Docs engineering facts (${written.join(', ')}). Editorial Markdown was untouched.`);
}
