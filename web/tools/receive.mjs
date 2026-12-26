// Review first. No execution or copying of tools from the incoming bundle.
// Supports Schema v2 four-domain handoffs (product, developer, ecosystem, manuscripts)
// as well as legacy Schema v1 snapshots. Never auto-overwrites editorial tutorials or manuscripts.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { isDeepStrictEqual as equal } from 'node:util'
import { PRODUCT_TARGETS, verifyProductEnvelope } from '../src/release/product-update-contract.mjs'
import { PRODUCT_UPDATE_POLICY as policy } from '../src/release/product-update-policy.mjs'

const rawArgs = process.argv.slice(2)
const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs
const manifestFlagIdx = args.indexOf('--manifest')
const manifestOverride = manifestFlagIdx >= 0 ? args[manifestFlagIdx + 1] : null
const source = args.find((a, idx) => !a.startsWith('--') && (manifestFlagIdx < 0 || idx !== manifestFlagIdx + 1))
if (!source) throw Error('Provide the directory containing latest.json')
const approve = args.includes('--apply')

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const hash = (b) => createHash('sha256').update(b).digest('hex')

const m = read(manifestOverride ? path.resolve(manifestOverride) : path.join(source, 'latest.json'))
const isV2 = m.schema === 2
const isOffline = Boolean(m.offline)
// Boundary Rule 6: `m.comparison` only preserves prior records for exporter delta calculations
// across partial/offline runs and must NEVER be read as current published state.
const base = path.resolve(source, m.snapshot)
assert.ok(base.startsWith(path.resolve(source, 'snapshots') + path.sep), 'Invalid snapshot path')
if (!isV2) assert.ok(m.reviewed && m.publicVersions, 'Unreviewed v1 snapshot')

const inventoryPath = path.join(base, 'inventory.json')
let inventoryMap = null
if (fs.existsSync(inventoryPath)) {
  const invRaw = fs.readFileSync(inventoryPath)
  if (m.inventorySha256) assert.equal(hash(invRaw), m.inventorySha256, 'inventory.json SHA-256 mismatch')
  const inv = JSON.parse(invRaw)
  inventoryMap = new Map(
    Array.isArray(inv)
      ? inv.map((e) => [e.path, e.sha256])
      : Array.isArray(inv.files)
        ? inv.files.map((e) => [e.path, e.sha256])
        : Object.entries(inv),
  )
}

function readVerifiedJson(relPath, expectedDigest) {
  const buf = fs.readFileSync(path.join(base, relPath))
  const digest = expectedDigest || inventoryMap?.get(relPath)
  if (digest) assert.equal(hash(buf), digest, relPath + ' SHA-256 mismatch')
  return JSON.parse(buf)
}

const selectedDomains = new Set(
  isV2 ? m.selectedDomains || Object.keys(m.domains || {}) : ['product', 'developer', 'ecosystem'],
)

if (isV2 && m.domains) {
  for (const [domain, info] of Object.entries(m.domains)) {
    if (!selectedDomains.has(domain)) continue
    const dm = readVerifiedJson(info.manifest)
    if (info.domainDigest && dm.domainDigest) {
      assert.equal(dm.domainDigest, info.domainDigest, `${domain} domainDigest mismatch`)
    }
  }
}

const domainJson = (v2Rel, factName) => {
  if (isV2 && fs.existsSync(path.join(base, v2Rel))) {
    return readVerifiedJson(v2Rel, m.facts?.[factName + '.json'] && !inventoryMap ? m.facts[factName + '.json'] : undefined)
  }
  assert.ok(m.facts?.[factName + '.json'], 'Missing fact digest: ' + factName)
  return readVerifiedJson('facts/' + factName + '.json', m.facts[factName + '.json'])
}

const liveBasis = fs.existsSync('content/baseline.json') ? read('content/baseline.json') : {}
const inheritedMismatches = []
if (isV2 && m.inheritedDomains && liveBasis.domains) {
  for (const [domain, info] of Object.entries(m.inheritedDomains)) {
    if (selectedDomains.has(domain)) continue
    if (info.domainDigest && liveBasis.domains[domain] && liveBasis.domains[domain] !== info.domainDigest) {
      inheritedMismatches.push({
        domain,
        activeDigest: liveBasis.domains[domain],
        inheritedDigest: info.domainDigest,
        inheritedFromSnapshotId: info.inheritedFromSnapshotId || null,
        sourceRevision: info.sourceRevision || null,
      })
    }
  }
}
if (approve && inheritedMismatches.length) {
  throw Error(
    `Inherited domainDigest mismatch against active baseline.json: ${inheritedMismatches.map((x) => x.domain).join(', ')}`,
  )
}
const allowDirtySource = args.includes('--allow-dirty-source')
const allowPlatformWithdrawal = args.includes('--allow-platform-withdrawal')
const workingTreeModified = Boolean(
  m.workingTreeModified ||
    Object.entries(m.domains || {}).some(([d, info]) => selectedDomains.has(d) && info?.workingTreeModified),
)
const oldRev = read('content/revision.json')
const oldWeb = fs.existsSync('content/editions.json') ? read('content/editions.json') : {}
const localManuscripts = fs.existsSync('content/manuscripts.json') ? read('content/manuscripts.json') : null

const files = {}
const appliedDomains = new Set()
const changes = {
  schema: m.schema || 1,
  snapshot: m.id || path.basename(base),
  offline: isOffline,
  workingTreeModified,
  domains: [...selectedDomains],
  inheritedDomains: isV2 ? m.inheritedDomains || {} : {},
  inheritedMismatches,
  skippedDomains: {},
  skillSource: null,
  starterVerified: false,
  developerVersionsVerified: false,
  new: [],
  retired: [],
  withdrawnTargets: [],
  affected: {},
  web: [],
  held: [],
  review: [],
  warnings: [...(m.warnings || [])],
  manuscriptsToReview: [],
  impactedDocsTopics: m.impactedDocsTopics || [],
  toolchainChanges: {},
}

const date = m.generatedAt.slice(0, 10)

// 1. Check manuscripts domain (never auto-overwrite; report diffs for independent sync-manuscripts.mjs)
if (isV2 && selectedDomains.has('manuscripts') && fs.existsSync(path.join(base, 'manuscripts/manifest.json'))) {
  const mm = readVerifiedJson('manuscripts/manifest.json')
  const mapping = [
    ['en/philosophy', 'PHILOSOPHY.md'],
    ['zh/philosophy', 'PHILOSOPHY.zh-CN.md'],
    ['en/vision', 'VISION.md'],
    ['zh/vision', 'VISION.zh-CN.md'],
  ]
  for (const [localKey, remoteName] of mapping) {
    const remoteSha = mm.files?.[remoteName]?.sha256
    const localSha = localManuscripts?.sha256?.[localKey]
    if (remoteSha && remoteSha !== localSha) {
      changes.manuscriptsToReview.push({
        key: localKey,
        motherFile: mm.files[remoteName].repoPath || remoteName,
        fromSha256: localSha || null,
        toSha256: remoteSha,
      })
    }
  }
}

// 2. Product domain (signed Home update manifests & installer checks)
if (selectedDomains.has('product')) {
  const home = domainJson('product/home.json', 'home')
  assert.equal(m.channel, policy.channel)
  assert.equal(m.version, home.targetVersion)
  const policyFeeds = (home.feeds || []).filter((v) => v.channel === policy.channel)
  const unqueriedOffline =
    isOffline ||
    Boolean(home.offline) ||
    (policyFeeds.length > 0 && policyFeeds.every((v) => v.status === 'NOT-VERIFIED'))

  if (unqueriedOffline) {
    // Boundary Rules 2 & 3: Unverified/offline feeds are NOT withdrawals and NOT release verification.
    changes.skippedDomains.product = 'offline-unqueried'
  } else {
    const existingReleaseIndex = fs.existsSync('content/releases/index.json')
      ? read('content/releases/index.json')
      : null
    let allReusedFromPrior = Boolean(existingReleaseIndex)
    const checks = {}

    for (const target of PRODUCT_TARGETS) {
      const key = target === 'macos-arm64' ? 'mac' : 'windows'
      const feed = policyFeeds.find((v) => v.target === target)
      if (feed && feed.status === 'PENDING' && feed.reason === 'UPDATE_RELEASE_NOT_FOUND') {
        changes.withdrawnTargets.push(target)
        if (existingReleaseIndex?.checks?.[key] && !allowPlatformWithdrawal) {
          changes.review.push(`platform-installer-withdrawn:${target}`)
        }
        allReusedFromPrior = false
        continue
      }
      assert.ok(feed && feed.status === 'VERIFIED', `Unverified or blocked feed for ${target}`)
      const r = await verifyProductEnvelope(feed.envelope)
      const asset = r.asset
      assert.equal(r.version, m.version)
      assert.equal(r.sourceRevision, m.productRevision)
      assert.equal(r.target, target)
      assert.equal(r.channel, policy.channel)
      const bytes = JSON.stringify(feed.envelope, null, 2) + '\n'

      if (home.inventory?.status === 'VERIFIED') {
        const held = home.inventory.installers.find((v) => v.target === target)
        assert.ok(held, `Missing installer inventory for ${target}`)
        assert.equal(held.sha256, asset.sha256)
        assert.equal(held.url, asset.url)
        assert.equal(held.minimumOsVersion, r.compatibility.minimumOsVersion)
        assert.deepEqual(held.bundledApps, [], 'Review bundled applications')
        allReusedFromPrior = false
      } else {
        // Handoff exported without --installers: only permit if this exact signed installer asset was already verified.
        const priorCheck = existingReleaseIndex?.checks?.[key]
        const sameVerifiedAsset =
          existingReleaseIndex &&
          existingReleaseIndex.version === m.version &&
          existingReleaseIndex.sourceRevision === m.productRevision &&
          priorCheck?.sha256 === asset.sha256 &&
          priorCheck?.bytes === asset.size
        if (!sameVerifiedAsset) {
          changes.review.push(`installer-binary-inventory:${target}`)
          allReusedFromPrior = false
        }
      }

      checks[key] = { bytes: asset.size, manifestSHA256: hash(bytes), sha256: asset.sha256 }
      files['releases/nimi-update-' + target + '.json'] = bytes
    }

    const activeTargetCount = Object.keys(checks).length
    const inventory = {
      version: m.version,
      channel: 'Beta',
      asOf: allReusedFromPrior ? existingReleaseIndex.asOf : date,
      withdrawn: activeTargetCount === 0,
      sourceRevision: m.productRevision,
      checks,
    }
    files['releases/index.json'] = inventory
    appliedDomains.add('product')
  }
}

// 3. Ecosystem domain (Storefront v2 catalog & version-bound Web observations)
if (selectedDomains.has('ecosystem')) {
  const appSet = domainJson('ecosystem/apps.json', 'apps')
  const unqueriedCatalog =
    isOffline ||
    Boolean(appSet.offline) ||
    m.storefrontRevision === 'OFFLINE_NOT_VERIFIED' ||
    appSet.home?.revision === 'OFFLINE_NOT_VERIFIED'

  if (unqueriedCatalog) {
    // Boundary Rule 1: Unqueried directory in an offline handoff is NOT an empty/retired catalog.
    changes.skippedDomains.ecosystem = 'offline-unqueried'
  } else {
    const index = domainJson('ecosystem/app-index.json', 'app-index')
    assert.equal(m.storefrontRevision, appSet.home.revision)
    assert.equal(appSet.directory, 'https://nimi.ai/.well-known/nimi-apps')

    const slugs = index.map((i) => i.slug)
    assert.deepEqual(
      slugs,
      appSet.products.map((p) => p.detail.slug),
    )
    assert.equal(new Set(slugs).size, slugs.length)
    changes.retired = oldRev.slugs.filter((s) => !slugs.includes(s))

    const editions = {}
    const nowMs = Date.now()
    for (const [n, x] of index.entries()) {
      const { detail: a, webEntry: w } = appSet.products[n]
      const s = x.slug
      assert.match(s, /^[a-z0-9-]+$/)
      assert.equal(a.app_id, x.id)
      assert.ok(!a.blocked && !x.blocked, `${s} is blocked`)
      assert.equal(a.active_revision, x.revision)
      assert.equal(a.web?.url ?? null, x.hosted)
      assert.equal(a.web?.version ?? null, x.web)
      assert.equal(x.status, a.detail_status)
      for (const target of a.pc_targets)
        assert.equal(a.pc_target_releases[target].version, x.desktop[target].version)

      if (a.web) {
        assert.equal(a.web.url, 'https://' + s + '.nimi.xyz/')
        assert.ok(w && Array.isArray(w.slots), `${s} missing webEntry slots`)
        assert.equal(w.accessMode, x.access)
        assert.equal(w.mode, x.mode)
        assert.ok(['direct', 'pc-app-tunnel'].includes(w.mode))
        assert.ok(['guest-preview', 'auth-required'].includes(w.accessMode))
        if (w.mode === 'pc-app-tunnel') assert.equal(w.accessMode, 'auth-required')

        const normalizedSlots = w.slots.map(({ slotId, capabilityContract, required, label }) => ({
          slotId,
          capabilityContract,
          required,
          label,
        }))
        const prior = oldWeb[s]
        const incomingVerified = w.status === 'VERIFIED' && x.journey === 'VERIFIED'
        const carryPriorVerified =
          !incomingVerified &&
          w.status === 'VERIFIED' &&
          Boolean(prior?.verified) &&
          prior.id === a.app_id &&
          prior.version === x.web &&
          prior.access === w.accessMode &&
          prior.mode === w.mode &&
          prior.shell === w.shellVersion &&
          equal(prior.slots, normalizedSlots) &&
          Boolean(prior.checked) &&
          nowMs - Date.parse(prior.checked) < 30 * 86400000

        const published = incomingVerified || carryPriorVerified
        if (!published) changes.held.push(s)
        editions[s] = {
          id: a.app_id,
          version: x.web,
          verified: published,
          access: w.accessMode,
          mode: w.mode,
          slots: normalizedSlots,
          shell: w.shellVersion,
          observation: incomingVerified
            ? x.observed?.outcome || prior?.observation || null
            : carryPriorVerified
              ? prior.observation
              : null,
          checked: incomingVerified
            ? x.observed?.to ?? w.observedAt
            : carryPriorVerified
              ? prior.checked
              : w.observedAt,
        }
      }

      if (!oldRev.slugs.includes(s)) {
        changes.new.push(s)
      } else {
        const oldData = read('content/apps/' + s + '.json')
        const keys = [...new Set([...Object.keys(a), ...Object.keys(oldData)])].filter(
          (k) => !equal(a[k], oldData[k]),
        )
        if (keys.length) changes.affected[s] = keys
        if (!equal(oldData.storefront.media, a.storefront.media)) changes.review.push(s + ' media')
      }
      files['apps/' + s + '.json'] = a
    }

    changes.web = [...new Set([...Object.keys(oldWeb), ...Object.keys(editions)])].filter(
      (k) => !equal(oldWeb[k], editions[k]),
    )
    files['editions.json'] = editions
    files['revision.json'] = { revision: m.storefrontRevision, slugs, date, source: appSet.directory }
    files['taxonomy.json'] = { revision: m.storefrontRevision, tags: appSet.home.taxonomy.tags }
    appliedDomains.add('ecosystem')
  }
}

// 4. Developer domain (toolchain versions, model routes & impacted Docs topics)
let incomingTools = liveBasis.tools || {}
if (selectedDomains.has('developer')) {
  const devManifest =
    isV2 && fs.existsSync(path.join(base, 'developer/manifest.json'))
      ? readVerifiedJson('developer/manifest.json')
      : null
  changes.skillSource = devManifest?.skillSource || null
  changes.starterVerified = Boolean(devManifest?.starterVerified)
  const devVersionsVerified = Boolean(
    !isOffline && (m.publicVersions || m.domains?.developer?.publicVersionsVerified || devManifest?.publicVersionsVerified),
  )
  changes.developerVersionsVerified = devVersionsVerified

  const models = domainJson('developer/models.json', 'models')
  const candidateTools = isV2
    ? readVerifiedJson('developer/versions.json')
    : readVerifiedJson('docs-site/versions.json')
  if (m.packages) assert.deepEqual(m.packages, candidateTools)

  for (const [pkg, ver] of Object.entries(candidateTools)) {
    if (liveBasis.tools?.[pkg] !== ver) {
      changes.toolchainChanges[pkg] = {
        from: liveBasis.tools?.[pkg] ?? null,
        to: ver,
        npmVerified: devVersionsVerified,
      }
    }
  }

  if (isV2 && fs.existsSync(path.join(base, 'developer/docs-basis.json'))) {
    const docsBasis = readVerifiedJson('developer/docs-basis.json')
    changes.impactedDocsTopics = docsBasis.impactedTopics || []
  }

  if (!devVersionsVerified) {
    changes.skippedDomains.developer = 'offline-npm-unverified'
  } else {
    incomingTools = candidateTools
    const routes = Object.fromEntries(models.contracts.map(({ capabilityId }) => [capabilityId, { providers: [], models: [] }]))
    assert.deepEqual(Object.keys(routes).sort(), Object.keys(read('content/zh/capabilities.json')).sort(), 'Review capability changes before importing models')
    for (const vendor of models.providers.filter((v) => v.runtime_plane === 'remote'))
      for (const id of vendor.capabilities) {
        const list = routes[id].providers
        if (!list.includes(vendor.provider)) list.push(vendor.provider)
      }
    for (const model of models.local.models)
      for (const id of model.capabilities ?? []) {
        const list = routes[id].models
        if (!list.some((x) => x.name === model.model_id))
          list.push({ name: model.model_id, byo: !model.install, kind: model.install?.install_kind })
      }
    files['model-options.json'] = { snapshot: date, routes }
    appliedDomains.add('developer')
  }
}

// 5. Update baseline.json provenance (preserving untouched & inherited domain origins across partial handoffs)
const mergedDomains =
  isV2 && m.domains
    ? {
        ...(liveBasis.domains || {}),
        ...Object.fromEntries(
          Object.entries(m.domains)
            .filter(([k]) => appliedDomains.has(k))
            .map(([k, v]) => [k, v.domainDigest]),
        ),
      }
    : liveBasis.domains || null

const mergedDomainSources = isV2
  ? {
      ...(liveBasis.domainSources || {}),
      ...Object.fromEntries(
        Object.entries(m.inheritedDomains || {})
          .filter(([k]) => !appliedDomains.has(k) && !liveBasis.domainSources?.[k])
          .map(([k, v]) => [
            k,
            {
              snapshotId: v.inheritedFromSnapshotId || null,
              sourceRevision: v.sourceRevision || null,
              domainDigest: v.domainDigest || null,
              workingTreeModified: Boolean(v.workingTreeModified),
              inherited: true,
            },
          ]),
      ),
      ...Object.fromEntries(
        [...appliedDomains].map((k) => [
          k,
          {
            snapshotId: m.id || path.basename(base),
            sourceRevision: m.domains?.[k]?.sourceRevision || m.sourceRevision || null,
            domainDigest: m.domains?.[k]?.domainDigest || null,
            workingTreeModified: Boolean(m.domains?.[k]?.workingTreeModified ?? m.workingTreeModified),
            inherited: false,
          },
        ]),
      ),
    }
  : liveBasis.domainSources || null

const nextFacts = {
  schema: m.schema || 1,
  snapshotId: m.id || path.basename(base),
  home: (appliedDomains.has('product') ? m.version : null) || liveBasis.home || m.version,
  channel: (appliedDomains.has('product') ? m.channel : null) || liveBasis.channel || m.channel,
  sourceRevision:
    (appliedDomains.has('product') ? m.productRevision : null) ||
    liveBasis.sourceRevision ||
    m.productRevision,
  engineering: m.sourceRevision || liveBasis.engineering,
  ...(workingTreeModified ? { workingTreeModified: true } : {}),
  asOf: m.generatedAt,
  catalog: appliedDomains.has('ecosystem') ? m.storefrontRevision : liveBasis.catalog,
  tools: incomingTools,
  ...(mergedDomains ? { domains: mergedDomains } : {}),
  ...(mergedDomainSources ? { domainSources: mergedDomainSources } : {}),
  inputs: { ...(liveBasis.inputs || {}), ...(m.facts || {}) },
  ...(liveBasis.engineeringCatalog ? { engineeringCatalog: liveBasis.engineeringCatalog } : {}),
  ...(liveBasis.webChecked ? { webChecked: liveBasis.webChecked } : {}),
}
files['baseline.json'] = nextFacts

console.log(
  JSON.stringify({
    schema: changes.schema,
    snapshot: changes.snapshot,
    offline: changes.offline,
    workingTreeModified: changes.workingTreeModified,
    skippedDomains: changes.skippedDomains,
    skillSource: changes.skillSource,
    starterVerified: changes.starterVerified,
    version: nextFacts.home,
    revision: nextFacts.catalog,
    changedApps: Object.keys(changes.affected).length,
    webChanges: changes.web.length,
    toolchainChanges: changes.toolchainChanges,
    manuscriptsToReview: changes.manuscriptsToReview.length,
    impactedDocsTopics: changes.impactedDocsTopics.length,
    held: changes.held,
    needsReview: changes.review,
  }),
)

if (!approve) {
  fs.mkdirSync('output', { recursive: true })
  fs.writeFileSync('output/impact.json', JSON.stringify(changes, null, 2) + '\n')
  console.log('Review output/impact.json. Rerun with --apply only in a working copy.')
} else {
  if (isOffline || Object.keys(changes.skippedDomains).length > 0) {
    throw Error(
      `Refusing to --apply an offline or unverified domain handoff (${JSON.stringify(changes.skippedDomains)}). Export an online verified handoff first.`,
    )
  }
  if (workingTreeModified && !allowDirtySource) {
    throw Error(
      'Refusing to --apply a handoff exported from a dirty main-repo working tree (workingTreeModified=true). Commit main-repo changes or pass --allow-dirty-source for local rehearsal only.',
    )
  }
  const priorTimestamp = Date.parse(liveBasis.asOf || '1970-01-01T00:00:00Z')
  if (priorTimestamp > Date.parse(m.generatedAt)) {
    throw Error('Refusing to roll back content using an older engineering snapshot (' + m.generatedAt + ' < ' + liveBasis.asOf + ')')
  }
  assert.equal(
    changes.review.length + changes.new.length + changes.retired.length,
    0,
    'Review media, installer inventory, platform withdrawals, stable addresses, new or withdrawn products before batch import',
  )
  for (const [name, v] of Object.entries(files)) {
    const bytes = typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n'
    if (!fs.existsSync('content/' + name) || fs.readFileSync('content/' + name, 'utf8') !== bytes)
      fs.writeFileSync('content/' + name, bytes)
  }
  // Remove obsolete per-target update envelope if a single platform was legitimately withdrawn.
  for (const withdrawnTarget of changes.withdrawnTargets) {
    fs.rmSync('content/releases/nimi-update-' + withdrawnTarget + '.json', { force: true })
  }
  if (changes.manuscriptsToReview.length) {
    console.log(
      'NOTE: Mother manuscripts changed in handoff; run `npm run sync:manuscripts -- ' +
        source +
        '` to review and apply manuscript updates independently.',
    )
  }
}
