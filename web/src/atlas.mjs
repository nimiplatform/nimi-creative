import { t, lang, url, all, worlds } from './data.mjs'
import { join, esc, img, thumb, I, line, link } from './view.mjs'

// Stable IDs are used by new links. Whalebone Post leads the featured reel.
export const firstWorlds = [
  'whalebone-post',
  'carp-lanterns',
  'cloudvein-oceans',
  'neon-kowloon-sector9',
  'pawprint-harbor-town',
]
function excerpt(w) {
  const text = w.intro || w.line || w.name
  if (text.length <= t(68, 172)) return text
  return text.match(/^.*?[。！？]|^.*?[.!?](?=\s)/u)?.[0] || text
}
export function worldReel() {
  const order = [
    ...firstWorlds.map((key) => all['worlds/' + key]).filter(Boolean),
    ...worlds.filter((w) => !firstWorlds.includes(w.id)),
  ]
  const data = order.map((w) => ({
    id: w.id,
    url: url(w.path),
    name: w.name,
    tag: w.tag,
    line: excerpt(w),
    image: w.art,
    card: thumb(w.art, 680),
    cast: w.people.map((c) => ({ name: c.name, url: url(c.path), image: thumb(c.art), voice: c.voice })),
  }))
  const first = data[0]
  return `<section class="world-reel" id="worlds" aria-roledescription="${t('画廊', 'Gallery')}" aria-label="${t('世界展卷', 'Story worlds')}">
 <div class="wrap reel-head"><div class="reel-title"><h1>${t('伙伴与世界', 'Characters & worlds')}</h1>
 <p class="reel-intro">${t('同一台电脑上的本地模型与可控记忆，既装日常干活的工具软件，也承载长期陪伴你的 AI 伙伴与故事世界。先在这里翻看设定、听听样音；安装 Nimi Home 后即可添加伙伴并开始对话。', 'The same local models and controllable memory on your computer power both everyday tools and AI companions with worlds of their own. Explore settings and voices here, then add companions inside Nimi Home.')}</p></div>
 <div class="atlas-nav">${line('#atlas', t('世界画册', 'World atlas'), 'down')}${line('characters', t('所有角色', 'All characters'))}${line('discover', t('专题与漫游', 'Stories & walks'))}${line('create', t('创作卡片', 'Create'))}</div></div>
 <div class="reel-strip" tabindex="0" role="group" aria-label="${t('左右拖动或按方向键浏览', 'Drag or use the arrow keys to browse')}">
 <button class="nearby before" data-dir="-1" aria-label="${t('上一个世界', 'Previous world')}"><img alt="" draggable="false"><span>${I('left')}</span></button>
 <article class="feature"><a href="${first.url}" draggable="false"><img src="${first.image}" alt="" fetchpriority="high" draggable="false"/>
 <div class="reel-cover" aria-live="polite" aria-atomic="true"><span>${esc(first.tag)}</span><h2>${esc(first.name)}</h2><p>${esc(first.line)}</p><b>${t('读这个世界', 'Read the story')} ${I('right')}</b></div></a></article>
 <button class="nearby after" data-dir="1" aria-label="${t('下一个世界', 'Next world')}"><img alt="" draggable="false"><span>${I('right')}</span></button></div>
 <div class="reel-foot">
 <div class="scrub"><label><output for="atlas-seek"></output> <span>${t('翻动画卷', 'Browse worlds')}</span></label><input type="range" id="atlas-seek" min="1" max="${order.length}" value="1" aria-label="${t('按位置选择世界', 'Choose world by position')}"></div>
 <div class="reel-cast" aria-label="${t('这个世界的人物', 'People in this world')}"></div>
 <div class="link-spot"><button class="line copy" data-copy="">${I('link')}${t('分享这一页', 'Share view')}</button></div>
 </div>
 <p class="sr" data-audio-status role="status"></p><audio preload="none"></audio>
 <script type="application/json" id="atlas-data">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
 </section>`
}
