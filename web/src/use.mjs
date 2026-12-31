import { reuse } from './reuse.mjs'
import { everyday } from './exhibits.mjs'
import { homeDesk } from './experiences.mjs'
import { lang, t, url, docs, labels, account, homeRepo } from './data.mjs'
import {
  lead,
  esc,
  join,
  link,
  pill,
  line,
  actionLinks,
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
      t(' 或更高版本', ' or later')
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
      '浏览器是操作界面。需要本机 AI 服务的请求由已绑定的主电脑处理。请确认电脑上的 Nimi Home 与本地服务正在运行、登录的是同一账号、网页来源已在主电脑获准，网络允许直连。暂时没有中继兜底。',
      'Your browser provides the interface. The bound computer handles requests that need your local Nimi service. Keep Nimi Home and its local service running, sign into the same account, approve the web origin on that computer and check direct network reachability. No relay is available.',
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
 <div class="notice-text">${mac ? t('已签名并公证，内置 Nimi Home 桌面端与本地运行环境。装好后可在应用内一键安装各类独立软件；首次打开需联网登录。', 'Signed and notarized PKG including Nimi Home and its local service. Install individual apps on demand inside Home; first launch requires online browser sign-in.') : t('公开 Beta 版，暂未附带 Windows 代码签名。首次打开可能出现系统安全提示，可展开下方核对 SHA-256 摘要；首次启动需联网登录。', 'Public Beta EXE without Windows Authenticode signing yet. Windows SmartScreen may prompt—expand below to verify SHA-256. First launch requires online browser sign-in.')}</div>
 <strong data-requirement></strong>
 ${release.available ? `<a class="pill" data-installer href="${esc(a.url)}">${t('下载', 'Download')} .${a.name.split('.').pop()}</a>` : ''}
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
    '免费、开源的个人 AI 桌面端。装好后配一个本地或云端模型，就能直接对话，或在里面一键安装各类开源 AI 应用。',
    'Free, open-source personal AI for your computer. Set up a local or cloud model once to chat directly or install open-source AI apps in one click.',
  )
  const meta = {
    root: url(''),
    available: release.available,
    expiry: release.expiry,
    requirements: requirements(),
    home: release.version,
    docs,
  }
  return {
    path: 'download',
    title,
    desc,
    cover: '/art/parcel.webp',
    body: `
 <section class="mint start-here"><div class="wrap">
 <div class="package-title"><span class="eyebrow">${t('免费开源 · 桌面端', 'Free & open source · Desktop')}　v${release.version} ${release.channel}</span><h1>${title}</h1><p>${desc}</p>
 <div class="actions">${actionLinks(
    line('#setup', t('安装与首次打开', 'First launch steps'), 'down'),
    line('home#desktop', t('Nimi Home 界面演示', 'Nimi Home UI tour')),
  )}</div></div>
 <div class="ornament">${img('/art/parcel.webp', '', 'art', true)}</div></div></section>
 <aside class="wrap phone-next"><b>${t('准备在电脑上安装？', 'Installing on your computer?')}</b><p>${t('用浏览器的分享功能把这页发到电脑上，已选的应用和语言会保留。', 'Use your browser’s Share menu to send this page to your computer. It keeps your app and language selections.')}</p></aside>
 <section class="wrap get-page" id="packages">
 <div id="return-app" hidden></div>
 <aside id="expired" class="note" ${release.available ? 'hidden' : ''}>${t('此版本的下载资料需要重新核对。', 'These download details need a fresh check.')} ${line(homeRepo + '/releases', t('查看官方发行', 'See releases'), 'out')}</aside>
 <div class="downloads">${installer('mac')}${installer('windows')}</div>
 <p class="signin-why">${t('为什么首次打开需联网登录？仅用于验证你的 Nimi 账号与远程直连身份；完成之后，本地模型、应用数据与文件始终留在你自己的电脑上。', 'Why does first launch require online sign-in? Only to verify your Nimi account and direct remote-access identity—your local models, app data and files stay on your computer.')}</p>
 <div class="actions">${actionLinks(
    line(release.page, t('发行说明与文件', 'Release notes & files'), 'out'),
    line(homeRepo + '/releases', t('全部版本', 'All versions'), 'out'),
    line('code-signing#verification', t('校验与签名说明', 'Verification & signing')),
    line('help#start', t('安装帮助', 'Installation help')),
  )}</div>
 <p id="resources" class="fine">${t('版本资料更新于', 'Release checked on')} ${release.asOf} · ${t('暂不提供 Intel Mac、Windows ARM、Linux 或手机安装包。', 'No installer for Intel Macs, Windows on ARM, Linux or phones.')}</p></section>
 <section class="wrap install-desk" id="check">
 <div data-check>
 <div><h2>${t('可选 · 核对设备兼容性', 'Optional · Check compatibility')}</h2><small>${t('不确定系统版本或某款桌面应用是否支持你的电脑？可在这里快速核对。', 'Not sure whether your OS or a desktop app is compatible? Run a quick check here.')}</small></div>
 <div class="check-pick">${control('device', { mac: 'Mac · Apple silicon', windows: 'Windows · x64', intel: 'Mac · Intel', linux: 'Linux', phone: t('只有手机或平板', 'Phone or tablet only'), other: t('还不确定', 'Not sure') }, t('选择设备', 'Choose a device'))}
 <div data-ver hidden><p></p>${control('version', { yes: t('达到最低版本', 'Meets the minimum'), no: t('系统版本较低', 'Older system'), maybe: t('暂时不确定', 'Not sure') }, t('确认系统版本', 'OS version'))}</div>
 <label class="tick"><input type="checkbox" name="offline">${t('首次使用就需要完全离线', 'I must start offline')}</label></div>
 <div><div class="outcome" aria-live="polite">${t('在 Mac 上查看「关于本机」。在 Windows 上，打开「设置 → 系统 → 关于」。', 'Check About This Mac or open Settings → System → About on Windows.')}</div><button class="line" data-reset-check hidden></button></div></div>
 </section>
 <details class="wrap update-guide" id="upgrade"><summary>${t('更新、修复或卸载现有安装？先保存工作并保护本地数据。', 'Updating, repairing or uninstalling? Save your work and protect local data first.')}${I('plus')}</summary><p>${t('使用完整安装包更新或修复前，请结束运行中的任务，导出重要应用工程并退出 Home 与所有 Nimi 应用；安装后用同一系统用户重新打开，切勿降级已迁移的资料目录或跨账号复制数据库。卸载仅移除程序与系统辅助项，默认保留你选择的本地数据目录（nimi_data）、模型与已安装应用。', 'Before updating or repairing with a full installer, finish active tasks, export important app projects, and quit Home and all Nimi apps. Reopen as the same OS user—never downgrade a migrated store or copy protected databases across accounts. Uninstalling removes program files and helpers while preserving your selected nimi_data folder, models and installed apps by default.')}</p>${line(docs + 'guide/upgrade', t('更新、修复与卸载指南', 'Update, repair & uninstall guide'))}</details>
 <script id="installer-data" type="application/json">${JSON.stringify(meta).replaceAll('<', '\\u003c')}</script><script type="module" src="/start.js"></script>
 ${panel('setup', t('第一次打开', 'First launch'), '', steps(setup()) + `<div class="actions">${actionLinks(
    line(docs + 'guide/install', t('逐步安装指南', 'Installation guide')),
    line(docs + 'guide/models#reply', t('试一句', 'Get a first reply')),
    line('home#reuse', t('看看两款应用如何共用模型', 'Reuse models across apps')),
    line('apps'),
  )}</div>`)}
 ${callout(t('已经装好了？', 'Already installed?'), t('登录账号中心管理已连接的电脑和接入的网页应用。', 'Sign in to manage your connected computer and approved web apps.'), pill(new URL(account).origin + '/account/apps?lang=' + lang, t('登录账号中心', 'Sign in to Account'), '') + actionLinks(line('help#network', t('检查连接', 'Check connection'))), 'sky')}`,
  }
}

export function homeTour() {
  const title = 'Nimi Home',
    desktopApps = link('apps?platform=desktop#browse', t('百款 AI 应用', '100 AI apps')),
    desc = t(
      '免费开源的电脑端个人 AI 中心：统一管理本地与云端模型、一键安装各类 AI 应用，并和你的 AI 伙伴日常聊天。',
      'Free, open-source personal AI home for your computer—manage local and cloud models, install apps in one click, and chat with your AI companions.',
    )
  return {
    path: 'home',
    title,
    desc,
    cover: '/art/island-1.webp',
    body: `<section id="real-home" class="banner sky compact"><div class="wrap split"><div>${lead(
      t('免费开源 · macOS 和 Windows', 'Free & open source · macOS and Windows'),
      title,
      t(
        `你电脑上的个人 AI 中心。<br>在这里管理模型，一键安装${desktopApps}，<span>和 AI 伙伴聊天。</span>`,
        `Your personal AI hub on your computer. Manage models, install any of ${desktopApps} in one click, and chat with <span>AI companions.</span>`,
      ),
    )}
 <div class="home-options">
 <div class="actions">${pill('download', t('下载 Nimi Home', 'Download Nimi Home'))}${pill('#desktop', t('交互演示', 'Interactive demo'), 'down', 'outline')}</div>
 <div class="home-signin action-links">${t('已有账号？', 'Already have an account?')} ${line(account, t('登录', 'Sign in'), 'out')}</div>
 </div></div>
 <div class="ornament"><img class="art" src="/art/island-1.webp" alt="">${I('star')}${I('star')}</div></div></section>
 ${homeDesk()}
 ${reuse()}
 <div class="wash"><div class="wrap split block"><div><h2>${t('在电脑上用，出门也能连回来看', 'Use on your PC, reach from a browser when away')}</h2><p>${t('模型、应用和本地文件都运行在你的电脑上。当你离开座位，在浏览器打开授权过的网页应用并登录同一账号，就能直连这台电脑继续工作；涉及主机管理或远程访问时，会由电脑上的 Nimi Home 弹窗请你确认。', 'Your models, apps and files live on your computer. Away from your desk, sign in from an approved web app with the same account to connect directly to your PC—sensitive management requests always require confirmation in Nimi Home.')}</p><div class="actions">${line('platform#permission', t('权限逐项控制', 'See how permissions work'))}${line('help#network', t('连接与排障', 'Connection help'))}</div></div>${steps(
   [
     [
       t('保持电脑上的 Nimi Home 运行', 'Keep Nimi Home running'),
       t(
         '在 Mac 或 Windows 电脑上装好并打开 Nimi Home，它会自动启动本地运行环境。',
         'Install and keep Nimi Home open on your Mac or Windows computer.',
       ),
     ],
     [
       t('登录同一账号并逐项授权', 'Sign in and approve per app'),
       t(
         '在网页应用登录同一个 Nimi 账号。每款应用的权限都需要你批准，随时可以在电脑上撤回。',
         'Use the same Nimi account. Approve each web app’s permissions and revoke them anytime on your PC.',
       ),
     ],
     [
       t('点对点直连你的电脑', 'Direct connection when reachable'),
       t(
         '只要网络支持直连，网页端和受支持的移动端就能直接调用你电脑上的模型和工作区，无需经过第三方中转。',
         'When your network allows a direct path, approved browsers and Android clients connect straight to your computer without a relay.',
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
 ${callout(t('把个人 AI 中心装回自己电脑', 'Bring your personal AI home'), t('免费开源，支持 macOS 与 Windows。配一次本地或云端模型，就能使用百款 AI 应用，和 AI 伙伴聊天。', 'Free & open source for macOS and Windows. Set up a local or cloud model once, choose from 100 AI apps, and chat with your AI companions.'), pill('download', t('免费下载 Nimi Home', 'Download Nimi Home free')) + actionLinks(line(account, t('已安装？前往账号中心', 'Already installed? Open Account'), 'out')), 'sky')}`,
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
            '先看主电脑上的 Nimi Home 与本地服务是否仍在运行。再比对两边登录的账号、绑定的主电脑与网页域名。在 Home 核对授权后重试。网络不能直连时，回主电脑操作。',
            'Check that Nimi Home and its local service are running. Compare the account, bound computer and site origin on both sides. Review the permission in Home and retry. If the network blocks direct access, use the computer itself.',
          ),
          'connection',
        ],
        [
          t('使用云模型会花多少钱？', 'What does a cloud model cost?'),
          t(
            '先看服务商的计费单位、套餐和额度。长文、图像和语音可能采用不同计价方式。应用的订阅或购买与模型账单分开核对。官网上的 Nimi Home 界面演示使用示例数据，不调用你的模型。',
            'Check the provider’s units, plan and limits. Long text, images and speech may be billed differently. Check any app purchases separately. The Nimi Home UI tour uses sample data and never calls your models.',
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
            '「随手写」的开头暂存在当前标签页。点「打开创作页」可以带入开头，翻看其他草稿。关页前请逐页下载，下次用「打开文字稿」继续写。便签不会下载，请另行复制。创作卡片请选回原题型，或点「打开本站草稿」。毕业纪念册可在《最后一架纸飞机》下载和载入独立副本。Nimi Home 界面演示的示例笔记会在重置演示或关页后清空，请先下载或复制。',
            'Write keeps your first line in this tab. Choose Write in Create to bring it over and browse your other drafts. Download each page before closing and use Open text to resume later. Copy notes separately. For idea cards, select the original format or open a saved draft. The last paper plane has its own editable copy. Download or copy notes from the Nimi Home tour before resetting it or closing the tab.',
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
  const answer = (key, [question, text, id], i) => {
    const target = id || key + '-' + (i + 1)
    let actions = ''
    if (id === 'local-notes') {
      actions = line('works/paper-plane', t('随手写', 'Write')) + line('create#write', t('创作页', 'Create')) +
        line('create#draft', t('我的草稿', 'My drafts')) +
        line('works/paper-plane#yearbook', t('最后一架纸飞机', 'The last paper plane'))
    } else if (id === 'connection' || id === 'web-failure') {
      actions = line(docs + 'guide/connection', t('检查连接', 'Check the connection'))
    } else if (id === 'model-cost') {
      actions = line('trust#provider', t('服务与费用', 'Costs & services')) +
        line(docs + 'guide/models', t('选择模型', 'Choose a model'))
    } else if (key === 'exit') {
      actions = line(docs + 'guide/privacy', t('数据与退出', 'Data and exit'))
    } else if (key === 'start') {
      actions = line(docs + 'guide/install', t('检查安装步骤', 'Check installation steps'))
    }
    return details(question, `<p>${text}</p>${actions ? `<div class="actions">${actions}</div>` : ''}`, target)
  }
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
    body: `<div class="wrap block">${lead(
      'Nimi Home',
      title,
      desc,
      actionLinks(line('download'), line('home'), line(docs + 'guide/connection', t('排障文档', 'Troubleshooting'), 'out')),
    )}
 <nav class="help-index action-links" aria-label="${t('按问题查找', 'Browse topics')}">${join(rows, ([key, h]) => line('#' + key, h, 'down'))}</nav>
 <div class="help-list">${join(rows, ([key, h, items]) => `<section id="${key}"><h2>${h}</h2><div>${join(items, (item, i) => answer(key, item, i))}</div></section>`)}</div>
 ${row(docs + 'guide/continue', t('工作突然中断了', 'When work is interrupted'), t('先保留现场，再区分模型、设备与账号出了什么问题。', 'Preserve your work, then check the provider, device and account.'))}
 ${row(docs + 'guide/leave', t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi'), t('按材料试着带走、重开和再编辑。', 'Check what you can keep, reopen and edit.'))}
 ${row('code-signing#uninstallation', t('卸载、验证与历史版本', 'Uninstalling & older versions'), labels['code-signing'])}
 ${row(homeRepo + '/issues', t('报告软件问题', 'Report an issue'), t('公开提问前请去掉个人路径、凭据和私密资料。', 'Remove personal paths, credentials and private material before posting.'))}
 ${row(homeRepo + '/security/advisories/new', t('安全漏洞反馈', 'Report a vulnerability privately'), 'security@nimi.ai')}</div>`,
  }
}
