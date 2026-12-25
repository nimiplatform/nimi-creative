#!/usr/bin/env node
// Cloudflare Pages production release, pre/post-approval UUID snapshot guard,
// baseline-compatible content idempotency, preview branch guard, and historical-target rollback controller
// for Nimi Docs (`nimi-doc`, production_branch `web`).
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import {
  collectDocsDistEntries,
  compareSemver,
  computeDocsDistTreeSha256,
  extractAndVerifyTarGz,
  HISTORICAL_BASELINE_TAGS,
  sha256,
} from '../../tools/release-lib.mjs'
import { inspectVerifiedDist, verifyLiveOrigin } from './verify-deploy.mjs'

export const DOCS_PAGES_PROJECT = 'nimi-doc'
export const DOCS_PRODUCTION_BRANCH = 'web'
export const DOCS_ORIGIN = 'https://docs.nimi.ai'

// Canonical historical production baselines on Cloudflare Pages `nimi-doc` (CF0 / CF2).
// Unifies historical W1 494-item candidate wrapper digest (`93dfe074…`, which included old `wrangler.jsonc`)
// with the canonical `dist/`-prefixed deployed 493-item content tree digest (`5ed90959…`).
export const W1_DOCS_LIVE_DEPLOYMENT_ID = '72c06c90-8137-49d7-a390-7d4ead1f3363'
export const W1_DOCS_SOURCE_GIT_SHA = '72eb09551943c73e7faaa189412853cb2b94facd'
export const W1_DOCS_CANDIDATE_TREE_SHA256 = '93dfe07493b494a7b29fea3c1d97c211f8d0f51964e110854a039422322512bb'
export const W1_DOCS_DIST_TREE_SHA256 = '5ed909599eccd0af953d2997a7e6ab6be7c89f124fc0171fb1c346f6ce108d00'
export const W1_DOCS_LEGACY_UNPREFIXED_DIST_TREE_SHA256 =
  'd64942a4037c071f6a7692eeceaee6c66ca1fa41d2a3cceec9bfc9fcdebda548'

export const LEGACY_PRE_W1_DOCS_DEPLOYMENT_ID = 'a93ac7c1-f8cf-4e48-a8cd-356573b7a30a'
export const LEGACY_PRE_W1_DOCS_SOURCE_GIT_SHA = 'b8454b7807bcd5a7ae44bedaea876b4faff4ccdf'

export const KNOWN_DOCS_PRODUCTION_BASELINES = Object.freeze([
  Object.freeze({
    id: 'docs-v1.0.0-w1',
    deploymentIds: Object.freeze([W1_DOCS_LIVE_DEPLOYMENT_ID]),
    tag: 'docs/v1.0.0',
    version: '1.0.0',
    sourceGitSha: W1_DOCS_SOURCE_GIT_SHA,
    commitMessageSnippets: Object.freeze([
      'Docs W1 20261223 tree 93dfe07493b4',
      `tree ${W1_DOCS_CANDIDATE_TREE_SHA256.slice(0, 12)}`,
      `tree ${W1_DOCS_DIST_TREE_SHA256.slice(0, 12)}`,
    ]),
    candidateTreeSha256: W1_DOCS_CANDIDATE_TREE_SHA256,
    distTreeSha256: W1_DOCS_DIST_TREE_SHA256,
    legacyUnprefixedDistTreeSha256: W1_DOCS_LEGACY_UNPREFIXED_DIST_TREE_SHA256,
    baseline: 'current',
  }),
  Object.freeze({
    id: 'pre-w1-main-repo-docs',
    deploymentIds: Object.freeze([LEGACY_PRE_W1_DOCS_DEPLOYMENT_ID]),
    tag: null,
    version: null,
    sourceGitSha: LEGACY_PRE_W1_DOCS_SOURCE_GIT_SHA,
    commitMessageSnippets: Object.freeze([]),
    candidateTreeSha256: null,
    distTreeSha256: null,
    legacyUnprefixedDistTreeSha256: null,
    baseline: 'legacy',
  }),
])

const DEPLOYMENT_UUID_RE = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u
const SHA256_HEX_RE = /^[0-9a-f]{64}$/u
const DOCS_COMMIT_META_RE = /^docs\/v(\d+\.\d+\.\d+)\s+tree\s+([0-9a-f]{64})\b/u
const FORBIDDEN_PREVIEW_BRANCHES = new Set(['web', 'main', 'master', 'production', 'prod', 'live', 'release'])

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const docsRoot = path.resolve(scriptDir, '..')
const repoRoot = path.resolve(docsRoot, '..')

export function validateDocsPreviewBranch(branch) {
  const clean = String(branch || '').trim()
  assert.ok(clean.length > 0, 'Preview deployment requires an explicit non-empty preview branch name')
  if (FORBIDDEN_PREVIEW_BRANCHES.has(clean.toLowerCase())) {
    throw new Error(
      `Branch "${clean}" is forbidden for Docs preview deployments (production branch is "${DOCS_PRODUCTION_BRANCH}")`,
    )
  }
  if (!/^preview-[a-z0-9][a-z0-9._-]{0,48}$/iu.test(clean)) {
    throw new Error(`Docs preview branch must match "preview-<slug>", got "${clean}"`)
  }
  return clean
}

export function requireCloudflareCredentials(env = process.env, { allowReadOnlyToken = false } = {}) {
  const accountId = String(env.CLOUDFLARE_ACCOUNT_ID || '').trim()
  const readOnlyToken = allowReadOnlyToken ? String(env.CLOUDFLARE_PAGES_READ_TOKEN || '').trim() : ''
  const writeToken = String(env.CLOUDFLARE_API_TOKEN || '').trim()
  const apiToken = readOnlyToken || writeToken
  if (!/^[a-f0-9]{32}$/u.test(accountId)) {
    throw new Error('Missing or invalid CLOUDFLARE_ACCOUNT_ID (32-char hex required; unconfigured environment blocked)')
  }
  if (apiToken.length < 20) {
    const expectedVar = allowReadOnlyToken
      ? 'CLOUDFLARE_PAGES_READ_TOKEN or CLOUDFLARE_API_TOKEN'
      : 'CLOUDFLARE_API_TOKEN'
    throw new Error(`Missing or invalid ${expectedVar} (unconfigured environment blocked)`)
  }
  return { accountId, apiToken, isReadOnlyToken: Boolean(readOnlyToken && !writeToken) }
}

/**
 * Enforce strict privilege separation: historical artifact download, archive extraction,
 * dependency installation, and historical worktree builds MUST NEVER run in an environment
 * holding Cloudflare production/preview write tokens.
 */
export function assertNoProductionWriteCredentials(env = process.env) {
  for (const secretName of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_PAGES_API_TOKEN']) {
    if (String(env[secretName] || '').trim().length > 0) {
      throw new Error(
        `Security boundary violation: historical artifact download, unpack, dependency install, and build are forbidden while ${secretName} is present; run prepare-rollback-reference in an unprivileged stage first`,
      )
    }
  }
}

/**
 * Resolve canonical content & version identity of a Cloudflare Pages `nimi-doc` deployment.
 * Supports both automated `docs/vX.Y.Z tree <64-hex>` deployments and known historical baselines (W1 & pre-W1).
 */
export function resolveDocsDeploymentIdentity(deployment) {
  const deploymentId = String(deployment?.id || '').trim()
  const commitHash = String(deployment?.deployment_trigger?.metadata?.commit_hash || '').trim() || null
  const commitMessage = String(deployment?.deployment_trigger?.metadata?.commit_message || '').trim()

  const parsedMeta = DOCS_COMMIT_META_RE.exec(commitMessage)
  if (parsedMeta) {
    const [, version, distTreeSha256] = parsedMeta
    return {
      deploymentId,
      tag: `docs/v${version}`,
      version,
      sourceGitSha: commitHash,
      distTreeSha256,
      candidateTreeSha256: distTreeSha256,
      baseline: 'current',
      source: 'commit-metadata',
      commitMessage,
    }
  }

  for (const entry of KNOWN_DOCS_PRODUCTION_BASELINES) {
    const idMatched = Boolean(deploymentId && entry.deploymentIds.includes(deploymentId))
    const commitMatched =
      Boolean(commitHash && entry.sourceGitSha === commitHash) &&
      (entry.commitMessageSnippets.length === 0 ||
        !commitMessage ||
        entry.commitMessageSnippets.some((s) => commitMessage.includes(s)))
    const messageOnlyMatched =
      !commitHash &&
      entry.commitMessageSnippets.length > 0 &&
      entry.commitMessageSnippets.some((s) => commitMessage.includes(s))

    if (idMatched || commitMatched || messageOnlyMatched) {
      return {
        deploymentId,
        tag: entry.tag,
        version: entry.version,
        sourceGitSha: commitHash || entry.sourceGitSha,
        distTreeSha256: entry.distTreeSha256,
        candidateTreeSha256: entry.candidateTreeSha256,
        legacyUnprefixedDistTreeSha256: entry.legacyUnprefixedDistTreeSha256,
        baseline: entry.baseline,
        source: 'historical-baseline',
        baselineId: entry.id,
        commitMessage,
      }
    }
  }

  return {
    deploymentId,
    tag: null,
    version: null,
    sourceGitSha: commitHash,
    distTreeSha256: null,
    candidateTreeSha256: null,
    baseline: 'unknown',
    source: 'unrecognized',
    commitMessage,
  }
}

function normalizeRequestedDistTree(requestedDistTreeSha256) {
  const clean = String(requestedDistTreeSha256 || '').trim()
  assert.match(clean, SHA256_HEX_RE, 'Invalid 64-char requestedDistTreeSha256')
  // Map legacy unprefixed W1 digest or 494-item W1 wrapper digest to canonical dist/-prefixed W1 digest
  if (
    clean === W1_DOCS_CANDIDATE_TREE_SHA256 ||
    clean === W1_DOCS_LEGACY_UNPREFIXED_DIST_TREE_SHA256
  ) {
    return W1_DOCS_DIST_TREE_SHA256
  }
  return clean
}

function assertValidDocsPagesProject(remoteProject) {
  assert.equal(
    remoteProject?.name,
    DOCS_PAGES_PROJECT,
    `Unexpected Cloudflare Pages project "${String(remoteProject?.name)}" (expected "${DOCS_PAGES_PROJECT}")`,
  )
  assert.equal(
    remoteProject?.production_branch,
    DOCS_PRODUCTION_BRANCH,
    `Pages project "${DOCS_PAGES_PROJECT}" must keep production_branch="${DOCS_PRODUCTION_BRANCH}", got "${String(remoteProject?.production_branch)}"`,
  )
  const currentCanonical = remoteProject?.canonical_deployment
  const currentId = String(currentCanonical?.id || '').trim()
  assert.match(currentId, DEPLOYMENT_UUID_RE, 'Remote Pages project missing active canonical_deployment UUID')
  return { currentCanonical, currentId }
}

/**
 * Evaluate production deployment preflight (both pre-approval and post-approval).
 * - Enforces mandatory pre-approval `expectedPreviousDeploymentId` when `requireExpectedPreviousDeploymentId: true`.
 * - Resolves live deployment identity (including manual W1 baseline `72c06c90…` / `tree 93dfe07493b4`).
 * - Defaults to `skip-identical` whenever deployed `dist/` content is bit-for-bit identical (same tag, newer tag, or W1 baseline).
 */
export function evaluateDocsProductionPreflight({
  remoteProject,
  requestedTag,
  requestedDistTreeSha256,
  expectedPreviousDeploymentId = '',
  requireExpectedPreviousDeploymentId = false,
}) {
  if (HISTORICAL_BASELINE_TAGS.has(requestedTag)) {
    throw new Error(`Historical baseline tag "${requestedTag}" is permanently excluded from production deployment`)
  }
  const tagMatch = /^docs\/v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/u.exec(requestedTag || '')
  assert.ok(tagMatch, `Invalid Docs release tag "${String(requestedTag)}"`)
  const requestedVersion = `${tagMatch[1]}.${tagMatch[2]}.${tagMatch[3]}`
  if (compareSemver(requestedVersion, '1.0.0') <= 0) {
    throw new Error(`Docs production deployment requires tag strictly newer than docs/v1.0.0 (got ${requestedTag})`)
  }
  const canonicalRequestedDistTree = normalizeRequestedDistTree(requestedDistTreeSha256)

  const { currentCanonical, currentId } = assertValidDocsPagesProject(remoteProject)

  const expectedClean = String(expectedPreviousDeploymentId || '').trim()
  if (requireExpectedPreviousDeploymentId && !expectedClean) {
    throw new Error(
      'Missing mandatory pre-approval canonical_deployment UUID snapshot (expectedPreviousDeploymentId is required)',
    )
  }
  if (expectedClean) {
    assert.match(
      expectedClean,
      DEPLOYMENT_UUID_RE,
      `Invalid expectedPreviousDeploymentId UUID format: "${expectedClean}"`,
    )
    if (currentId !== expectedClean) {
      throw new Error(
        `Production canonical_deployment UUID changed while awaiting approval (${expectedClean} -> ${currentId}); aborting to avoid overwriting a concurrent release`,
      )
    }
  }

  const live = resolveDocsDeploymentIdentity(currentCanonical)

  if (live.version) {
    if (live.version === requestedVersion && live.distTreeSha256 && live.distTreeSha256 !== canonicalRequestedDistTree) {
      throw new Error(
        `Conflict: docs/v${live.version} is already live (${currentId}) with dist tree ${live.distTreeSha256} != requested ${canonicalRequestedDistTree}`,
      )
    }
    if (compareSemver(live.version, requestedVersion) > 0) {
      throw new Error(
        `Conflict: live production serves newer docs/v${live.version} (${currentId}); use explicit rollback instead of deploying older ${requestedTag}`,
      )
    }
  }

  if (live.distTreeSha256 && live.distTreeSha256 === canonicalRequestedDistTree) {
    const reason =
      live.version === requestedVersion
        ? 'same-tag-and-content'
        : live.source === 'historical-baseline'
          ? 'same-content-as-historical-baseline'
          : 'same-content-already-live'
    return {
      action: 'skip-identical',
      reason,
      previousDeploymentId: currentId,
      liveTag: live.tag,
      liveVersion: live.version,
      liveDistTree: live.distTreeSha256,
    }
  }

  return {
    action: 'deploy',
    previousDeploymentId: currentId,
    requestedVersion,
    liveTag: live.tag,
    liveVersion: live.version,
    liveDistTree: live.distTreeSha256,
    distTreeSha256: canonicalRequestedDistTree,
    commitMessage: `${requestedTag} tree ${canonicalRequestedDistTree}`,
  }
}

/**
 * Capture a mandatory pre-approval production UUID snapshot before entering protected `docs-production` approval.
 */
export function snapshotDocsProductionPointer({
  remoteProject,
  requestedTag,
  requestedDistTreeSha256,
  callerExpectedDeploymentId = '',
}) {
  const { currentId } = assertValidDocsPagesProject(remoteProject)
  const callerClean = String(callerExpectedDeploymentId || '').trim()
  if (callerClean) {
    assert.match(callerClean, DEPLOYMENT_UUID_RE, `Invalid callerExpectedDeploymentId UUID: "${callerClean}"`)
    if (currentId !== callerClean) {
      throw new Error(
        `Current live production UUID (${currentId}) does not match caller expected_previous_deployment_id (${callerClean}); aborting before approval`,
      )
    }
  }
  const decision = evaluateDocsProductionPreflight({
    remoteProject,
    requestedTag,
    requestedDistTreeSha256,
    expectedPreviousDeploymentId: currentId,
    requireExpectedPreviousDeploymentId: true,
  })
  return {
    ...decision,
    preApprovalDeploymentId: currentId,
  }
}

export function validateDocsRollbackTarget({
  target,
  currentCanonicalId = '',
  expectedPreviousDeploymentId = '',
  requireExpectedPreviousDeploymentId = false,
  requestedBaseline = 'auto',
  expectedDistTreeSha256 = '',
}) {
  assert.ok(target && DEPLOYMENT_UUID_RE.test(target.id || ''), 'Exact 36-char Pages deployment UUID is required for rollback')
  assert.equal(
    target.environment,
    'production',
    `Deployment ${target.id} has environment="${String(target.environment)}"; preview deployments are never valid production rollback targets`,
  )
  if (target.project_name) {
    assert.equal(
      target.project_name,
      DOCS_PAGES_PROJECT,
      `Deployment ${target.id} belongs to project "${target.project_name}", not "${DOCS_PAGES_PROJECT}"`,
    )
  }
  assert.equal(
    target.latest_stage?.status,
    'success',
    `Rollback target ${target.id} does not have latest_stage.status="success" (got "${String(target.latest_stage?.status)}")`,
  )

  const currentClean = String(currentCanonicalId || '').trim()
  const expectedClean = String(expectedPreviousDeploymentId || '').trim()
  if (requireExpectedPreviousDeploymentId) {
    assert.match(
      currentClean,
      DEPLOYMENT_UUID_RE,
      'Post-approval rollback check requires active canonical_deployment UUID from remote project',
    )
    if (!expectedClean) {
      throw new Error(
        'Missing mandatory pre-approval canonical_deployment UUID snapshot for rollback (expectedPreviousDeploymentId is required)',
      )
    }
  }
  if (expectedClean) {
    assert.match(expectedClean, DEPLOYMENT_UUID_RE, `Invalid expectedPreviousDeploymentId UUID: "${expectedClean}"`)
    if (currentClean && currentClean !== expectedClean) {
      throw new Error(
        `Production canonical_deployment UUID changed while awaiting rollback approval (${expectedClean} -> ${currentClean}); aborting rollback`,
      )
    }
  }

  const baseIdentity = resolveDocsDeploymentIdentity(target)
  const explicitTree = String(expectedDistTreeSha256 || '').trim()
  if (explicitTree) {
    assert.match(explicitTree, SHA256_HEX_RE, `Invalid expectedDistTreeSha256: "${explicitTree}"`)
    const normalizedExplicit = normalizeRequestedDistTree(explicitTree)
    if (baseIdentity.distTreeSha256 && baseIdentity.distTreeSha256 !== normalizedExplicit) {
      throw new Error(
        `Target deployment ${target.id} recorded distTreeSha256 (${baseIdentity.distTreeSha256}) != expected (${normalizedExplicit})`,
      )
    }
  }
  const resolvedDistTree = baseIdentity.distTreeSha256 || (explicitTree ? normalizeRequestedDistTree(explicitTree) : null)
  const targetIdentity = {
    ...baseIdentity,
    distTreeSha256: resolvedDistTree,
    baseline: baseIdentity.baseline === 'unknown' && resolvedDistTree ? 'current' : baseIdentity.baseline,
  }

  const baselineMode = String(requestedBaseline || 'auto').trim() || 'auto'
  assert.ok(
    ['auto', 'current', 'legacy'].includes(baselineMode),
    `Invalid rollback baseline mode "${baselineMode}" (expected auto, current, or legacy)`,
  )

  let effectiveBaseline = baselineMode
  if (targetIdentity.baseline === 'legacy') {
    if (baselineMode === 'current') {
      throw new Error(
        `Rollback target ${target.id} is a pre-W1 legacy Docs deployment (${targetIdentity.sourceGitSha}); cannot verify with --baseline current`,
      )
    }
    effectiveBaseline = 'legacy'
  } else if (targetIdentity.baseline === 'current') {
    if (baselineMode === 'legacy') {
      throw new Error(
        `Rollback target ${target.id} (${targetIdentity.tag || 'v1.0.0+'}) is a v1.0.0+ Docs deployment; cannot downgrade verification to --baseline legacy`,
      )
    }
    effectiveBaseline = 'current'
  } else {
    if (baselineMode === 'legacy') {
      effectiveBaseline = 'legacy'
    } else {
      throw new Error(
        `Rollback target ${target.id} lacks recognizable v1.0.0+ distTreeSha256 metadata; provide --expected-dist-tree <sha256> with its audited archive, or --baseline legacy if pre-W1`,
      )
    }
  }

  if (effectiveBaseline === 'current') {
    assert.match(
      targetIdentity.distTreeSha256 || '',
      SHA256_HEX_RE,
      `Rollback target ${target.id} is missing 64-char distTreeSha256 required for audited artifact verification`,
    )
  }

  const action = currentClean && target.id === currentClean ? 'already-active' : 'rollback'
  return {
    action,
    targetId: target.id,
    previousId: currentClean,
    effectiveBaseline,
    targetCommitHash: targetIdentity.sourceGitSha,
    targetCommitMessage: targetIdentity.commitMessage || null,
    targetIdentity,
  }
}

export function snapshotDocsRollbackPointer({
  remoteProject,
  target,
  callerExpectedDeploymentId = '',
  requestedBaseline = 'auto',
  expectedDistTreeSha256 = '',
}) {
  const { currentId } = assertValidDocsPagesProject(remoteProject)
  const callerClean = String(callerExpectedDeploymentId || '').trim()
  if (callerClean) {
    assert.match(callerClean, DEPLOYMENT_UUID_RE, `Invalid callerExpectedDeploymentId UUID: "${callerClean}"`)
    if (currentId !== callerClean) {
      throw new Error(
        `Current live production UUID (${currentId}) does not match caller expected_previous_deployment_id (${callerClean}); aborting before approval`,
      )
    }
  }
  const plan = validateDocsRollbackTarget({
    target,
    currentCanonicalId: currentId,
    expectedPreviousDeploymentId: currentId,
    requireExpectedPreviousDeploymentId: true,
    requestedBaseline,
    expectedDistTreeSha256,
  })
  return {
    ...plan,
    preApprovalDeploymentId: currentId,
    targetTag: plan.targetIdentity.tag || '',
    targetCommitSha: plan.targetIdentity.sourceGitSha || '',
    targetDistTreeSha256: plan.targetIdentity.distTreeSha256 || '',
  }
}

function findExtractedDistDir(extractRoot) {
  const directDist = path.join(extractRoot, 'dist')
  if (fs.existsSync(directDist) && fs.statSync(directDist).isDirectory()) return directDist
  const children = fs
    .readdirSync(extractRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
  if (children.length === 1) {
    const nested = path.join(extractRoot, children[0].name, 'dist')
    if (fs.existsSync(nested) && fs.statSync(nested).isDirectory()) return nested
  }
  throw new Error(`Could not locate extracted ./dist directory inside ${extractRoot}`)
}

async function tryDownloadGithubActionsDocsArtifact({ targetIdentity, githubRepo, githubToken, workRoot }) {
  if (!githubRepo || !githubToken || !targetIdentity?.version) return null
  if (compareSemver(targetIdentity.version, '1.0.0') <= 0) return null
  const bundleName = `docs-v${targetIdentity.version}`
  const listUrl = `https://api.github.com/repos/${githubRepo}/actions/artifacts?name=${encodeURIComponent(bundleName)}&per_page=20`
  const listRes = await fetch(listUrl, {
    headers: {
      Authorization: `Bearer ${githubToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    signal: AbortSignal.timeout(30_000),
  })
  if (!listRes.ok) {
    await listRes.body?.cancel()
    return null
  }
  const listBody = await listRes.json()
  const candidates = (listBody.artifacts || []).filter((a) => !a.expired && a.name === bundleName)
  for (const art of candidates) {
    const zipDir = fs.mkdtempSync(path.join(workRoot, 'gh-artifact-'))
    const zipPath = path.join(zipDir, `${bundleName}.zip`)
    const dlRes = await fetch(art.archive_download_url, {
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(60_000),
    })
    if (!dlRes.ok) {
      await dlRes.body?.cancel()
      continue
    }
    fs.writeFileSync(zipPath, Buffer.from(await dlRes.arrayBuffer()))
    const unpackZipDir = path.join(zipDir, 'unzipped')
    fs.mkdirSync(unpackZipDir, { recursive: true })
    execFileSync(
      'python3',
      [
        '-c',
        `import os, sys, zipfile
zp, out = sys.argv[1], os.path.abspath(sys.argv[2])
with zipfile.ZipFile(zp) as z:
    for info in z.infolist():
        name = info.filename
        assert not name.startswith('/') and '..' not in name.split('/'), f'Unsafe zip entry: {name}'
        dest = os.path.abspath(os.path.join(out, name))
        assert dest.startswith(out + os.sep), f'Escape: {name}'
        z.extract(info, out)
`,
        zipPath,
        unpackZipDir,
      ],
      { stdio: 'inherit' },
    )
    const manifestPath = path.join(unpackZipDir, `${bundleName}.manifest.json`)
    const tarGzPath = path.join(unpackZipDir, `${bundleName}.tar.gz`)
    if (!fs.existsSync(manifestPath) || !fs.existsSync(tarGzPath)) continue
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    const manifestDistTree = normalizeRequestedDistTree(manifest.distTreeSha256 || manifest.candidateTreeSha256)
    if (manifestDistTree !== targetIdentity.distTreeSha256) continue
    assert.equal(sha256(fs.readFileSync(tarGzPath)), manifest.archiveSha256, 'Downloaded Actions artifact tar.gz SHA-256 mismatch')

    const extractedDir = path.join(zipDir, 'extracted')
    extractAndVerifyTarGz({
      tarGzPath,
      destDir: extractedDir,
      expectedWrapperName: bundleName,
      requireCleanMetadata: true,
    })
    const wrapperDir = path.join(extractedDir, bundleName)
    const distDir = path.join(wrapperDir, 'dist')
    const actualDistTree = computeDocsDistTreeSha256(distDir)
    assert.equal(
      actualDistTree,
      targetIdentity.distTreeSha256,
      `Actions artifact ${bundleName} distTreeSha256 (${actualDistTree}) != target (${targetIdentity.distTreeSha256})`,
    )
    inspectVerifiedDist(distDir)
    return { distDir, distTreeSha256: actualDistTree, source: 'github-actions-artifact' }
  }
  return null
}

/**
 * Resolve and cryptographically verify the audited reference `dist` directory for a historical rollback target
 * inside an UNPRIVILEGED (zero Cloudflare write token) environment.
 * NEVER falls back to building or trusting the current checked-out `HEAD` when rolling back to a different version.
 * Every resolved `dist` must match `targetIdentity.distTreeSha256` (covering search chunks, hashed CSS, and content).
 */
export async function resolveHistoricalRollbackReference({
  targetIdentity,
  referenceArchive = '',
  referenceArchiveSha256 = '',
  referenceDist = '',
  gitRepoRoot = repoRoot,
  githubRepo = '',
  githubToken = '',
  workRoot = '',
  buildHistoricalWorktree = null,
  env = process.env,
}) {
  assertNoProductionWriteCredentials(env)
  assert.ok(targetIdentity && SHA256_HEX_RE.test(targetIdentity.distTreeSha256 || ''), 'targetIdentity.distTreeSha256 (64-hex) is required')
  const expectedTree = normalizeRequestedDistTree(targetIdentity.distTreeSha256)
  const ownedTmp = !workRoot
  const scratchRoot = workRoot
    ? path.resolve(workRoot)
    : fs.mkdtempSync(path.join(os.tmpdir(), 'nimi-docs-rollback-ref-'))
  fs.mkdirSync(scratchRoot, { recursive: true })

  let cleanupWorktree = null
  const cleanup = () => {
    if (cleanupWorktree) {
      try {
        cleanupWorktree()
      } catch {
        // ignore worktree cleanup race
      }
    }
    if (ownedTmp) {
      fs.rmSync(scratchRoot, { recursive: true, force: true })
    }
  }

  try {
    // 1. Explicit audited archive (--reference-archive)
    if (referenceArchive) {
      const absArchive = path.resolve(referenceArchive)
      assert.ok(fs.existsSync(absArchive) && fs.statSync(absArchive).isFile(), `Missing reference archive: ${absArchive}`)
      if (referenceArchiveSha256) {
        const actualArcSha = sha256(fs.readFileSync(absArchive))
        assert.equal(actualArcSha, referenceArchiveSha256, `Reference archive SHA-256 mismatch (${actualArcSha} != ${referenceArchiveSha256})`)
      }
      const extractDir = path.join(scratchRoot, 'archive-extract')
      const isHistoricalW1 = expectedTree === W1_DOCS_DIST_TREE_SHA256
      extractAndVerifyTarGz({
        tarGzPath: absArchive,
        destDir: extractDir,
        requireCleanMetadata: !isHistoricalW1,
        allowLegacySidecars: isHistoricalW1,
      })
      const distDir = findExtractedDistDir(extractDir)
      const actualTree = computeDocsDistTreeSha256(distDir)
      if (actualTree !== expectedTree) {
        throw new Error(
          `Reference archive distTreeSha256 mismatch for rollback target ${targetIdentity.deploymentId || targetIdentity.tag || 'historical'}: expected ${expectedTree}, got ${actualTree}`,
        )
      }
      inspectVerifiedDist(distDir)
      return { distDir, distTreeSha256: actualTree, source: 'reference-archive', cleanup }
    }

    // 2. Explicit reference dist directory (--dist) — strictly verified against target deployment's distTreeSha256!
    if (referenceDist) {
      const absDist = path.resolve(referenceDist)
      assert.ok(fs.existsSync(absDist) && fs.statSync(absDist).isDirectory(), `Missing reference dist directory: ${absDist}`)
      const actualTree = computeDocsDistTreeSha256(absDist)
      if (actualTree !== expectedTree) {
        throw new Error(
          `Reference dist tree mismatch for rollback target ${targetIdentity.deploymentId || targetIdentity.tag || 'historical'}: expected ${expectedTree}, got ${actualTree} (refusing to verify historical rollback against a different version's reference files)`,
        )
      }
      inspectVerifiedDist(absDist)
      return { distDir: absDist, distTreeSha256: actualTree, source: 'reference-dist', cleanup }
    }

    // 3. Immutable GitHub Actions release artifact for docs/vX.Y.Z (> 1.0.0)
    const fromActions = await tryDownloadGithubActionsDocsArtifact({
      targetIdentity: { ...targetIdentity, distTreeSha256: expectedTree },
      githubRepo,
      githubToken,
      workRoot: scratchRoot,
    })
    if (fromActions) {
      return { ...fromActions, cleanup }
    }

    // 4. Isolated detached Git worktree build of the exact target historical tag / commit
    const absRepo = path.resolve(gitRepoRoot)
    const git = (gitArgs) =>
      execFileSync('git', gitArgs, { cwd: absRepo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()

    let resolvedCommit = ''
    if (targetIdentity.tag) {
      try {
        resolvedCommit = git(['rev-parse', '--verify', `refs/tags/${targetIdentity.tag}^{commit}`])
      } catch {
        resolvedCommit = ''
      }
      if (resolvedCommit && targetIdentity.sourceGitSha && resolvedCommit !== targetIdentity.sourceGitSha) {
        throw new Error(
          `Tag ${targetIdentity.tag} points to ${resolvedCommit}, which disagrees with deployment commit_hash ${targetIdentity.sourceGitSha}`,
        )
      }
    }
    if (!resolvedCommit && targetIdentity.sourceGitSha) {
      try {
        resolvedCommit = git(['rev-parse', '--verify', `${targetIdentity.sourceGitSha}^{commit}`])
      } catch {
        resolvedCommit = ''
      }
    }
    if (!resolvedCommit) {
      throw new Error(
        `Cannot resolve historical Git commit for rollback target ${targetIdentity.deploymentId || ''} (tag=${String(targetIdentity.tag)}, commit=${String(targetIdentity.sourceGitSha)}); pass --reference-archive <tar.gz>`,
      )
    }

    const wtDir = path.join(scratchRoot, 'historical-worktree')
    execFileSync('git', ['worktree', 'add', '--detach', wtDir, resolvedCommit], {
      cwd: absRepo,
      stdio: 'ignore',
    })
    cleanupWorktree = () => {
      execFileSync('git', ['worktree', 'remove', '--force', wtDir], { cwd: absRepo, stdio: 'ignore' })
    }

    if (typeof buildHistoricalWorktree === 'function') {
      await buildHistoricalWorktree(wtDir)
    } else {
      const wtDocsDir = path.join(wtDir, 'docs')
      execFileSync('pnpm', ['install', '--frozen-lockfile', '--ignore-scripts'], {
        cwd: wtDocsDir,
        stdio: 'inherit',
      })
      execFileSync('pnpm', ['run', 'build'], {
        cwd: wtDocsDir,
        stdio: 'inherit',
      })
    }

    const wtDistDir = path.join(wtDir, 'docs/docs/.vitepress/dist')
    const actualTree = computeDocsDistTreeSha256(wtDistDir)
    if (actualTree !== expectedTree) {
      throw new Error(
        `Historical worktree rebuild (${resolvedCommit}) produced distTreeSha256 ${actualTree} != target deployment ${expectedTree}; supply the original audited --reference-archive`,
      )
    }
    inspectVerifiedDist(wtDistDir)
    return {
      distDir: wtDistDir,
      distTreeSha256: actualTree,
      resolvedCommit,
      source: 'historical-git-worktree',
      cleanup,
    }
  } catch (err) {
    cleanup()
    throw err
  }
}

function copyCleanVerifiedDist(srcDistDir, outDistDir) {
  const absOut = path.resolve(outDistDir)
  fs.rmSync(absOut, { recursive: true, force: true })
  fs.mkdirSync(absOut, { recursive: true })
  const entries = collectDocsDistEntries(srcDistDir)
  for (const item of entries) {
    const srcFile = path.join(path.resolve(srcDistDir), item.relPath)
    const dstFile = path.join(absOut, item.relPath)
    fs.mkdirSync(path.dirname(dstFile), { recursive: true })
    fs.copyFileSync(srcFile, dstFile)
  }
  return entries.length
}

/**
 * Retry post-deploy / post-rollback verification against the production custom domain (`DOCS_ORIGIN`)
 * during transient Cloudflare Pages CDN edge propagation lag (e.g. stale edge cache returning prior
 * SHA-256 digests, content, or HTTP errors for a few seconds after the immutable `.pages.dev` URL
 * and `canonical_deployment` pointer have already switched).
 *
 * Never use this wrapper on the immutable `remote.url` check so real artifact/deploy bugs fail fast.
 */
export async function verifyProductionCustomDomainWithRetry(
  verifyFn,
  {
    attempts = 6,
    delayMs = 5000,
    sleep = delay,
    label = DOCS_ORIGIN,
    log = (msg) => console.error(msg),
  } = {},
) {
  assert.equal(typeof verifyFn, 'function', 'verifyFn must be a function')
  assert.ok(Number.isInteger(attempts) && attempts >= 1, `attempts must be a positive integer, got ${attempts}`)
  assert.ok(Number.isFinite(delayMs) && delayMs >= 0, `delayMs must be a non-negative number, got ${delayMs}`)
  assert.equal(typeof sleep, 'function', 'sleep must be a function')
  assert.equal(typeof log, 'function', 'log must be a function')

  let lastErr
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await verifyFn(attempt)
    } catch (err) {
      lastErr = err
      if (attempt >= attempts) break
      const summary = String(err instanceof Error ? err.message || err.name : err)
        .trim()
        .split(/\r?\n/u)[0]
      log(
        `Custom-domain verification (${label}) failed on attempt ${attempt}/${attempts}: ${summary}; retrying in ${delayMs}ms for Cloudflare CDN propagation`,
      )
      await sleep(delayMs)
    }
  }
  throw lastErr
}

/**
 * Execute credentialed Cloudflare Pages production rollback using ONLY an already-prepared,
 * tree-verified static reference directory (zero dependency installs, zero builds, zero archive unpacking,
 * zero subprocess execution), and re-verify `canonical_deployment.id` immediately before `POST /rollback`.
 */
export async function executeDocsProductionRollback({
  targetUuid,
  expectedPreviousDeploymentId = '',
  requireExpectedPreviousDeploymentId = false,
  requestedBaseline = 'auto',
  preparedDistDir = '',
  expectedDistTreeSha256 = '',
  verifyOrigin = DOCS_ORIGIN,
  pagesApi = (endpoint, method = 'GET') => callPagesApi(endpoint, method, { allowReadOnlyToken: false }),
  verifyLive = verifyLiveOrigin,
  verifyLegacy = verifyLegacyRollbackOrigin,
  verifyRetryOptions = undefined,
  onAfterReferenceVerified = null,
}) {
  const [target, initialProj] = await Promise.all([
    pagesApi(`/deployments/${targetUuid}`, 'GET'),
    pagesApi('', 'GET'),
  ])
  const { currentId: initialCanonicalId } = assertValidDocsPagesProject(initialProj)
  const plan = validateDocsRollbackTarget({
    target,
    currentCanonicalId: initialCanonicalId,
    expectedPreviousDeploymentId,
    requireExpectedPreviousDeploymentId,
    requestedBaseline,
    expectedDistTreeSha256,
  })

  let absPreparedDist = ''
  if (plan.effectiveBaseline === 'current') {
    const cleanPrepared = String(preparedDistDir || '').trim()
    if (!cleanPrepared) {
      throw new Error(
        'Production rollback requires an already-verified --prepared-dist directory from an unprivileged stage (in-place download/build/unpack with write credentials is forbidden)',
      )
    }
    absPreparedDist = path.resolve(cleanPrepared)
    assert.ok(
      fs.existsSync(absPreparedDist) && fs.statSync(absPreparedDist).isDirectory(),
      `Missing prepared historical reference dist directory: ${absPreparedDist}`,
    )
    const actualTree = computeDocsDistTreeSha256(absPreparedDist)
    if (actualTree !== plan.targetIdentity.distTreeSha256) {
      throw new Error(
        `Prepared reference distTreeSha256 mismatch for rollback target ${plan.targetId} (${plan.targetIdentity.tag || 'historical'}): expected ${plan.targetIdentity.distTreeSha256}, got ${actualTree}`,
      )
    }
    inspectVerifiedDist(absPreparedDist)
  }

  if (typeof onAfterReferenceVerified === 'function') {
    await onAfterReferenceVerified()
  }

  if (plan.action !== 'already-active') {
    // Final pre-POST UUID re-check: close the time window between initial check / reference verification and POST /rollback
    const prePostProj = await pagesApi('', 'GET')
    const { currentId: prePostCanonicalId } = assertValidDocsPagesProject(prePostProj)
    if (
      prePostCanonicalId !== plan.previousId ||
      (expectedPreviousDeploymentId && prePostCanonicalId !== expectedPreviousDeploymentId)
    ) {
      throw new Error(
        `Production canonical_deployment UUID changed after reference verification before rollback API call (${plan.previousId} -> ${prePostCanonicalId}); aborting rollback`,
      )
    }

    await pagesApi(`/deployments/${plan.targetId}/rollback`, 'POST')
    const afterProj = await pagesApi('', 'GET')
    assert.equal(afterProj.canonical_deployment?.id, plan.targetId, 'Canonical deployment did not switch after rollback')
  }

  const runOriginVerify = () =>
    plan.effectiveBaseline === 'legacy'
      ? verifyLegacy(verifyOrigin)
      : verifyLive(verifyOrigin, { distDir: absPreparedDist, expectNoindex: false })

  if (String(verifyOrigin || '').replace(/\/$/u, '') === DOCS_ORIGIN) {
    await verifyProductionCustomDomainWithRetry(runOriginVerify, {
      label: DOCS_ORIGIN,
      ...verifyRetryOptions,
    })
  } else {
    await runOriginVerify()
  }

  return {
    status: 'rolled-back',
    action: plan.action,
    previousProductionUuid: plan.previousId,
    activeProductionUuid: plan.targetId,
    baseline: plan.effectiveBaseline,
    targetTag: plan.targetIdentity.tag,
    targetDistTreeSha256: plan.targetIdentity.distTreeSha256,
    referenceSource: plan.effectiveBaseline === 'legacy' ? 'legacy-probe' : 'prepared-verified-dist',
  }
}

async function callPagesApi(endpoint, method = 'GET', { allowReadOnlyToken = method === 'GET' } = {}) {
  const { accountId, apiToken } = requireCloudflareCredentials(process.env, { allowReadOnlyToken })
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${DOCS_PAGES_PROJECT}${endpoint}`
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${apiToken}` },
    signal: AbortSignal.timeout(30_000),
  })
  const body = await res.json()
  if (!res.ok || body.success !== true) {
    throw new Error(`Cloudflare Pages API ${method} ${endpoint}: HTTP ${res.status} ${JSON.stringify(body.errors)}`)
  }
  return body.result
}

export async function verifyLegacyRollbackOrigin(origin) {
  const base = origin.replace(/\/$/u, '')
  for (const route of ['/', '/zh/', '/start/install']) {
    const res = await fetch(base + route, { redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(30_000) })
    assert.equal(res.status, 200, `Legacy rollback check ${route} returned HTTP ${res.status}`)
    await res.body?.cancel()
  }
  const miss = await fetch(base + '/__nonexistent_docs_probe__', {
    redirect: 'manual',
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  })
  assert.equal(miss.status, 404, `Legacy rollback 404 check returned HTTP ${miss.status}`)
  await miss.body?.cancel()
  console.log(`Legacy Docs baseline verified on ${base} (notify Web/Portal team that v1+ machine routes are inactive)`)
}

function readFlagValue(args, flagName, defaultValue = '') {
  const idx = args.indexOf(flagName)
  if (idx === -1) return defaultValue
  const val = args[idx + 1]
  assert.ok(val !== undefined && !val.startsWith('--'), `Flag ${flagName} requires a value`)
  return val
}

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== '--')
  const cmd = args[0]

  if (cmd === 'check-preview-branch') {
    const branch = validateDocsPreviewBranch(args[1])
    console.log(JSON.stringify({ ok: true, previewBranch: branch }))
    return
  }

  if (cmd === 'snapshot-pointer') {
    // pages-release.mjs snapshot-pointer <docs/vX.Y.Z> <dist-tree-sha256> [caller-expected-prev-uuid]
    const [, tag, distTreeSha, callerExpectedUuid = ''] = args
    const remoteProject = await callPagesApi('', 'GET', { allowReadOnlyToken: true })
    const snapshot = snapshotDocsProductionPointer({
      remoteProject,
      requestedTag: tag,
      requestedDistTreeSha256: distTreeSha,
      callerExpectedDeploymentId: callerExpectedUuid,
    })
    console.log(JSON.stringify(snapshot))
    return
  }

  if (cmd === 'preflight') {
    // pages-release.mjs preflight <docs/vX.Y.Z> <dist-tree-sha256> [--require-previous-uuid <uuid> | <optional-prev-uuid>]
    const [, tag, distTreeSha] = args
    const requiredPrevIdx = args.indexOf('--require-previous-uuid')
    const requireExpectedPreviousDeploymentId = requiredPrevIdx !== -1
    const expectedPrevUuid = requireExpectedPreviousDeploymentId
      ? args[requiredPrevIdx + 1] || ''
      : args[3] && !args[3].startsWith('--')
        ? args[3]
        : ''
    const remoteProject = await callPagesApi('', 'GET', { allowReadOnlyToken: true })
    const decision = evaluateDocsProductionPreflight({
      remoteProject,
      requestedTag: tag,
      requestedDistTreeSha256: distTreeSha,
      expectedPreviousDeploymentId: expectedPrevUuid,
      requireExpectedPreviousDeploymentId,
    })
    console.log(JSON.stringify(decision))
    return
  }

  if (cmd === 'snapshot-rollback-pointer') {
    // pages-release.mjs snapshot-rollback-pointer <target-uuid> [caller-expected-prev-uuid] [--baseline auto|current|legacy] [--expected-dist-tree <sha256>]
    const targetUuid = args[1]
    const callerExpectedUuid = args[2] && !args[2].startsWith('--') ? args[2] : ''
    const requestedBaseline = readFlagValue(args, '--baseline', 'auto')
    const expectedDistTreeSha256 = readFlagValue(args, '--expected-dist-tree', '')
    const [target, remoteProject] = await Promise.all([
      callPagesApi(`/deployments/${targetUuid}`, 'GET', { allowReadOnlyToken: true }),
      callPagesApi('', 'GET', { allowReadOnlyToken: true }),
    ])
    const snapshot = snapshotDocsRollbackPointer({
      remoteProject,
      target,
      callerExpectedDeploymentId: callerExpectedUuid,
      requestedBaseline,
      expectedDistTreeSha256,
    })
    console.log(JSON.stringify(snapshot))
    return
  }

  if (cmd === 'verify-deployment') {
    // pages-release.mjs verify-deployment <wrangler-output.jsonl> <verified-dist-dir> <--production|--preview>
    const [, jsonlPath, distDir, modeFlag] = args
    const isProd = modeFlag === '--production'
    assert.ok(modeFlag === '--production' || modeFlag === '--preview', 'Specify --production or --preview')
    const lines = fs
      .readFileSync(path.resolve(jsonlPath), 'utf8')
      .trim()
      .split(/\r?\n/u)
      .filter(Boolean)
      .map((l) => JSON.parse(l))
    const deployed = lines.findLast((r) => r.type === 'pages-deploy-detailed')
    assert.ok(deployed?.deployment_id && deployed?.url, 'Wrangler output missing pages-deploy-detailed deployment_id/url')
    assert.equal(deployed.pages_project, DOCS_PAGES_PROJECT, `Unexpected Pages project in Wrangler output: ${deployed.pages_project}`)

    const remote = await callPagesApi(`/deployments/${deployed.deployment_id}`, 'GET', { allowReadOnlyToken: false })
    assert.equal(remote.latest_stage?.status, 'success', `Deployment ${remote.id} status is ${remote.latest_stage?.status}`)
    assert.equal(remote.environment, isProd ? 'production' : 'preview', `Unexpected deployment environment: ${remote.environment}`)

    await verifyLiveOrigin(remote.url, { distDir: path.resolve(distDir), expectNoindex: true })
    if (isProd) {
      const proj = await callPagesApi('', 'GET', { allowReadOnlyToken: false })
      assert.equal(proj.canonical_deployment?.id, remote.id, `Production canonical_deployment (${proj.canonical_deployment?.id}) != ${remote.id}`)
      await verifyProductionCustomDomainWithRetry(() =>
        verifyLiveOrigin(DOCS_ORIGIN, { distDir: path.resolve(distDir), expectNoindex: false }),
      )
    }
    console.log(
      JSON.stringify({
        deploymentId: remote.id,
        url: remote.url,
        environment: remote.environment,
        commitHash: remote.deployment_trigger?.metadata?.commit_hash || null,
        commitMessage: remote.deployment_trigger?.metadata?.commit_message || null,
      }),
    )
    return
  }

  if (cmd === 'prepare-rollback-reference') {
    // Zero-Cloudflare-credential stage: downloads/unpacks/rebuilds & verifies the historical target's
    // reference dist and copies ONLY clean, symlink-free static files into `--out <dir>`.
    assertNoProductionWriteCredentials(process.env)
    const targetUuid = readFlagValue(args, '--target-uuid', '')
    const targetTag = readFlagValue(args, '--target-tag', '')
    const targetCommit = readFlagValue(args, '--target-commit', '')
    const expectedDistTree = readFlagValue(args, '--expected-dist-tree', '')
    const outDir = readFlagValue(args, '--out', '')
    const referenceArchive = readFlagValue(args, '--reference-archive', '')
    const referenceArchiveSha256 = readFlagValue(args, '--reference-sha256', '')
    const referenceDist = readFlagValue(args, '--dist', '')
    assert.ok(outDir, 'prepare-rollback-reference requires --out <output-dist-dir>')

    const baseIdentity = resolveDocsDeploymentIdentity({
      id: targetUuid,
      deployment_trigger: {
        metadata: {
          commit_hash: targetCommit,
          commit_message: targetTag && expectedDistTree ? `${targetTag} tree ${expectedDistTree}` : '',
        },
      },
    })
    const canonicalTree = expectedDistTree
      ? normalizeRequestedDistTree(expectedDistTree)
      : baseIdentity.distTreeSha256
    assert.match(canonicalTree || '', SHA256_HEX_RE, 'prepare-rollback-reference requires a 64-char --expected-dist-tree (or recognized historical baseline)')
    if (baseIdentity.distTreeSha256 && baseIdentity.distTreeSha256 !== canonicalTree) {
      throw new Error(`Target baseline distTreeSha256 (${baseIdentity.distTreeSha256}) != --expected-dist-tree (${canonicalTree})`)
    }

    const targetIdentity = {
      deploymentId: targetUuid || baseIdentity.deploymentId,
      tag: targetTag || baseIdentity.tag || null,
      version: (targetTag || baseIdentity.tag || '').replace(/^docs\/v/u, '') || baseIdentity.version || null,
      sourceGitSha: targetCommit || baseIdentity.sourceGitSha || null,
      distTreeSha256: canonicalTree,
      baseline: 'current',
    }

    const resolved = await resolveHistoricalRollbackReference({
      targetIdentity,
      referenceArchive,
      referenceArchiveSha256,
      referenceDist,
      gitRepoRoot: repoRoot,
      githubRepo: process.env.GITHUB_REPOSITORY || '',
      githubToken: process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '',
      env: process.env,
    })
    try {
      const copiedCount = copyCleanVerifiedDist(resolved.distDir, outDir)
      const stagedTree = computeDocsDistTreeSha256(outDir)
      assert.equal(stagedTree, canonicalTree, `Staged reference distTreeSha256 (${stagedTree}) != expected (${canonicalTree})`)
      inspectVerifiedDist(outDir)
      console.log(
        JSON.stringify({
          status: 'prepared',
          outDir: path.resolve(outDir),
          fileCount: copiedCount,
          targetDeploymentId: targetIdentity.deploymentId || null,
          targetTag: targetIdentity.tag,
          targetCommitSha: targetIdentity.sourceGitSha,
          distTreeSha256: stagedTree,
          source: resolved.source,
        }),
      )
    } finally {
      resolved.cleanup()
    }
    return
  }

  if (cmd === 'rollback') {
    // Credentialed production rollback stage: consumes ONLY an already-verified `--prepared-dist <dir>`
    // (never runs dependency install, build, archive extraction, or archive scripts).
    if (args.includes('--reference-archive')) {
      throw new Error(
        '--reference-archive is not accepted in the credentialed rollback command; unpack and verify via `prepare-rollback-reference` without production credentials first, then pass `--prepared-dist <dir>`',
      )
    }
    const targetUuid = args[1]
    const requirePrevIdx = args.indexOf('--require-previous-uuid')
    const requireExpectedPreviousDeploymentId = requirePrevIdx !== -1
    const expectedPreviousDeploymentId = requireExpectedPreviousDeploymentId ? args[requirePrevIdx + 1] || '' : ''
    const requestedBaseline = readFlagValue(args, '--baseline', 'auto')
    const preparedDistDir = readFlagValue(args, '--prepared-dist', '') || readFlagValue(args, '--dist', '')
    const expectedDistTreeSha256 = readFlagValue(args, '--expected-dist-tree', '')
    const verifyOrigin = readFlagValue(args, '--origin', DOCS_ORIGIN)

    const result = await executeDocsProductionRollback({
      targetUuid,
      expectedPreviousDeploymentId,
      requireExpectedPreviousDeploymentId,
      requestedBaseline,
      preparedDistDir,
      expectedDistTreeSha256,
      verifyOrigin,
    })
    console.log(JSON.stringify(result))
    return
  }

  throw new Error(
    'Usage: pages-release.mjs check-preview-branch <branch> | snapshot-pointer <docs/vX.Y.Z> <dist-tree-sha256> [expected-prev-uuid] | preflight <docs/vX.Y.Z> <dist-tree-sha256> [--require-previous-uuid <uuid>] | snapshot-rollback-pointer <target-uuid> [expected-prev-uuid] [--baseline auto|current|legacy] | prepare-rollback-reference --expected-dist-tree <sha256> --out <dir> [...] | verify-deployment <jsonl> <dist> <--production|--preview> | rollback <uuid> [--require-previous-uuid <uuid>] [--baseline auto|current|legacy] [--prepared-dist <verified-historical-dist>]',
  )
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}
