import { baseline, t, homeRepo, docs } from './data.mjs'
import { esc, link, line, join, I, copy } from './view.mjs'
const guide = homeRepo + '/blob/main/app-tools/skills/nimi-app-lifecycle/'
export function coding() {
  const items = [
    [
      'audit',
      t('只读评估', 'Assess'),
      t('先决定值不值得接入', 'Decide whether to integrate'),
      t(
        '适合已有仓库，还没做技术选择的人。只读评估不需要安装 Home。',
        'For an existing repository. No Home installation is necessary for a read-only assessment.',
      ),
      t(
        '请只读评估当前仓库，不改文件、不安装依赖、不运行初始化或调用业务服务。沿一条核心任务，从界面追到模型调用和数据存储。区分必须保留的体验、可选项与平台缺口，逐项列出输入、所需模型、权限、失败和取消行为。指出模型不可用、Nimi 不可用时哪些步骤仍能完成，已有文件怎样取回，哪些假设需要实测。分别列出可以省下的运营工作和新增的设备、授权与支持成本，不猜数字。给出证据和最小验证方案。',
        'Assess this repository without editing files, installing dependencies, initializing a project or calling services. Trace one core workflow from the UI to inference and storage. Separate essential behavior, optional improvements and platform gaps. Identify inputs, models, permissions, cancellation and failure paths. Separate the operations you can retire from new device, permission and support costs. Avoid invented figures. Cite evidence and propose a small test with explicit unknowns.',
      ),
      'audit',
      '',
      t('产物是一份有证据的接入判断。', 'Deliver a decision with evidence.'),
    ],
    [
      'adapt',
      t('适配已有项目', 'Adapt'),
      t('保留原来的产品', 'Keep the original product'),
      t(
        '先安装 App Tools，准备 v2 应用清单、NIMI_APP.md 与开发构建脚本，再用 init --adopt 预览接入变更。',
        'Install App Tools, prepare a v2 manifest, NIMI_APP.md and scripts, then preview adoption without overwriting existing files.',
      ),
      t(
        '我希望首次适配现有项目。先确认已获准的修改范围，保留原仓库、界面、服务、账号与许可。检查 nimi.app.yaml（schema_version: 2）、NIMI_APP.md 和开发构建脚本；安装 App Tools 后先用 init --adopt --dry-run --json 预览变更（若尚无清单，准备含 manifest 的 JSON 并向预览与实际采用传入 --input）。审阅差异后在项目内安装匹配的 @nimiplatform/nimi-coding，再执行 init --adopt、pnpm install、sync 与 check。若项目已完成初始化，优先遵循本地指令与锁定版本，不要在日常开发前无条件重复运行 sync。',
        'Adapt this existing product within the approved scope. Preserve the repository, UI, services, accounts and license. Prepare nimi.app.yaml (schema_version: 2), NIMI_APP.md and dev/build scripts. With App Tools installed, preview init --adopt --dry-run --json first (or pass --input with a manifest JSON when creating one). After review, install the matching project-local @nimiplatform/nimi-coding, then run init --adopt, pnpm install, sync and check. In an already initialized project, follow its local instructions and locked versions without running sync unconditionally before routine development.',
      ),
      'adapt',
      `pnpm exec nimi-app init --adopt --dry-run --json
pnpm exec nimi-app init --adopt
pnpm install
pnpm exec nimi-app sync
pnpm exec nimi-app check`,
      t(
        '首次接入前需准备 NIMI_APP.md 与匹配的项目本地 @nimiplatform/nimi-coding（>= 0.7.1）。若使用外部 JSON 生成清单，预览和正式采用均需携带 --adopt --input <file>。',
        'Requires NIMI_APP.md and project-local @nimiplatform/nimi-coding (>= 0.7.1). When supplying a JSON input file, pass --adopt --input <file> to both preview and apply.',
      ),
    ],
    [
      'create',
      t('新建应用', 'Create'),
      t('先把一件事做完', 'Build one complete task'),
      t(
        '示例创建托管桌面应用。请替换名称、ID 和作者，核对本机的版本要求。',
        'This example creates a managed desktop app. Replace its name, ID and author, and check local version requirements.',
      ),
      t(
        '把我的想法做成一个只解决一件事的 Nimi 应用。先说明目标用户、输入、输出和一次可检查的验收。根据实际需求选择 carrier。在新目录用匹配版本的 nimi-app create 起步，安装依赖后依次 init、sync、check，补上一个业务测试。保留未登录、模型缺失、取消与恢复的处理。需要真实 Home 验证时列出步骤，不代我登录或发布。',
        'Build a small Nimi app for my idea. Start with one audience, input, output and measurable acceptance test. Select an appropriate carrier. Scaffold in a new directory with a compatible nimi-app create. Install dependencies, run init, sync and check, then add a business test. Handle signed-out users, missing models, cancellation and recovery. Describe the Home checks without signing in or publishing on my behalf.',
      ),
      'create',
      `printf 'y\\n' | pnpm dlx --package=@nimiplatform/app-tools@${baseline.tools['app-tools']} nimi-app create --dir field-notes --carrier managed-web --app-id org.example.fieldnotes --version 0.1.0 --title "Field Notes" --package-name field-notes --author "Your team"
cd field-notes
pnpm install
pnpm exec nimi-app init
pnpm exec nimi-app sync
pnpm exec nimi-app check
pnpm exec nimi-app test
pnpm exec nimi-app build`,
      t(
        '通过检查后，在已登录且开启开发者模式的兼容 Home 上验证。',
        'After static checks, test with a compatible Home in developer mode.',
      ),
    ],
    [
      'web',
      t('访客体验', 'Guest access'),
      t('在登录之前能做什么？', 'What can guests do?'),
      t(
        '由应用作者决定公开范围。先划出一个只用公开材料就能完成的动作，再为私人资料和模型设置明确入口。',
        'The author decides what to expose. Start with one action using public material. Keep private data and model requests behind an explicit transition.',
      ),
      t(
        '请审查此应用的 Web 入口。在作者确认面向访客开放的功能之前，保留 auth-required。若作者选择 guest-preview，按版本核实载体和 access_mode。设计无账号冷启动、需要私人资料时的提示、登录后主电脑直连、来源未授权、掉线与取消恢复。不得把示例数据写成用户数据。记录访客输入何时可预览、由谁确认交接以及失败如何保留。',
        'Review this app’s web entry. Keep auth-required until the author defines the public surface. For guest-preview, verify carrier and access_mode against the selected release. Test a cold guest session, requests for private data, sign-in, direct connection, denied origin, disconnect and cancellation. Never treat demo data as user data. Identify when guests can inspect, confirm or recover their work.',
      ),
      'acceptance-web',
      'pnpm exec nimi-app dev --platform web',
      t(
        '需配置 web 载体和开发命令，在已登录的 Home 启用开发者模式。访客权限按发行版本另行验证。',
        'Requires the web carrier and development command. A visible development UI does not establish guest access in a release.',
      ),
    ],
    [
      'release',
      t('发布前核对', 'Preflight'),
      t('让陌生人能判断', 'Make a release inspectable'),
      t(
        '准备应用说明、图标、版本、许可与目标平台。这里止于检查，不会提交任何发布。',
        'Review descriptions, icon, version, license and targets. This step stops before publication.',
      ),
      t(
        '请按发布指南只做发行前核对。对照实际构建目标检查清单、版本、许可、来源、安全与存储声明、图文和中英文介绍。按适用范围运行静态检查与已有测试，分清桌面包、Web 入口和目录素材，报告阻断项与尚未验证的内容。不要上传、打标签、发布或操作生产账号。',
        'Run a preflight review only. Check the manifest, version, license, origin, safety and storage declarations, images and both languages against actual targets. Run appropriate static checks and existing tests. Distinguish desktop, web and storefront artifacts. Report blockers and missing evidence. Do not upload, tag, publish or use production accounts.',
      ),
      'release',
      'pnpm exec nimi-app check --production\npnpm exec nimi-app check --storefront --production --json',
      t(
        '应用与目录材料分开检查，发行前仍需真机验收。',
        'Check the app and its storefront separately. Test the release on its target device.',
      ),
    ],
  ]
  const version = t(
    '命令使用 App Tools ' +
      baseline.tools['app-tools'] +
      '，要求 Node.js 24.24.0 或更高的 24.x 版本。已有项目先核对锁文件和 Home、SDK、App Shell 的兼容性。',
    'These commands use App Tools ' +
      baseline.tools['app-tools'] +
      ' with Node.js 24.24.0 or later in the 24.x series. For existing projects, check the lockfile and compatibility with Home, the SDK and App Shell.',
  )
  return `<section class="wrap block maker-brief" id="adapt"><span class="eyebrow">AI Coding　 /　@nimiplatform/app-tools</span>
 <h2>${t('你准备从哪里开始？', 'What are you building?')}</h2><p class="deck">${version}</p><div class="actions">${line(docs + 'start/develop-with-ai', t('按阶段选提示词', 'All seven tasks'))}${line(docs + 'agent', t('给 AI 的入口', 'Agent bootstrap'))}${line(docs + 'guide/versions', t('版本搭配', 'Version matrix'))}</div>
 <div class="brief-tabs"><div class="tabs">${join(items, ([, label], i) => `<button aria-pressed="${i === 0}" data-tab="task${i}">${label}</button>`)}</div>
 ${join(items, ([id, , heading, desc, brief, file, command, check], i) => {
   const start =
     id === 'web'
       ? docs + 'start/connect-web-app#guest'
       : docs + 'start/develop-with-ai#' + (id === 'release' ? 'ship' : id)
   const ref = guide + 'references/' + file + '.md'
   const more =
     id === 'web' ? docs + 'start/connect-web-app' : id === 'create' ? docs + 'start/create-an-app' : ''
   const extra =
     id === 'audit'
       ? t(
           '只输出评估报告，包含撤回适配时的成本与验证方法。',
           'Report only. Cover lost access to a model or Nimi, recovery of existing files, and the cost of reversing the integration.',
         )
       : id === 'web'
         ? t(
             '用两次独立访问验证匿名和登录边界，记录每次请求的授权结果。',
             'Test guest and signed-in access separately. Record consent boundaries for each action.',
           )
         : id === 'adapt'
           ? t('先展示将要改动的文件与回滚方式。', 'List the affected files and rollback steps first.')
           : id === 'create'
             ? t(
                 '先问我具体想法、项目名和准备支持的设备。',
                 'First ask for the idea, project name and target devices.',
               )
             : t(
                 '逐项列出可复现的核对证据和未验证项。',
                 'Return reproducible evidence and the checks still outstanding.',
               )
   return `<div data-pane="task${i}"  ${i ? 'hidden' : ''} class="split brief-pane"><div><h3>${heading}</h3><p>${desc}</p>
   <div class="actions">${line(ref, t('对应操作指南', 'Task guide'), 'out')} ${more ? line(more, t('技术文档', 'Documentation'), 'out') : line(guide + 'SKILL.md', t('生命周期指南', 'Lifecycle guide'), 'out')}</div>
   ${command ? `<details><summary>${t('查看命令', 'See commands')} ${I('plus')}</summary><pre id="cmd${i}">${esc(command)}</pre><button data-clipboard="cmd${i}" class="line">${t('复制命令', 'Copy commands')}${I('copy')}</button></details>` : ''}
   <small>${check}</small><div class="brief-links">${line(docs + 'start/install', t('开发环境与版本', 'Environment & versions'), 'out')}${copy(t('分享这项任务', 'Link to task'), 'adapt')}</div></div><div class="lab">
   <span class="eyebrow">${t('交给你的编程工具', 'Brief for your coding assistant')}</span>
   <div id="instruction${i}"><p>${brief} ${extra}</p><p>${t('先阅读', 'Read first')} ${docs}agent · ${start} ${t('，再核对项目许可、锁文件与当前可用命令。', 'and verify project permissions, lockfiles and available CLI commands.')}</p><p>${t('已初始化项目优先以本地 .agents/skills/nimi-app-lifecycle/SKILL.md（与项目已安装 App Tools 版本一致）为准；下方主仓链接反映上游最新工作区参考。', 'In an initialized project, prioritize its local .agents/skills/nimi-app-lifecycle/SKILL.md (matched to the installed App Tools version); the monorepo links below track the latest upstream workspace reference.')}<br>${ref}${more ? '<br>' + more : ''}</p></div>
   <button class="pill" data-clipboard="instruction${i}">${t('复制任务说明', 'Copy brief')} ${I('copy')}</button></div></div>`
 })}</div></section>`
}
