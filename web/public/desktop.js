// All public surfaces use the same edition identifiers. A hosted web edition
// says nothing about which system can install the desktop app.
export function desktopFit(apps) {
  const bySystem = {}
  for (const key of ['mac', 'windows']) {
    bySystem[key] = {
      available: apps.filter((app) => app.platforms.includes(key)),
      missing: apps.filter((app) => !app.platforms.includes(key)),
    }
  }
  const common = Object.keys(bySystem).filter((k) => apps.length && !bySystem[k].missing.length)
  return { common, bySystem }
}

export function desktopPlan(first, second) {
  const desktop = (app) => app && desktopFit([app]).common.length > 0
  const selected = desktop(first) ? [first] : []
  if (selected.length && desktop(second) && second.id !== first.id) selected.push(second)
  const fit = desktopFit(selected)
  return { selected, ...fit }
}

export async function readApp(slug) {
  if (!slug || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) return null
  const response = await fetch('/.well-known/nimi-apps/' + slug, {
    credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
  })
  if (response.status === 404 || response.status === 410) return null
  if (!response.ok) throw new Error('App lookup failed')
  const product = await response.json()
  if (product.detail_status === 'pending') throw new Error('App not ready')
  return installerApp(product, slug, document.body.dataset.lang)
}

// Each comparison describes specific releases. Never use those sample
// requirements for a different or withdrawn release.
export async function currentSamples(samples) {
  const checked = await Promise.all(samples.map(async sample => {
    const app = await readApp(sample.id).catch(() => null)
    if (!app || app.sensitiveAdult !== sample.sensitiveAdult) return null
    const desktop = Object.entries(app.releases).map(([key, value]) => key + ' v' + value.version)
    if (desktop.length !== sample.desktop.length || !desktop.every(v => sample.desktop.includes(v))) return null
    if ((app.web ?? null) !== sample.web || Boolean(app.guest) !== sample.guest) return null
    return sample
  }))
  return checked.filter(Boolean)
}

export function installerApp(product, slug, language) {
  if (product?.schema_version !== 2 || product.slug !== slug || product.blocked || !product.has_storefront ||
      !['published', 'storefront_only'].includes(product.detail_status)) return null
  const releases = product.pc_target_releases
  const installers = product.bundled_target?.installers ?? []
  const supports = (target, bundle) => releases[target] || releases['desktop-universal'] ||
    installers.some(item => item.target === bundle)
  const slots = product.media?.icon
  const icon = (slots?.locales?.[language] ?? slots?.default)?.url
  const web = product.web
  return {
    id: slug,
    installers,
    sensitiveAdult: product.sensitive_adult,
    web: web?.version,
    releases,
    name: product.names[language] || product.names[product.default_locale] || product.display_name,
    icon: typeof icon === 'string' && (icon.startsWith('https://media.nimi.ai/') || /^\/media\/[a-z0-9_.-]+$/iu.test(icon)) ? icon : null,
    platforms: [
      supports('macos-aarch64', 'macos-arm64') && 'mac',
      supports('windows-x86_64', 'windows-amd64') && 'windows',
    ].filter(Boolean),
    guest: !product.sensitive_adult && web?.client_id && web.version && web.access_mode === 'guest-preview' && web.url === 'https://' + slug + '.nimi.xyz/' ? web.url : null,
  }
}
