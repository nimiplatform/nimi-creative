import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import {
  authenticateProductEnvelope,
  validateProductRelease,
} from './release/product-update-contract.mjs'
import { PRODUCT_UPDATE_POLICY as policy } from './release/product-update-policy.mjs'

const metadata = JSON.parse(fs.readFileSync('content/releases/index.json'))
export const release = { ...metadata, platforms: {} }
const cohort = JSON.parse(fs.readFileSync('content/baseline.json'))
assert.equal(metadata.version, cohort.home)
assert.equal(metadata.sourceRevision, cohort.sourceRevision)
assert.equal(metadata.channel.toLowerCase(), policy.channel)
const KNOWN_TARGETS = { mac: 'macos-arm64', windows: 'windows-amd64' }
const checkKeys = Object.keys(metadata.checks || {})
for (const k of checkKeys) {
  assert.ok(Object.hasOwn(KNOWN_TARGETS, k), `Unknown installer target key in releases/index.json: ${k}`)
}
for (const [id, target] of Object.entries(KNOWN_TARGETS)) {
  const check = metadata.checks?.[id]
  if (!check) continue
  const name = 'nimi-update-' + target + '.json'
  const bytes = fs.readFileSync('content/releases/' + name)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), check.manifestSHA256)
  const r = await authenticateProductEnvelope(JSON.parse(bytes))
  // Allow a readable archive of an expired release, with distribution disabled.
  try {
    validateProductRelease(r)
  } catch (e) {
    if (Date.parse(r.expiresAt) > Date.now()) throw e
    validateProductRelease(r, Date.parse(r.publishedAt))
  }
  assert.equal(r.version, metadata.version)
  assert.equal(r.sourceRevision, metadata.sourceRevision)
  assert.equal(r.channel, policy.channel)
  assert.equal(r.target, target)
  assert.equal(r.asset.sha256, check.sha256)
  assert.equal(r.asset.size, check.bytes)
  release.platforms[id] = {
    ...r.asset,
    target,
    minimum: r.compatibility.minimumOsVersion,
    expires: r.expiresAt,
    metadata: policy.endpoint + '/' + r.channel + '/' + target + '/latest.json',
  }
}
const platformExpiries = Object.values(release.platforms).map((a) => Date.parse(a.expires))
release.expiry = platformExpiries.length ? Math.min(...platformExpiries) : 0
release.available = platformExpiries.length > 0 && release.expiry > Date.now() && !metadata.withdrawn
release.page = 'https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv' + release.version
