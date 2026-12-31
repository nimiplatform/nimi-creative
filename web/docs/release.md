# Nimi Home 0.4.0 Beta · 公开站与手册

2026 年 12 月 24 日　[逐项事实](release-facts.md)　[验收](acceptance.md)　[正式交接](handoff.md)　[Docs](../../docs/README.md)

工程与公开发行同时在变。这一版按发布证据接收 Home、桌面应用、网页应用、工具链和 Docs。它们各自有版本。交接摘要、实际公开入口、正式发布权限也各自独立。

本轮交付状态看[收尾验收](acceptance.md)和[集成条件](handoff.md)。每次执行 `npm run release`，构建前后都需重新核对在线资料。`test:contract` 会自动比对两种语言的完整桌面组合，`test:value` 另需两站联动服务并会核对实际点击和下载内容。预览的普通点击会接到本地手册端口，链接本身仍保留正式域名。

## 先走一遍

- [在 NoteGen 之前](http://localhost:4414/zh/apps/note-gen/)读免登录能力说明，进入正式网页版编辑并导出 Markdown；若想整体了解桌面环境，可从首页或 `/zh/home/` 打开 Nimi Home 试玩。两者没有账号或文稿同步。
- [从 Open Notebook 开始](http://localhost:4414/zh/apps/open-notebook/)。检查版别、上游、桌面与网页的模型要求。去下载页核对设备兼容性并获取 Nimi Home，保留原应用地址，再进入[读一页书](http://localhost:4417/zh/guide/notebook)。已经装好 Home 的用户可以跳过下载安装。
- [切换文字模型](http://localhost:4414/zh/platform/#switch)。单独选定 NoteGen，再切换主电脑默认项。留意下一次请求的去处，以及切换不会帮人解决的资料搬迁问题。
- [只读评估](http://localhost:4414/zh/developers/#adapt)面向已有产品。[从空目录开始](http://localhost:4417/zh/start/create-an-app)面向已授权创建的项目。新会话可以从 [llms.txt](http://localhost:4417/llms.txt) 找到 [Agent Bootstrap](http://localhost:4417/zh/agent)、[版本表](http://localhost:4417/versions.json) 和对应的 Markdown。

## 发布文件与输入

| 负责的事实 | 进入正式工程的位置 | 复核方法 |
| --- | --- | --- |
| Home 发行版本、通道、目标、最低系统、文件大小、摘要、有效期 | [双目标信封](../content/releases/) 与 [验证器](../src/release/) | 本地核验签名与字段，正式候选构建前后 GET 两份网关元数据，逐目标比较。工程交接承担了安装包内容和平台签名复核。未在本次运行安装器 |
| 双语应用与上游 | [发行顺序](../content/revision.json)、[详情](../content/apps/)、[媒体](../content/media.json) | 同批首页和分页索引、全部详情、分类、PC 目标、Web 版本及图像来源。媒体只选择实际显示的规格 |
| 网页访问 | [独立版本声明](../content/editions.json)、[访客说明](../src/first-task.mjs) | 按 app_id、版本、Shell、模式、匿名动作和槽位复核。缺少网页数据声明时不套用桌面版 |
| 模型和能力 | [公开候选资料](../content/model-options.json)与 Docs 的 reference/capabilities | 31 项契约、31 个互动样例和各应用实际声明有各自范围。候选型号不是可用状态，个人配置交给 Home |
| 工具与文稿 | [工程版本](../content/baseline.json)、Docs 的 versions.json 与 source-basis.json | 锁文件、实际脚手架、编译例子、七项操作锚点和中英原稿分别核对。独立工程不读取交接目录 |
| 政策 | 两种语言的 terms、privacy、code-signing 数据 | 展开正式页面，按同语言去空白比较。发布前由政策维护者确认版本和适用范围 |

2026 年 12 月 31 日复核时，线上中英文服务条款和隐私政策仍为 8 月 31 日版，仓内为 12 月 29 日修订稿。修订稿在停服说明中区分了本机离线功能与仍需联网的第三方云端 API。两种语言的代码签名政策正文与线上一致。`node tools/fidelity.mjs` 会报告四份修订稿的差异。发布前请由政策维护者确认这批修订，保留线上版本供对照，勿用线上旧稿覆盖修订稿。

工程交付时的网页目录有 27 个 Web 地址，三项访客操作有证据，Next AI Draw.io 0.4.24 曾超时。后来在同次公开发行过程中重新抓取索引和详情，逐项检查网页下发的公开声明。新版 0.4.26 已能进入编辑界面、起草提示和打开已存提示词。NextChat 从仅桌面变为提供 Web 2.16.4。最新批次的具体范围请看[事实表](release-facts.md)，旧结果保留作时间对照。原来的两条织羽和 Avatar 代码链接已失效，现改用当前使用说明。

## 当示例进入发行目录

本批新增 OpenPencil。先检查入口、授权、署名和访客操作。`node tools/listing-art.mjs <完整候选目录> open-pencil` 只读被正式目录引用的图片并校验内容摘要。在工作副本加 `--apply` 导入。为 app_id 登记新的 apps 地址和首项任务，保留原 examples 地址。将已有示例的主入口更新到 `engine/preview-map.json` 中的正式详情。由 `refresh-apps.mjs` 校验新条目后执行 `npm run thumbs`，同步 Docs 任务，再重新构建。不要把前一版截图当成新发行界面。

如果只有目录 revision 不同，分类、顺序和每份产品详情经核对都未变化，支持 `node tools/refresh-apps.mjs <完整候选目录> --same-content --apply`。它不刷新单项访客证据时间。产品字段、媒体或次序有一处变化就走正常复核。构建前后仍以当前清单为准。这次确实遇到采集中途目录切换，首次取数被拒，重新取完整批次后再检查。

## 连续发行

先确认接收的是哪一次公开修订。计划中的总量、实际展示的目录、支持桌面的集合、存在网页地址的集合、核验过的访客任务分别统计。更新时可以按下文命令采集并检查公开声明，再执行 `npm run review:wave -- output/catalog-本次编号`。产物 `impact.json` 在该批目录内，列出变动字段、撤回或屏蔽项、需要复核的素材、双语第一项任务、访客说明、原型、用例和安装组合。未运行声明复核时会把网页入口列为待检查。不要将零待办视为发布授权。

免登录应用的产品能力简介维护在 `content/guest-tasks.json`（不与补丁版本号硬绑定，只在访客能力发生实际变化或新增访客应用时更新），逐版本复核记录与观察时间继续留在 `content/editions.json` 发行流程中。`review:hosted` 只带回仍相符且在 30 天复核期内的观察。新版本用干净浏览器做一次实际操作，保留范围、版本、时间，例如“打开编辑器”与“保存后重新导入”分开表述。复核失败时暂停对应入口或保留当前稳定批次，已知撤回优先阻断。每次改变桌面声明、任务、地址或关联示例，核对 `src/reuse.mjs` 中的精选例子和手册的第二款应用练习。合并之后重建两站并执行 `npm run test:value`。同一目录可分多批审阅，不可把不同修订拼成线上目录。

## 一次小规模更新

在独立工作副本操作。命令从 web 运行。先保存上次批准的制品与数据，变更前后分别阅读差异。

1. 新交接到达，运行 `node tools/receive.mjs <含有latest.json的交接目录>`（Docs 侧运行 `node tools/receive.mjs <交接目录>`，母本同步运行 `node tools/sync-manuscripts.mjs <交接目录>`）。只读结构化字段，不自动执行交接内的脚本，并严格遵守 Schema v2 事实边界：离线未查询的应用目录/工具链/更新网关（`queried: false`）绝不等同于空目录或撤回，且禁止 `--apply` 覆盖现有在线核实基线；安装包二进制未本地复验不等同于撤包（但支持单平台撤包或空清单安全降级渲染）；源仓 `workingTreeModified: true` 默认阻止 `--apply`；未刷新的继承域自动追溯 `inheritedDomains` 来源快照并记录到 `baseline.json` 的 `domainSources`；忽略仅为增量对比保留的 `latest.comparison`；区分主仓工作区 `main` 技能与已发布 npm 包内技能。检查 `output/impact.json`，确认已在线核实后再用 `--apply` 采纳。更换信任根或升级契约请由工程侧复核并独立更新 `src/release`。
2. 网页版先发或需要核查目录时差时，可先运行 `node --use-env-proxy tools/check-live.mjs --report-drift` 查看静态快照与实时 Storefront 的版本差异报告；随后用 `npm run capture:catalog` 只读公开索引、分类和详情，首尾核对，成功批次在 `output/catalog-*/` 写入 review.json。遇到跨代、丢项、缓存不同步或请求失败，先保留差异，等同一批次完整再处理。新对象、撤回项和换图需审查地址表、素材、检索、任务与试玩。
3. `npm run review:hosted -- <候选目录>` 只读取已列出应用的公开入口声明，生成 entry-review.json。以干净浏览器验证变化的功能。补充动作证据与核对时间，只有确认的项可以改 verified。入口失败、未知、登录受阻和产品下架分别记录。候选目录的 checked 表示批次时间，单项 checked 保留上次实测时间。保留需要更新的访客表述与使用条件。没有证据时暂停该版别动作。
4. `node tools/refresh-apps.mjs <候选目录> <已审记录.json>` 对照产品和版别。确认后加 `--apply`，再做整批构建。发行复核侧要求已核实记录在 30 天内（前台页面不再对访客做定时自动失效；已经撤回或故障的入口通过 `verified: false` / 下架并重新构建即时停用）。
5. 运行 `node tools/facts.mjs --pair` 检查两站版本、原文、能力和首项任务。只有确认应用改动后才用 `--sync` 重建 Docs 的目录小副本。复核 `content/first-use.json`、`src/activities.mjs`、`src/first-task.mjs` 和对应语种指南。`npm run facts` 更新交接表。公开政策变动用 `node tools/policies.mjs <审阅输出目录>` 另取，核准后更新。本地服务启动后运行 `node tools/fidelity.mjs`。
6. 变更涉及中文字形，先 `npm run build`，再 `npm run fonts` 和 `npm run build`。字体工具不在运行依赖里。网站预览使用 `npm run start:pair`，Docs 用 `pnpm preview:pair`，两者先完成独立构建。联调检查 `npm run test:pair`、`npm run test:docs` 和 `npm run test:agent`，其余见 [README](../README.md)。

## 正式环境怎么接

Docs 运行 `pnpm install --frozen-lockfile --ignore-scripts` 与 `pnpm test`，交付 `docs/.vitepress/dist`。保留无后缀路径、目录和 404 的 HTTP 语义。先确认 Docs 已经能从公网读取新产品指南、Agent、llms.txt 和章节锚点。否则 Web 的新版链接会在旧文档站落空。

Web 运行 `npm run bootstrap` 与 `npm run release`。后者只构建和校验，没有上传动作。默认生成 https://nimi.ai 的规范和分享地址。生产候选要看整条命令的退出状态。构建完成后的第二次核对失败时，这份 dist 仍不可放行。用经过批准的不可变版本整体切换。不要直接公开源码、交接、工具、测试或工作目录。

[门户适配函数](../tools/portal.mjs)接收本版 routes.json、公开资产读取器、原有账户与目录处理函数、语言偏好和退役表。主域 /api 返回 404，/.well-known 交给正式服务，/login、/register 与 /account 保留原系统响应，包含 connect 的来源策略。公共页不代收账号、主机确认和登录回调。正式托管应复核服务分流先于 SPA 回退、状态码、旧地址和别名、压缩、缓存、ETag 与清理。对独立应用子域不能应用门户别名。

普通页禁止嵌入，只有本站 window.html 允许同源父页。保持试玩可信代码与私人存储的边界，不把正式网页应用塞进试玩窗口。页面与数据重验，哈希资源长缓存，非指纹媒体短缓存，保留上一版本延迟加载块。目录、分享元数据、检索、详情和 sitemap 一起按修订生成。动态目录服务与真实缓存撤回仍由工程侧负责。

## 下架与回滚

先在真实分发端阻止新获取，再更新退役表、应用声明、媒体与入口，清理边缘缓存。仅撤网页时保留桌面发行。紧急撤销 Home 在 `content/releases/index.json` 设置 withdrawn，构建无直链的说明页，按紧急撤回流程审核发布。正常发行命令在撤回状态下会阻止放行。

回滚适用于站点产物。优先恢复上一批准版本，先确认它没有重新引入过期安装器、撤回的媒体或已停用的应用入口。必要时在上一版内容上复用最新有效数据重新构建。上线后按旧地址、App、账号回跳、手机、文档和失败恢复做抽查。网站回滚不能用于降级已经迁移的用户资料库。

