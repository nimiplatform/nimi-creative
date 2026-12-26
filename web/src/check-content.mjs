import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { isSensitiveAdult, read, revision } from './data.mjs'
import { activities } from './activities.mjs'
import { release } from './release.mjs'
const json = (file) => JSON.parse(read(file))
const guestTasks = json('content/guest-tasks.json')
const firstUse = json('content/first-use.json')
const editions = json('content/editions.json')
const curation = json('content/curation.json')
const basis = json('content/baseline.json')
const materials = json('content/media.json')
const mapping = json('engine/preview-map.json')
const slugs = json('content/addresses.json').apps
const complete = (path) => fs.existsSync(path) && fs.statSync(path).size > 0
export function checkCatalog(snapshot) {
  assert.equal(basis.catalog, revision.revision)
  if (snapshot) {
    assert.equal(
      snapshot.revision,
      revision.revision,
      'Review the catalog revision before changing the site',
    )
    assert.deepEqual(
      snapshot.products.filter((p) => !p.blocked).map((p) => p.slug),
      revision.slugs,
      'Release set changed',
    )
  }
  assert.equal(new Set(revision.slugs).size, revision.slugs.length)
  const taxonomy = json('content/taxonomy.json')
  assert.equal(taxonomy.revision, revision.revision, 'Review release taxonomy')
  const tags = new Set(taxonomy.tags.map((x) => x.id))
  assert.equal(tags.size, taxonomy.tags.length)
  assert.ok(taxonomy.tags.every((x) => /^[a-z0-9-]+$/.test(x.id) && x.label.zh && x.label.en))
  for (const slug of revision.slugs) {
    assert.match(slug, /^[a-z0-9-]+$/)
    const a = json('content/apps/' + slug + '.json')
    assert.ok(
      firstUse[slug]?.length === 2 && firstUse[slug].every((s) => s.trim()),
      slug + ' first task',
    )
    const detail = a.technical
    const r = materials.records[a.slug],
      m = a.storefront.media
    for (const [field, files] of [
      [m.icon, r.icon],
      [m.capsule_wide, r.cover],
      [m.hero_banner, r.hero],
      ...m.showcase.map((item, i) => [item, r.screens[i]]),
    ]) {
      for (const l of ['zh', 'en'])
        assert.equal(
          materials.src[(field.locales?.[l] || field.default).url],
          files[l],
          slug + ' ' + l + ' media',
        )
    }
    assert.ok(
      !a.blocked && ['published', 'storefront_only'].includes(a.detail_status),
      'Publication on hold: ' + slug,
    )
    assert.equal(a.slug, slug)
    assert.ok(
      slugs[a.app_id] && a.publisher?.publisher_id === a.publisher_id && a.license && a.repository,
      slug,
    )
    if (Object.hasOwn(mapping.previews, a.app_id))
      assert.equal(mapping.previews[a.app_id], 'apps/' + slugs[a.app_id] + '/', slug)
    for (const href of [
      a.upstream?.url,
      a.repository,
      a.publisher?.support_url,
      detail?.support_url,
      a.web?.url,
    ].filter(Boolean))
      assert.equal(new URL(href).protocol, 'https:', slug)
    assert.ok(
      a.tag_ids.every((tag) => tags.has(tag)),
      slug + ' tag',
    )
    assert.ok(['nimi-official', 'open-source-adapted', 'community'].includes(a.origin), slug + ' origin')
    assert.equal(a.distribution_modes.includes('hosted-web'), !!a.web, slug + ' Web')
    assert.equal(a.distribution_modes.includes('desktop'), a.pc_targets.length > 0, slug + ' Desktop')
    assert.deepEqual(
      Object.keys(a.pc_target_releases || {}).sort(),
      a.pc_targets.slice().sort(),
      slug + ' targets',
    )
    if (a.web) {
      assert.ok(a.web.version && a.web.url && a.web.client_id, slug)
      assert.equal(a.web.url, 'https://' + slug + '.nimi.xyz/', 'Review hosted origin: ' + slug)
    }
    assert.ok(a.web || a.pc_targets.length, slug)
    if (detail) {
      if (detail.app_id) assert.equal(detail.app_id, a.app_id)
      assert.equal(detail.license.identifier, a.license, slug)
      for (const target of a.pc_targets)
        assert.equal(a.pc_target_releases[target]?.version, detail.version, slug)
      assert.ok(
        detail.ai_slots.every((s) => a.capabilities.includes(s.capability_contract)),
        slug,
      )
    }
    if (a.web) {
      const record = editions[slug]
      assert.ok(record && record.id === a.app_id && record.version === a.web.version, slug + ' entry')
      if (record.verified && record.access === 'guest-preview') {
        const row = guestTasks[slug]
        assert.ok(
          row?.description?.length === 2 && row.description.every((s) => s.trim()),
          slug + ' guest scope needs review',
        )
      }
      assert.ok(['auth-required', 'guest-preview'].includes(record.access))
      assert.ok(
        record.mode === 'direct' ||
          (record.mode === 'pc-app-tunnel' && record.access === 'auth-required'),
      )
      assert.ok(record.slots.every((s) => typeof s.required === 'boolean' && s.capabilityContract))
    }
    for (const language of ['zh', 'en'])
      assert.ok(
        a.names[language] && a.storefront.locales[language]?.introduction_markdown,
        slug + ' ' + language,
      )
    if (snapshot) {
      const record = snapshot.products.find((p) => p.slug === slug)
      for (const [key, value] of Object.entries(record)) {
        const ours = structuredClone(a[key])
        // Only the detail endpoint includes the complete web safety declaration.
        if (key === 'web' && ours && !value?.safety_profile) delete ours.safety_profile
        assert.deepEqual(ours, value, slug + ' · ' + key)
      }
    }
  }
  const slugSet = new Set(revision.slugs)
  const seenTiered = new Set()
  for (const tier of ['S', 'A', 'C']) {
    for (const slug of curation.tiers?.[tier] || []) {
      assert.ok(slugSet.has(slug), 'Unknown curated slug in tier ' + tier + ': ' + slug)
      assert.ok(!seenTiered.has(slug), 'Duplicate curated slug: ' + slug)
      seenTiered.add(slug)
    }
  }
  const appBySlug = new Map(revision.slugs.map((s) => [s, json('content/apps/' + s + '.json')]))
  for (const slug of [...(curation.tiers?.S || []), ...(curation.tiers?.A || [])]) {
    const a = appBySlug.get(slug)
    assert.ok(!isSensitiveAdult(a), 'Sensitive 18+ app cannot be placed in Tier S/A: ' + slug)
    const ed = editions[slug]
    assert.ok(
      !(a.pc_targets.length === 0 && ed?.mode === 'pc-app-tunnel'),
      'Tunnel app without desktop package cannot be placed in Tier S/A: ' + slug,
    )
  }
  for (const slug of curation.homeShowcase || []) {
    assert.ok(slugSet.has(slug), 'Unknown homeShowcase slug: ' + slug)
    const a = appBySlug.get(slug)
    assert.ok(!isSensitiveAdult(a), 'Sensitive app cannot be on homeShowcase: ' + slug)
    assert.ok(a.pc_targets.length > 0, 'homeShowcase app must have desktop support: ' + slug)
  }
  for (const slug of curation.nimiOriginals || []) {
    assert.ok(slugSet.has(slug), 'Unknown nimiOriginals slug: ' + slug)
    const a = appBySlug.get(slug)
    assert.equal(a.origin, 'nimi-official', 'nimiOriginals entry must be nimi-official: ' + slug)
    assert.ok(!isSensitiveAdult(a), 'Sensitive app cannot be in nimiOriginals: ' + slug)
    assert.ok(a.pc_targets.length > 0, 'nimiOriginals app must have desktop support: ' + slug)
  }
  for (const slug of curation.guestTop || []) {
    assert.ok(slugSet.has(slug), 'Unknown guestTop slug: ' + slug)
    assert.ok(!isSensitiveAdult(appBySlug.get(slug)), 'Sensitive app cannot be in guestTop: ' + slug)
  }
  for (const file of [
    'src/view.mjs',
    'src/data.mjs',
    'src/first-task.mjs',
    'src/journal.mjs',
    'src/use.mjs',
    'src/reuse.mjs',
    'src/catalog.mjs',
    'src/builders.mjs',
    'src/experiences.mjs',
    'src/access.mjs',
    'src/choice.mjs',
    'src/activities.mjs',
    'src/nimi.mjs',
    'src/continue.mjs',
    'src/exhibits.mjs',
    'src/worlds.mjs',
    'src/folio.mjs',
    'src/atlas.mjs',
    'src/practices.mjs',
  ]) {
    assert.ok(!read(file).includes('试玩'), 'Retired term "试玩" leaked into ' + file)
  }
  return {
    release: release.version,
    directDownloads: release.available,
    metadataUntil: new Date(release.expiry).toISOString(),
    catalog: revision.revision,
    products: revision.slugs.length,
    checkedAgainstIndex: !!snapshot,
  }
}
export function checkLanguage({ apps, people, worlds, examples, caps, previews }) {
  const paths = new Set([...apps, ...examples].map((a) => a.path + '/'))
  for (const dest of Object.values(mapping.previews))
    assert.ok(paths.has(dest), 'Unknown preview destination ' + dest)
  assert.equal(
    new Set(Object.values(mapping.previews)).size,
    Object.keys(mapping.previews).length,
    'Duplicate preview destination',
  )
  for (const a of [...apps, ...examples, ...worlds, ...people]) {
    for (const path of [a.art, a.hero, a.icon, a.voice, ...(a.shots || []).map((x) => x.image)].filter(
      Boolean,
    )) {
      assert.ok(
        complete('public' + path) || complete('engine/apps/web/public' + path),
        a.path + ' ' + path,
      )
    }
  }
  const contractIds = Object.keys(json('content/model-options.json').routes).sort()
  assert.deepEqual(Object.keys(caps).sort(), contractIds, 'Review translated capability descriptions')
  assert.deepEqual(Object.keys(mapping.capabilities).sort(), contractIds, 'Review capability previews')
  assert.deepEqual(json('content/capability-groups.json').flatMap((g) => g.keys).sort(), contractIds, 'Group each capability once')
  for (const id of contractIds) assert.ok(caps[id].name && caps[id].body && caps[id].examples.length && previews[id], id)
  for (const a of apps)
    for (const key of a.capabilities) assert.ok(caps[key]?.name, a.slug + ' / ' + key)
  const scripts = people.filter((p) => p.demo)
  assert.equal(new Set(scripts.map((p) => p.demo)).size, scripts.length, 'Duplicate public role key')
  for (const task of activities()) {
    for (const { app } of task.options) {
      assert.ok(!app.sensitiveAdult, 'Sensitive 18+ app cannot be featured in task guide: ' + task.id + ' / ' + app.id)
    }
  }
  assert.ok(
    people.every(
      (p) =>
        worlds.some((w) => w.id === p.worldId) &&
        (!p.demo || previews['meet:' + p.id]?.person === p.demo),
    ),
  )
}
