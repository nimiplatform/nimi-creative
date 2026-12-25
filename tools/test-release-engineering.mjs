#!/usr/bin/env node
// Automated regression & negative-case test suite for Nimi Creative long-term release engineering.
// Proves:
// 1. PRs, main pushes, all 3 historical v1.0.0 baseline tags, malformed/cross-domain/lightweight/unmerged tags are blocked.
// 2. Pre-approval UUID snapshot (`snapshotDocsProductionPointer` / `snapshotDocsRollbackPointer`) and post-approval
//    mandatory UUID re-check (`requireExpectedPreviousDeploymentId: true`) stop immediately if missing or if production moved.
// 3. Unified `dist/`-prefixed `distTreeSha256` matches CF0/CF2 (`5ed90959…`), and `evaluateDocsProductionPreflight`
//    skips duplicate deployments by default for same-tag, newer-tag, AND manual W1 baseline when content is identical.
// 4. Historical rollback verification resolves and verifies the target deployment's own audited artifact (search chunks,
//    hashed CSS, and content digests) via archive or detached historical Git worktree even when `HEAD` has moved on,
//    and rejects mismatched `HEAD` reference dists.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import {
  computeColonTreeSha256,
  computeDocsDistTreeSha256,
  computeTreeSha256,
  createDeterministicTarGz,
  extractAndVerifyTarGz,
  sha256,
  validateReleaseAdmission,
} from './release-lib.mjs'
import {
  assertNoProductionWriteCredentials,
  DOCS_ORIGIN,
  evaluateDocsProductionPreflight,
  executeDocsProductionRollback,
  LEGACY_PRE_W1_DOCS_DEPLOYMENT_ID,
  LEGACY_PRE_W1_DOCS_SOURCE_GIT_SHA,
  requireCloudflareCredentials,
  resolveDocsDeploymentIdentity,
  resolveHistoricalRollbackReference,
  snapshotDocsProductionPointer,
  snapshotDocsRollbackPointer,
  validateDocsPreviewBranch,
  validateDocsRollbackTarget,
  verifyProductionCustomDomainWithRetry,
  W1_DOCS_CANDIDATE_TREE_SHA256,
  W1_DOCS_DIST_TREE_SHA256,
  W1_DOCS_LEGACY_UNPREFIXED_DIST_TREE_SHA256,
  W1_DOCS_LIVE_DEPLOYMENT_ID,
  W1_DOCS_SOURCE_GIT_SHA,
} from '../docs/tools/pages-release.mjs'
import { inspectVerifiedDist, verifyLiveOrigin } from '../docs/tools/verify-deploy.mjs'

let passed = 0
async function check(name, fn) {
  await fn()
  passed += 1
  console.log(`OK ${name}`)
}

function writeSyntheticDocsDist(distDir, tagToken) {
  fs.rmSync(distDir, { recursive: true, force: true })
  fs.mkdirSync(path.join(distDir, 'assets/chunks'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'zh/start'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'start'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'guide'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'zh/guide'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'build'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'zh/build'), { recursive: true })
  fs.mkdirSync(path.join(distDir, 'practice'), { recursive: true })

  const machineNames = [
    'agent',
    'start/develop-with-ai',
    'guide/versions',
    'zh/agent',
    'zh/start/develop-with-ai',
    'zh/guide/versions',
    'build/independence',
    'zh/build/independence',
    'guide/continue',
    'zh/guide/continue',
    'guide/leave',
    'zh/guide/leave',
  ]
  const documents = []
  for (const name of machineNames) {
    const mdBody = `# ${name} (${tagToken})\n\nDeterministic machine content for ${tagToken}.\n`
    fs.writeFileSync(path.join(distDir, `${name}.md`), mdBody)
    documents.push({
      url: `https://docs.nimi.ai/${name}.md`,
      sha256: sha256(Buffer.from(mdBody)),
    })
  }

  fs.writeFileSync(
    path.join(distDir, 'index.html'),
    `<!doctype html><html lang="en"><head><link rel="canonical" href="https://docs.nimi.ai/"></head><body><!--email_off--><div id="app">Home ${tagToken}</div><!--/email_off--></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'zh/index.html'),
    `<!doctype html><html lang="zh-CN"><head><link rel="canonical" href="https://docs.nimi.ai/zh/"></head><body><!--email_off--><div id="app">首页 ${tagToken}</div><!--/email_off--></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, '404.html'),
    `<!doctype html><html lang="en"><head><meta name="robots" content="noindex"></head><body><h1>404 Not Found (${tagToken})</h1></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'agent.html'),
    `<!doctype html><html lang="en"><head><link rel="canonical" href="https://docs.nimi.ai/agent"></head><body><!--email_off--><div id="app">Nimi Agent ${tagToken}</div><!--/email_off--></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'zh/agent.html'),
    `<!doctype html><html lang="zh-CN"><head><link rel="canonical" href="https://docs.nimi.ai/zh/agent"></head><body><!--email_off--><div id="app">Nimi Agent ZH ${tagToken}</div><!--/email_off--></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'start/develop-with-ai.html'),
    `<!doctype html><html lang="en"><head><link rel="canonical" href="https://docs.nimi.ai/start/develop-with-ai"></head><body><h2 id="audit">Audit</h2><h2 id="create">Create ${tagToken}</h2></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'zh/start/develop-with-ai.html'),
    `<!doctype html><html lang="zh-CN"><head><link rel="canonical" href="https://docs.nimi.ai/zh/start/develop-with-ai"></head><body><h2 id="audit">审视</h2><h2 id="create">创建 ${tagToken}</h2></body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'guide/second-app.html'),
    `<!doctype html><html lang="en"><body>bookstore-en.md Open Notebook ${tagToken}</body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'zh/guide/second-app.html'),
    `<!doctype html><html lang="zh-CN"><body>bookstore-zh.md Open Notebook ${tagToken}</body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'philosophy.html'),
    `<!doctype html><html lang="en"><body><h2 id="thesis">T</h2><h2 id="p5">P5</h2><h2 id="p8">P8</h2><h2 id="self-test">S</h2><a href="https://nimi.ai/en/vision/">Vision</a> ${tagToken}</body></html>\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'zh/philosophy.html'),
    `<!doctype html><html lang="zh-CN"><body><h2 id="thesis">T</h2><h2 id="p5">P5</h2><h2 id="p8">P8</h2><h2 id="self-test">S</h2><a href="https://nimi.ai/zh/vision/">Vision</a> ${tagToken}</body></html>\n`,
  )
  for (const extraHtml of [
    'guide/versions.html',
    'zh/guide/versions.html',
    'build/independence.html',
    'zh/build/independence.html',
    'guide/continue.html',
    'zh/guide/continue.html',
    'guide/leave.html',
    'zh/guide/leave.html',
  ]) {
    fs.writeFileSync(path.join(distDir, extraHtml), `<!doctype html><html><body>${extraHtml} ${tagToken}</body></html>\n`)
  }

  fs.writeFileSync(
    path.join(distDir, 'llms.txt'),
    `# Nimi Docs (${tagToken})\n- [Versions](https://docs.nimi.ai/versions.json)\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'versions.json'),
    JSON.stringify({ packages: { sdk: tagToken }, documents }, null, 2) + '\n',
  )
  fs.writeFileSync(path.join(distDir, 'sections.json'), JSON.stringify({ '/': { p8: 'p8' }, tagToken }) + '\n')
  fs.writeFileSync(path.join(distDir, 'hashmap.json'), JSON.stringify({ 'index.md': tagToken }) + '\n')
  fs.writeFileSync(
    path.join(distDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="utf-8"?><urlset><url><loc>https://docs.nimi.ai/</loc></url><url><loc>https://docs.nimi.ai/zh/</loc></url></urlset>\n`,
  )
  fs.writeFileSync(path.join(distDir, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://docs.nimi.ai/sitemap.xml\n')
  fs.writeFileSync(
    path.join(distDir, '_headers'),
    '/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src \'self\'; frame-ancestors \'none\'\n',
  )
  fs.writeFileSync(
    path.join(distDir, 'practice/bookstore-en.md'),
    `# Bookstore Practice EN (${tagToken})\nBuild a clean local bookstore exercise for ${tagToken}.\n`,
  )
  fs.writeFileSync(
    path.join(distDir, 'practice/bookstore-zh.md'),
    `# 书店练习 ZH (${tagToken})\n构建一份干净的本地书店练习（版本 ${tagToken}）。\n`,
  )
  fs.writeFileSync(
    path.join(distDir, `assets/style.${tagToken}.css`),
    `/* CSS for ${tagToken} */\nbody { color: #111; --ver: "${tagToken}"; }\n`,
  )
  fs.writeFileSync(
    path.join(distDir, `assets/chunks/en.data.${tagToken}.js`),
    `export const searchEn = ${JSON.stringify({ version: tagToken, items: Array.from({ length: 10 }, (_, i) => `en-${tagToken}-${i}`) })};\n`,
  )
  fs.writeFileSync(
    path.join(distDir, `assets/chunks/zh.data.${tagToken}.js`),
    `export const searchZh = ${JSON.stringify({ version: tagToken, items: Array.from({ length: 10 }, (_, i) => `zh-${tagToken}-${i}`) })};\n`,
  )
  return computeDocsDistTreeSha256(distDir)
}

function startStaticDocsTestServer(distDir) {
  const mimeFor = (p) => {
    if (p.endsWith('.html')) return 'text/html; charset=utf-8'
    if (p.endsWith('.md')) return 'text/markdown; charset=utf-8'
    if (p.endsWith('.json')) return 'application/json; charset=utf-8'
    if (p.endsWith('.txt')) return 'text/plain; charset=utf-8'
    if (p.endsWith('.xml')) return 'application/xml; charset=utf-8'
    if (p.endsWith('.js')) return 'application/javascript; charset=utf-8'
    if (p.endsWith('.css')) return 'text/css; charset=utf-8'
    return 'application/octet-stream'
  }

  const server = http.createServer((req, res) => {
    const u = new URL(req.url || '/', 'http://127.0.0.1')
    if (u.pathname === '/zh') {
      res.writeHead(308, { Location: '/zh/' })
      res.end()
      return
    }
    let rel = u.pathname.replace(/^\/+/u, '')
    if (rel === '' || u.pathname.endsWith('/')) rel += 'index.html'
    let full = path.join(distDir, rel)
    if (!fs.existsSync(full) && !path.extname(rel) && fs.existsSync(full + '.html')) {
      full += '.html'
    }
    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
      const body404 = fs.readFileSync(path.join(distDir, '404.html'))
      res.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
      })
      res.end(body404)
      return
    }
    const body = fs.readFileSync(full)
    const isImmutable = rel.startsWith('assets/')
    res.writeHead(200, {
      'Content-Type': mimeFor(full),
      'Cache-Control': isImmutable ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
    })
    res.end(body)
  })

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolve({
        origin: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(() => r())),
      })
    })
  })
}

// 1. Negative & positive release admission tests
await check('blocks pull_request and main branch pushes from release admission', () => {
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

await check('blocks all three historical v1.0.0 baseline tags across push and manual workflow_dispatch', () => {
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

await check('blocks malformed, cross-domain, <=1.0.0, and unauthorized-repo tags', () => {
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

await check('enforces annotated Git tag, exact HEAD match, and main-branch reachability in real Git sandbox', () => {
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

// 2. Preview branch & least-privilege read/write credential separation tests
await check('enforces explicit non-web preview branch names and separates read-only vs write Cloudflare credentials', () => {
  for (const forbidden of ['', 'web', 'main', 'master', 'production', 'prod', 'feature/foo']) {
    assert.throws(() => validateDocsPreviewBranch(forbidden))
  }
  assert.equal(validateDocsPreviewBranch('preview-pr-42'), 'preview-pr-42')

  const validAcct = '0123456789abcdef0123456789abcdef'
  const readTok = 'cf_readonly_token_1234567890'
  assert.throws(() => requireCloudflareCredentials({}), /CLOUDFLARE_ACCOUNT_ID/)
  assert.throws(
    () => requireCloudflareCredentials({ CLOUDFLARE_ACCOUNT_ID: validAcct, CLOUDFLARE_PAGES_READ_TOKEN: readTok }),
    /CLOUDFLARE_API_TOKEN/,
  )
  const roCreds = requireCloudflareCredentials(
    { CLOUDFLARE_ACCOUNT_ID: validAcct, CLOUDFLARE_PAGES_READ_TOKEN: readTok },
    { allowReadOnlyToken: true },
  )
  assert.equal(roCreds.apiToken, readTok)
  assert.equal(roCreds.isReadOnlyToken, true)
})

// 3. Problem 1 & Problem 2: Mandatory pre/post-approval UUID snapshot protection + unified content idempotency & W1 baseline mapping
await check('enforces mandatory pre/post-approval UUID snapshot lock and aborts when production changes during approval', () => {
  const treeNew = 'b'.repeat(64)
  const uuidBeforeApproval = W1_DOCS_LIVE_DEPLOYMENT_ID
  const uuidConcurrentRelease = '11111111-2222-3333-4444-555555555555'

  const projectBeforeApproval = {
    name: 'nimi-doc',
    production_branch: 'web',
    canonical_deployment: {
      id: uuidBeforeApproval,
      deployment_trigger: {
        metadata: {
          commit_hash: W1_DOCS_SOURCE_GIT_SHA,
          commit_message: 'nimi-creative Docs W1 20261223 tree 93dfe07493b4',
        },
      },
    },
  }

  // Step 1 (before approval): snapshot actual live production UUID
  const preSnap = snapshotDocsProductionPointer({
    remoteProject: projectBeforeApproval,
    requestedTag: 'docs/v1.0.1',
    requestedDistTreeSha256: treeNew,
  })
  assert.equal(preSnap.preApprovalDeploymentId, uuidBeforeApproval)
  assert.equal(preSnap.action, 'deploy')

  // Caller expected UUID mismatch caught immediately before approval
  assert.throws(
    () =>
      snapshotDocsProductionPointer({
        remoteProject: projectBeforeApproval,
        requestedTag: 'docs/v1.0.1',
        requestedDistTreeSha256: treeNew,
        callerExpectedDeploymentId: uuidConcurrentRelease,
      }),
    /does not match caller expected_previous_deployment_id/,
  )

  // Step 2 (post-approval): missing mandatory pre-approval UUID MUST fail
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: projectBeforeApproval,
        requestedTag: 'docs/v1.0.1',
        requestedDistTreeSha256: treeNew,
        expectedPreviousDeploymentId: '',
        requireExpectedPreviousDeploymentId: true,
      }),
    /Missing mandatory pre-approval canonical_deployment UUID snapshot/,
  )

  // Step 2 (post-approval): if concurrent deployment changed canonical_deployment.id while awaiting approval -> HARD STOP
  const projectAfterConcurrentChange = {
    ...projectBeforeApproval,
    canonical_deployment: {
      id: uuidConcurrentRelease,
      deployment_trigger: {
        metadata: { commit_message: `docs/v1.0.1 tree ${'c'.repeat(64)}` },
      },
    },
  }
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: projectAfterConcurrentChange,
        requestedTag: 'docs/v1.0.2',
        requestedDistTreeSha256: treeNew,
        expectedPreviousDeploymentId: preSnap.preApprovalDeploymentId,
        requireExpectedPreviousDeploymentId: true,
      }),
    /changed while awaiting approval/,
  )

  // Step 2 (post-approval): unchanged UUID passes cleanly
  const postDecision = evaluateDocsProductionPreflight({
    remoteProject: projectBeforeApproval,
    requestedTag: 'docs/v1.0.1',
    requestedDistTreeSha256: treeNew,
    expectedPreviousDeploymentId: preSnap.preApprovalDeploymentId,
    requireExpectedPreviousDeploymentId: true,
  })
  assert.equal(postDecision.action, 'deploy')
  assert.equal(postDecision.previousDeploymentId, uuidBeforeApproval)
})

await check('unifies dist/-prefixed distTreeSha256 with CF2 and skips duplicate deploys across same tag, newer tag, and manual W1 baseline', () => {
  const treeA = 'a'.repeat(64)
  const treeB = 'b'.repeat(64)
  const liveUuid = W1_DOCS_LIVE_DEPLOYMENT_ID

  // Real manual W1 deployment currently live on Cloudflare Pages `nimi-doc` (from CF2)
  const liveW1ManualProject = {
    name: 'nimi-doc',
    production_branch: 'web',
    canonical_deployment: {
      id: liveUuid,
      deployment_trigger: {
        metadata: {
          commit_hash: W1_DOCS_SOURCE_GIT_SHA,
          commit_message: 'nimi-creative Docs W1 20261223 tree 93dfe07493b4',
        },
      },
    },
  }

  const resolvedW1 = resolveDocsDeploymentIdentity(liveW1ManualProject.canonical_deployment)
  assert.equal(resolvedW1.tag, 'docs/v1.0.0')
  assert.equal(resolvedW1.version, '1.0.0')
  assert.equal(resolvedW1.distTreeSha256, W1_DOCS_DIST_TREE_SHA256)
  assert.equal(resolvedW1.candidateTreeSha256, W1_DOCS_CANDIDATE_TREE_SHA256)

  // Case 1: Manual W1 baseline is live + docs/v1.0.1 has IDENTICAL W1 content -> MUST skip-identical by default!
  for (const equivalentW1Digest of [
    W1_DOCS_DIST_TREE_SHA256,
    W1_DOCS_CANDIDATE_TREE_SHA256,
    W1_DOCS_LEGACY_UNPREFIXED_DIST_TREE_SHA256,
  ]) {
    const skipW1 = evaluateDocsProductionPreflight({
      remoteProject: liveW1ManualProject,
      requestedTag: 'docs/v1.0.1',
      requestedDistTreeSha256: equivalentW1Digest,
      expectedPreviousDeploymentId: liveUuid,
      requireExpectedPreviousDeploymentId: true,
    })
    assert.equal(skipW1.action, 'skip-identical')
    assert.equal(skipW1.reason, 'same-content-as-historical-baseline')
    assert.equal(skipW1.liveTag, 'docs/v1.0.0')
    assert.equal(skipW1.liveDistTree, W1_DOCS_DIST_TREE_SHA256)
  }

  const automatedV101Project = {
    name: 'nimi-doc',
    production_branch: 'web',
    canonical_deployment: {
      id: '22222222-3333-4444-5555-666666666666',
      deployment_trigger: {
        metadata: { commit_message: `docs/v1.0.1 tree ${treeA}` },
      },
    },
  }

  // Case 2: Same tag + same content -> skip-identical
  const skipSameTag = evaluateDocsProductionPreflight({
    remoteProject: automatedV101Project,
    requestedTag: 'docs/v1.0.1',
    requestedDistTreeSha256: treeA,
  })
  assert.equal(skipSameTag.action, 'skip-identical')
  assert.equal(skipSameTag.reason, 'same-tag-and-content')

  // Case 3: DIFFERENT newer tag (docs/v1.0.2) + SAME content (treeA) -> MUST skip-identical by default!
  const skipNewerTagSameContent = evaluateDocsProductionPreflight({
    remoteProject: automatedV101Project,
    requestedTag: 'docs/v1.0.2',
    requestedDistTreeSha256: treeA,
  })
  assert.equal(skipNewerTagSameContent.action, 'skip-identical')
  assert.equal(skipNewerTagSameContent.reason, 'same-content-already-live')
  assert.equal(skipNewerTagSameContent.liveTag, 'docs/v1.0.1')

  // Conflict cases still strictly blocked:
  // Same tag + different content -> Conflict
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: automatedV101Project,
        requestedTag: 'docs/v1.0.1',
        requestedDistTreeSha256: treeB,
      }),
    /Conflict: docs\/v1\.0\.1 is already live/,
  )
  // Older downgrade tag (even with identical content) -> Conflict
  const automatedV103Project = {
    ...automatedV101Project,
    canonical_deployment: {
      id: '33333333-4444-5555-6666-777777777777',
      deployment_trigger: {
        metadata: { commit_message: `docs/v1.0.3 tree ${treeA}` },
      },
    },
  }
  assert.throws(
    () =>
      evaluateDocsProductionPreflight({
        remoteProject: automatedV103Project,
        requestedTag: 'docs/v1.0.2',
        requestedDistTreeSha256: treeA,
      }),
    /serves newer docs\/v1\.0\.3/,
  )
})

// 4. Rollback target validation, pre/post-approval rollback UUID guard, and baseline mismatch guard
await check('blocks invalid, preview, failed, wrong-project, baseline-mismatched, or concurrent-drifted rollback requests', () => {
  const activeV102Id = '88888888-4444-4444-8888-999999999999'
  const w1Target = {
    id: W1_DOCS_LIVE_DEPLOYMENT_ID,
    environment: 'production',
    project_name: 'nimi-doc',
    latest_stage: { status: 'success' },
    deployment_trigger: {
      metadata: {
        commit_hash: W1_DOCS_SOURCE_GIT_SHA,
        commit_message: 'nimi-creative Docs W1 20261223 tree 93dfe07493b4',
      },
    },
  }
  const legacyTarget = {
    id: LEGACY_PRE_W1_DOCS_DEPLOYMENT_ID,
    environment: 'production',
    project_name: 'nimi-doc',
    latest_stage: { status: 'success' },
    deployment_trigger: {
      metadata: { commit_hash: LEGACY_PRE_W1_DOCS_SOURCE_GIT_SHA },
    },
  }

  assert.throws(() => validateDocsRollbackTarget({ target: { id: 'not-a-uuid' } }), /UUID is required/)
  assert.throws(
    () => validateDocsRollbackTarget({ target: { ...w1Target, environment: 'preview' } }),
    /preview deployments are never valid/,
  )
  assert.throws(
    () => validateDocsRollbackTarget({ target: { ...w1Target, project_name: 'nimi' } }),
    /belongs to project "nimi"/,
  )
  assert.throws(
    () => validateDocsRollbackTarget({ target: { ...w1Target, latest_stage: { status: 'failure' } } }),
    /latest_stage\.status="success"/,
  )

  // Baseline era mismatch blocked
  assert.throws(
    () => validateDocsRollbackTarget({ target: legacyTarget, currentCanonicalId: activeV102Id, requestedBaseline: 'current' }),
    /pre-W1 legacy Docs deployment.*cannot verify with --baseline current/,
  )
  assert.throws(
    () => validateDocsRollbackTarget({ target: w1Target, currentCanonicalId: activeV102Id, requestedBaseline: 'legacy' }),
    /v1\.0\.0\+ Docs deployment.*cannot downgrade verification to --baseline legacy/,
  )

  // Auto-detection resolves W1 -> current (with 5ed90959... distTree) and pre-W1 -> legacy
  const snapW1 = snapshotDocsRollbackPointer({
    remoteProject: {
      name: 'nimi-doc',
      production_branch: 'web',
      canonical_deployment: { id: activeV102Id },
    },
    target: w1Target,
  })
  assert.equal(snapW1.preApprovalDeploymentId, activeV102Id)
  assert.equal(snapW1.effectiveBaseline, 'current')
  assert.equal(snapW1.targetIdentity.tag, 'docs/v1.0.0')
  assert.equal(snapW1.targetIdentity.distTreeSha256, W1_DOCS_DIST_TREE_SHA256)

  const snapLegacy = validateDocsRollbackTarget({
    target: legacyTarget,
    currentCanonicalId: activeV102Id,
    expectedPreviousDeploymentId: activeV102Id,
    requireExpectedPreviousDeploymentId: true,
    requestedBaseline: 'auto',
  })
  assert.equal(snapLegacy.effectiveBaseline, 'legacy')

  // Post-approval rollback check blocks missing UUID or concurrent production change during approval
  assert.throws(
    () =>
      validateDocsRollbackTarget({
        target: w1Target,
        currentCanonicalId: activeV102Id,
        expectedPreviousDeploymentId: '',
        requireExpectedPreviousDeploymentId: true,
      }),
    /Missing mandatory pre-approval canonical_deployment UUID snapshot for rollback/,
  )
  assert.throws(
    () =>
      validateDocsRollbackTarget({
        target: w1Target,
        currentCanonicalId: '99999999-4444-4444-8888-999999999999',
        expectedPreviousDeploymentId: activeV102Id,
        requireExpectedPreviousDeploymentId: true,
      }),
    /changed while awaiting rollback approval/,
  )
})

// 5. Problem 3: End-to-end historical rollback verification when target version != current HEAD source version
await check('verifies historical rollback against target version search chunks, CSS & digests while HEAD is on a newer version', async () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-rollback-vers-test-'))
  let server = null
  try {
    const repoDir = path.join(sandbox, 'repo')
    fs.mkdirSync(path.join(repoDir, 'docs/tools'), { recursive: true })
    const git = (...args) => execFileSync('git', args, { cwd: repoDir, encoding: 'utf8' }).trim()
    git('init', '-b', 'main')
    git('config', 'user.name', 'Rollback Test')
    git('config', 'user.email', 'rollback-test@example.invalid')

    // Commit V1 (`docs/v1.0.1`): historical version with HIST101 search chunks, CSS & Markdown digests
    fs.writeFileSync(path.join(repoDir, 'docs/version-token.txt'), 'HIST101\n')
    git('add', '.')
    git('commit', '-m', 'release docs/v1.0.1')
    const v1Sha = git('rev-parse', 'HEAD')
    git('tag', '-a', 'docs/v1.0.1', v1Sha, '-m', 'Docs v1.0.1')

    const v1BundleDir = path.join(sandbox, 'v1-bundle')
    const v1DistDir = path.join(v1BundleDir, 'dist')
    const v1DistTree = writeSyntheticDocsDist(v1DistDir, 'HIST101')
    const v1ArchivePath = path.join(sandbox, 'docs-v1.0.1.tar.gz')
    const v1Packed = createDeterministicTarGz({
      sourceDir: v1BundleDir,
      wrapperName: 'docs-v1.0.1',
      outTarGzPath: v1ArchivePath,
    })

    // Advance `main` (`HEAD`) to V2 (`HEAD102`): completely different search chunk filenames, CSS hash & .md SHA-256s!
    fs.writeFileSync(path.join(repoDir, 'docs/version-token.txt'), 'HEAD102\n')
    git('add', '.')
    git('commit', '-m', 'advance main to HEAD102')
    const v2Sha = git('rev-parse', 'HEAD')
    assert.notEqual(v1Sha, v2Sha)

    const v2HeadDistDir = path.join(sandbox, 'v2-head-dist')
    const v2DistTree = writeSyntheticDocsDist(v2HeadDistDir, 'HEAD102')
    assert.notEqual(v1DistTree, v2DistTree)

    // Simulate live origin AFTER rolling back from V2 to V1 (origin now serves V1 `HIST101` files!)
    server = await startStaticDocsTestServer(v1DistDir)

    const targetV1Deployment = {
      id: 'aaaa1111-2222-3333-4444-555555555555',
      environment: 'production',
      project_name: 'nimi-doc',
      latest_stage: { status: 'success' },
      deployment_trigger: {
        metadata: {
          commit_hash: v1Sha,
          commit_message: `docs/v1.0.1 tree ${v1DistTree}`,
        },
      },
    }
    const targetIdentity = resolveDocsDeploymentIdentity(targetV1Deployment)
    assert.equal(targetIdentity.tag, 'docs/v1.0.1')
    assert.equal(targetIdentity.distTreeSha256, v1DistTree)

    // NEGATIVE 1: Passing current HEAD (`HEAD102`) dist for historical target `HIST101` MUST be rejected before verification!
    await assert.rejects(
      () =>
        resolveHistoricalRollbackReference({
          targetIdentity,
          referenceDist: v2HeadDistDir,
          gitRepoRoot: repoDir,
        }),
      /Reference dist tree mismatch/,
    )

    // NEGATIVE 2: Verifying rolled-back V1 server against HEAD (`HEAD102`) dist fails on mismatched digests/assets!
    await assert.rejects(
      () => verifyLiveOrigin(server.origin, { distDir: v2HeadDistDir, expectNoindex: false }),
      /SHA-256 mismatch|status 404/,
    )

    // POSITIVE 1: Resolving via V1's audited archive (`--reference-archive`) verifies tree & passes live rollback smoke!
    const fromArchive = await resolveHistoricalRollbackReference({
      targetIdentity,
      referenceArchive: v1ArchivePath,
      referenceArchiveSha256: v1Packed.archiveSha256,
      gitRepoRoot: repoDir,
    })
    try {
      assert.equal(fromArchive.source, 'reference-archive')
      assert.equal(fromArchive.distTreeSha256, v1DistTree)
      await verifyLiveOrigin(server.origin, { distDir: fromArchive.distDir, expectNoindex: false })
    } finally {
      fromArchive.cleanup()
    }

    // POSITIVE 2: With NO archive passed and repo HEAD checked out at V2 (`HEAD102`),
    // `resolveHistoricalRollbackReference` checks out V1 (`docs/v1.0.1`) in an isolated detached Git worktree,
    // builds V1's historical dist (`HIST101`), proves `distTreeSha256 === v1DistTree`, and verifies the rolled-back V1 server!
    const fromWorktree = await resolveHistoricalRollbackReference({
      targetIdentity,
      gitRepoRoot: repoDir,
      buildHistoricalWorktree: async (wtDir) => {
        const token = fs.readFileSync(path.join(wtDir, 'docs/version-token.txt'), 'utf8').trim()
        assert.equal(token, 'HIST101', 'Detached worktree must check out historical V1 commit, not V2 HEAD')
        writeSyntheticDocsDist(path.join(wtDir, 'docs/docs/.vitepress/dist'), token)
      },
    })
    try {
      assert.equal(fromWorktree.source, 'historical-git-worktree')
      assert.equal(fromWorktree.resolvedCommit, v1Sha)
      assert.equal(fromWorktree.distTreeSha256, v1DistTree)
      await verifyLiveOrigin(server.origin, { distDir: fromWorktree.distDir, expectNoindex: false })
    } finally {
      fromWorktree.cleanup()
    }

    // Repo HEAD remains untouched on V2 (`HEAD102`)
    assert.equal(git('rev-parse', 'HEAD'), v2Sha)
    assert.equal(fs.readFileSync(path.join(repoDir, 'docs/version-token.txt'), 'utf8').trim(), 'HEAD102')

    // PRIVILEGE SEPARATION 1: Historical download/unpack/install/build MUST be rejected when CLOUDFLARE_API_TOKEN is present!
    assert.throws(
      () => assertNoProductionWriteCredentials({ CLOUDFLARE_API_TOKEN: 'cf_prod_write_secret_token_12345' }),
      /Security boundary violation/,
    )
    assert.throws(
      () => assertNoProductionWriteCredentials({ CLOUDFLARE_PAGES_API_TOKEN: 'cf_pages_write_secret_token_12345' }),
      /Security boundary violation/,
    )
    await assert.rejects(
      () =>
        resolveHistoricalRollbackReference({
          targetIdentity,
          referenceArchive: v1ArchivePath,
          gitRepoRoot: repoDir,
          env: { CLOUDFLARE_API_TOKEN: 'cf_prod_write_secret_token_12345' },
        }),
      /Security boundary violation/,
    )

    // PRIVILEGE SEPARATION 2 & PRE-POST UUID RE-CHECK:
    // Simulate credentialed `executeDocsProductionRollback` consuming pre-staged `v1DistDir`!
    const initialLiveUuid = 'bbbb1111-2222-3333-4444-555555555555'
    const concurrentDriftedUuid = 'cccc1111-2222-3333-4444-555555555555'
    let currentCanonicalUuid = initialLiveUuid
    let rollbackPostCalls = 0

    const mockPagesApi = async (endpoint, method = 'GET') => {
      if (method === 'GET' && endpoint === `/deployments/${targetV1Deployment.id}`) {
        return targetV1Deployment
      }
      if (method === 'GET' && endpoint === '') {
        return {
          name: 'nimi-doc',
          production_branch: 'web',
          canonical_deployment: { id: currentCanonicalUuid },
        }
      }
      if (method === 'POST' && endpoint === `/deployments/${targetV1Deployment.id}/rollback`) {
        rollbackPostCalls += 1
        currentCanonicalUuid = targetV1Deployment.id
        return { id: targetV1Deployment.id }
      }
      throw new Error(`Unexpected mock Pages API call: ${method} ${endpoint}`)
    }

    // (a) Missing `--prepared-dist` in credentialed rollback MUST fail with 0 POST calls
    await assert.rejects(
      () =>
        executeDocsProductionRollback({
          targetUuid: targetV1Deployment.id,
          expectedPreviousDeploymentId: initialLiveUuid,
          requireExpectedPreviousDeploymentId: true,
          preparedDistDir: '',
          verifyOrigin: server.origin,
          pagesApi: mockPagesApi,
        }),
      /requires an already-verified --prepared-dist/,
    )
    assert.equal(rollbackPostCalls, 0)

    // (b) Mismatched `--prepared-dist` (`HEAD102` instead of `HIST101`) MUST fail with 0 POST calls
    await assert.rejects(
      () =>
        executeDocsProductionRollback({
          targetUuid: targetV1Deployment.id,
          expectedPreviousDeploymentId: initialLiveUuid,
          requireExpectedPreviousDeploymentId: true,
          preparedDistDir: v2HeadDistDir,
          verifyOrigin: server.origin,
          pagesApi: mockPagesApi,
        }),
      /Prepared reference distTreeSha256 mismatch/,
    )
    assert.equal(rollbackPostCalls, 0)

    // (c) TOCTOU window test: production UUID matches at post-approval entry, then changes DURING reference verification
    //     right before `POST /rollback` -> MUST abort immediately with 0 POST calls!
    currentCanonicalUuid = initialLiveUuid
    await assert.rejects(
      () =>
        executeDocsProductionRollback({
          targetUuid: targetV1Deployment.id,
          expectedPreviousDeploymentId: initialLiveUuid,
          requireExpectedPreviousDeploymentId: true,
          preparedDistDir: v1DistDir,
          verifyOrigin: server.origin,
          pagesApi: mockPagesApi,
          onAfterReferenceVerified: async () => {
            currentCanonicalUuid = concurrentDriftedUuid
          },
        }),
      /changed after reference verification before rollback API call/,
    )
    assert.equal(rollbackPostCalls, 0, 'POST /rollback must NEVER be called if canonical_deployment changed before POST')

    // (d) Stable production UUID across both entry and pre-POST checks -> executes POST once & verifies historical V1 site!
    currentCanonicalUuid = initialLiveUuid
    const okRollback = await executeDocsProductionRollback({
      targetUuid: targetV1Deployment.id,
      expectedPreviousDeploymentId: initialLiveUuid,
      requireExpectedPreviousDeploymentId: true,
      preparedDistDir: v1DistDir,
      verifyOrigin: server.origin,
      pagesApi: mockPagesApi,
    })
    assert.equal(rollbackPostCalls, 1)
    assert.equal(okRollback.status, 'rolled-back')
    assert.equal(okRollback.previousProductionUuid, initialLiveUuid)
    assert.equal(okRollback.activeProductionUuid, targetV1Deployment.id)
    assert.equal(okRollback.targetDistTreeSha256, v1DistTree)
    assert.equal(okRollback.referenceSource, 'prepared-verified-dist')

    // (e) Post-rollback custom-domain (`DOCS_ORIGIN`) verification retries transient CDN propagation lag,
    //     while non-custom-domain origins stay strict (no retry masking)
    currentCanonicalUuid = initialLiveUuid
    let rollbackCustomAttempts = 0
    const rollbackSleeps = []
    const rollbackLogs = []
    await executeDocsProductionRollback({
      targetUuid: targetV1Deployment.id,
      expectedPreviousDeploymentId: initialLiveUuid,
      requireExpectedPreviousDeploymentId: true,
      preparedDistDir: v1DistDir,
      verifyOrigin: DOCS_ORIGIN,
      pagesApi: mockPagesApi,
      verifyLive: async () => {
        rollbackCustomAttempts += 1
        if (rollbackCustomAttempts < 3) {
          throw new assert.AssertionError({ message: '/agent.md SHA-256 mismatch' })
        }
      },
      verifyRetryOptions: {
        attempts: 4,
        delayMs: 5000,
        sleep: async (ms) => rollbackSleeps.push(ms),
        log: (msg) => rollbackLogs.push(msg),
      },
    })
    assert.equal(rollbackCustomAttempts, 3)
    assert.deepEqual(rollbackSleeps, [5000, 5000])
    assert.equal(rollbackLogs.length, 2)

    currentCanonicalUuid = initialLiveUuid
    let nonCustomAttempts = 0
    await assert.rejects(
      () =>
        executeDocsProductionRollback({
          targetUuid: targetV1Deployment.id,
          expectedPreviousDeploymentId: initialLiveUuid,
          requireExpectedPreviousDeploymentId: true,
          preparedDistDir: v1DistDir,
          verifyOrigin: 'https://ef16fe21.nimi-doc.pages.dev',
          pagesApi: mockPagesApi,
          verifyLive: async () => {
            nonCustomAttempts += 1
            throw new Error('/agent.md SHA-256 mismatch')
          },
          verifyRetryOptions: {
            attempts: 4,
            delayMs: 5000,
            sleep: async () => {
              throw new Error('Non-custom-domain origin must not sleep/retry')
            },
          },
        }),
      /\/agent\.md SHA-256 mismatch/,
    )
    assert.equal(nonCustomAttempts, 1)
  } finally {
    await server?.close()
    fs.rmSync(sandbox, { recursive: true, force: true })
  }
})

await check('verifyProductionCustomDomainWithRetry retries transient CDN propagation mismatches and rethrows final error when exhausted', async () => {
  // 1. Immediate pass performs zero sleeps and zero retry logs
  let immediateCalls = 0
  const immediateSleeps = []
  const immediateLogs = []
  const immediateResult = await verifyProductionCustomDomainWithRetry(
    async () => {
      immediateCalls += 1
      return 'ok-first-try'
    },
    {
      attempts: 6,
      delayMs: 5000,
      sleep: async (ms) => immediateSleeps.push(ms),
      log: (msg) => immediateLogs.push(msg),
    },
  )
  assert.equal(immediateResult, 'ok-first-try')
  assert.equal(immediateCalls, 1)
  assert.deepEqual(immediateSleeps, [])
  assert.deepEqual(immediateLogs, [])

  // 2. Transient stale edge copy (SHA-256 mismatch, then HTTP 502) passes on attempt 3 and logs retries to stderr by default
  let transientCalls = 0
  const transientSleeps = []
  const capturedStderr = []
  const origConsoleError = console.error
  console.error = (...msgArgs) => capturedStderr.push(msgArgs.join(' '))
  try {
    const recovered = await verifyProductionCustomDomainWithRetry(
      async (attempt) => {
        transientCalls += 1
        if (attempt === 1) {
          throw new assert.AssertionError({ message: '/agent.md SHA-256 mismatch\nactual !== expected' })
        }
        if (attempt === 2) {
          throw new Error('/llms.txt status 502')
        }
        return 'ok-after-propagation'
      },
      {
        attempts: 6,
        delayMs: 5000,
        sleep: async (ms) => transientSleeps.push(ms),
      },
    )
    assert.equal(recovered, 'ok-after-propagation')
  } finally {
    console.error = origConsoleError
  }
  assert.equal(transientCalls, 3)
  assert.deepEqual(transientSleeps, [5000, 5000])
  assert.equal(capturedStderr.length, 2)
  assert.match(capturedStderr[0], /attempt 1\/6.*\/agent\.md SHA-256 mismatch.*5000ms/)
  assert.match(capturedStderr[1], /attempt 2\/6.*\/llms\.txt status 502.*5000ms/)

  // 3. Exhausting all attempts throws the exact last error without sleeping after the final attempt
  let exhaustedCalls = 0
  const exhaustedSleeps = []
  const exhaustedLogs = []
  const finalErr = new assert.AssertionError({ message: '/agent.md SHA-256 mismatch (attempt 3)' })
  await assert.rejects(
    () =>
      verifyProductionCustomDomainWithRetry(
        async (attempt) => {
          exhaustedCalls += 1
          if (attempt < 3) throw new Error(`stale edge attempt ${attempt}`)
          throw finalErr
        },
        {
          attempts: 3,
          delayMs: 2500,
          sleep: async (ms) => exhaustedSleeps.push(ms),
          log: (msg) => exhaustedLogs.push(msg),
        },
      ),
    (err) => err === finalErr,
  )
  assert.equal(exhaustedCalls, 3)
  assert.deepEqual(exhaustedSleeps, [2500, 2500])
  assert.equal(exhaustedLogs.length, 2)

  // 4. Invalid retry configuration fails fast
  await assert.rejects(() => verifyProductionCustomDomainWithRetry(async () => {}, { attempts: 0 }), /positive integer/)
  await assert.rejects(() => verifyProductionCustomDomainWithRetry(async () => {}, { delayMs: -1 }), /non-negative number/)
})

await check('enforces workflow privilege separation in docs-cloudflare.yml (zero write secrets in preflight or reference prep)', () => {
  const wfText = fs.readFileSync(new URL('../.github/workflows/docs-cloudflare.yml', import.meta.url), 'utf8')
  const jobBlocks = wfText.split(/\n  (?=[a-z][a-z0-9-]*:\n)/u)
  const findJob = (jobName) => {
    const block = jobBlocks.find((b) => b.startsWith(`${jobName}:\n`) || b.includes(`\n  ${jobName}:\n`))
    assert.ok(block, `Missing job "${jobName}" in docs-cloudflare.yml`)
    return block
  }

  const snapBlock = findJob('snapshot-production-pointer')
  assert.ok(snapBlock.includes('environment: docs-preflight'), 'snapshot-production-pointer must run in docs-preflight')
  assert.ok(
    !snapBlock.includes('CLOUDFLARE_API_TOKEN'),
    'snapshot-production-pointer must use read-only CLOUDFLARE_PAGES_READ_TOKEN only, never CLOUDFLARE_API_TOKEN',
  )

  const prepBlock = findJob('prepare-rollback-reference')
  assert.ok(!prepBlock.includes('environment:'), 'prepare-rollback-reference must run without any privileged cloud environment')
  assert.ok(!prepBlock.includes('CLOUDFLARE_'), 'prepare-rollback-reference must hold ZERO Cloudflare credentials')
  assert.ok(prepBlock.includes('prepare-rollback-reference'), 'prepare-rollback-reference must stage verified dist')

  const rollbackBlock = findJob('rollback-production')
  assert.ok(rollbackBlock.includes('name: docs-production'), 'rollback-production must be gated by docs-production')
  assert.ok(!rollbackBlock.includes('pnpm/action-setup'), 'rollback-production must not install pnpm or build historical code')
  assert.ok(!rollbackBlock.includes('pnpm install'), 'rollback-production must not run dependency installation')
  assert.ok(rollbackBlock.includes('--prepared-dist'), 'rollback-production must consume --prepared-dist only')
})

// 6. Cross-platform archive security & verify-deploy missing search chunk tests
await check('packs deterministic sidecar-free tar.gz and rejects traversal, symlinks, duplicates, AppleDouble & leaked unames on extract', () => {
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

await check('verify-deploy inspectVerifiedDist fails immediately when search chunks are missing and computes dist/-prefixed tree SHA-256', () => {
  const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-dist-test-'))
  try {
    writeSyntheticDocsDist(tmpDist, 'CHK1')
    fs.rmSync(path.join(tmpDist, 'assets/chunks/zh.data.CHK1.js'))
    assert.throws(() => inspectVerifiedDist(tmpDist), /Expected exactly 1 zh search chunk/)

    fs.writeFileSync(path.join(tmpDist, 'assets/chunks/zh.data.CHK1.js'), 'y'.repeat(140))
    const ok = inspectVerifiedDist(tmpDist)
    assert.ok(ok.searchChunks.en && ok.searchChunks.zh)
    assert.equal(ok.cssAssets.length, 1)
    assert.equal(ok.distTreeSha256, computeDocsDistTreeSha256(tmpDist))

    const sampleEntries = [{ path: 'dist/index.html', sha256: sha256(Buffer.from('hello')) }]
    assert.notEqual(computeTreeSha256(sampleEntries), computeColonTreeSha256(sampleEntries))
  } finally {
    fs.rmSync(tmpDist, { recursive: true, force: true })
  }
})

console.log(`All ${passed} release-engineering & negative safety test suites PASSED`)
