import { characterWords } from './find.mjs'
import { worldReel, firstWorlds } from './atlas.mjs'
import { connections } from './activities.mjs'
import { launch, hints } from './experiences.mjs'
import {
  I,
  thumb,
  img,
  pill,
  line,
  link,
  esc,
  copy,
  join,
  back,
  section,
  control,
  filters,
  callout,
  tiles,
  tile,
  art,
  row,
  details,
  gallery,
  banner,
  lead,
} from './view.mjs'
import { t, labels, worlds, people, all, topics, url, homeRepo, examples, lang, docs } from './data.mjs'
const worldCard = (
  w,
) => `<a class="atlas-card" href="${url(w.path)}" data-item data-topic="${w.tags.join(' ')}" data-text="${esc([w.name, w.alias, w.tag, w.line, w.story, ...w.people.map((p) => p.name + ' ' + p.alias + ' ' + characterWords(p))].join(' '))}"><div class="vista">${img(thumb(w.art, 680))}<div class="tiny-cast">${w.extra ? '' : join(w.people, (c) => img(thumb(c.art), c.name))}</div></div>
 <small>${esc(w.tag)}</small><h3>${esc(w.name)}</h3><p>${esc(w.line)}</p></a>`
const characterCard = (c) =>
  `<a class="portrait-card" href="${url(c.path)}" data-item data-world="${c.worldId}" data-voice="${c.voice ? 'sample' : 'text'}" data-text="${esc([c.name, c.alias, c.tag, c.worldName, c.story, characterWords(c), all['worlds/' + c.worldId].alias].join(' '))}"><div class="portray">${img(thumb(c.art, 400))}${c.voice ? I('volume') : ''}</div><h3>${esc(c.name)}</h3><p>${esc(c.worldName)}</p></a>`
const more = () =>
  callout(
    t('你笔下的人，住在哪里？', 'Where does your character live?'),
    t(
      '写一句开场白，或给一个地方定下第一条规矩。',
      'Try a first line of dialogue or write a place’s first rule.',
    ),
    pill('create', t('亲手写一段', 'Start writing')),
    'mint',
  )
export function atlas() {
  const title = t('伙伴与世界', 'Characters & worlds'),
    desc = t('从一段故事出发，遇见故事里的人。', 'Meet a character through the place they call home.')
  const picks = firstWorlds.map((id) => all['worlds/' + id]).filter(Boolean)
  return {
    path: 'worlds',
    title,
    desc,
    cover: picks[0].art,
    cls: 'atlas',
    body: `${worldReel()}
 <section class="world-path"><div class="wrap"><img src="/demo/utopia/polar-station.webp" alt="" loading="lazy"><div><small>${t('NimiUtopia · 日常画卷', 'NimiUtopia · Daily life')}</small><h2>${t('极光升起，禾罐去了哪里？', 'Where does Heguan go when the aurora appears?')}</h2></div>${pill('home?habitat=polar-station&sky=changed#everyday', t('去看一看', 'Visit the island'))}</div></section>
 <section class="wrap block browse" id="atlas" data-browser>${section(t('世界画册', 'World atlas'))}
 <p class="deck">${t('从 Home 和织羽的世界设定出发，读故事、听声音，也可以用示例体验初次相遇。能由多人共同改写历史的世界仍是愿景。', 'Explore settings from Home and Zhiyu. Read, hear voices and try a scripted first meeting. Worlds with shared, persistent histories remain a vision.')}</p>
 ${filters(control('topic', { ...topics, portraits: t('织羽人物志', 'Zhiyu portraits') }, t('所有主题', 'All themes')), line('vision#chapter-3', t('未来的世界', 'Shared worlds')), t('找世界、人物或故事', 'Search places, characters or stories'))}
 <div class="grid atlas-grid">${join([...picks, ...worlds.filter((w) => !picks.includes(w))], worldCard)}</div></section>${more()}`,
  }
}
export function characters() {
  const title = t('认识一位角色', 'Meet a character'),
    desc = t(
      '这里有画砖的陶偶、数海鸥的旅客，还有一个会为同伴组织零件互助的旧机体。带声波标记的人物可以试听。',
      'A glazed potter, a traveler counting gulls, a retired repair body organizing a parts exchange. Look for a waveform to hear a voice sample.',
    )
  const first = ['wen-xi', 'heguan', 'ye-xiaoman', 'nora', 'leng-qi', 'yip-sau-wan']
  return {
    path: 'characters',
    title,
    desc,
    cover: all['characters/wen-xi'].art,
    body: `<div class="banner rose cast-lead"><div class="wrap split">${lead(back('worlds'), title, desc, line('home#companion', t('角色和伙伴有什么区别？', 'Character or companion?')))}
 <div class="fan">${join(first.slice(0, 3), (id) => `<a href="${url('characters/' + id)}">${img(all['characters/' + id].art, all['characters/' + id].name, '', true)}</a>`)}</div></div></div>
 <section class="wrap block browse" data-browser>${filters(control('world', Object.fromEntries(worlds.map((w) => [w.id, w.name])), t('全部世界', 'All worlds')) + control('voice', { sample: t('可试听', 'With voice'), text: t('图文', 'Text & art') }, t('所有形式', 'All formats')), line('worlds'), t('姓名、来历或关键词', 'Name, setting or keyword'))}
 <div class="people-grid">${join([...first.map((id) => all['characters/' + id]), ...people.filter((c) => !first.includes(c.id))], characterCard)}</div></section>${more()}`,
  }
}
const credit = (w) =>
  w.extra
    ? t('取材于织羽公开演示', 'From the public Zhiyu demo')
    : t('取材于 Nimi Home 公开演示', 'From the public Nimi Home demo')
function playback(c) {
  if (!c.voice) return ''
  return `<div class="listen"><button class="voice" data-voice-control aria-label="${esc(t('播放声音', 'Play voice') + ' · ' + c.name)}" aria-pressed="false">${I('play')}${I('pause')}</button>
 <div><span>${t('角色样音', 'Voice sample')}</span><input type="range" min="0" max="100" value="0" aria-label="${t('播放进度', 'Seek')}"></div>
 <time>0:00</time><audio preload="metadata" src="${c.voice}"></audio></div>`
}
export function character(c) {
  const w = all['worlds/' + c.worldId],
    other = w.people.find((i) => i !== c)
  const title = c.name,
    source = credit(w)
  return {
    path: c.path,
    title: title + ' · ' + w.name,
    desc: c.story,
    cover: c.art,
    cls: 'biography',
    body: `<section class="wrap bio">
 <div class="portrait ${w.extra ? 'square' : ''}">${img(c.art, c.name, '', true)}</div>
 <div class="bio-copy">${back('characters')}${link(w.path, w.name, 'locality', 'out')}<h1>${esc(title)}</h1>${c.tag ? `<strong>${esc(c.tag)}</strong>` : ''}
 <p>${esc(c.story)}</p>${playback(c)}
 <div class="actions">${c.demo ? launch('meet:' + c.id, t('在织羽样例写回信', 'Write a reply in Zhiyu')) : ''}${line('home#companion', t('如何添加伙伴', 'How to add a companion'))}${copy()}</div>
 <small>${source} · ${c.demo ? t('回信只在本次样例可见，可以下载。想和伙伴交谈，请到 Home 查看能否添加。', 'You can save your reply before closing the sample. Check Home for actual availability.') : t('此处仅展示公开设定。', 'Public profile only.')}</small></div></section>
 ${c.greeting && c.demo ? `<section class="wrap greeting"><span class="eyebrow">${t('角色开场白 · 织羽示例', 'Opening line · Zhiyu example')}</span><blockquote>${esc(c.greeting)}</blockquote>${launch('meet:' + c.id, t('试着接一句', 'Try a reply'), 'line')}</section>` : ''}
 <section class="wash"><div class="wrap block split context">${img(w.art, w.name)}<div><span class="eyebrow">${source}</span><h2>${esc(w.name)}</h2>
 <p>${esc(w.intro)}</p><div class="actions">${line(w.path, t('读世界设定', 'Explore this setting'))}${other ? line(other.path, t('认识', 'Meet ') + other.name) : ''}</div></div></div></section>
 ${connections(c)}<div class="wrap rows block">${['heguan', 'liu-wenxing'].includes(c.id) ? row('home#everyday', t('在海岛看望', 'Visit the island with ') + c.name, t('改变天气，试试问候与独处。', 'Change the weather and try greetings or time apart.'), t('示例', 'Preview')) : ''}${row('create?tab=character&from=' + c.path + '#draft', t('写一位新人物的开场白', 'Write a new character’s greeting'), t('从一个细节获得灵感，写下自己的角色，做成可带走的卡片。', 'Take a detail as inspiration. Write a character of your own and keep a card.'), t('动笔', 'Write'))}
 ${row(c.id === 'heguan' ? '#heguan-demo' : 'examples/zhiyu', t('从初次见面到下一次对话', 'From hello to next time'), t('看织羽如何呈现角色和对话。', 'See how characters and conversations appear in Zhiyu.'), t('体验', 'Explore'))}
 ${row('apps/realm-persona-studio', t('写一个自己的角色', 'Write a character of your own'), t('在角色工坊修改口吻、问候语和角色草稿。', 'Develop a voice, greeting and character draft in Persona Studio.'), t('创作', 'Create'))}</div>
 ${c.id === 'heguan' ? chatDemo() : ''}`,
  }
}
export function world(w) {
  const desc = w.intro || w.people[0]?.story || w.name
  const short =
    w.line.length > t(76, 218) ? w.line.match(/^.*?[。！？]|^.*?[.!?](?=\s)/u)?.[0] || w.line : w.line
  const rest = w.line.slice(short.length).trim()
  const links = join(w.people, (c) => `<a href="${url(c.path)}">${img(thumb(c.art))}${esc(c.name)}</a>`)

  return {
    path: w.path,
    title: w.name,
    desc,
    cover: w.art,
    cls: 'setting',
    body: `<section class="world-title"><div class="wrap">${back('worlds?world=' + w.id + '#worlds', labels.worlds)}<div class="world-label"><span>${esc(w.tag)}</span>${copy()}</div><h1>${esc(w.name)}</h1><p>${esc(short)}</p>
 <div class="world-door">${links}${line('#setting', t('读设定', 'Read the story'), 'down')}</div></div>
 <div class="panorama">${img(w.art, w.name, '', true)}</div></section>
 <section class="wrap block story" id="setting"><div><span class="eyebrow">${credit(w)}</span><h2>${t('关于这个世界', 'The setting')}</h2></div><div>${rest ? `<p>${esc(rest)}</p>` : ''}<p>${w.story.split(/\n+/).map(esc).join('</p><p>')}</p>
 <small>${w.extra ? t('织羽演示中的世界设定。', 'A setting from the Zhiyu demo.') : t('节选自 Nimi Home 公开的世界设定。', 'From the published world description in Nimi Home.')}</small></div></section>
 <section class="wrap duo">${join(w.people, (c) => `<article><a href="${url(c.path)}" class="portrait-link">${img(c.art, c.name)}<div><h2>${esc(c.name)}${I('out')}</h2><p>${esc(c.tag || c.story)}</p></div></a>${playback(c)}</article>`)}</section>
 <div class="wrap rows block">${row('create?tab=world&from=' + w.path + '#draft', t('如果这里还有一条规矩…', 'Imagine another rule…'), t('记下自己的世界设想，带走一张卡片。', 'Write a premise of your own and save an illustrated card.'), t('动笔', 'Write'))}
 ${w.people.length ? row('characters?world=' + w.id, t('查看人物志', 'Browse the cast'), w.people.map((c) => c.name).join(' · '), t('人物', 'Cast')) : ''}
 ${w.id === 'carp-lanterns' ? row('examples/zhiyu', t('她的夜市', 'Her night market'), t('在织羽中与叶小满初次见面。', 'A first encounter with Ye Xiaoman in Zhiyu.'), t('示例', 'Demo')) : ''}
 ${row('apps/realm-world-studio', 'Realm World Studio', w.id === 'whalebone-post' ? t('这个世界也出现在创作工具的公开示例中。', 'This setting also appears in the studio’s public examples.') : t('为自己的世界写一条规则。', 'Write a rule for your own world.'), t('创作', 'Create'))}</div>${more()}`,
  }
}
export function chatDemo() {
  const title = t('换个窗口，接着聊。', 'Pick up where you left off.')
  return `<section id="heguan-demo" class="mint"><div class="wrap split block demo-section"><div class="islands">
 <div class="scene">${[1, 2, 3].map((i) => `<img src="/art/island-${i}.webp" alt="${t('禾罐风景摆件', 'Heguan miniature')}" loading="lazy" ${i === 1 ? '' : 'hidden'}>`).join('')}</div>
 <div class="seg">${join([t('海岛', 'Island'), t('山林', 'Forest'), t('雪原', 'Snow')], (s, i) => `<button data-place="${i}" aria-pressed="${i === 0}">${s}</button>`)}</div></div>
 <div><span class="eyebrow">${t('织羽与 Nimi Home · 本页模拟', 'Zhiyu and Nimi Home · Simulation')}</span><h2>${title}</h2><p>${t('禾罐想给一幅砖画添点东西。选一个细节，再到 Home 问问他。', 'Heguan is working on a painted tile. Choose a detail and ask about it later in Home.')}</p>
 <div class="chat-box" aria-live="polite"></div><small>${t('对白预先写好，不连接账号或模型。', 'Scripted conversation. No account or model connection.')}</small></div></div></section>`
}
const info = () => ({
  utopia: t(
    '到海岛看看伙伴的日常。主动问候默认关闭，在同一账号下可以选择让伙伴偶遇或安静独处。',
    'Visit a companion’s island. Greetings are off by default. Companions on one account can meet or spend time alone.',
  ),
  harness: t(
    '把工作组织为一次会话，先查看伙伴建议的修改，再决定哪些写进文件。',
    'Organize a task as a session. Review proposed changes before deciding which edits belong in the file.',
  ),
  avatar: t(
    '在早期界面示例里，为伙伴选择桌面形象。0.4.0 不预装 Avatar，聊天不需要启用桌面形象。',
    'Explore a companion’s appearance in this earlier interface. Home 0.4.0 no longer bundles Avatar. Chat works without a desktop avatar.',
  ),
  lab: t(
    '选一项能力，观察输入和输出。真实执行条件取决于你的模型与硬件。',
    'Look at the inputs and outputs for a capability. Actual execution depends on your model and hardware.',
  ),
  'langcore-live2d-studio': t(
    '独立项目的舞台演示。为静态角色选择布景、缩放与朝向，实际制作范围见项目仓库。',
    'An independent studio’s stage preview. Experiment with framing, backgrounds and orientation. Check the project for production features.',
  ),
})
export function showroom() {
  const title = t('示例集', 'Showcase'),
    desc = t(
      '这些画面来自官网交互演示。它们展示一种用法，包含早期界面、工程实践和独立项目。这里不提供单独安装包，当前发行情况请查应用目录。',
      'Scenes from public demonstrations, including earlier interfaces, engineering examples and independent projects. For current releases and installation options, check the catalog.',
    )
  return {
    path: 'examples',
    title,
    desc,
    body:
      banner(
        'sky compact',
        'island-1',
        t('应用与体验', 'Apps & experiences'),
        title,
        desc,
        line('apps'),
      ) + `<div class="wrap block">${tiles(examples.filter((x) => !all['apps/' + x.id]))}</div>`,
  }
}
export function example(x) {
  const released = all['apps/' + x.id]
  const references = {
    zhiyu: docs + 'desktop/conversations',
    avatar: docs + 'avatar/',
    harness: homeRepo + '/tree/main/apps/harness',
    readest:
      'https://github.com/nimiplatform/readest/blob/nimi/apps/readest-app/src/services/nimi/library-provider.ts',
    pdfmathtranslate:
      'https://github.com/nimiplatform/PDFMathTranslate/blob/nimi/src-electron/document-provider.ts',
    'langcore-live2d-studio': 'https://github.com/nimiplatform/langcore-live2d-studio',
  }
  const task = {
    zhiyu: 'characters/ye-xiaoman',
    utopia: 'characters/heguan',
    avatar: 'characters/heguan',
    lab: 'capabilities',
    harness: 'developers#proof',
    readest: 'developers#proof',
    pdfmathtranslate: 'developers#proof',
  }[x.id]
  return {
    path: x.path,
    title: x.name + ' · ' + labels.examples,
    desc: x.line,
    cover: x.art,
    body: `<div class="wrap block exhibit">${back('examples')}<div class="split-story"><div>${lead(x.kind, esc(x.name), esc(x.id === 'zhiyu' ? t('这里保留了早期织羽与 Home 之间切换对话的交互。0.4.0 已能直接在 Home 与伙伴交谈，织羽现为独立项目。', 'Explore an earlier conversation across Zhiyu and Home. In 0.4.0 you can talk directly in Home. Zhiyu is now a separate project.') : x.story || info()[x.id]), launch(released?.path || x.path, t('开始试玩', 'Try this example')) + copy())}<div class="note">${esc(hints()[x.id]) + '<br>' + (released ? line(released.path, t('查看正式发行和使用条件', 'See the release and access requirements')) : t('这是本站的操作样例。发行目录暂未列出独立安装包。', 'This is a guided sample. The catalog lists no separate installer.'))}</div>
 ${task ? line(task, task.startsWith('characters') ? t('认识', 'Meet ') + all[task].name : task === 'capabilities' ? labels.capabilities : t('查看工程实践', 'Engineering examples')) : ''}
 ${references[x.id] ? line(references[x.id], ['avatar', 'zhiyu'].includes(x.id) ? t('当前使用说明', 'Current guide') : t('源项目', 'Source project'), 'out') : ''}</div>${gallery(x.shots, x.name, true)}</div></div>
 ${x.id === 'utopia' ? `<div class="wrap rows">${row('home#everyday', t('岛上的一天', 'A day on the island'), t('改变天气、作息和问候约定，看看岛上的变化。', 'Change the weather, quiet hours and greeting preferences.'))}</div>` : ''}
 ${connections(x)} ${x.id === 'zhiyu' || x.id === 'utopia' ? chatDemo() : ''}
 ${callout(t('寻找能用的工具？', 'Looking for a tool?'), t('从已发布的应用里按设备、用途和能力选择。', 'Browse released apps by platform, task and capability.'), pill('apps'), 'butter')}`,
  }
}
