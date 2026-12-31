// Match short identifiers at a word boundary. “OCR” is a token in document.ocr, not in AudioCraft.
export function matchesCapability(value, term, normalize) {
  if (/^[a-z0-9]{1,3}$/.test(term)) {
    return value
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .some((word) => word.startsWith(term))
  }
  return normalize(value).includes(term)
}

export function capabilityFilter(browser, items, normalize, t, onChange) {
  const routes = JSON.parse(document.getElementById('routes-data').textContent)
  const form = browser.querySelector('form')
  const widen = browser.querySelector('[data-widen]')
  const suggest = browser.querySelector('[data-suggest]')
  const index = items.map((item) => {
    const route = routes[item.id]
    const searchable = [
      item.id,
      route.title,
      ...Array.from(item.querySelectorAll('p, .launch, .options-link'), (el) => el.textContent),
      ...JSON.parse(item.dataset.examples),
    ]
    return {
      item,
      route,
      searchable,
      apps: JSON.parse(item.dataset.apps),
      featured: item.querySelector('.cap-app'),
      options: item.querySelector('[data-option]'),
      reason: item.querySelector('.cap-match'),
    }
  })
  widen.onclick = () => {
    form.elements.family.value = ''
    form.elements.available.value = ''
    onChange()
    form.elements.q.focus()
  }

  function find(row, matches) {
    const { item, route, apps, options, reason, searchable, featured } = row
    if (item.dataset.unconfirmed && matches(item.dataset.unconfirmed)) {
      reason.textContent = item.dataset.notice
      return true
    }
    const app = apps.find(([name, alias]) => matches(name) || matches(alias))
    if (app) {
      const [name, , path, adult] = app
      if (featured?.getAttribute('href') === path) {
        featured.classList.add('is-match')
        return true
      }
      const link = document.createElement('a')
      link.href = path
      link.textContent = name + (adult ? ' 18+' : '')
      reason.replaceChildren(t('关联应用 · ', 'Linked app · '), link)
      return true
    }
    if (searchable.some(matches)) return true
    for (const kind of ['models', 'providers']) {
      const hit = route[kind].find((value) => matches(value.name || value))
      if (!hit) continue
      const name = hit.name || hit
      options.dataset.matchKind = kind
      options.dataset.matchName = name
      reason.textContent =
        (kind === 'providers' ? t('云服务商', 'Cloud provider') : t('本地模型', 'Local model')) +
        ' · ' +
        name
      return true
    }
    if (matches(item.dataset.terms)) return true
    const detail = [route.description, route.setup].find((text) => text && matches(text))
    if (detail) reason.textContent = detail
    return Boolean(detail)
  }

  return () => {
    const query = normalize(form.elements.q.value)
    const term = query.replace(/^(?:我想|我要|我该|请问|怎样|怎么|如何|哪里可以|能不能)+/u, '') || query
    const matches = (value) => matchesCapability(value, term, normalize)
    const family = form.elements.family.value
    const available = form.elements.available.value
    const results = []
    let found = 0
    for (const row of index) {
      const { item, options, reason } = row
      row.featured?.classList.remove('is-match')
      delete options.dataset.matchKind
      delete options.dataset.matchName
      reason.replaceChildren()
      const hit = !term || find(row, matches)
      reason.hidden = !reason.hasChildNodes()
      if (hit) found++
      item.hidden =
        !hit ||
        (Boolean(family) && !item.dataset.family.split(' ').includes(family)) ||
        (Boolean(available) && available !== item.dataset.available)
      if (!item.hidden) results.push(item)
    }
    const expand = !results.length && found > 0 && Boolean(term)
    widen.hidden = !expand
    suggest.hidden = Boolean(expand)
    if (expand) {
      const label = t(
        '保留关键词，查看全部 ' + found + ' 项匹配',
        'Keep search and show all matches (' + found + ')',
      )
      if (widen.textContent !== label) widen.textContent = label
    }
    return results
  }
}
