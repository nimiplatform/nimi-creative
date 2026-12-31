import { t, labels, url, apps, curatedApps, docs, caps } from './data.mjs'
import { launch } from './experiences.mjs'
import { chooseModels, routesPanel } from './access.mjs'
import { capabilityGuide } from './capability-guide.mjs'
import { back, control, esc, I, img, join, line, thumb } from './view.mjs'

function compare() {
  const groups = [
    [
      t('查船票退改规则', 'Check a refund policy'),
      [
        ['text.embed', t('按意思找到相关资料', 'Find related passages by meaning')],
        ['text.decide', t('判断每段有没有写明退款期限', 'Check each passage for a deadline')],
        ['text.rerank', t('把最能回答问题的段落排在前面', 'Sort the passages by relevance')],
      ],
    ],
    [
      t('读一份扫描报告', 'Read a scanned report'),
      [
        ['document.layout', t('框出页面上的表格', 'Locate the tables on a page')],
        ['document.ocr', t('把印刷内容转成文字', 'Extract the printed text')],
        ['text.generate', t('根据内容写摘要', 'Summarize the findings')],
      ],
    ],
    [
      t('制作访谈节目', 'Produce an interview'),
      [
        ['audio.transcribe', t('把访谈录音转成文字', 'Transcribe the interview')],
        ['voice.create', t('设计一个旁白音色', 'Design a narrator’s voice')],
        ['audio.synthesize', t('用选好的声线读开场白', 'Read the introduction aloud')],
      ],
    ],
  ]
  return `<details class="cap-compare"><summary>${t('相近能力怎么选', 'Compare capabilities')}${I('plus')}</summary>
    <div class="cap-guides">${join(
      groups,
      ([title, rows]) => `<section><h3>${title}</h3>
      ${join(rows, ([key, goal]) => `<a href="${url('capabilities#' + key)}"><span>${goal}</span><b>${caps[key].name}${I('right')}</b></a>`)}
    </section>`,
    )}</div></details>`
}

function entry({ id, guide, related }) {
  const { name, examples } = caps[id]
  const demo = t(guide.demo + '演示', 'Demo · ' + guide.demo)
  const sample = related.find((a) => a.slug === guide.app && !a.sensitiveAdult)
  const count = related.length
  if (guide.app && (!sample || !guide.use))
    throw Error('Review the featured app for ' + id + ' · ' + guide.app)
  const family = [id.split('.')[0], guide.also].filter(Boolean).join(' ')
  const viewApps = t(
    `查看 ${count} 款关联应用`,
    count === 1 ? 'View 1 linked app' : `View ${count} linked apps`,
  )
  const appNames = related.map((a) => [a.name, a.alias, url(a.path), a.sensitiveAdult])
  return `<article id="${id}" data-item data-family="${family}" data-available="${count ? 'yes' : 'no'}" aria-labelledby="title-${id}"
      data-terms="${esc(guide.terms)}" data-examples="${esc(JSON.stringify(examples))}" data-apps="${esc(JSON.stringify(appNames))}"
      ${guide.unconfirmed ? `data-unconfirmed="${esc(guide.unconfirmed.terms)}" data-notice="${esc(guide.unconfirmed.note)}"` : ''}>
    <div class="cap-id">
      <h2 id="title-${id}"><a href="#${id}">${esc(name)}</a></h2>
      ${launch(id, demo, 'quick', demo + ' · ' + name)}
    </div>
    <div class="cap-purpose">
      <p>${esc(guide.outcome)}</p>
      ${count ? chooseModels(id, guide.local) : ''}
      <p class="cap-match" hidden></p>
    </div>
    <div class="cap-uses">
      ${sample ? `<a class="cap-app" href="${url(sample.path)}">${img(thumb(sample.icon))}<strong>${esc(sample.name)}</strong>${I('out')}</a><p>${esc(guide.use)}</p>` : ''}
      ${!sample && count ? `<p>${t('有关联应用，尚未确认哪款支持此任务。', 'Linked apps exist, but none confirms this task yet.')}</p>` : ''}
      ${
        count
          ? `<a class="line" data-cap-apps href="${url('apps?cap=' + id + '#browse')}" aria-label="${viewApps} · ${esc(name)}">${viewApps}${I('right')}</a>`
          : `<strong data-no-app>${t('本站暂无应用声明支持这项能力', 'No app in this catalog declares this capability')}</strong>${chooseModels(id, guide.local)}`
      }
    </div>
  </article>`
}

export function capabilities() {
  const guide = capabilityGuide()
  const family = {
    text: t('文本', 'Text'),
    document: t('文档', 'Documents'),
    image: t('图像', 'Images'),
    vision: t('视觉', 'Vision'),
    video: t('视频', 'Video'),
    audio: t('音频', 'Audio'),
    voice: t('声音', 'Voice'),
    realtime: t('实时', 'Real time'),
    music: t('音乐', 'Music'),
    world: t('世界', 'Worlds'),
  }
  const rows = Object.keys(caps).map((id) => ({
    id,
    guide: guide[id],
    related: curatedApps(apps.filter((a) => a.capabilities.includes(id))),
  }))
  const linked = rows.filter((row) => row.related.length)
  const others = rows.filter((row) => !row.related.length)
  const available = {
    yes: t('有关联应用', 'With apps'),
    no: t('无关联应用', 'No apps'),
  }
  const title = labels.capabilities
  const desc = t(
    '演示使用预设素材。关联应用按能力声明列出，具体操作取决于应用版本、模型和授权。',
    'Demos use preset material. Apps are linked by declared capability. Check the app version, model and permissions for each task.',
  )
  return {
    path: 'capabilities',
    title,
    desc,
    body: `<section class="wrap cap-head">
      <div class="cap-nav">${back('platform')}<div>${line('platform#lab', t('探索演示', 'Explore demos'))}${line('platform#architecture', t('工作原理', 'How it works'))}${line(docs + 'reference/capabilities', t('技术参考', 'Reference'), 'out')}</div></div>
      <h1>${title}</h1><p>${desc}</p>
    </section>
    <section class="wrap block browse cap-list" data-browser id="list">
      <form class="filters" role="search">
        <label class="query">${I('search')}<input type="search" name="q" autocomplete="off" aria-label="${t('搜任务、能力、应用、模型或服务商', 'Search tasks, capabilities, apps, models or providers')}" placeholder="${t('搜任务、应用、模型或服务商', 'Find tasks, apps or models')}"></label>
        ${control('family', family, t('全部类别', 'Category'))}
        ${control('available', available, t('关联应用', 'App links'))}
        <button type="reset" class="reset" aria-label="${t('重置', 'Reset')}" title="${t('重置', 'Reset')}">${I('refresh')}</button>
      </form>
      <div class="cap-meta"><span aria-live="polite" data-total>${t('共 ' + rows.length + ' 项', rows.length + ' results')}</span>${compare()}</div>
      <div class="empty" hidden>
        <h3>${t('没找到符合条件的能力', 'No matching capabilities')}</h3>
        <p data-suggest>${t('试试「扫描件」「录音转文字」或应用名称。', 'Try “scan”, “speech to text” or an app name.')}</p>
        <button class="line" data-widen hidden>${t('保留关键词，清除筛选', 'Keep search and clear filters')}</button>
        <button data-reset class="line">${t('清除全部条件', 'Clear all filters')}${I('refresh')}</button>
      </div>
      <div class="capabilities">${join(linked, entry)}</div>
      ${
        others.length
          ? `<details class="reserved-caps" id="reserved-capabilities"><summary>${t('暂无关联应用', 'No linked apps yet')}<span data-reserved-count>${others.length}</span>${I('plus')}</summary>
        <div class="capabilities">${join(others, entry)}</div></details>`
          : ''
      }
    </section>${routesPanel()}`,
  }
}
