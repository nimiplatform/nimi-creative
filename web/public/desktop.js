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
