// Local Creative preview only. CI uses reviewed editorial samples without a remote catalog.
// Never include this adapter or its data in the public candidate.
import { apps, curatedApps, genres, read, revision, select } from '../src/data.mjs'
import { esc } from '../src/view.mjs'

const byLanguage = {}, labels = {}
for (const lang of ['zh', 'en']) {
  select(lang)
  byLanguage[lang] = new Map(apps.map(app => [app.slug, app]))
  for (const [id, value] of Object.entries(genres)) (labels[id] ??= {})[lang] = value
}
const taxonomy = {
  genres: Object.entries(labels).map(([id, label]) => ({ id, label })),
  tags: JSON.parse(read('content/taxonomy.json')).tags,
}
const bundled = p => p.distribution_modes.includes('bundled') && !!p.bundled_target?.installers?.length
const reviewed = curatedApps().filter(p => !p.blocked && p.has_storefront && (p.canOpenWeb || p.pc_targets.length || bundled(p)))
const visible = new Set(reviewed.map(p => p.slug))
const localImage = (slug, key) => ({
  locales: Object.fromEntries(['zh', 'en'].map(l => [l, { url: byLanguage[l].get(slug)[key] }])),
})
function card(p) {
  return {
    app_id: p.app_id, slug: p.slug, names: p.names, summaries: p.summaries, taglines: p.taglines,
    default_locale: p.default_locale, primary_genre: p.primary_genre, updated_at: p.updated_at,
    has_storefront: p.has_storefront, blocked: p.blocked, pc_targets: p.pc_targets, bundled_target: p.bundled_target,
    sensitive_adult: p.sensitiveAdult, pc_target_releases: p.pc_target_releases,
    media: { icon: localImage(p.slug, 'icon'), capsule_wide: localImage(p.slug, 'art') },
    web: p.canOpenWeb ? { ...p.web, access_mode: p.webInfo.access, mode: p.webInfo.mode } : null,
  }
}
function matchesEdition(p, { carrier, os }) {
  if (carrier === 'hosted-web' && !p.canOpenWeb) return false
  if (carrier === 'bundled' && !bundled(p)) return false
  if (carrier && carrier !== 'hosted-web' && !p.distribution_modes.includes(carrier)) return false
  if (!os) return true
  if (carrier !== 'bundled' && p.platforms.includes(os === 'macos' ? 'mac' : os)) return true
  const target = os === 'macos' ? 'macos-arm64' : 'windows-amd64'
  return carrier !== 'desktop' && bundled(p) && p.bundled_target.installers.some(i => i.target === target)
}
export function previewDirectory(url) {
  const root = '/.well-known/nimi-apps'
  const base = { schema_version: 2, revision: revision.revision }
  if (url.pathname === root + '/home') return { ...base, taxonomy, has_bundled_apps: reviewed.some(bundled) }
  if (url.pathname !== root) {
    const slug = url.pathname.slice(root.length + 1)
    if (!url.pathname.startsWith(root + '/') || !visible.has(slug)) return null
    const p = byLanguage.en.get(slug)
    return { ...base, ...card(p), detail_status: p.detail_status }
  }
  const f = Object.fromEntries(url.searchParams)
  const matches = reviewed.filter(p =>
    (!f.origin || f.origin === p.origin) &&
    (!f.genre || [p.primary_genre, ...p.secondary_genres].includes(f.genre)) &&
    (!f.tag || p.tag_ids.includes(f.tag)) && (!f.cap || p.capabilities.includes(f.cap)) &&
    matchesEdition(p, f) &&
    (!f.access || (p.canOpenWeb && p.webInfo.access === f.access)) &&
    (!f.q || [p.app_id, p.slug, ...Object.values(p.names), ...Object.values(p.taglines), ...Object.values(p.summaries)]
      .some(value => value.toLowerCase().includes(f.q.toLowerCase()))))
  if (f.sort === 'updated') matches.sort((a,b) => b.updated_at.localeCompare(a.updated_at))
  if (f.sort === 'name') matches.sort((a,b) => a.display_name.localeCompare(b.display_name))
  const start = Number(f.after || 0)
  const end = start + Math.min(50, Number(f.limit || 50))
  return { ...base, products: matches.slice(start, end).map(card), next: end < matches.length ? String(end) : null }
}

export function productRoute(path) {
  const match = /^\/(zh|en)\/apps\/([a-z0-9-]+)\/$/.exec(path)
  return match && visible.has(match[2]) ? match : null
}

export function previewProduct(lang, slug) {
  if (!visible.has(slug)) throw new Error('Unknown preview product')
  const p = byLanguage[lang].get(slug)
  const declarations = [
    [lang === 'zh' ? '桌面版' : 'Desktop', p.technical],
    [lang === 'zh' ? '网页版' : 'Web', p.canOpenWeb && p.web],
  ].filter(([, edition]) => edition)
  const values = {
    age: p.sensitiveAdult ? '18+' : '',
    declaration: declarations.map(([label, edition]) => label + ' v' + edition.version + ' · ' +
      (edition.safety_profile ? (lang === 'zh' ? '发行方已声明' : 'Declared by the publisher') :
        (lang === 'zh' ? '发行方未提供声明' : 'No publisher declaration'))).join('\n'),
    profiles: declarations.filter(([, edition]) => edition.safety_profile)
      .map(([label, edition]) => label + ' v' + edition.version + '\n' +
        JSON.stringify(edition.safety_profile, null, 2)).join('\n\n'),
    name: p.name, summary: p.summary, tagline: p.line, introduction: p.local.introduction_markdown,
    guide: p.technical?.readme_markdown, notes: p.technical?.release_notes_markdown,
    publisher: p.publisher.display_name[lang], license: p.license, identifier: p.app_id,
    versions: [...Object.entries(p.pc_target_releases).map(([key, target]) => key + ' v' + target.version),
      ...(p.canOpenWeb ? ['Web v' + p.web.version] : [])].join(' · '),
    permissions: p.technical?.app_access?.join(' · '),
    capabilities: p.capabilities.join(' · '), upstream: p.upstream?.name, author: p.technical?.author,
  }
  const links = {
    web: p.canOpenWeb && p.web.url,
    desktop: p.pc_targets.length && '/' + lang + '/download/?app=' + slug,
    return: p.canOpenWeb && '/account/apps/' + slug + '?lang=' + lang,
    source: p.repository,
  }
  const initial = JSON.stringify({ slug, name: p.name, app_id: p.app_id, web: card(p).web }).replaceAll('<', '\\u003c')
  return read('dist/_storefront/' + lang + '.tpl')
    .replaceAll('apps/product', () => 'apps/' + slug)
    .replace(/<title>.*?<\/title>/, () => '<title>' + esc(p.name) + ' | Nimi</title>')
    .replace(/<a ([^>]*?)data-store="(\w+)"([^>]*)>(.*?)<\/a>/gs, (_, before, key, after, body) => {
      if (!links[key]) return ''
      const bridge = key === 'return' ? ' data-home-return="' + slug + '"' : ''
      return '<a ' + before + 'data-store="' + key + '" href="' + esc(links[key]) + '"' + bridge + after + '>' + body + '</a>'
    })
    .replace(/<img data-store="(cover|icon)"/g, (_, key) =>
      '<img src="' + esc(key === 'cover' ? p.art : p.icon) + '" data-store="' + key + '"')
    .replace(/<(\w+) ([^>]*)data-store="(\w+)"><\/\1>/g, (tag, node, attributes, key) =>
      values[key] ? tag.replace('></', () => '>' + esc(values[key]) + '</') : '')
    .replace('id="store-product"></script>', () => 'id="store-product">' + initial + '</script>')
}
