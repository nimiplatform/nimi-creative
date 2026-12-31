import './markdown-it.js'

const md = window.markdownit({ html: false, linkify: false })
const webApp = document.querySelector('.product-header a[data-store="web"][href]')?.href

function render(source) {
  const tokens = md.parse(source, {})
  // The product name and tagline already occupy h1 and h2.
  for (const token of tokens) {
    if (token.type === 'heading_open' || token.type === 'heading_close')
      token.tag = 'h' + Math.min(6, Number(token.tag.slice(1)) + 2)
  }

  const template = document.createElement('template')
  template.innerHTML = md.renderer.render(tokens, md.options, {})
  const content = template.content
  // Keep publisher media inert and never restore a withdrawn web edition from its README.
  for (const image of content.querySelectorAll('img')) image.replaceWith(image.alt)
  for (const link of content.querySelectorAll('a')) {
    const hosted = link.hostname.endsWith('.nimi.xyz')
    if (link.protocol !== 'https:' || link.username || link.password || (hosted && link.href !== webApp)) {
      link.replaceWith(...link.childNodes)
      continue
    }
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
  }
  for (const table of content.querySelectorAll('table')) {
    const wrap = document.createElement('div')
    wrap.className = 'table-wrap'
    wrap.tabIndex = 0
    table.replaceWith(wrap)
    wrap.append(table)
  }
  return content
}

for (const field of document.querySelectorAll('.guide .prose[data-store]')) {
  if (!field.childElementCount) field.replaceChildren(render(field.textContent))
}

const appName = document.querySelector('.product-header h1')?.textContent.trim()
const introTitle = document.querySelector('.guide [data-store="introduction"] > h3:first-child')
if (appName && introTitle?.textContent.trim() === appName) introTitle.remove()
