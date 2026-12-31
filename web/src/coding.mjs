import { baseline, t, homeRepo, docs } from './data.mjs'
import { actionLinks, esc, line, join, I } from './view.mjs'
const guide = homeRepo + '/blob/main/app-tools/skills/nimi-app-lifecycle/'
export function coding() {
  const items = [
    {
      label: t('只读评估', 'Assess'),
      icon: 'search',
      file: 'audit',
      start: 'start/develop-with-ai#audit',
      heading: t('加一个摘要功能，成本怎么算？', 'What would a summary feature cost?'),
      example: t(
        '以选段摘要或项目里类似的功能为例，评估能否只发送用户选中的原文，沿用已有账号与存储，改用用户已配置的模型。说明如何验证切换两个兼容模型时能否沿用同一调用，断线时草稿能否保留。',
        'Consider passage summaries or a similar feature in this project. Assess sending only the selection to a user-configured model while keeping accounts and storage. Explain how to verify switching compatible models without changing the caller and preserving drafts on disconnect.',
      ),
      guide: [docs + 'build/independence#cost', t('自己估算成本', 'Estimate costs yourself')],
      desc: t(
        '挑一个类似的功能，让助手比较两种方案。用读者的 AI 能省下哪些服务开销？支持不同设备、处理授权和断线又要付出多少？只读评估不改文件。',
        'Pick a feature in your app. Weigh what you could save on inference against the work of supporting different devices, permissions and disconnects. This review leaves your files untouched.',
      ),
      brief: t(
        '请只读评估当前仓库，不改文件、不安装依赖、不运行初始化或调用业务服务。沿一条核心任务，从界面追到模型调用和数据存储。区分必须保留的体验、可选项与平台缺口，逐项列出输入、所需模型、权限、失败和取消行为。指出模型不可用、Nimi 不可用时哪些步骤仍能完成，已有文件怎样取回，哪些假设需要实测。分别列出可以省下的运营工作和新增的设备、授权与支持成本，不猜数字。给出证据和最小验证方案。',
        'Assess this repository without editing files, installing dependencies, initializing a project or calling services. Trace one core workflow from the UI to inference and storage. Separate essential behavior, optional improvements and platform gaps. Identify inputs, models, permissions, cancellation and failure paths. Separate the operations you can retire from new device, permission and support costs. Avoid invented figures. Cite evidence and propose a small test with explicit unknowns.',
      ),
      outcome: t(
        '只输出评估报告，包含撤回适配时的成本与验证方法。',
        'Report only. Cover lost access to a model or Nimi, recovery of existing files, and the cost of reversing the integration.',
      ),
    },
    {
      label: t('适配已有项目', 'Adapt'),
      icon: 'edit',
      file: 'adapt',
      start: 'start/develop-with-ai#adapt',
      heading: t('让现有功能用上用户的 AI', 'Use the reader’s AI in an existing feature'),
      example: t(
        '只挑一个文本操作，保留原有账号、数据格式和后端。说明如何让用户为该操作选择模型，列出实际发送的内容。验证拒绝授权和模型不可用时原功能的行为。',
        'Choose one text action, preserving accounts, data formats and the backend. Explain how users choose a model and which content is sent. Verify behavior when access is denied or a model is missing.',
      ),
      guide: [docs + 'build/#adopt', t('查看适配指南', 'Integration guide')],
      desc: t(
        '保留书库和账号，把“总结选段”接到读者选好的模型上。让助手先列出要改的文件和回滚方法，确认后再修改。',
        'Keep the library and accounts. Connect the summary action to the reader’s chosen model. Review the files and rollback plan before approving changes.',
      ),
      brief: t(
        '我希望首次适配现有项目。先确认已获准的修改范围，保留原仓库、界面、服务、账号与许可。检查 nimi.app.yaml（schema_version: 2）、NIMI_APP.md 和开发构建脚本；安装 App Tools 后先用 init --adopt --dry-run --json 预览变更（若尚无清单，准备含 manifest 的 JSON 并向预览与实际采用传入 --input）。审阅差异后在项目内安装匹配的 @nimiplatform/nimi-coding，再执行 init --adopt、pnpm install、sync 与 check。若项目已完成初始化，优先遵循本地指令与锁定版本，不要在日常开发前无条件重复运行 sync。',
        'Adapt this existing product within the approved scope. Preserve the repository, UI, services, accounts and license. Prepare nimi.app.yaml (schema_version: 2), NIMI_APP.md and dev/build scripts. With App Tools installed, preview init --adopt --dry-run --json first (or pass --input with a manifest JSON when creating one). After review, install the matching project-local @nimiplatform/nimi-coding, then run init --adopt, pnpm install, sync and check. In an already initialized project, follow its local instructions and locked versions without running sync unconditionally before routine development.',
      ),
      outcome: t(
        '先展示将要改动的文件与回滚方式，等我确认后再执行适配。',
        'Show the affected files and rollback steps first. Wait for my approval before applying changes.',
      ),
      preview: {
        note: t(
          '先安装 App Tools，准备 v2 应用清单、NIMI_APP.md 和开发构建脚本。若用外部 JSON 生成清单，预览和正式适配都要带上 --adopt --input <file>。',
          'Install App Tools and prepare a v2 manifest, NIMI_APP.md and dev/build scripts. For an external JSON manifest, pass --adopt --input <file> to both the preview and the actual adoption.',
        ),
        command: 'pnpm exec nimi-app init --adopt --dry-run --json',
      },
      command: `pnpm exec nimi-app init --adopt
pnpm install
pnpm exec nimi-app sync
pnpm exec nimi-app check`,
      check: t(
        `确认预览中的改动，在项目内安装匹配的 @nimiplatform/nimi-coding（>= ${baseline.tools['nimi-coding']}）后，再运行以下命令。它们会修改项目文件并安装依赖。`,
        `Review the changes and install the matching project-local @nimiplatform/nimi-coding (>= ${baseline.tools['nimi-coding']}) before continuing. These commands modify project files and install dependencies.`,
      ),
    },
    {
      label: t('新建应用', 'New app'),
      icon: 'plus',
      file: 'create',
      start: 'start/develop-with-ai#create',
      more: 'start/create-an-app',
      heading: t('从桌面和网页两个入口起步', 'Start with desktop and web'),
      example: t(
        '如果要复现阅读器示例，使用 managed-web,web 双端模板。先验证同一选段可以用两种兼容模型生成摘要，再按需要加入批注的显式保存和读回。网页端和桌面端分别验证。',
        'For the reader example, start with managed-web,web. Test one passage with two compatible models, then optionally implement explicit note saving and retrieval. Test the two clients separately.',
      ),
      guide: [docs + 'start/create-an-app', t('运行入门模板', 'Run the starter')],
      desc: t(
        '用双端模板创建新项目。先让读者选好模型、收到第一条回复，再按需要加入保存和读回批注的功能。',
        'Create both entry points with one starter. Let a reader choose a model and get a first reply, then add note storage if needed.',
      ),
      brief: t(
        '把我的想法做成一个只解决一件事的 Nimi 应用。先说明目标用户、输入、输出和一次可检查的验收。根据实际需求选择 carrier。在新目录用匹配版本的 nimi-app create 起步，安装依赖后依次 init、sync、check，补上一个业务测试。保留未登录、模型缺失、取消与恢复的处理。需要真实 Home 验证时列出步骤，不代我登录或发布。',
        'Build a small Nimi app for my idea. Start with one audience, input, output and measurable acceptance test. Select an appropriate carrier. Scaffold in a new directory with a compatible nimi-app create. Install dependencies, run init, sync and check, then add a business test. Handle signed-out users, missing models, cancellation and recovery. Describe the Home checks without signing in or publishing on my behalf.',
      ),
      outcome: t(
        '先问我具体想法、项目名和准备支持的设备。',
        'First ask for the idea, project name and target devices.',
      ),
      command: `pnpm dlx --package=@nimiplatform/app-tools@${baseline.tools['app-tools']} nimi-app create --dir field-notes --carrier managed-web,web --app-id org.example.fieldnotes --version 0.1.0 --title "Field Notes" --package-name field-notes --author "Your team"
cd field-notes
pnpm install
pnpm exec nimi-app init
pnpm exec nimi-app sync
pnpm exec nimi-app check
pnpm exec nimi-app test
pnpm exec nimi-app build`,
      check: t(
        '先替换名称、ID 和作者，确认创建清单后再执行后续命令。通过检查后，在兼容的 Home 中登录并开启开发者模式，分别验证桌面和网页入口。',
        'Replace the name, ID and author. Confirm the file preview before continuing. After the checks, sign in to a compatible Home, enable developer mode and test both entry points.',
      ),
    },
    {
      label: t('网页与主电脑', 'Web to PC'),
      icon: 'world',
      file: 'acceptance-web',
      start: 'start/connect-web-app#guest',
      more: 'start/connect-web-app',
      heading: t('从访客草稿到主电脑', 'From guest draft to saved note'),
      guide: [docs + 'start/connect-web-app', t('Web 接入指南', 'Web guide')],
      example: t(
        '若开放访客预览，验证拒绝授权仍可编辑、登录不会自动交出草稿。只有在用户要求保存后才写入主电脑，确认桌面版可读回。摘要请求只含选段，批注另行保存。',
        'If guest preview is enabled, verify that a denied connection leaves drafts editable and sign-in alone sends no draft. Save only on request and check that the desktop app can read the note. Keep notes out of passage summary requests.',
      ),
      desc: t(
        '托管网页默认要求登录。检查能否像示例一样开放访客预览，在保存批注或使用 AI 时再请求登录和授权。',
        'Hosted apps require sign-in by default. Check whether you can offer a guest preview and ask for sign-in and consent when someone saves a note or uses AI.',
      ),
      brief: t(
        '请审查此应用的 Web 入口。在作者确认面向访客开放的功能之前，保留 auth-required。若作者选择 guest-preview，按版本核实载体和 access_mode。设计无账号冷启动、需要私人资料时的提示、登录后主电脑直连、来源未授权、掉线与取消恢复。不得把示例数据写成用户数据。记录访客输入何时可预览、由谁确认交接以及失败如何保留。',
        'Review this app’s web entry. Keep auth-required until the author defines the public surface. For guest-preview, verify carrier and access_mode against the selected release. Test a cold guest session, requests for private data, sign-in, direct connection, denied origin, disconnect and cancellation. Never treat demo data as user data. Identify when guests can inspect, confirm or recover their work.',
      ),
      outcome: t(
        '用两次独立访问验证匿名和登录边界，记录每次请求的授权结果。',
        'Test guest and signed-in access separately. Record consent boundaries for each action.',
      ),
      command: 'pnpm exec nimi-app dev --platform web',
      check: t(
        '需配置 web 载体和开发命令，在已登录的 Home 启用开发者模式。访客权限按发行版本另行验证。',
        'Configure the web carrier and development command, then sign in to Home and enable developer mode. Verify guest access separately in the release.',
      ),
    },
    {
      label: t('发布前核对', 'Release checks'),
      icon: 'check',
      file: 'release',
      start: 'start/develop-with-ai#ship',
      heading: t('发布前还缺什么？', 'What’s missing for release?'),
      guide: [docs + 'start/develop-with-ai#ship', t('发布前检查指南', 'Release guide')],
      desc: t(
        '让助手分别检查应用和目录素材，列出阻碍发布的问题和待验证项。只做检查，不上传、不打标签、不发布。',
        'Ask your assistant to check the app and its listing separately and flag blockers and unverified items. The review excludes uploads, tags and publication.',
      ),
      brief: t(
        '请按发布指南只做发行前核对。对照实际构建目标检查清单、版本、许可、来源、安全与存储声明、图文和中英文介绍。按适用范围运行静态检查与已有测试，分清桌面包、Web 入口和目录素材，报告阻断项与尚未验证的内容。不要上传、打标签、发布或操作生产账号。',
        'Run a preflight review only. Check the manifest, version, license, origin, safety and storage declarations, images and both languages against actual targets. Run appropriate static checks and existing tests. Distinguish desktop, web and storefront artifacts. Report blockers and missing evidence. Do not upload, tag, publish or use production accounts.',
      ),
      outcome: t(
        '逐项列出可复现的核对证据和未验证项。',
        'Return reproducible evidence and the checks still outstanding.',
      ),
      command:
        'pnpm exec nimi-app check --production\npnpm exec nimi-app check --storefront --production --json',
      check: t(
        '应用与目录材料分开检查，发行前仍需真机验收。',
        'Check the app and its storefront separately. Test the release on its target device.',
      ),
    },
  ]
  return `<section class="wrap block maker-brief" id="adapt">
    <h2 id="brief-title">${t('从一个功能开始。', 'Start with one feature.')}</h2>
    <p>${t('选一件你想做的事。可以自己跟着指南动手，也可以把提示词交给 AI 编程助手。', 'Pick a task. Follow the guide yourself or copy the prompt for your coding assistant.')}</p>
    <div class="brief-tabs">
      <div class="tabs" role="group" aria-labelledby="brief-title">
        ${join(items, ({ label, icon }, i) => `<button type="button" aria-pressed="${i === 0}" aria-controls="brief-${i}" data-tab="task${i}">${I(icon)}${label}${I('right')}</button>`)}
      </div>
      ${join(items, taskPane)}
      <div class="brief-links">${actionLinks(
        line(docs + 'start/develop-with-ai', t('更多提示词', 'More prompts'), 'out'),
        line(docs + 'agent', t('AI 助手指南', 'Agent guide'), 'out'),
      )}</div>
    </div>
  </section>`
}

function taskPane(task, i) {
  const { heading, desc, brief, outcome, file, start, more } = task
  const ref = guide + 'references/' + file + '.md'
  const prompt = [
    brief,
    task.example,
    outcome,
    t(
      `先阅读 ${docs}agent 和 ${docs + start}，再核对项目许可、锁文件与当前可用命令。`,
      `Read ${docs}agent and ${docs + start} first, then verify project permissions, lockfiles and available CLI commands.`,
    ),
    t(
      '已初始化的项目优先遵循与项目所用 App Tools 版本匹配的本地 .agents/skills/nimi-app-lifecycle/SKILL.md。以下主仓链接指向上游最新参考资料。',
      'In initialized projects, prioritize the local .agents/skills/nimi-app-lifecycle/SKILL.md matched to the installed App Tools version. The repository link points to the latest upstream reference.',
    ) +
      '\n' +
      ref +
      (more ? '\n' + docs + more : ''),
  ]
    .filter(Boolean)
    .join('\n\n')

  return `<div class="lab brief-pane" id="brief-${i}" data-pane="task${i}" ${i ? 'hidden' : ''} role="region" aria-labelledby="brief-heading-${i}">
    <h3 id="brief-heading-${i}">${esc(heading)}</h3>
    <p>${esc(desc)}</p>
    <div class="brief-start">
      <button type="button" class="pill" data-clipboard="instruction${i}">${t('复制提示词', 'Copy prompt')}</button>
      ${line(...task.guide, 'out')}
    </div>
    <details>
      <summary>${t('查看完整提示词', 'View full prompt')}${I('plus')}</summary>
      <div class="brief-prompt" id="instruction${i}">${esc(prompt)}</div>
      ${actionLinks(
        line(ref, t('任务指南', 'Task guide'), 'out'),
        more
          ? line(docs + more, t('技术文档', 'Documentation'), 'out')
          : line(guide + 'SKILL.md', t('生命周期指南', 'Lifecycle guide'), 'out'),
      )}
    </details>
    ${task.command ? taskCommands(task, i) : ''}
  </div>`
}

function commandBlock(note, command, id, label) {
  return `<div class="brief-command">
    <p>${esc(note)}</p>
    <pre id="${id}">${esc(command)}</pre>
    <button type="button" data-clipboard="${id}" class="line">${label}${I('copy')}</button>
  </div>`
}

function taskCommands({ preview, command, check }, i) {
  const version = t(
    `示例使用 App Tools ${baseline.tools['app-tools']}，需要 Node.js 24.24.0 或更高的 24.x 版本。已有项目先核对锁文件和 Home、SDK、App Shell 的兼容性。`,
    `These commands use App Tools ${baseline.tools['app-tools']} with Node.js 24.24.0 or later in the 24.x series. For existing projects, check the lockfile and compatibility with Home, the SDK and App Shell.`,
  )
  return `<details>
    <summary>${t('命令与环境要求', 'Commands and requirements')}${I('plus')}</summary>
    <p>${esc(version)}</p>
    ${preview ? commandBlock(preview.note, preview.command, 'preview' + i, t('复制预览命令', 'Copy preview command')) : ''}
    ${commandBlock(check, command, 'cmd' + i, preview ? t('复制适配命令', 'Copy adoption commands') : t('复制命令', 'Copy commands'))}
    ${actionLinks(
      line(docs + 'start/install', t('配置开发环境', 'Set up your environment'), 'out'),
      line(docs + 'guide/versions', t('版本兼容性', 'Version compatibility'), 'out'),
    )}
  </details>`
}
