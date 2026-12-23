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
for (const [id, target] of Object.entries({ mac: 'macos-arm64', windows: 'windows-amd64' })) {
  const name = 'nimi-update-' + target + '.json'
  const bytes = fs.readFileSync('content/releases/' + name)
  const check = metadata.checks[id]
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
release.expiry = Math.min(...Object.values(release.platforms).map((a) => Date.parse(a.expires)))
release.available = release.expiry > Date.now() && !metadata.withdrawn
release.page = 'https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv' + release.version
