#!/usr/bin/env node
// Automated regression & negative-case test suite for Nimi Creative long-term release engineering.
// Proves PRs, main pushes, all 3 historical v1.0.0 baseline tags, malformed/cross-domain/lightweight/unmerged tags,
// duplicate/conflicting events, missing credentials, unsafe tar archives, missing search chunks, and invalid rollback
// inputs NEVER deploy to production, while future simulated normal releases & rollbacks pass cleanly.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import {
  computeColonTreeSha256,
  computeTreeSha256,
  createDeterministicTarGz,
  extractAndVerifyTarGz,
  sha256,
  validateReleaseAdmission,
} from './release-lib.mjs'
import {
  evaluateDocsProductionPreflight,
  requireCloudflareCredentials,
  validateDocsPreviewBranch,
  validateDocsRollbackTarget,
} from '../docs/tools/pages-release.mjs'
import { inspectVerifiedDist } from '../docs/tools/verify-deploy.mjs'

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`OK ${name}`)
}

// 1. Negative & positive release admission tests (including isolated temporary Git repository)
check('blocks pull_request and main branch pushes from release admission', () => {
  for (const target of ['docs', 'web']) {
    assert.throws(
      () => validateReleaseAdmission({ target, eventName: 'pull_request', ref: 'refs/pull/12/merge', checkGit: false }),
      /Pull requests run check\/build CI only/,
    )
    assert.throws(
      () => validateReleaseAdmission({ target, eventName: 'push', ref: 'refs/heads/main', checkGit: false }),
      /Branch push .* barred/,
    )
    assert.throws(
      () => validateReleaseAdmission({ target, eventName: 'release', ref: 'refs/tags/web/v1.0.1', checkGit: false }),
      /Unsupported trigger event/,
    )
  }
})

check('blocks all three historical v1.0.0 baseline tags across push and manual workflow_dispatch', () => {
  for (const target of ['docs', 'web']) {
    for (const baselineTag of ['docs/v1.0.0', 'web/v1.0.0', 'portal/v1.0.0']) {
      assert.throws(
        () => validateReleaseAdmission({ target, eventName: 'push', ref: `refs/tags/${baselineTag}`, checkGit: false }),
        /permanently excluded/,
      )
      assert.throws(
        () =>
          validateReleaseAdmission({
            target,
            eventName: 'workflow_dispatch',
            ref: 'refs/heads/main',
            inputTag: baselineTag,
            checkGit: false,
          }),
        /permanently excluded/,
      )
    }
  }
})

check('blocks malformed, cross-domain, <=1.0.0, and unauthorized-repo tags', () => {
  const invalidCases = [
    ['docs', 'v1.0.1'],
    ['docs', 'docs/1.0.1'],
    ['docs', 'docs/v1.0'],
    ['docs', 'docs/v1.0.1-rc.1'],
    ['docs', 'docs/v0.9.9'],
    ['docs', 'web/v1.0.1'],
    ['docs', 'portal/v1.0.1'],
    ['web', 'docs/v1.0.1'],
    ['web', 'portal/v1.0.1'],
    ['web', 'web/v0.4.0'],
  ]
  for (const [target, badTag] of invalidCases) {
    assert.throws(
      () => validateReleaseAdmission({ target, eventName: 'push', ref: `refs/tags/${badTag}`, checkGit: false }),
      /Malformed|belongs to|not newer/,
      `Expected ${badTag} to be rejected for ${target}`,
    )
  }
  assert.throws(
    () =>
      validateReleaseAdmission({
        target: 'web',
        eventName: 'push',
        ref: 'refs/tags/web/v1.0.1',
        repository: 'someone-else/fork',
        checkGit: false,
      }),
    /Unauthorized repository/,
  )
})

check('enforces annotated Git tag, exact HEAD match, and main-branch reachability in real Git sandbox', () => {
  const tmpGit = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-rel-git-test-'))
  try {
    const git = (...args) => execFileSync('git', args, { cwd: tmpGit, encoding: 'utf8' }).trim()
    git('init', '-b', 'main')
    git('config', 'user.name', 'Release Test')
    git('config', 'user.email', 'release-test@example.invalid')
    fs.writeFileSync(path.join(tmpGit, 'a.txt'), 'main-1\n')
    git('add', 'a.txt')
    git('commit', '-m', 'main commit 1')
    const mainSha = git('rev-parse', 'HEAD')

    // Lightweight tag must be rejected
    git('tag', 'docs/v1.0.1', mainSha)
    assert.throws(
      () =>
        validateReleaseAdmission({
          target: 'docs',
          eventName: 'push',
          ref: 'refs/tags/docs/v1.0.1',
          headSha: mainSha,
          gitCwd: tmpGit,
          mainBranchRef: 'refs/heads/main',
          checkGit: true,
        }),
      /lightweight tag/,
    )

    // Annotated tag on side branch NOT merged into main must be rejected
    git('checkout', '-b', 'unmerged-side')
    fs.writeFileSync(path.join(tmpGit, 'a.txt'), 'side-branch\n')
    git('commit', '-am', 'unmerged commit')
    const sideSha = git('rev-parse', 'HEAD')
    git('tag', '-a', 'web/v1.0.1', sideSha, '-m', 'Side tag')
    assert.throws(
      () =>
        validateReleaseAdmission({
          target: 'web',
          eventName: 'push',
          ref: 'refs/tags/web/v1.0.1',
          headSha: sideSha,
          gitCwd: tmpGit,
          mainBranchRef: 'refs/heads/main',
          checkGit: true,
        }),
      /not reachable from main branch/,
    )

    // Valid annotated tag on main > v1.0.0 passes cleanly
    git('checkout', 'main')
    git('tag', '-a', 'docs/v1.0.2', mainSha, '-m', 'Valid Docs release')
    const admitted = validateReleaseAdmission({
      target: 'docs',
      eventName: 'push',
      ref: 'refs/tags/docs/v1.0.2',
      headSha: mainSha,
      gitCwd: tmpGit,
      mainBranchRef: 'refs/heads/main',
      checkGit: true,
    })
    assert.equal(admitted.tag, 'docs/v1.0.2')
    assert.equal(admitted.version, '1.0.2')
    assert.equal(admitted.assetPrefix, 'docs-v1.0.2')
    assert.equal(admitted.commitSha, mainSha)

    // Mismatched HEAD SHA rejected
    assert.throws(
      () =>
        validateReleaseAdmission({
          target: 'docs',
          eventName: 'push',
          ref: 'refs/tags/docs/v1.0.2',
          headSha: sideSha,
          gitCwd: tmpGit,
          mainBranchRef: 'refs/heads/main',
          checkGit: true,
        }),
      /does not match annotated tag/,
    )
  } finally {
    fs.rmSync(tmpGit, { recursive: true, force: true })
  }
})

// 2. Preview branch, credentials, preflight idempotency/conflict, and rollback guard tests
check('enforces explicit non-web preview branch names and blocks missing Cloudflare credentials', () => {
  for (const forbidden of ['', 'web', 'main', 'master', 'production', 'prod', 'feature/foo']) {
    assert.throws(() => validateDocsPreviewBranch(forbidden))
  }
  assert.equal(validateDocsPreviewBranch('preview-pr-42'), 'preview-pr-42')

  assert.throws(() => requireCloudflareCredentials({}), /CLOUDFLARE_ACCOUNT_ID/)
  assert.throws(
    () => requireCloudflareCredentials({ CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef', CLOUDFLARE_API_TOKEN: '' }),
    /CLOUDFLARE_API_TOKEN/,
  )
})

check('enforces Pages preflight project/branch checks, idempotent re-run skip, and version/pointer conflict stops', () => {
  const treeA = 'a'.repeat(64)
  const treeB = 'b'.repeat(64)
  const liveUuid = '72c06c90-8137-49d7-a390-7d4ead1f3363'
  const otherUuid = '11111111-2222-3333-4444-555555555555'

  const baseProject = {
    name: 'nimi-doc',
    production_branch: 'web',
    canonical_deployment: {
      id: liveUuid,
      deployment_trigger: {
        metadata: { commit_message: `docs/v1.0.1 tree ${treeA}` },
      },
    },
  }

  // Baseline tag blocked even at preflight layer
  assert.throws(
    () => evaluateDocsProductionPreflight({ remoteProject: baseProject, requestedTag: 'docs/v1.0.0', requestedDistTreeSha256: treeA }),
    /permanently excluded/,
  )

  // Wrong Pages project or wrong production_branch blocked
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: { ...baseProject, production_branch: 'main' },
        requestedTag: 'docs/v1.0.2',
        requestedDistTreeSha256: treeB,
      }),
    /production_branch="web"/,
  )

  // Duplicate / re-run with identical version + distTreeSha256 -> skip-identical (0 deploys)
  const skipRes = evaluateDocsProductionPreflight({
    remoteProject: baseProject,
    requestedTag: 'docs/v1.0.1',
    requestedDistTreeSha256: treeA,
  })
  assert.equal(skipRes.action, 'skip-identical')
  assert.equal(skipRes.previousDeploymentId, liveUuid)

  // Same version with DIFFERENT dist tree -> hard conflict stop
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: baseProject,
        requestedTag: 'docs/v1.0.1',
        requestedDistTreeSha256: treeB,
      }),
    /Conflict: docs\/v1\.0\.1 is already live/,
  )

  // Downgrade tag when newer version is live -> hard conflict stop
  const newerLiveProject = {
    ...baseProject,
    canonical_deployment: {
      id: liveUuid,
      deployment_trigger: { metadata: { commit_message: `docs/v1.0.3 tree ${treeB}` } },
    },
  }
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: newerLiveProject,
        requestedTag: 'docs/v1.0.2',
        requestedDistTreeSha256: treeA,
      }),
    /serves newer docs\/v1\.0\.3/,
  )

  // Concurrent deployment changed canonical_deployment.id while awaiting approval -> hard stop
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: baseProject,
        requestedTag: 'docs/v1.0.2',
        requestedDistTreeSha256: treeB,
        expectedPreviousDeploymentId: otherUuid,
      }),
    /changed while awaiting approval/,
  )

  // Normal forward release docs/v1.0.2 -> deploy
  const deployRes = evaluateDocsProductionPreflight({
    remoteProject: baseProject,
    requestedTag: 'docs/v1.0.2',
    requestedDistTreeSha256: treeB,
    expectedPreviousDeploymentId: liveUuid,
  })
  assert.equal(deployRes.action, 'deploy')
  assert.equal(deployRes.previousDeploymentId, liveUuid)
  assert.equal(deployRes.commitMessage, `docs/v1.0.2 tree ${treeB}`)
})

check('blocks invalid, preview, failed, or wrong-project rollback UUIDs and allows valid production UUID', () => {
  const currentId = '72c06c90-8137-49d7-a390-7d4ead1f3363'
  const prevProdId = 'a93ac7c1-f8cf-4e48-a8cd-356573b7a30a'

  assert.throws(() => validateDocsRollbackTarget({ target: { id: 'not-a-uuid' } }), /UUID is required/)
  assert.throws(
    () =>
      validateDocsRollbackTarget({
        target: { id: prevProdId, environment: 'preview', project_name: 'nimi-doc', latest_stage: { status: 'success' } },
      }),
    /preview deployments are never valid/,
  )
  assert.throws(
    () =>
      validateDocsRollbackTarget({
        target: { id: prevProdId, environment: 'production', project_name: 'nimi', latest_stage: { status: 'success' } },
      }),
    /belongs to project "nimi"/,
  )
  assert.throws(
    () =>
      validateDocsRollbackTarget({
        target: { id: prevProdId, environment: 'production', project_name: 'nimi-doc', latest_stage: { status: 'failure' } },
      }),
    /latest_stage\.status="success"/,
  )

  const okPlan = validateDocsRollbackTarget({
    target: { id: prevProdId, environment: 'production', project_name: 'nimi-doc', latest_stage: { status: 'success' } },
    currentCanonicalId: currentId,
  })
  assert.equal(okPlan.action, 'rollback')
  assert.equal(okPlan.targetId, prevProdId)
  assert.equal(okPlan.previousId, currentId)
})

// 3. Cross-platform archive security & verify-deploy missing search chunk tests
check('packs deterministic sidecar-free tar.gz and rejects traversal, symlinks, duplicates, AppleDouble & leaked unames on extract', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-tar-test-'))
  try {
    const src = path.join(tmpDir, 'src')
    fs.mkdirSync(path.join(src, 'dist'), { recursive: true })
    fs.writeFileSync(path.join(src, '.DS_Store'), 'junk')
    fs.writeFileSync(path.join(src, '._hidden'), 'junk')
    fs.writeFileSync(path.join(src, 'dist/index.html'), '<h1>Hello Nimi</h1>\n')
    const tarA = path.join(tmpDir, 'a.tar.gz')
    const tarB = path.join(tmpDir, 'b.tar.gz')
    const resA = createDeterministicTarGz({ sourceDir: src, wrapperName: 'web-v1.0.1', outTarGzPath: tarA })
    const resB = createDeterministicTarGz({ sourceDir: src, wrapperName: 'web-v1.0.1', outTarGzPath: tarB })
    assert.equal(resA.archiveSha256, resB.archiveSha256, 'Archive packing must be bit-for-bit deterministic')
    assert.equal(resA.fileCount, 1, '.DS_Store and ._* files must be excluded automatically')

    const extracted = extractAndVerifyTarGz({
      tarGzPath: tarA,
      destDir: path.join(tmpDir, 'out'),
      expectedWrapperName: 'web-v1.0.1',
      requireCleanMetadata: true,
    })
    assert.equal(extracted.extractedFiles, 1)

    // Craft malicious tar blocks (traversal, symlink, AppleDouble, leaked uname, duplicate entry)
    function makeCraftedTarGz(entries) {
      const blocks = []
      for (const e of entries) {
        const hdr = Buffer.alloc(512, 0)
        Buffer.from(e.name, 'utf8').copy(hdr, 0)
        hdr.write('0000644\0', 100, 8, 'ascii')
        hdr.write('0000000\0', 108, 8, 'ascii')
        hdr.write('0000000\0', 116, 8, 'ascii')
        const data = Buffer.from(e.body || '', 'utf8')
        hdr.write(data.length.toString(8).padStart(11, '0') + '\0', 124, 12, 'ascii')
        hdr.write('00000000000\0', 136, 12, 'ascii')
        hdr.fill(0x20, 148, 156)
        hdr.write(e.typeflag || '0', 156, 1, 'ascii')
        hdr.write('ustar\0', 257, 6, 'ascii')
        hdr.write('00', 263, 2, 'ascii')
        if (e.uname) Buffer.from(e.uname, 'utf8').copy(hdr, 265)
        let sum = 0
        for (let i = 0; i < 512; i += 1) sum += hdr[i]
        hdr.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii')
        blocks.push(hdr)
        if (data.length > 0) {
          const pad = data.length % 512 === 0 ? 0 : 512 - (data.length % 512)
          blocks.push(data, Buffer.alloc(pad, 0))
        }
      }
      blocks.push(Buffer.alloc(1024, 0))
      const p = path.join(tmpDir, `bad-${Math.random().toString(36).slice(2)}.tar.gz`)
      fs.writeFileSync(p, zlib.gzipSync(Buffer.concat(blocks)))
      return p
    }

    assert.throws(
      () => extractAndVerifyTarGz({ tarGzPath: makeCraftedTarGz([{ name: '../escape.txt', body: 'x' }]), destDir: path.join(tmpDir, 'x1') }),
      /Path traversal/,
    )
    assert.throws(
      () => extractAndVerifyTarGz({ tarGzPath: makeCraftedTarGz([{ name: 'pkg/link', typeflag: '2' }]), destDir: path.join(tmpDir, 'x2') }),
      /Forbidden tar entry typeflag "2"/,
    )
    assert.throws(
      () => extractAndVerifyTarGz({ tarGzPath: makeCraftedTarGz([{ name: 'pkg/._sidecar', body: 'x' }]), destDir: path.join(tmpDir, 'x3') }),
      /Forbidden macOS sidecar/,
    )
    assert.throws(
      () =>
        extractAndVerifyTarGz({
          tarGzPath: makeCraftedTarGz([{ name: 'pkg/a.txt', body: 'x', uname: 'localuser' }]),
          destDir: path.join(tmpDir, 'x4'),
          requireCleanMetadata: true,
        }),
      /Workstation uname leaked/,
    )
    assert.throws(
      () =>
        extractAndVerifyTarGz({
          tarGzPath: makeCraftedTarGz([
            { name: 'pkg/a.txt', body: '1' },
            { name: 'pkg/a.txt', body: '2' },
          ]),
          destDir: path.join(tmpDir, 'x5'),
        }),
      /Duplicate archive member/,
    )
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

check('verify-deploy inspectVerifiedDist fails immediately when search chunks are missing and tree digests stay distinct', () => {
  const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-dist-test-'))
  try {
    for (const f of [
      'index.html',
      'zh/index.html',
      '404.html',
      'llms.txt',
      'versions.json',
      'sections.json',
      'hashmap.json',
      'sitemap.xml',
      'robots.txt',
      '_headers',
      'agent.html',
      'zh/agent.html',
      'philosophy.html',
      'zh/philosophy.html',
      'start/develop-with-ai.html',
      'zh/start/develop-with-ai.html',
      'practice/bookstore-en.md',
      'practice/bookstore-zh.md',
      'assets/style.1234.css',
      'assets/chunks/en.data.1234.js',
    ]) {
      const full = path.join(tmpDist, f)
      fs.mkdirSync(path.dirname(full), { recursive: true })
      fs.writeFileSync(full, 'x'.repeat(120))
    }
    // Missing zh.data.*.js search chunk MUST fail!
    assert.throws(() => inspectVerifiedDist(tmpDist), /Expected exactly 1 zh search chunk/)

    fs.writeFileSync(path.join(tmpDist, 'assets/chunks/zh.data.5678.js'), 'y'.repeat(120))
    const ok = inspectVerifiedDist(tmpDist)
    assert.ok(ok.searchChunks.en && ok.searchChunks.zh)

    // Verify tree digest helpers produce distinct, deterministic SHA-256 digests
    const sampleEntries = [{ path: 'index.html', sha256: sha256(Buffer.from('hello')) }]
    assert.notEqual(computeTreeSha256(sampleEntries), computeColonTreeSha256(sampleEntries))
  } finally {
    fs.rmSync(tmpDist, { recursive: true, force: true })
  }
})

console.log(`All ${passed} release-engineering & negative safety test suites PASSED`)
