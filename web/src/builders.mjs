import { modelChoice } from './choice.mjs'
import { permissions, routesPanel } from './access.mjs'
import { readingRoom, relay, codeShelf } from './exhibits.mjs'
import { coding } from './coding.mjs'
import { lab } from './experiences.mjs'
import { writingDesk } from './writing.mjs'
import {
  t,
  labels,
  homeRepo,
  discord,
  url,
  all,
  docs,
} from './data.mjs'
import {
  I,
  art,
  img,
  esc,
  link,
  pill,
  line,
  actionLinks,
  join,
  back,
  section,
  banner,
  lead,
  details,
  row,
  tiles,
  panel,
  callout,
} from './view.mjs'

export function create() {
  const desc = t(
    '随手写一句，读一封灵感来信，或为角色、世界、故事和工具做一张创作卡片。下载文字稿，下次接着写。',
    'Write a few lines, open a writing prompt or sketch a character, world, story or tool. Download your draft and come back to it.',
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
    lookup: [
      {
        path: 'create#write',
        title: t('随手写', 'Write'),
        desc,
        group: 'site',
        kind: labels.create,
        tags: '写作 随笔 写点什么 日记 随手记 灵感 草稿 文字稿 write journal inspiration draft',
      },
    ],
    body:
      writingDesk() +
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
     <div class="toolrow"><button type="submit" class="pill">${t('下载草稿', 'Save draft')}</button><button class="line" type="button" data-print-text>${t('复制文字', 'Copy text')} ${I('copy')}</button><button type="button" class="line" data-erase>${t('清空', 'Clear')}</button></div></form>
     <div class="next-tool" ${target.startsWith('apps/') ? `data-recommend="${target.slice(5)}" hidden` : ''}>${t('后续工具', 'Next tool')}　${line(target, all[target]?.name || labels[target])}</div>
     <small>${t('文字不会自动交给其他应用。可以复制到自己的工作区，或在这里重新打开 .md 草稿。', 'Other apps receive nothing automatically. Copy your text into your workspace, or reopen the .md draft here.')}</small>
     </div>`,
     )}
 <p class="save-state" role="status"></p><button class="line" data-undo hidden>${t('撤销上次替换', 'Undo last replacement')}</button>
     </div><div class="preview-paper"><canvas width="960" height="1270" aria-label="${t('创作卡片预览', 'Idea card preview')}"></canvas>
     <div class="toolrow"><div class="palette" role="group" aria-label="${t('纸张配色', 'Card colors')}">${join([t('晨光', 'Morning'), t('桃子', 'Peach'), t('湖水', 'Lake'), t('午夜', 'Night')], (c, i) => `<button title="${c}" aria-label="${c}" aria-pressed="${!i}" type="button" data-theme="${i}"></button>`)}</div>
     <button class="pill" type="button" data-export-card>${t('下载卡片', 'Save card')}</button></div>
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
      '管理长期记忆与知识。每位伙伴的记忆独立保存，你可以在本机查看来源、更正或选择遗忘。',
      'Manages knowledge and keeps separate long-term memories for each companion. Inspect sources, correct entries or forget them locally.',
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
  const title = t('AI 能力与可控运行', 'AI capabilities & local control'),
    desc = t(
      '在 Nimi 里统一管理本地模型和云服务。写作、分析文档或制作视频时，为不同任务选择可用的模型，决定哪些内容可以发往云端。',
      'Manage local models and cloud services in Nimi. Choose a model for each task, from analyzing documents to editing video, and decide what you share with cloud providers.',
    )
  return {
    path: 'platform',
    title,
    desc,
    cover: '/art/plug.webp',
    body:
      `<section class="platform-head"><div class="wrap">
 <h1>${t('AI 能力', 'AI capabilities')}</h1>
 <p>${t(
   '多款应用可以共用你配好的模型。哪些内容能发到云端，由你决定。',
   'Set up a model once for compatible apps. You decide what goes to the cloud.',
 )}</p>
 <div class="platform-head-links action-links">${line('#switch', t('比较本地与云端', 'Local vs. cloud'), 'down')}${line('#permission', t('了解应用权限', 'App permissions'), 'down')}</div>
</div></section>` +
      lab() +
      modelChoice() +
      permissions() +
      `<section class="wrap block platform-secondary" id="architecture">
 <details class="platform-fold"><summary><span><span class="eyebrow">${t('技术概览', 'Architecture')}</span>${t('一次请求背后：Runtime、Cognition 与 Realm', 'Behind a request: Runtime, Cognition & Realm')}</span>${I('plus')}</summary>
 <div class="fold-body"><div class="grid divisions">${join(desk(), ([name, h, p, target], i) => `<article><span class="eyebrow">0${i + 1}　${h}</span><h3>${name}</h3><p>${p}</p>${line(target, t('继续了解', 'Read more'))}</article>`)}</div>
 <p>${t('应用和伙伴还能在授权范围内协作。例如，阅读工具可把选中的段落交给翻译应用。连接外部工具时，先核对 MCP 服务的权限和数据去向。', 'Apps and agents can work together with permission. A reader can send a selected passage to a translation app. Check permissions and data destinations before connecting external tools via MCP.')}</p>
 <div class="actions">${line(docs + 'runtime/integrations', t('应用协作与工具接入', 'App integrations and tools'), 'out')}${line(docs + 'platform/', t('阅读架构文档', 'Architecture docs'), 'out')}</div></div></details></section>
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
function readerResponsibilities() {
  const work = [
    [
      'edit',
      t('批注存在哪里？', 'Where does the note live?'),
      t(
        '你决定开放哪些样章、草稿暂存多久。读者点击保存后，网页版可将批注写入主电脑上的应用私有存储，桌面版按同一格式读回。',
        'You choose the public sample and how long drafts last. On Save, the web app can write to private app storage on the PC. The desktop app reads the same format.',
      ),
    ],
    [
      'burst',
      t('模型会读到什么？', 'What does the model see?'),
      t(
        '你决定把哪段文字交给模型。Nimi 按读者的选择调用模型。使用云端服务前，要让读者看清发给谁、发多少、谁付费。',
        'Your app decides which text to send. Nimi routes it to the model the reader chose. Before a cloud request, show what goes to which provider and who pays.',
      ),
    ],
    [
      'monitor',
      t('主电脑离线了呢？', 'What if the PC is offline?'),
      t(
        '网页调用需要主电脑在线并能直连。读者拒绝授权、连接中断或模型不可用时，保留草稿，让人继续阅读。',
        'The web reader needs a direct connection to an online PC for these requests. If access is denied, the connection drops or a model is missing, keep the draft and let people read on.',
      ),
    ],
  ]
  return `<section class="wrap autonomy">
    <div>
      <span class="eyebrow">${t('应用与 Nimi 的分工', 'Your app and Nimi')}</span>
      <h2>${t('你做阅读器，<br>读者选择 AI。', 'You build the app. <br>They choose the AI.')}</h2>
      <p>${t('你可以保留现有的账号、书库和后端，只接入选段摘要。想让读者在桌面接着读，再接入批注存储。', 'Keep your accounts, library and backend. Start with passage summaries. Add shared note storage if you want readers to pick up on their PC.')}</p>
      <div class="dev-links">
        ${link(docs + 'build/independence#cost', t('估算接入成本', 'Estimate integration costs'))}
        ${link('capabilities', t('查询模型与能力', 'Explore models and capabilities'))}
      </div>
    </div>
    <dl>${join(work, ([icon, question, answer]) => `<div><dt>${I(icon)}${question}</dt><dd>${answer}</dd></div>`)}</dl>
  </section>`
}

export function developers() {
  const title = labels.developers,
    desc = t(
      '读者在 Nimi Home 里配好本地模型或云端服务。经读者授权，你的网页版阅读器就能连上他们的主电脑，用他们选好的 AI 总结选段。你无需部署模型，也不用保管读者的密钥。',
      'Readers can bring a local model or cloud service they’ve set up in Nimi Home. With permission, your web app connects to their PC to summarize a passage. You can skip hosting a model and managing their API keys.',
    )
  const repo = homeRepo + '/tree/main/'
  const proof = [
    [
      'Remote Runtime Web',
      t('已有网站怎么接入？', 'Already have a website?'),
      t(
        '保留站点账号和 SQLite 后端，让浏览器通过 WebRTC 直连读者的主电脑。',
        'Keep site accounts and a SQLite backend while the browser connects directly to the reader’s PC over WebRTC.',
      ),
      repo,
      ['examples/remote-runtime-web'],
    ],
    [
      'Readest',
      t('网页怎么访问桌面书库？', 'How can the web app use a desktop library?'),
      t(
        '看桌面阅读器怎样注册书库操作，供获准的网页客户端调用。',
        'See how the desktop reader registers library operations for authorized web clients.',
      ),
      'https://github.com/nimiplatform/readest/blob/nimi/apps/readest-app/src/services/nimi/',
      ['library-provider.ts', 'library-integration.ts'],
    ],
    [
      'PDFMathTranslate',
      t('怎么为其他应用提供翻译？', 'How can other apps request a translation?'),
      t(
        '把保留公式排版的翻译封装为一项操作，隔离不同调用方。',
        'An isolated document operation preserves math layout across callers.',
      ),
      'https://github.com/nimiplatform/PDFMathTranslate/blob/nimi/src-electron/',
      ['document-provider.ts'],
    ],
    [
      'Nimi Harness',
      t('怎么调用其他工具？', 'How can an app call another tool?'),
      t(
        '发现与调用获准的工具，也能提供任务会话。',
        'Discover granted tools, call them and provide task sessions.',
      ),
      homeRepo + '/blob/main/apps/harness/src-electron/',
      ['integration-tools.ts', 'session-provider.ts'],
    ],
  ]
  const links = [
    [
      '@nimiplatform/app-tools',
      'app-tools',
      'Apache-2.0',
      t('创建与检查项目', 'Create and check an app'),
    ],
    [
      '@nimiplatform/app-shell',
      'packages/app-shell',
      'MIT',
      t('接入账号与会话', 'Accounts and sessions'),
    ],
    ['@nimiplatform/sdk', 'sdks/typescript', 'Apache-2.0', t('调用模型与存储', 'Models and storage')],
    [
      '@nimiplatform/sdk-adapter-vercel-ai',
      'sdks/typescript/adapters/vercel-ai',
      'Apache-2.0',
      t('适配 Vercel AI SDK', 'Vercel AI SDK adapter'),
    ],
    ['@nimiplatform/kit', 'kit', 'MIT', t('复用界面组件', 'UI components')],
    ['.nimi/spec', '.nimi/spec', 'CC BY 4.0', t('查阅协议规范', 'Protocol specifications')],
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
        pill('#readers', t('体验读者自带的 AI', 'Try the demo')) +
          line('#code', t('查看示例代码', 'View sample code'), ''),
      ) +
      `${readingRoom()}
 ${readerResponsibilities()}
 ${coding()}
 ${codeShelf()}
 <section class="wrap block" id="proof">${section(t('看看其他开发者怎么做。', 'See how other developers do it.'))}<p class="deck">${t('从已有网站接入主电脑，到让另一款应用调用你的工具，每个项目展示其中一部分。', 'Explore individual parts of an integration, from connecting an existing site to a PC to sharing a tool with another app.')}</p>
 <div class="proof-grid">${join(proof, ([name, question, desc, root, files]) => `<article><span class="eyebrow">${I('github')}${name}</span><h3>${question}</h3><p>${desc}</p><div>${join(files, (f) => line(root + f, f, 'out'))}</div></article>`)}</div>
 </section>
 ${relay()}
 <div class="wash">${panel(
   'tools',
   t('开始构建你的应用。', 'Build your app.'),
   t(
     '选一个读者会用到的功能，换两个兼容的模型试一试。也试一次断开连接，确认读者还能继续手头的工作。',
     'Try one feature with two compatible models. Then disconnect and check that readers can keep working.',
   ),
   `<div class="actions">${pill(docs + 'build/#adopt', t('适配已有项目', 'Adapt an existing app'))}${line(docs + 'start/create-an-app', t('创建新应用', 'Create an app'), 'out')}</div>
   <div class="dev-tools">${join(links, ([name, target, license, use]) => row(repo + target, name, license, use))}</div>
   <div class="dev-release"><p>${t('申请收录到公共目录时，需要开源仓库、明确的许可证和不可变更的 GitHub Release。', 'To apply for the public catalog, provide an open-source repository, a clear license and an immutable GitHub Release.')}</p>
   ${actionLinks(line('trust#directory', t('了解收录原则', 'Listing principles')), line(discord, t('加入讨论', 'Join the discussion'), 'out'))}</div>`,
 )}</div>`,
  }
}
