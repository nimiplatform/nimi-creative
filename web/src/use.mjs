import { reuse } from './reuse.mjs'
import { taskData } from './first-task.mjs'
import { everyday } from './exhibits.mjs'
import { activities } from './activities.mjs'
import { homeDesk, launch } from './experiences.mjs'
import { lang, t, url, docs, labels, apps, account, homeRepo } from './data.mjs'
import {
  lead,
  esc,
  join,
  copy,
  pill,
  line,
  callout,
  panel,
  row,
  details,
  control,
  I,
  img,
} from './view.mjs'
import { release } from './release.mjs'
const requirements = () => ({
  mac: release.platforms.mac
    ? 'Apple ' +
      t('芯片', 'silicon') +
      ' · macOS ' +
      release.platforms.mac.minimum +
      t(' 或更高版本（覆盖 macOS 26 / 27）', ' or later (macOS 26 & 27)')
    : null,
  windows: release.platforms.windows
    ? 'x64 · Windows ' + release.platforms.windows.minimum + t(' 或更高版本', ' or later')
    : null,
})
const setup = () => [
  [
    t('安装并登录', 'Install and sign in'),
    t(
      '在 Mac 上打开 .pkg，在 Windows 上运行 .exe。首次启动 Nimi Home 时，通过浏览器联网登录 Nimi 账号。',
      'Open the .pkg on macOS or the .exe on Windows. Sign in online through your browser the first time you start Nimi Home.',
    ),
  ],
  [
    t('选好数据目录', 'Choose your data folder'),
    t(
      '在主电脑选择本地数据目录，为模型和应用数据留足空间。',
      'Choose a local folder on your primary computer with room for models and app data.',
    ),
  ],
  [
    t('准备一个模型', 'Set up a model'),
    t(
      '在 Home 的「AI 能力」准备本地模型，或在「云服务」接入自己的服务，后续多款应用可以直接复用。',
      'Set up a local model in AI capabilities or connect a cloud service. Your installed apps can reuse it.',
    ),
  ],
  [
    t('直接聊或安装应用', 'Chat or install apps'),
    t(
      '在 Home 首页直接问一句，或在「应用」中搜索需要的桌面应用，核对权限后一键安装。',
      'Ask a question right in Home, or search Apps to install desktop tools with explicit permissions.',
    ),
  ],
]
const steps = (items) =>
  `<ol class="steps">${join(items, ([h, p], i) => `<li><b>0${i + 1}</b><div><h3>${h}</h3><p>${p}</p></div></li>`)}</ol>`
const pitfalls = () => [
  [
    t('没有独立显卡能使用吗？', 'Do I need a dedicated GPU?'),
    t(
      '可以选择云服务。运行本地模型要看硬件、模型大小及应用要求。仅支持本机执行的任务不能用云服务替代。',
      'You can choose a cloud service. Local inference depends on your hardware, model size and the app. Cloud services cannot replace local-only execution.',
    ),
  ],
  [
    t('首次使用可以全程离线吗？', 'Can I get started offline?'),
    t(
      '首次登录需要网络。此后，同一账号的本地身份可信、授权仍有效，所需模型和依赖都准备好时，部分本地操作可以离线继续。网页连接、云服务和需要账号服务的操作仍需联网。',
      'You need a network for the first sign-in. Later, some tasks work offline with a trusted local identity, the same account, valid app permissions, local models and dependencies. Web connections, cloud services and account operations still need a network.',
    ),
  ],
  [
    t('为什么网页版也要一台电脑？', 'Why does a web app need a computer?'),
    t(
      '浏览器是操作界面。需要 Runtime 的请求由已绑定的主电脑处理。请确认 Home 与 Runtime 正在运行、登录的是同一账号、网页来源已在主电脑获准，网络允许直连。暂时没有中继兜底。',
      'Your browser provides the interface. The bound computer handles requests that need Runtime. Keep Home and Runtime running, sign into the same account, approve the web origin on that computer and check direct network reachability. No relay is available.',
    ),
  ],
  [
    t('Windows 安装器有签名吗？', 'Is the Windows installer signed?'),
    t(
      '当前 Beta 安装器没有 Authenticode 或 SignPath 签名。请在安装前核对对应发行的签名更新元数据、文件大小和 SHA-256。如组织要求 Authenticode，请等待合适的发行版。无需安装开发根证书或关闭安全防护。',
      'The current beta installer has no Authenticode or SignPath signature. Before installing, verify the signed release metadata, file size and SHA-256. If your organization requires Authenticode, wait for a suitable release. No developer root certificate or disabled protections are needed.',
    ),
  ],
]
const installer = (key) => {
  const a = release.platforms[key]
  const mac = key === 'mac'
  const type = mac ? 'macOS' : 'Windows'
  if (!a) {
    return `<article id="${key}">
 <div class="edition"><h2>${type}</h2><b>${t('暂未上架', 'Unavailable')}</b></div><p>${mac ? t('Apple 芯片 · macOS', 'Apple silicon · macOS') : 'x64 · Windows'}</p>
 <div class="notice-text">${t('当前批次暂无可用的此平台安装包，请前往官方发行页核对最新状态。', 'No active installer is published for this platform right now. Check official releases for updates.')}</div>
 <strong data-requirement></strong>
 <div class="actions">${line(homeRepo + '/releases', t('查看官方发行', 'See official releases'), 'out')}</div>
 </article>`
  }
  return `<article id="${key}">
 <div class="edition"><h2>${type}</h2><b>${(a.size / 1048576).toFixed(1)} MiB</b></div><p>${requirements()[key]}</p>
 <div class="notice-text">${mac ? t('已签名并公证。包含桌面版 Home、Runtime 与系统辅助程序（不预装独立应用）；首次启动需联网在浏览器登录。', 'Signed and notarized PKG. Includes Desktop Home, Runtime and system helpers (no preinstalled apps). First launch requires online browser sign-in.') : t('此 Beta 安装器尚未提供 Authenticode 代码签名。请在授权运行前展开下方核对 SHA-256（不一致时立即停止）；首次启动需联网在浏览器登录。', 'Unsigned Beta EXE (no Authenticode signature). Verify SHA-256 below before authorizing installation—stop if it differs. First launch requires online browser sign-in.')}</div>
 <strong data-requirement></strong>
 ${release.available ? `<a class="pill" data-installer href="${esc(a.url)}">${t('下载', 'Download')} .${a.name.split('.').pop()} ${I('download')}</a>` : ''}
 <small>${a.name}</small>
 ${details(
   t('核对文件与来源', 'Check file & source'),
   `<p>${a.size.toLocaleString('en-US')} ${t('字节', 'bytes')}</p><b>SHA-256</b><code id="digest-${key}">${a.sha256}</code>
 <div class="actions"><button class="line" data-clipboard="digest-${key}">${I('copy')}${t('复制摘要', 'Copy digest')}</button>${line(a.metadata, t('更新清单', 'Update manifest'), 'out')}${line('code-signing#verification', t('校验说明', 'Verification guide'))}</div>
 <p>${t('摘要来自该版本的更新清单。文件大小或摘要不一致时，请勿安装。', 'Values come from the update manifest. Do not install if the digest or size differs.')}</p>`,
   key + '-check',
 )}
 </article>`
}
export function download() {
  const title = t('下载 Nimi Home', 'Download Nimi Home')
  const desc = t(
    '在个人电脑安装 Nimi Home（含桌面版 Home、Runtime 与系统辅助程序，不预装独立应用），统一管理模型、伙伴与独立应用。',
    'Install Nimi Home on your computer (includes Desktop Home, Runtime and system helpers, with no preinstalled apps) to manage models, companions and independent apps.',
  )
  const meta = {
    root: url(''),
    available: release.available,
    expiry: release.expiry,
    requirements: requirements(),
    apps: apps.map(taskData),
    home: release.version,
    docs,
    guides: activities().map((task) => ({
      id: task.id,
      title: task.name,
      items: task.options.map(({ app, reason }) => ({
        id: app.id,
        name: app.name,
        reason,
        systems: app.platforms,
      })),
    })),
  }
  return {
    path: 'download',
    title,
    desc,
    cover: '/art/parcel.webp',
    body: `
 <section class="mint start-here"><div class="wrap">
 <div class="package-title"><span class="eyebrow">Desktop · ${release.channel}　 v${release.version}</span><h1>${title}</h1><p>${desc}</p>
 <div class="actions">${line('#setup', t('安装步骤', 'First launch'), 'down')}${launch('home', t('先在线试玩', 'Try Home online'), 'line')}${copy(t('复制地址', 'Copy link'))}</div></div>
 <div class="ornament">${img('/art/parcel.webp', '', 'art', true)}</div></div></section>
 <aside class="wrap phone-next"><b>${t('准备在电脑上安装？', 'Installing on your computer?')}</b><p>${t('把这个地址带到目标电脑，应用选择和页面语言会一起保留。', 'Keep the link for your computer. It includes the app and language you chose.')}</p>${copy(t('复制下载页链接', 'Copy download link'))}</aside>
 <section class="wrap get-page" id="packages">
 <div id="return-app" hidden></div>
 <aside id="expired" class="note" ${release.available ? 'hidden' : ''}>${t('此版本的下载资料需要重新核对。', 'These download details need a fresh check.')} ${line(homeRepo + '/releases', t('查看官方发行', 'See releases'), 'out')}</aside>
 <div class="downloads">${installer('mac')}${installer('windows')}</div>
 <div class="actions">${line(release.page, t('发行说明与文件', 'Release notes & files'), 'out')}${line(homeRepo + '/releases', t('全部版本', 'All versions'), 'out')}${line('code-signing#verification', t('校验与签名说明', 'Verification & signing'))}${line('help#start', t('安装帮助', 'Installation help'))}</div>
 <p id="resources" class="fine">${t('版本资料更新于', 'Release checked on')} ${release.asOf} · ${t('暂不提供 Intel Mac、Windows ARM、Linux 或手机安装包。', 'No installer for Intel Macs, Windows on ARM, Linux or phones.')}</p></section>
 <section class="wrap install-desk" id="check">
 <div data-check>
 <div><h2>${t('可选 · 核对设备兼容性', 'Optional · Check compatibility')}</h2><small>${t('不确定系统版本或某款桌面应用是否支持你的电脑？可在这里快速核对（不影响上方下载）。', 'Unsure about your OS version or desktop app support? Check here without hiding the installers above.')}</small></div>
 <div class="check-pick">${control('device', { mac: 'Mac · Apple silicon', windows: 'Windows · x64', intel: 'Mac · Intel', linux: 'Linux', phone: t('只有手机或平板', 'Phone or tablet only'), other: t('还不确定', 'Not sure') }, t('选择设备', 'Choose a device'))}
 <div data-ver hidden><p></p>${control('version', { yes: t('达到最低版本', 'Meets the minimum'), no: t('系统版本较低', 'Older system'), maybe: t('暂时不确定', 'Not sure') }, t('确认系统版本', 'OS version'))}</div>
 <label class="tick"><input type="checkbox" name="offline">${t('首次使用就需要完全离线', 'I must start offline')}</label></div>
 <div><div class="outcome" aria-live="polite">${t('在 Mac 上查看「关于本机」。在 Windows 上，打开「设置 → 系统 → 关于」。', 'Check About This Mac or open Settings → System → About on Windows.')}</div><button class="line" data-reset-check hidden></button></div></div>
 </section>
 <details class="wrap update-guide" id="upgrade"><summary>${t('更新、修复或卸载现有安装？先保存工作并保护本地数据。', 'Updating, repairing or uninstalling? Save your work and protect local data first.')}${I('plus')}</summary><p>${t('使用完整安装包更新或修复前，请结束运行中的任务，导出重要应用工程并退出 Home 与所有 Nimi 应用；安装后用同一系统用户重新打开，切勿降级已迁移的资料目录或跨账号复制数据库。卸载仅移除程序与系统辅助项，默认保留你选择的本地数据目录（nimi_data）、模型与已安装应用。', 'Before updating or repairing with a full installer, finish active tasks, export important app projects, and quit Home and all Nimi apps. Reopen as the same OS user—never downgrade a migrated store or copy protected databases across accounts. Uninstalling removes program files and helpers while preserving your selected nimi_data folder, models and installed apps by default.')}</p>${line(docs + 'guide/upgrade', t('更新、修复与卸载指南', 'Update, repair & uninstall guide'))}</details>
 <script id="installer-data" type="application/json">${JSON.stringify(meta).replaceAll('<', '\\u003c')}</script><script type="module" src="/start.js"></script>
 ${panel('setup', t('第一次打开', 'First launch'), '', steps(setup()) + `<div class="actions">${line(docs + 'guide/install', t('逐步安装指南', 'Installation guide'))}${line(docs + 'guide/models#reply', t('试一句', 'Get a first reply'))}${line('home#reuse', t('看看两款应用如何共用模型', 'Reuse models across apps'))}${line('apps')}</div>`)}
 ${callout(t('已经装好了？', 'Already installed?'), t('登录账号中心管理主电脑和已接入的网页应用。', 'Sign in to manage your primary computer and connected web apps.'), pill(new URL(account).origin + '/account/apps?lang=' + lang, t('登录账号中心', 'Sign in to Account'), 'out') + line('help#network', t('检查连接', 'Check connection')), 'sky')}`,
  }
}

export function homeTour() {
  const title = 'Nimi Home',
    desc = t(
      '在主电脑上管理模型、伙伴和应用。可先在线试玩 Nimi Home，或下载正式桌面版并登录账号中心管理主机。',
      'Manage your models, companions and apps on a computer. Try Nimi Home online first, or download the desktop app and sign in to manage your host.',
    )
  return {
    path: 'home',
    title,
    desc,
    cover: '/art/kit.webp',
    body: `<section id="real-home" class="banner sky"><div class="wrap split">${lead(
      t('主电脑与网页', 'Desktop & web'),
      title,
      t(
        '在电脑上直接和伙伴聊天，为不同应用准备本地模型或云服务。离桌时，获准的网页应用也能通过直连使用这台电脑。',
        'Chat with a companion and set up local models or cloud services for your apps. Away from your desk, use approved web apps over a direct connection to this computer.',
      ),
      pill('download', t('下载 Nimi Home', 'Download Nimi Home'), 'download') +
        launch('home', t('试玩 Nimi Home', 'Try Nimi Home'), 'pill outline') +
        line(account, t('登录账号中心', 'Sign in to Account'), 'out'),
    )}<div class="ornament"><img class="art" src="/art/kit.webp" alt="">${I('star')}${I('star')}</div></div></section>
 <nav class="wrap jump" aria-label="${t('了解 Home', 'Explore Home')}">${line('#desktop', t('在线试玩', 'Try online'), 'down')}${line('#reuse', t('共用模型', 'Reuse models'), 'down')}${line('#companion', t('伙伴与记忆', 'Companions & memory'), 'down')}${line('#everyday', t('岛上的一天', 'A day on the island'), 'down')}</nav>
 ${homeDesk()}
 ${reuse(true)}
 <div class="wrap dir-links">${line(docs + 'guide/install', t('首次登录和设置', 'First sign-in'))}${line(docs + 'guide/connection', t('检查连接', 'Connection help'))}${line(new URL(account).origin + '/account/runtime?lang=' + lang, t('管理主电脑', 'Manage your PC'), 'out')}</div>
 <div class="wash"><div class="wrap split block"><div><h2>${t('桌面版 Home、网页版 Home 与主电脑', 'Desktop Home, Home Web and your PC')}</h2><p>${t('桌面版 Home 安装在主电脑，负责本地模型、应用、授权确认与伙伴轻聊；网页版 Home（/account）提供登录后的账号、网页应用入口与受支持的主电脑远程管理，不会在浏览器运行 Runtime。Realm 管理身份与主机绑定，多台 Runtime 之间不会自动同步。', 'Desktop Home runs on your computer for local models, desktop apps, permission checks and quick companion chats. Home Web (/account) is the signed-in browser entry for account tasks, published web apps and supported remote management of your bound PC—it never hosts Runtime, and separate Runtimes do not sync automatically.')}</p>${line('help#network', t('连接与排障', 'Connection help'))}</div>${steps(
   [
     [
       t('主电脑在线', 'Keep your host online'),
       t(
         '在支持的电脑上运行 Nimi Home 和 Runtime。',
         'Run Nimi Home and Runtime on a supported computer.',
       ),
     ],
     [
       t('登录并核对来源', 'Check the origin'),
       t(
         '在网页应用登录同一账号。小范围请求可在同意后接入，主机管理、隧道等请求需要在电脑上的 Home 明确确认。',
         'Use the same account. Narrow requests can proceed after consent. Management and tunnels need explicit approval in Home on the PC.',
       ),
     ],
     [
       t('按需要连接', 'Connect when needed'),
       t(
         '需要可直连的网络。现有 Web 和获准 Android 客户端可按权限直连，不经中继。',
         'You need a direct network path. Authorized web and Android clients connect within their grants, without a relay.',
       ),
     ],
   ],
 )}</div></div>
 <div class="wrap block split" id="companion"><div><h2>${t('从认识到相伴', 'From character to companion')}</h2><p>${t('作者写下角色。你读到的是公开设定。在 Home 确认可以添加之后，选择一位伙伴和对话模型。你们的私聊与其他人无关，也不会改变公开角色页。', 'An author writes a character. You meet the public description first. In Home, check who is available to add, choose a companion and pick a chat model. Your private conversations do not change the public profile.')}</p>
 <div class="actions">${line('characters')}${line(docs + 'guide/companions', t('管理伙伴、记忆和任务', 'Companions, memory and tasks'))}</div></div>
 <div class="lab memory" data-memory><span class="eyebrow">${t('本机记忆 · 本页模拟', 'Local memory · Simulation')}</span><h3>${t('一条可以更正的记忆', 'A memory you can correct')}</h3><p>${t('来自昨晚的聊天 · 原句「八点后喝茶写字。」', 'Last night’s chat · “I write over tea after eight.”')}</p>
 <label>${t('伙伴记住的内容', 'What your companion remembers')}<input maxlength="120" value="${t('晚八点后喜欢喝茶写字。', 'Likes to write over tea after 8 pm.')}"></label>
 <div class="actions"><button class="pill" data-save>${t('保存更正', 'Save correction')}</button><button class="line" data-forget>${t('忘掉这条', 'Forget this')}</button><button class="line" data-restore>${t('重置', 'Reset')}</button></div><p aria-live="polite"></p><small>${t('仅供演示。更正或删除记忆会保留原对话。使用云端模型可能发送相关记忆。', 'Local example only. Editing a memory leaves the original conversation intact. Cloud inference can include relevant memories.')}</small></div></div>
 ${everyday()}
 ${callout(t('登录由 Nimi 账号服务完成', 'Sign in with Nimi'), t('本页不会收集密码、读取本机状态或连接主机。', 'This public page never takes your password, checks host status or connects to a device.'), pill(account, t('进入账号与主机管理', 'Account & devices'), 'out'), 'sky')}`,
  }
}
export function help() {
  const title = labels.help,
    desc = t(
      '从安装、选模型到切换设备，先看当前条件。',
      'Check what you need to install, connect and switch devices.',
    )
  const rows = [
    [
      'start',
      t('安装与登录', 'Installation & sign-in'),
      [
        pitfalls()[0],
        pitfalls()[1],
        pitfalls()[3],
        [
          t('找不到某个应用', 'An app is missing'),
          t(
            '先按电脑平台筛选目录。网页版和桌面发行有各自的范围，部分桌面应用仅支持 Windows。检查设备、系统版本和账号后，再到 Home 的「应用」中查找。',
            'Filter the catalog by your platform. Web and desktop editions cover different sets, and some desktop apps are Windows-only. Check your system and account, then look in Apps in Home.',
          ),
        ],
      ],
    ],
    [
      'network',
      t('模型与连接', 'Models & connections'),
      [
        pitfalls()[2],
        [
          t('网页打不开或停在恢复界面', 'The web app won’t open or shows a recovery screen'),
          t(
            '先保留未导出的文字和文件。核对应用地址、账号和主电脑状态。如仍失败，记录应用名称、版本及出错步骤，到应用详情的「来源与版本」找维护者。清理站点数据可能移除未同步的工作。',
            'Save unsynced work before retrying. Check the URL, account and host. If the issue persists, note the app, version and steps. Use the support link under Provenance on the app page. Clearing site data may erase local work.',
          ),
          'web-failure',
        ],
        [
          t('网页连不上主电脑', 'The browser can’t reach my computer'),
          t(
            '先看主电脑上的 Home 和 Runtime 是否仍在运行。再比对两边登录的账号、绑定的主电脑与网页域名。在 Home 核对授权后重试。网络不能直连时，回主电脑操作。',
            'Check that Home and Runtime are running. Compare the account, bound computer and site origin on both sides. Review the grant in Home and retry. If the network blocks direct access, use the computer itself.',
          ),
          'connection',
        ],
        [
          t('使用云模型会花多少钱？', 'What does a cloud model cost?'),
          t(
            '先看服务商的计费单位、套餐和额度。长文、图像和语音可能采用不同计价方式。应用的订阅或购买与模型账单分开核对。试玩版 Nimi Home 不调用你的模型。',
            'Check the provider’s units, plan and limits. Long text, images and speech may be billed differently. Check any app purchases separately. The Home preview does not call your models.',
          ),
          'model-cost',
        ],
        [
          t('选了模型却不能执行', 'A selected model won’t run'),
          t(
            '核对任务需要的能力、模型是否准备好、应用是否获得相应权限。本地执行失败不会自动改用云服务。使用云端时请核对网络、服务可用性与用量。',
            'Check the required capability, model readiness and app permissions. A failed local run does not silently switch to the cloud. For a cloud model, check your network, provider and usage limits.',
          ),
        ],
        [
          t('换了电脑，资料会同步吗？', 'Will signing in sync everything?'),
          t(
            '绑定账号不会自动上传本地模型、伙伴对话和文件。先在原电脑核对应用自己的导出选项与数据位置。不能假定重新登录即可恢复。',
            'Sign-in does not automatically upload local models, chats and files. Check each app’s data location and export options on the original computer before switching.',
          ),
        ],
      ],
    ],
    [
      'exit',
      t('记忆、解绑和离开', 'Memory, access & leaving'),
      [
        [
          t('改用另一家模型服务', 'Changing providers'),
          t(
            '为以后任务选新模型。相同的输入未必得到相同的判断。向量模型变更后，某些工具如 Open Notebook 需要重建索引。',
            'Choose a model for future tasks. Results may change. Some tools, including Open Notebook, need a rebuilt index after a change of embedding model.',
          ),
        ],
        [
          t('关闭记忆和撤回访问', 'Turning off memory and access'),
          t(
            '在伙伴设置中管理长期记忆，在 Home 管理应用与远程访问。撤销权限影响后续请求，不能取回已经传给外部服务的内容。',
            'Manage long-term memories in companion settings and app or remote permissions in Home. Revocation affects future requests. It cannot recall data already sent to a service.',
          ),
        ],
        [
          t('怎样取回本站的草稿？', 'Where are my drafts?'),
          t(
            '在同一标签页打开创作台，选回原来的题型即可恢复。纪念册单独暂存在「最后一架纸飞机」，可下载独立副本。试玩版 Nimi Home 内在 NoteGen 与 Open Notebook 编辑的笔记会暂存在当前标签页，关闭应用再打开时仍保留，点击「重新试玩」会清空；浏览器可能会清除暂存，只要还看得到内容，请先下载或复制。',
            'Return to Create in the same tab and choose the original format. Yearbook edits stay on The last paper plane, where you can download a separate copy. Notes edited in NoteGen and Open Notebook inside the Home preview stay in this tab until you reset the preview or close the tab; browser storage can be cleared, so download or copy your text first.',
          ),
          'local-notes',
        ],
        [
          t('卸载会清掉我的资料吗？', 'Does uninstalling erase my work?'),
          t(
            '用户选择的 nimi_data 默认保留。应用还可能有独立的系统存储。先备份、核对可编辑工程和依赖，再对照当前版本的卸载说明。',
            'The selected nimi_data directory is retained by default. Apps may keep separate storage. Back up work, check editable projects and dependencies, and follow instructions for your release.',
          ),
        ],
      ],
    ],
  ]
  return {
    path: 'help',
    lookup: rows.flatMap(([key, h, items]) =>
      items.map(([title, desc, id], i) => ({
        title,
        desc,
        path: 'help#' + (id || key + '-' + (i + 1)),
        kind: t('帮助', 'Help'),
        group: 'site',
        tags: [
          h,
          ...({
            'network-1': ['主电脑', 'WebRTC', '远程', 'direct access'],
            'web-failure': ['恢复模式', '网页打不开', '打不开', '无法打开', 'recovery', 'crash'],
            connection: [
              '连接失败',
              '无法连接',
              '连不上',
              '连接不上',
              '网络不通',
              '直连',
              'network',
              'offline',
              'connection failed',
            ],
            'model-cost': [
              '模型费用',
              '模型价格',
              '使用费用',
              '收费',
              '付费',
              '价格',
              '计费',
              '多少钱',
              'price',
              'pricing',
              'model cost',
              'model fees',
              'billing',
              'API key',
            ],
            'local-notes': [
              '草稿丢失',
              '找回草稿',
              '恢复草稿',
              '找回',
              '笔记',
              '丢了',
              'lost work',
              'restore draft',
            ],
            'start-1': ['显卡', 'GPU', '硬件', '配置要求'],
            'exit-2': ['撤销授权', '退出', '解绑', '取消授权', 'revoke access', 'revoke permission'],
          }[id || key + '-' + (i + 1)] || []),
        ].join(' '),
      })),
    ),
    title,
    desc,
    body: `<div class="wrap block">${lead('Nimi Home', title, desc, line('download') + line('home') + line(docs + 'guide/connection', t('排障文档', 'Troubleshooting'), 'out'))}
 <nav class="help-index" aria-label="${t('按问题查找', 'Browse topics')}">${join(rows, ([key, h]) => line('#' + key, h, 'down'))}</nav>
 <div class="help-list">${join(rows, ([key, h, items]) => `<section id="${key}"><h2>${h}</h2><div>${join(items, ([q, a, id], i) => details(q, `<p>${a}</p><div class="actions">${id === 'local-notes' ? line('create#draft', t('我的草稿', 'My drafts')) + line('works/paper-plane', t('最后一架纸飞机', 'The last paper plane')) : id === 'connection' || id === 'web-failure' ? line(docs + 'guide/connection', t('检查连接', 'Check the connection')) : id === 'model-cost' ? line('trust#provider', t('服务与费用', 'Costs & services')) + line(docs + 'guide/models', t('选择模型', 'Choose a model')) : key === 'exit' ? line(docs + 'guide/privacy', t('数据与退出', 'Data and exit')) : key === 'start' ? line(docs + 'guide/install', t('检查安装步骤', 'Check installation steps')) : ''}${copy(t('复制这条帮助', 'Copy link to answer'), id || key + '-' + (i + 1))}</div>`, id || key + '-' + (i + 1)))}</div></section>`)}</div>
 ${row(docs + 'guide/continue', t('工作突然中断了', 'When work is interrupted'), t('先保留现场，再区分模型、设备与账号出了什么问题。', 'Preserve your work, then check the provider, device and account.'))}
 ${row(docs + 'guide/leave', t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi'), t('按材料试着带走、重开和再编辑。', 'Check what you can keep, reopen and edit.'))}
 ${row('code-signing#uninstallation', t('卸载、验证与历史版本', 'Uninstalling & older versions'), labels['code-signing'])}
 ${row(homeRepo + '/issues', t('报告软件问题', 'Report an issue'), t('公开提问前请去掉个人路径、凭据和私密资料。', 'Remove personal paths, credentials and private material before posting.'))}
 ${row(homeRepo + '/security/advisories/new', t('私下报告漏洞', 'Report a vulnerability privately'), 'security@nimi.ai')}</div>`,
  }
}
