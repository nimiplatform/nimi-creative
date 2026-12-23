#!/usr/bin/env node
// Cloudflare Pages production release, preview branch guard, and rollback controller for Nimi Docs (`nimi-doc`).
// Targets existing Pages project `nimi-doc` with production_branch `web` (never `main`, never Workers versions).
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { compareSemver, HISTORICAL_BASELINE_TAGS } from '../../tools/release-lib.mjs'

export const DOCS_PAGES_PROJECT = 'nimi-doc'
export const DOCS_PRODUCTION_BRANCH = 'web'
export const DOCS_ORIGIN = 'https://docs.nimi.ai'
const DEPLOYMENT_UUID_RE = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/u
const DOCS_COMMIT_META_RE = /^docs\/v(\d+\.\d+\.\d+)\s+tree\s+([0-9a-f]{64})\b/u
const FORBIDDEN_PREVIEW_BRANCHES = new Set(['web', 'main', 'master', 'production', 'prod', 'live', 'release'])

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const docsRoot = path.resolve(scriptDir, '..')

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

export function requireCloudflareCredentials(env = process.env) {
  const accountId = String(env.CLOUDFLARE_ACCOUNT_ID || '').trim()
  const apiToken = String(env.CLOUDFLARE_API_TOKEN || '').trim()
  if (!/^[a-f0-9]{32}$/u.test(accountId)) {
    throw new Error('Missing or invalid CLOUDFLARE_ACCOUNT_ID (32-char hex required; unconfigured environment blocked)')
  }
  if (apiToken.length < 20) {
    throw new Error('Missing or invalid CLOUDFLARE_API_TOKEN (unconfigured environment blocked)')
  }
  return { accountId, apiToken }
}

export function evaluateDocsProductionPreflight({
  remoteProject,
  requestedTag,
  requestedDistTreeSha256,
  expectedPreviousDeploymentId = '',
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
  assert.match(requestedDistTreeSha256 || '', /^[0-9a-f]{64}$/u, 'Invalid 64-char requestedDistTreeSha256')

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
  const currentId = currentCanonical?.id || ''
  assert.match(currentId, DEPLOYMENT_UUID_RE, 'Remote Pages project missing active canonical_deployment UUID')

  if (expectedPreviousDeploymentId && currentId !== expectedPreviousDeploymentId) {
    throw new Error(
      `Production canonical_deployment UUID changed while awaiting approval (${expectedPreviousDeploymentId} -> ${currentId}); aborting to avoid overwriting a concurrent release`,
    )
  }

  const liveMessage = currentCanonical?.deployment_trigger?.metadata?.commit_message || ''
  const parsedLive = DOCS_COMMIT_META_RE.exec(liveMessage)
  if (parsedLive) {
    const [, liveVersion, liveDistTree] = parsedLive
    if (liveVersion === requestedVersion && liveDistTree === requestedDistTreeSha256) {
      return {
        action: 'skip-identical',
        previousDeploymentId: currentId,
        liveVersion,
        liveDistTree,
      }
    }
    if (liveVersion === requestedVersion && liveDistTree !== requestedDistTreeSha256) {
      throw new Error(
        `Conflict: docs/v${liveVersion} is already live (${currentId}) with dist tree ${liveDistTree} != requested ${requestedDistTreeSha256}`,
      )
    }
    if (compareSemver(liveVersion, requestedVersion) > 0) {
      throw new Error(
        `Conflict: live production serves newer docs/v${liveVersion} (${currentId}); use explicit rollback instead of deploying older ${requestedTag}`,
      )
    }
  }

  return {
    action: 'deploy',
    previousDeploymentId: currentId,
    requestedVersion,
    commitMessage: `${requestedTag} tree ${requestedDistTreeSha256}`,
  }
}

export function validateDocsRollbackTarget({ target, currentCanonicalId = '' }) {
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
  if (currentCanonicalId && target.id === currentCanonicalId) {
    return { action: 'already-active', targetId: target.id, previousId: currentCanonicalId }
  }
  return {
    action: 'rollback',
    targetId: target.id,
    previousId: currentCanonicalId,
    targetCommitHash: target.deployment_trigger?.metadata?.commit_hash || null,
    targetCommitMessage: target.deployment_trigger?.metadata?.commit_message || null,
  }
}

async function callPagesApi(endpoint, method = 'GET') {
  const { accountId, apiToken } = requireCloudflareCredentials(process.env)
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

async function verifyLegacyRollbackOrigin(origin) {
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

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== '--')
  const cmd = args[0]

  if (cmd === 'check-preview-branch') {
    const branch = validateDocsPreviewBranch(args[1])
    console.log(JSON.stringify({ ok: true, previewBranch: branch }))
    return
  }

  if (cmd === 'preflight') {
    // pages-release.mjs preflight <docs/vX.Y.Z> <dist-tree-sha256> [expected-prev-uuid]
    const [, tag, distTreeSha, expectedPrevUuid = ''] = args
    const remoteProject = await callPagesApi('')
    const decision = evaluateDocsProductionPreflight({
      remoteProject,
      requestedTag: tag,
      requestedDistTreeSha256: distTreeSha,
      expectedPreviousDeploymentId: expectedPrevUuid,
    })
    console.log(JSON.stringify(decision))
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

    const remote = await callPagesApi(`/deployments/${deployed.deployment_id}`)
    assert.equal(remote.latest_stage?.status, 'success', `Deployment ${remote.id} status is ${remote.latest_stage?.status}`)
    assert.equal(remote.environment, isProd ? 'production' : 'preview', `Unexpected deployment environment: ${remote.environment}`)

    const verifyScript = path.join(docsRoot, 'tools/verify-deploy.mjs')
    execFileSync(
      process.execPath,
      [verifyScript, '--dist', path.resolve(distDir), '--url', remote.url, '--expect-noindex'],
      { stdio: 'inherit' },
    )
    if (isProd) {
      const proj = await callPagesApi('')
      assert.equal(proj.canonical_deployment?.id, remote.id, `Production canonical_deployment (${proj.canonical_deployment?.id}) != ${remote.id}`)
      execFileSync(
        process.execPath,
        [verifyScript, '--dist', path.resolve(distDir), '--url', DOCS_ORIGIN],
        { stdio: 'inherit' },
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

  if (cmd === 'rollback') {
    // pages-release.mjs rollback <target-uuid> [--dist <verified-dist-dir>] [--baseline current|legacy]
    const targetUuid = args[1]
    const baselineIdx = args.indexOf('--baseline')
    const baseline = baselineIdx !== -1 ? args[baselineIdx + 1] : 'current'
    const distIdx = args.indexOf('--dist')
    const distDir = distIdx !== -1 ? path.resolve(args[distIdx + 1]) : path.join(docsRoot, 'docs/.vitepress/dist')

    const [target, currentProj] = await Promise.all([
      callPagesApi(`/deployments/${targetUuid}`),
      callPagesApi(''),
    ])
    const currentId = currentProj.canonical_deployment?.id || ''
    const plan = validateDocsRollbackTarget({ target, currentCanonicalId: currentId })

    if (plan.action !== 'already-active') {
      await callPagesApi(`/deployments/${plan.targetId}/rollback`, 'POST')
      const afterProj = await callPagesApi('')
      assert.equal(afterProj.canonical_deployment?.id, plan.targetId, 'Canonical deployment did not switch after rollback')
    }

    if (baseline === 'legacy') {
      await verifyLegacyRollbackOrigin(DOCS_ORIGIN)
    } else {
      execFileSync(
        process.execPath,
        [path.join(docsRoot, 'tools/verify-deploy.mjs'), '--dist', distDir, '--url', DOCS_ORIGIN],
        { stdio: 'inherit' },
      )
    }
    console.log(
      JSON.stringify({
        status: 'rolled-back',
        action: plan.action,
        previousProductionUuid: plan.previousId,
        activeProductionUuid: plan.targetId,
        baseline,
      }),
    )
    return
  }

  throw new Error(
    'Usage: pages-release.mjs check-preview-branch <branch> | preflight <docs/vX.Y.Z> <dist-tree-sha256> [expected-prev-uuid] | verify-deployment <jsonl> <dist> <--production|--preview> | rollback <uuid> [--dist <dir>] [--baseline current|legacy]',
  )
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
}
