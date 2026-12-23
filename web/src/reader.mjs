import { createHash } from 'node:crypto'
import MarkdownIt from 'markdown-it'
import { t, url, lang, alt, read, policy, homeRepo, docs, translate, labels } from './data.mjs'
import { I, esc, link, line, copy, back, join, callout, pill } from './view.mjs'
function rewrite(href) {
  href = href.replace(/^docs-site\//, '')
  if (href === 'examples/') return url('examples')
  if (href.includes('docs.chatboxai.app/')) return 'https://docs.chatboxai.app/en/'
  if (href.includes('/blob/main/VISION.') || /^(?:\.\/)?VISION(\.zh-CN)?\.md$/.test(href)) return url('vision')
  if (href.includes('/blob/main/PHILOSOPHY') || /^(?:\.\/)?PHILOSOPHY(\.zh-CN)?\.md$/.test(href) || href.endsWith('philosophy.md'))
    return url('philosophy')
  if (/^README/.test(href)) return homeRepo + '/blob/main/' + href
  if (href.includes('platform/index.md')) return url('platform')
  if (href.includes('runtime/integrations.md')) return url('platform#permission')
  if (href.match(/^(apps\/|examples\/)/)) return homeRepo + '/tree/main/' + href
  if (href.startsWith('https://docs.nimi.ai/') && href.includes('/build/#adopt'))
    return url('developers#adapt')
  if (href.startsWith('https://nimi.ai/apps/'))
    return url(href.replace('https://nimi.ai/', '').replace(/\/$/, ''))
  if (href.startsWith('/')) return url(href.slice(1).split('?')[0])
  return href
}
// Published Vision anchors are addresses, not positions in the list of headings.
// Keep the three original subsection links with the corresponding parts of chapter 6.
const sections = [
  [
    'personal-environments',
    '一份软件，许多不同的个人环境',
    'One application, many personal computing environments',
  ],
  ['public-entry', '从一个公开的入口开始', 'Starting with a public link'],
  ['project-handoff', '在同一个工程里轮流接手', 'Taking turns on the same project'],
  ['new-experiences', '再见面时，彼此都有新的经历', 'When we meet again, both of us have news'],
  ['character-relationship', '一位角色与一段关系', 'A character and a relationship'],
  ['playing-together', '一同进入游戏', 'Playing together'],
  ['chapter-7', '已经发布的起点', 'What has shipped'],
  [
    'architecture-in-progress',
    '当前架构与源码中的探索',
    'Current architecture and work in the source tree',
  ],
  ['chapter-8', '接下来要做的事', 'What comes next'],
  ['chapter-9', '我们如何判断自己走在正轨上', 'How we measure progress'],
]

// Search vocabulary only. The reader, headings and downloads contain the original text.
const topics = {
  'philosophy#t1': '认知分化 经验修正 cognitive differentiation forgetting',
  'philosophy#p2': '个体发展 经验修正 遗忘 individual development forgetting',
  'vision#personal-environments': '个人计算环境 personal computing environments',
  'vision#public-entry': 'Web 公共入口 public web entry',
  'vision#new-experiences':
    '自主经历 认知分化 专业分工 cognitive differentiation independent experiences',
  'vision#chapter-9': '长期检验 七项检验 long-term tests',
}

function headingId(id, level, name, explicit) {
  if (explicit) return explicit
  if (id === 'philosophy' && name === 'Source Basis') return 'chapter-1'
  if (id === 'vision') {
    if (level === 2) {
      const number =
        lang === 'zh'
          ? '一二三四五六'.indexOf(name.match(/^([一二三四五六])、/)?.[1]) + 1
          : Number(name.match(/^([1-6])\. /)?.[1])
      if (number) return 'chapter-' + number
    }
    if (level === 3) {
      const section = sections.find(([, zh, en]) => name === t(zh, en))
      if (section) return section[0]
    }
  }
  throw Error('Assign a stable manuscript anchor for ' + id + ': ' + name)
}

// These are repository references in the original. Keep the .md files verbatim.
function manuscriptLink(href, id) {
  const clean = href.replace(/^\.\//, '')
  if (
    (id === 'philosophy' &&
      (clean === t('PHILOSOPHY.md', 'PHILOSOPHY.zh-CN.md') ||
        href === t('../philosophy.md', './zh/philosophy.md'))) ||
    (id === 'vision' && clean === t('VISION.md', 'VISION.zh-CN.md'))
  )
    return translate(id, alt)
  if (
    clean === t('VISION.zh-CN.md', 'VISION.md') ||
    href === homeRepo + '/blob/main/' + t('VISION.zh-CN.md', 'VISION.md')
  )
    return url('vision')
  if (
    clean === t('PHILOSOPHY.zh-CN.md', 'PHILOSOPHY.md') ||
    href === t('docs/zh/philosophy.md', 'docs/philosophy.md')
  )
    return url('philosophy')
  if (clean === t('README.zh-CN.md', 'README.md')) return homeRepo + '/blob/main/' + clean
  if (['.nimi/spec/', 'apps/harness/', 'examples/'].includes(clean))
    return homeRepo + '/tree/main/' + clean.slice(0, -1)
  const prefix = id === 'philosophy' ? './' : t('docs/zh/', 'docs/')
  if (href === prefix + 'platform/index.md') return docs + 'platform/'
  if (href === prefix + 'build/index.md') return docs + 'build/'
  if (href === prefix + 'runtime/integrations.md') return docs + 'runtime/integrations'
  if (/^https:\/\//.test(href) || href.startsWith('#')) return href
  throw Error('Unmapped manuscript link in ' + id + ': ' + href)
}
const md = new MarkdownIt({ html: false, linkify: false, typographer: false })
function formatted(text, { offset = 0, id = '', toc = [], lookup = [] } = {}) {
  const tokens = md.parse(text, {})
  const anchors = new Set()
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.type === 'heading_open') {
      const level = Number(token.tag.slice(1))
      const title = tokens[i + 1].content
      const explicit = title.match(/ \{#([^}]+)\}$/)?.[1]
      const name = title.replace(/ \{#([^}]+)\}$/, '')
      if (id) {
        const anchor = headingId(id, level, name, explicit)
        if (anchors.has(anchor) || !/^[a-z0-9-]+$/.test(anchor))
          throw Error('Invalid or repeated manuscript anchor ' + anchor)
        anchors.add(anchor)
        lookup.push({
          path: id + '#' + anchor,
          title: name,
          desc: labels[id],
          tags: [anchor, topics[id + '#' + anchor]].filter(Boolean).join(' '),
          group: 'reading',
          kind: labels[id],
        })
        tokens[i + 1].children = md.parseInline(name, {})[0].children
        token.attrSet('id', anchor)
        toc.push([anchor, name, level])
        const button = new token.constructor('html_inline', '', 0)
        button.content = `<a href="#${anchor}" class="fragment" data-copy="#${anchor}" aria-label="${esc(t('复制章节链接 ', 'Copy link to ') + name)}">${I('link')}</a>`
        tokens[i + 1].children.push(button)
      }
      token.tag = tokens[i + 2].tag = 'h' + Math.min(6, level + offset)
    }
    if (token.type === 'inline')
      for (const c of token.children || []) {
        if (c.type === 'link_open') {
          const href = c.attrGet('href')
          const target = id ? manuscriptLink(href, id) : rewrite(href)
          c.attrSet('href', target)
          if (id && target === translate(id, alt)) c.attrSet('data-language', '')
        }
        if (
          lookup.length &&
          tokens[i - 1]?.type !== 'heading_open' &&
          ['text', 'code_inline'].includes(c.type)
        )
          lookup.at(-1).tags += ' ' + c.content
      }
  }
  return md.renderer
    .render(tokens, md.options, {})
    .replaceAll('<table>', '<div class="table-wrap" tabindex="0"><table>')
    .replaceAll('</table>', '</table></div>')
}
export function markdown(text, offset) {
  return formatted(text, { offset })
}
function chapterList(toc) {
  return `<nav class="toc" aria-label="${t('章节', 'Contents')}">${join(toc, ([id, name, level]) => link('#' + id, name, 'level-' + level))}</nav>`
}
const articleBar = (
  toc,
  download,
) => `<div class="read-actions"><button data-size aria-label="${t('切换字号', 'Change text size')}">Aa +</button>${download ? `<a class="line" href="${esc(download)}" download>${t('原稿', 'Markdown')}${I('download')}</a>` : ''}${copy()}</div>
<details class="mobile-toc"><summary>${t('目录', 'Contents')}${I('chevron')}</summary>${chapterList(toc)}</details>`
function reading(path, title, desc, content, toc, original = false, comment = '') {
  return {
    path,
    title,
    desc,
    cls: 'reading',
    body: `<div class="progress" aria-hidden="true"></div><button class="jump-contents" hidden>${I('book')}${t('目录', 'Contents')}</button>
 <div class="wrap reading-layout">
 <aside class="margin"><b>${t('本文目录', 'Contents')}</b>${chapterList(toc)}</aside>
 <article class="longread"><div class="read-cover">${back(original ? 'about' : 'trust')}<h1>${esc(title)}</h1>
 ${articleBar(toc, original ? '/texts/' + lang + '/' + path + '.md' : '')}
 ${comment}</div>
 <div class="prose manuscript" data-doc>${content}</div>
 <div class="read-next">${line(original ? (path === 'vision' ? 'philosophy' : 'vision') : 'trust')}${line('#main', t('回到开头', 'Back to top'), 'up')}</div>
 </article></div>`,
  }
}
export function book(id) {
  const key = lang + '/' + id
  const full = read('content/' + key + '.md')
  const { sha256 } = JSON.parse(read('content/manuscripts.json'))
  if (createHash('sha256').update(full).digest('hex') !== sha256[key])
    throw Error('Review revised manuscript before building ' + key)
  const [h, ...rest] = full.split('\n')
  const title = h.slice(2).trim(),
    toc = []
  const lookup = []
  const content = formatted(rest.join('\n').trim(), { id, toc, lookup })
  const desc =
    id === 'vision'
      ? t(
          '人与智能主体、专业应用、物理载体和共享世界如何相遇。',
          'Where people, AI, independent apps, devices and shared worlds might meet.',
        )
      : t(
          '关于长期共存与独立创造的六项命题、四个结构要求与八项原则。',
          'Six theses, four structural requirements and eight principles for coexistence and independent creation.',
        )
  return {
    lookup,
    manuscript: full,
    ...reading(
      id,
      title,
      desc,
      content,
      toc,
      true,
      `<div class="reading-note">${t('导读', 'Reading guide')} · ${desc} ${id === 'vision' ? line('#chapter-6', t('从今天读起', 'Start with today')) : line('#principles', t('先看八项原则', 'Start with the eight principles'))}</div>`,
    ),
  }
}
export function legal(id) {
  const { title, tree } = policy(id)
  const toc = []
  function render(item) {
    if (typeof item === 'string') return esc(item)
    const [tag, attrs, children] = item
    if (tag === 'h2') {
      const name = children
        .flat(Infinity)
        .filter((v) => typeof v === 'string' && !['span', 'strong', 'em'].includes(v))
        .join('')
        .trim()
      attrs.id = attrs.id || 'section-' + (toc.length + 1)
      toc.push([attrs.id, name, 2])
    }
    if (attrs.href) attrs.href = rewrite(attrs.href)
    return `<${tag}${join(Object.entries(attrs), ([k, v]) => ` ${k}="${esc(v)}"`)}>${children.map(render).join('')}${tag === 'br' ? '' : '</' + tag + '>'}`
  }
  const content = tree.map(render).join('')
  return reading(id, title, title + ' · Nimi Network Limited', content, toc)
}
