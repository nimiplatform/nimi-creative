import { modelChoice } from './choice.mjs'
import { permissions, chooseModels, optionsLabel, routesPanel } from './access.mjs'
import { readingRoom, relay, codeShelf } from './exhibits.mjs'
import { coding } from './coding.mjs'
import { lab, launch, playable } from './experiences.mjs'
import {
  t,
  lang,
  labels,
  homeRepo,
  discord,
  url,
  apps,
  curatedApps,
  featuredAppsForCapability,
  all,
  docs,
  caps,
  read,
} from './data.mjs'
import {
  I,
  art,
  img,
  esc,
  link,
  pill,
  line,
  copy,
  join,
  back,
  section,
  banner,
  lead,
  details,
  row,
  tiles,
  panel,
  control,
  filters,
  callout,
} from './view.mjs'

export function create() {
  const title = t('你来写第一句。', 'Write the first line.'),
    desc = t(
      '给一座城定下规矩，给一个人一句难忘的开场白，或者，把你熟悉的工作做成一款小工具。',
      'Imagine a rule for a city, a first line for a character, or a little tool for a job you know well.',
    )
  const prompts = [
    [
      'character',
      t('一个角色', 'A character'),
      t('人物叫什么？', 'What’s their name?'),
      t('有什么只有这个人会注意到？', 'What would only they notice?'),
      t('第一次见面，会说什么？', 'What would they say when you first meet?'),
      'apps/realm-persona-studio',
    ],
    [
      'world',
      t('一个世界', 'A world'),
      t('地名', 'Name this place'),
      t('这里有一条什么样的规矩？', 'What rule does everyone live by?'),
      t('谁第一个打破了它？', 'Who broke it first?'),
      'apps/realm-world-studio',
    ],
    [
      'story',
      t('一个故事', 'A story'),
      t('篇名', 'Story title'),
      t('刚刚发生了什么？', 'What just happened?'),
      t('如果走另一条路呢？', 'What if you went the other way?'),
      'apps/storybook',
    ],
    [
      'tool',
      t('一件工具', 'A tool'),
      t('暂时叫它什么？', 'Working title'),
      t('谁在什么时刻会用它？', 'Who needs this, and when?'),
      t('只做一件事，它会交付什么？', 'What single thing would it deliver?'),
      'developers',
    ],
  ]
  return {
    path: 'create',
    title: labels.create,
    desc,
    cover: '/art/cup.webp',
    body:
      banner(
        'rose',
        'cup',
        back('worlds'),
        title,
        desc,
        pill('#draft', t('写一张草稿', 'Try a draft'), 'down') +
          line('developers', t('我想做应用', 'Build an app')),
      ) +
      `<section class="wrap workshop block" id="draft">
     <div class="desk-title"><div><h2>${t('做一张创作卡片', 'Make an idea card')}</h2>
     <p>${t('每种草稿各有一页。本标签页暂存，切换语言或刷新可以接着写。关页前请下载留存。', 'Each format has its own draft. Return or switch languages in this tab to keep writing. Download a copy before you close it.')}</p></div>
     <button type="button" class="line" data-open-draft>${I('book')}${t('打开本站草稿', 'Open a saved draft')}</button>
     <input type="file" hidden accept=".md,text/markdown" data-import></div>
     <div data-inspiration></div>
     <div class="draft"><div class="tabs" role="group" aria-label="${t('创作形式', 'Draft type')}">${join(prompts, ([key, label], i) => `<button data-tab="${key}" aria-pressed="${!i}">${label}</button>`)}</div>
     <div class="writing-desk"><div class="sheets">
     ${join(
       prompts,
       ([key, type, name, a, b, target], i) => `<div data-pane="${key}" ${i ? 'hidden' : ''}>
     <form class="paper" autocomplete="off"><label>${name}<input maxlength="100" placeholder="${t('未命名', 'Untitled')}"></label><label>${a}<textarea maxlength="1800" rows="3"></textarea></label><label>${b}<textarea maxlength="1800" rows="3"></textarea></label>
     <div class="toolrow"><button type="submit" class="pill">${t('下载草稿', 'Save draft')} ${I('download')}</button><button class="line" type="button" data-print-text>${t('复制文字', 'Copy text')} ${I('copy')}</button><button type="button" class="line" data-erase>${t('清空', 'Clear')}</button></div></form>
     <div class="next-tool">${t('后续工具', 'Next tool')}　${line(target, all[target]?.name || labels[target])}</div>
     <small>${t('文字不会自动交给其他应用。可以复制到自己的工作区，或在这里重新打开 .md 草稿。', 'Other apps receive nothing automatically. Copy your text into your workspace, or reopen the .md draft here.')}</small>
     </div>`,
     )}
 <p class="save-state" role="status"></p><button class="line" data-undo hidden>${t('撤销上次替换', 'Undo last replacement')}</button>
     </div><div class="preview-paper"><canvas width="960" height="1270" aria-label="${t('创作卡片预览', 'Idea card preview')}"></canvas>
     <div class="toolrow"><div class="palette" role="group" aria-label="${t('纸张配色', 'Card colors')}">${join([t('晨光', 'Morning'), t('桃子', 'Peach'), t('湖水', 'Lake'), t('午夜', 'Night')], (c, i) => `<button title="${c}" aria-label="${c}" aria-pressed="${!i}" type="button" data-theme="${i}"></button>`)}</div>
     <button class="pill" type="button" data-export-card>${t('下载卡片', 'Save card')} ${I('download')}</button></div>
     <small class="card-caption"></small></div></div></div></section>

 <div class="wash">${panel('tools', t('带着想法去创作', 'Take it further'), t('创作工具有自己的账号、模型与使用条件。先看示例和指南，再选合适的方式。', 'Check each app’s examples, model requirements and sign-in options before starting.'), tiles(['apps/realm-persona-studio', 'apps/realm-world-studio', 'apps/storybook']))}</div>
 ${panel('practice', t('从别人的作品里学', 'Learn from a work'), '', row('collections/lanterns', t('从角色到世界', 'From character to world'), t('叶小满、她的夜市和一盏鱼灯。', 'Ye Xiaoman, her night market and one carp lantern.')) + row('works/bookshop', t('一则短篇，两种记忆', 'Two memories of one evening'), t('读到分岔口，再回到这里写你的下一个选择。', 'Find the fork in the story and come back to write another path.')) + row('trust', t('公开之前', 'Before sharing'), t('核对署名、参考素材、许可与当事人的意愿。', 'Check credit, source material, permissions and consent.')))}
 ${callout(t('让专业经验变成工具', 'Turn your craft into a tool'), t('带着一个真实需要，评估接入或创建应用。', 'Start with a real task. Explore adapting or building an app.'), pill('developers'), 'lavender')}`,
  }
}
const desk = () => [
  [
    'Runtime',
    t('在哪里做', 'Where it runs'),
    t(
      '接收应用的请求，在本机调度模型或连接获准服务。云服务密钥由 Runtime 管理，应用无须读取原始密钥。',
      'Routes requests to local models or approved services. Runtime manages provider credentials so apps don’t need your raw keys.',
    ),
    docs + 'runtime/',
  ],
  [
    'Cognition',
    t('记住什么', 'What is remembered'),
    t(
      '按伙伴分别维护长期记忆。在本机查看来源、更正或选择遗忘。模型和记忆有各自的生命周期。',
      'Keeps separate long-term memories for each companion. Inspect sources, correct or forget entries locally. A memory can outlast a model.',
    ),
    'home#companion',
  ],
  [
    'Realm',
    t('谁与谁连接', 'Who connects'),
    t(
      '由 Nimi Network Limited 运营的非开源服务，协调账号、社交关系、角色、世界和主电脑绑定。账号相同不代表共享全部私有资料。',
      'A non-open-source service operated by Nimi Network Limited for accounts, social relationships, characters, worlds and host binding. Signing in does not grant blanket access to private work.',
    ),
    'trust',
  ],
]
export function platform() {
  const capCount = Object.keys(caps).length
  const title = t('AI 能力与可控运行', 'AI capabilities & local control'),
    desc = t(
      '配好一次本地模型或云服务，多款应用就能按需调用文本、图像、视频、语音与音乐能力；模型运行位置和每一项应用权限都由你决定、随时可撤回。',
      'Set up a local model or cloud service once to power text, image, video, speech and music across apps—while you choose where requests run and approve or revoke every permission.',
    )
  return {
    path: 'platform',
    title,
    desc,
    cover: '/art/plug.webp',
    body:
      `<section class="platform-head"><div class="wrap">
 <span class="eyebrow">${t('Nimi AI 能力 · 一次配好，全应用复用', 'Nimi AI Capabilities · Configure once, reuse everywhere')}</span>
 <h1>${title}</h1>
 <p>${t('配好一次本地模型或云服务，文本、图像、视频、语音与音乐能力即可跨应用复用；运行位置与每项应用权限都由你掌控。', 'Configure a local model or cloud service once to power text, image, video, speech and music across apps—while you control routing and every permission.')}</p>
 <div class="platform-head-links">${line('#switch', t('本地与云端切换', 'Switch local & cloud'), 'down')}${line('#permission', t('权限逐项控制', 'Try permissions'), 'down')}${line('capabilities#list', t('全部 ' + capCount + ' 项能力目录', 'All ' + capCount + ' capabilities'))}</div>
</div></section>` +
      lab() +
      modelChoice() +
      permissions() +
      `<section class="wrap block platform-secondary" id="architecture">
 <details class="platform-fold"><summary><span><span class="eyebrow">${t('技术概览', 'Architecture')}</span>${t('一次请求背后：Runtime、Cognition 与 Realm', 'Behind a request: Runtime, Cognition & Realm')}</span>${I('plus')}</summary>
 <div class="fold-body"><div class="grid divisions">${join(desk(), ([name, h, p, target], i) => `<article><span class="eyebrow">0${i + 1}　${h}</span><h3>${name}</h3><p>${p}</p>${line(target, t('继续了解', 'Read more'))}</article>`)}</div>
 <div class="actions">${line(docs + 'platform/', t('阅读架构文档', 'Architecture docs'), 'out')}</div></div></details></section>
 ${routesPanel()}
 <section class="wrap block platform-secondary" id="continuity">
 <div class="section-head"><div><span class="eyebrow">${t('延伸阅读', 'Continuity')}</span><h2>${t('换掉其中一部分时，什么会留下？', 'When something changes, what stays?')}</h2></div>${line('trust#continuity', t('在信任页查看完整问答', 'Read full continuity guide'))}</div>
 <details class="platform-fold"><summary><span>${t('展开查看换模型、换窗口与换设备的边界', 'Inspect boundaries for switching models, windows and devices')}</span>${I('plus')}</summary>
 <div class="fold-body">${
   row(
     'help#exit',
     t('换模型', 'Switch a model'),
     t('保留已有材料，重新检查输出和索引。', 'Keep source materials. Recheck results and indexes.'),
   ) +
   row(
     'characters/heguan#heguan-demo',
     t('换窗口', 'Switch windows'),
     t(
       '用样例看一段角色对话如何在不同窗口间延续。哪些内容能交给其他工具，要看具体接入和授权。',
       'See a sample character chat carry across windows. What another tool can receive depends on the integration and permissions.',
     ),
   ) +
   row(
     'help#network',
     t('换设备', 'Switch devices'),
     t(
       '已授权的网页或 Android 客户端能直连主电脑。要求主机在线，不经中继。',
       'An approved browser or Android client can connect directly to an online primary computer. No relay.',
     ),
   ) +
   row(
     'philosophy#continuity-dimensions',
     t('查看五种延续方式', 'Five dimensions of continuity'),
     t(
       '成品、来源、可编辑工程、局部替换、约定范围内的迁移。',
       'Preservation, provenance, editing, substitution and scoped migration.',
     ),
   )
 }</div></details></section>`,
  }
}
export function capabilities() {
  const capCount = Object.keys(caps).length
  const title = labels.capabilities,
    desc = t(
      '按任务查找能力，查看哪些发行版声明会用到它。样例使用预设材料，实际可用性取决于应用版本和模型。',
      'Examples explain tasks. Catalog declarations show which apps request a capability. Your model and configuration determine what runs.',
    )
  const family = Object.fromEntries(
    [...new Set(Object.keys(caps).map((k) => k.split('.')[0]))].map((k) => [
      k,
      {
        text: t('文本', 'Text'),
        image: t('图像', 'Image'),
        vision: t('视觉', 'Vision'),
        video: t('视频', 'Video'),
        audio: t('音频', 'Audio'),
        music: t('音乐', 'Music'),
        voice: t('声音', 'Voice'),
        realtime: t('实时', 'Real time'),
        document: t('文档', 'Documents'),
        world: t('世界', 'World'),
      }[k],
    ]),
  )
  const allEntries = Object.entries(caps).map(([k, v]) => [
    k,
    v,
    curatedApps(apps.filter((a) => a.capabilities.includes(k))),
  ])
  const activeCaps = allEntries.filter(([, , use]) => use.length > 0)
  const reservedCaps = allEntries.filter(([, , use]) => use.length === 0)
  const renderCap = ([k, v, use]) => {
    const featured = featuredAppsForCapability(k, 4)
    return `<article id="${k}" data-item data-family="${k.split('.')[0]}" data-available="${use.length ? 'yes' : 'no'}" data-text="${esc(k + ' ' + (v.sampleName || '') + ' ' + v.name + ' ' + v.body + ' ' + optionsLabel(k) + ' ' + use.map((a) => a.name + ' ' + a.alias).join(' '))}">
 <div><code>${k}</code><h2>${esc(v.name)}</h2>${playable(k) ? launch(k, t('看样例', 'Inspect sample'), 'quick') : ''}${copy(t('引用', 'Link'), '#' + k)}</div>
 <div><p>${esc(v.body)}</p>${chooseModels(k)}${
   v.examples.length
     ? details(
         t('使用场景举例', 'Example use case'),
         join(v.examples, (ex) => `<p>${esc(ex)}</p>`),
       )
     : ''
 }</div>
 <div>${use.length ? `<strong>${t('有此声明的应用', 'Declared by')} · ${use.length}</strong><div class="tags">${join(featured, (a) => link(a.path, a.name, 'tag'))}</div>${line('apps?cap=' + k, t('筛选目录', 'See in catalog'))}` : `<small>${t('当前目录还没有发行版声明此能力。', 'No current release declares this capability.')}</small>`}</div></article>`
  }
  return {
    path: 'capabilities',
    title,
    desc,
    body: `<section class="wrap cap-head">${lead(back('platform', labels.platform), title, desc, line('platform#lab', t('体验 20 项 AI 能力', 'Explore 20 AI capabilities')) + line(docs + 'reference/capabilities', t(capCount + ' 项能力参考', capCount + ' capability contracts'), 'out'))}</section><section class="wrap block browse" data-browser id="list">
 ${filters(control('family', family, t('全部任务', 'All tasks')) + control('available', { yes: t('有应用声明', 'With listed apps'), no: t('暂无应用声明', 'No listed apps') }, t('全部范围', 'All entries')), line('platform#architecture', t('工作原理', 'Architecture')), t('搜能力、模型、服务商或应用', 'Search models, providers, tasks or apps'))}
 <div class="capabilities">${join(activeCaps, renderCap)}</div>
 ${
   reservedCaps.length
     ? `<details class="reserved-caps" id="reserved-capabilities"><summary><span>${t('开发者预留能力', 'Reserved developer capabilities')}<small>${t('以下 ' + reservedCaps.length + ' 项能力已在协议中预留，当前目录尚无公开发行应用声明', reservedCaps.length + ' capabilities reserved in the protocol with no listed catalog apps yet')}</small></span>${I('plus')}</summary><div class="capabilities">${join(reservedCaps, renderCap)}</div></details>`
     : ''
 }</section>${routesPanel()}`,
  }
}
export function developers() {
  const title = labels.developers,
    desc = t(
      '做一款能帮读者解释选段的阅读器。你可以沿用自己的账号和书库，经过授权，把这一段交给读者电脑上的模型处理。',
      'Build a reader that explains a passage. Keep your accounts and library. With permission, the reader’s own computer can run the model for that selection.',
    )
  const repo = homeRepo + '/tree/main/'
  const proof = [
    [
      'Readest',
      t(
        '桌面书库向获准的网页客户端开放操作。',
        'Desktop library operations for authorized web clients.',
      ),
      'https://github.com/nimiplatform/readest/blob/nimi/apps/readest-app/src/services/nimi/',
      ['library-provider.ts', 'library-integration.ts'],
      'readest',
    ],
    [
      'PDFMathTranslate',
      t(
        '把保留公式排版的翻译封装为一项操作，隔离不同调用方。',
        'An isolated document operation preserves math layout across callers.',
      ),
      'https://github.com/nimiplatform/PDFMathTranslate/blob/nimi/src-electron/',
      ['document-provider.ts'],
      'pdfmathtranslate',
    ],
    [
      'Nimi Harness',
      t(
        '发现与调用获准的工具，也能提供任务会话。',
        'Discover granted tools, call them and provide task sessions.',
      ),
      homeRepo + '/blob/main/apps/harness/src-electron/',
      ['integration-tools.ts', 'session-provider.ts'],
      'harness',
    ],
    [
      'Remote Runtime Web',
      t(
        '保留站点账号和 SQLite 后端，浏览器经 WebRTC 接入主电脑。',
        'A site with its own accounts and SQLite backend connects to the PC over WebRTC.',
      ),
      repo,
      ['examples/remote-runtime-web'],
    ],
  ]
  const links = [
    ['@nimiplatform/app-tools', 'app-tools', 'Apache-2.0'],
    ['@nimiplatform/app-shell', 'packages/app-shell', 'MIT'],
    ['@nimiplatform/sdk', 'sdks/typescript', 'Apache-2.0'],
    ['@nimiplatform/sdk-adapter-vercel-ai', 'sdks/typescript/adapters/vercel-ai', 'Apache-2.0'],
    ['@nimiplatform/kit', 'kit', 'MIT'],
    ['.nimi/spec', '.nimi/spec', 'CC BY 4.0'],
  ]
  return {
    path: 'developers',
    title,
    desc,
    cover: '/art/code.webp',
    body:
      banner(
        'lavender',
        'code',
        t('Nimi 开发者', 'Nimi for developers'),
        t('如果读者自己<br>带来了 AI 呢？', 'What if readers<br>bring their own AI?'),
        desc,
        pill('#adapt', t('评估接入', 'Plan integration'), 'down') +
          line('#readers', t('看双窗口示例', 'Two-reader example'), 'down') +
          line('platform', t('平台与能力', 'Platform & capabilities')),
      ) +
      `<div class="wrap jump">${join(
        [
          ['readers', t('两位读者', 'Two readers')],
          ['adapt', t('从哪里开始', 'Start here')],
          ['code', t('代码', 'Code')],
          ['relay', t('交接示意', 'Workflow')],
          ['proof', t('工程实例', 'Examples')],
          ['tools', t('工具链', 'Tools')],
        ],
        ([k, v]) => line('#' + k, v, 'down'),
      )}${line('platform', labels.platform)}${line('capabilities', labels.capabilities)}</div>
 ${readingRoom()}
 <section class="wrap autonomy"><div><span class="eyebrow">${t('给独立开发者', 'For independent developers')}</span><h2>${t('你做阅读器。<br>谁来跑模型？', 'Your reader.<br>Whose compute?')}</h2></div>
 <div><p>${t('走这条路径，你可以少运营一套推理服务，省下为每位读者保管模型密钥、分配额度的工作。代价是每台电脑条件不同。要检查模型与权限，处理超时、拒绝和断线。没有 Home 的读者也应该能照常翻页。', 'This path can spare you a model server, a key store and per-reader inference quotas. The tradeoff is that every computer is different. Check capabilities and consent. Handle refusals, timeouts and disconnects. A reader without Home should still be able to turn the page.')}</p>
 <p>${t('书签停在哪一页、批注能否导出，仍由阅读器的作者决定。适配 Nimi 可以把模型选择和请求调度交给 Runtime。要让阅读器换一种运行方式，作者还得照顾旧文件、身份和服务约定。', 'The author still decides how a bookmark finds its page and how annotations travel. Runtime can handle model routing. If the reader moves on, its author still has to account for old files, identities and service agreements.')}</p>
 ${line(docs + 'build/independence#cost', t('估算接入要付出的成本', 'Estimate the cost of integrating'))}</div></section>
 ${coding()}
 ${codeShelf()}
 ${relay()}
 <section class="wrap block" id="proof">${section(t('在源码里看四种接法', 'Four examples in code'))}<p class="deck">${t('这些仓库说明具体的工程进展，不能据此推断任意应用已经互通。', 'These repositories document specific integrations. Broader interoperability is still in development.')}</p>
 <div class="proof-grid">${join(proof, ([name, desc, root, files]) => `<article><h3>${name}</h3><p>${desc}</p>${join(files, (f) => line(root + f, f, 'out'))}</article>`)}</div>
 </section>
 <div class="wash">${panel('tools', t('工具链与发布', 'Toolchain & release'), t('公共目录要求开源仓库、明确许可和不可变更的 GitHub Release。托管网页默认要求认证，可选择访客预览。远程调用需要主电脑在线且可以直连。', 'The public catalog requires an open repository, a clear license and immutable GitHub Releases. Hosted web apps require authentication by default and may opt into guest preview. Remote calls need a reachable, online PC.'), join(links, ([name, target, license]) => row(repo + target, name, license, 'GitHub')) + `<div class="actions">${line('trust#directory', t('了解收录原则', 'Listing principles'))}${line(docs + 'start/create-an-app', t('按指南创建', 'Create an app'), 'out')}${line(discord, t('加入讨论', 'Join the discussion'), 'out')}</div>`)}</div>`,
  }
}
