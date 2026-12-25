import { characterWords } from './find.mjs'
import { worldReel, firstWorlds } from './atlas.mjs'
import { connections } from './activities.mjs'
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
  row,
  lead,
} from './view.mjs'
import { t, labels, worlds, people, all, topics, url } from './data.mjs'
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
 <section class="world-path"><div class="wrap"><img src="/demo/utopia/polar-station.webp" alt="" loading="lazy"><div><small>${t('概念预览 · 伙伴日常画卷', 'Concept preview · Companion daily life')}</small><h2>${t('极光升起，禾罐去了哪里？', 'Where does Heguan go when the aurora appears?')}</h2></div>${pill('home?habitat=polar-station&sky=changed#everyday', t('去看一看', 'Visit the island'))}</div></section>
 <section class="wrap block browse" id="atlas" data-browser>${section(t('世界画册', 'World atlas'))}
 <p class="deck">${t('浏览 Nimi 公开展示的故事世界与人物设定，读故事、听样音；安装 Nimi Home 后即可添加喜欢的伙伴。能由多人共同改写历史的世界仍在愿景之中。', 'Explore public story worlds and character profiles from Nimi—read settings and hear voice samples, then add companions in Nimi Home. Worlds with shared, persistent histories remain a vision.')}</p>
 ${filters(control('topic', { ...topics, portraits: t('人物志世界', 'Character worlds') }, t('所有主题', 'All themes')), line('vision#chapter-3', t('未来的世界', 'Shared worlds')), t('找世界、人物或故事', 'Search places, characters or stories'))}
 <div class="grid atlas-grid">${join([...picks, ...worlds.filter((w) => !picks.includes(w))], worldCard)}</div>
 <div class="catalog-more" data-catalog-more hidden><button type="button" class="pill outline" data-show-all-worlds>${t('展开全部 ' + worlds.length + ' 个世界', 'Show all ' + worlds.length + ' worlds')}</button></div></section>${more()}`,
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
 <div class="people-grid">${join([...first.map((id) => all['characters/' + id]), ...people.filter((c) => !first.includes(c.id))], characterCard)}</div>
 <div class="catalog-more" data-catalog-more hidden><button type="button" class="pill outline" data-show-all-people>${t('展开全部 ' + people.length + ' 位角色', 'Show all ' + people.length + ' characters')}</button></div></section>${more()}`,
  }
}
const credit = () =>
  t('取材于 Nimi 公开角色与世界展示', 'From the public Nimi characters & worlds showcase')
function playback(c) {
  if (!c.voice) return ''
  return `<div class="listen"><button class="voice" data-voice-control aria-label="${esc(t('播放声音', 'Play voice') + ' · ' + c.name)}" aria-pressed="false">${I('play')}${I('pause')}<span class="voice-bars" aria-hidden="true"><i></i><i></i><i></i></span></button>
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
 <div class="bio-copy">${back('characters')}${link(w.path, w.name, 'locality', 'right')}<h1>${esc(title)}</h1>${c.tag ? `<strong>${esc(c.tag)}</strong>` : ''}
 <p>${esc(c.story)}</p>${playback(c)}
 <div class="actions">${line('home#companion', t('如何添加伙伴', 'How to add a companion'))}${copy()}</div>
 <small>${source} · ${t('公开角色设定。想与伙伴交谈，请在 Nimi Home 中查看并添加。', 'Public profile. Check Nimi Home to add and chat with a companion.')}</small></div></section>
 ${c.greeting ? `<section class="wrap greeting"><span class="eyebrow">${t('角色开场白', 'Opening line')}</span><blockquote>${esc(c.greeting)}</blockquote></section>` : ''}
 <section class="wash"><div class="wrap block split context">${img(w.art, w.name)}<div><span class="eyebrow">${source}</span><h2>${esc(w.name)}</h2>
 <p>${esc(w.intro)}</p><div class="actions">${line(w.path, t('读世界设定', 'Explore this setting'))}${other ? line(other.path, t('认识', 'Meet ') + other.name) : ''}</div></div></div></section>
 ${connections(c)}<div class="wrap rows block">${['heguan', 'liu-wenxing'].includes(c.id) ? row('home#everyday', t('在海岛看望', 'Visit the island with ') + c.name, t('改变天气，试试问候与独处。', 'Change the weather and try greetings or time apart.'), t('示例', 'Preview')) : ''}${row('create?tab=character&from=' + c.path + '#draft', t('写一位新人物的开场白', 'Write a new character’s greeting'), t('从一个细节获得灵感，写下自己的角色，做成可带走的卡片。', 'Take a detail as inspiration. Write a character of your own and keep a card.'), t('动笔', 'Write'))}
 ${row(c.id === 'heguan' ? '#heguan-demo' : 'home#desktop', t('在 Nimi Home 认识更多伙伴', 'Meet companions in Nimi Home'), t('在 Nimi Home 界面演示里看看角色与对话界面长什么样。', 'Explore how characters and companion chats look in the Nimi Home UI tour.'), t('界面演示', 'UI tour'))}
 ${c.id === 'wen-xi' ? '' : row('apps/realm-persona-studio', t('写一个自己的角色', 'Write a character of your own'), t('在角色工坊修改口吻、问候语和角色草稿。', 'Develop a voice, greeting and character draft in Persona Studio.'), t('创作', 'Create'))}</div>
 ${c.id === 'heguan' ? chatDemo(c) : ''}`,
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
 <small>${t('节选自 Nimi 公开展示的世界设定。', 'From the published world description in Nimi.')}</small></div></section>
 <section class="wrap duo">${join(w.people, (c) => `<article><a href="${url(c.path)}" class="portrait-link">${img(c.art, c.name)}<div><h2>${esc(c.name)}${I('right')}</h2><p>${esc(c.tag || c.story)}</p></div></a>${playback(c)}</article>`)}</section>
 <div class="wrap rows block">${row('create?tab=world&from=' + w.path + '#draft', t('如果这里还有一条规矩…', 'Imagine another rule…'), t('记下自己的世界设想，带走一张卡片。', 'Write a premise of your own and save an illustrated card.'), t('动笔', 'Write'))}
 ${w.people.length ? row('characters?world=' + w.id, t('查看人物志', 'Browse the cast'), w.people.map((c) => c.name).join(' · '), t('人物', 'Cast')) : ''}
 ${row('apps/realm-world-studio', 'Realm World Studio', w.id === 'whalebone-post' ? t('这个世界也出现在创作工具的公开示例中。', 'This setting also appears in the studio’s public examples.') : t('为自己的世界写一条规则。', 'Write a rule for your own world.'), t('创作', 'Create'))}</div>${more()}`,
  }
}
export function chatDemo(c) {
  const title = t('换个窗口，接着聊。', 'Pick up where you left off.')
  const portrait = c?.art || all['characters/heguan'].art
  return `<section id="heguan-demo" class="mint"><div class="wrap split block demo-section"><div class="islands heguan-portrait">
 <div class="scene">${img(portrait, t('禾罐青瓷陶偶肖像', 'Heguan celadon potter portrait'))}</div>
 <div class="seg">${join([t('海岛', 'Island'), t('山林', 'Forest'), t('雪原', 'Snow')], (s, i) => `<button data-place="${i}" aria-pressed="${i === 0}">${s}</button>`)}</div></div>
 <div><span class="eyebrow">${t('Nimi 角色对话示例 · 本页模拟', 'Nimi character chat sample · Simulation')}</span><h2>${title}</h2><p>${t('禾罐想给一幅砖画添点东西。选一个细节，再到 Home 问问他。', 'Heguan is working on a painted tile. Choose a detail and ask about it later in Home.')}</p>
 <div class="chat-box" aria-live="polite"></div><small>${t('对白预先写好，不连接账号或模型。', 'Scripted conversation. No account or model connection.')}</small></div></div></section>`
}
