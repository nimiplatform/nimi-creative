# Nimi Docs

[中文手册](http://localhost:4417/zh/) · [English](http://localhost:4417/) · [安装 Home](http://localhost:4417/zh/guide/install) · [读一页书](http://localhost:4417/zh/guide/notebook) · [交给编程工具](http://localhost:4417/zh/start/develop-with-ai#audit) · [Agent Bootstrap](http://localhost:4417/agent)

![手册](proofs/value/handbook.jpg)

从[在 Home 试一句](http://localhost:4417/zh/guide/models#reply)开始。[第二款应用](http://localhost:4417/zh/guide/second-app)和[英文练习](http://localhost:4417/guide/second-app)把一段可以下载的材料带到两款独立软件。使用者可在[搜索](proofs/value/offline.jpg)里切换使用、开发和技术参考。

这里维护 docs.nimi.ai 的产品内容和阅读体验，涵盖双语技术文档、配套 SDK 示例、图表、依赖锁、工程依据映射（`source-basis.json`，实际篇数与映射数由 `pnpm check` 动态校验）、产品生命周期使用指南以及开发者接入与退出评估。组件、字体和插图均在工程内，构建不读取交接包或相邻网站，也不依赖主仓已退役的旧 `docs/` 目录。

## 使用和部署

用 Node.js 24.24.x 与 pnpm 10.34.9。当前依赖支持 `>=24.24.0 <25`。先进入本目录。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm preview
```

开发时用 `pnpm dev`。独立的预览端口默认为 4417，使用 `PORT=4427 pnpm preview` 可以另开副本。需要两站联调时启动 `pnpm preview:pair` 与 Web 的 `npm run start:pair`。两侧仅在本地响应里替换普通点击的目的地。登录、外部应用和复制给编程工具的正式文档地址仍是实际来源。

`pnpm check` 对照来源、版本、双语入口与代码引用，编译 SDK 示例。`pnpm build` 生成 HTML、按语言拆分的本地索引、规范地址、站点地图、机器入口和片段对照。`pnpm test` 包含前两步并检查产物。只部署 `docs/.vitepress/dist/`，独立域名根路径为 https://docs.nimi.ai/。本地服务器示例见 [serve.mjs](tools/serve.mjs)。

- 目录取 index.html，无扩展名路径取同名 .html，必须支持深链接刷新。错误路径用 404.html 返回 HTTP 404，别重写到首页。确认 `/zh/agent` 和 `/start/develop-with-ai` 的两个语言版本。
- `/llms.txt` 用 text/plain，十二份 .md 用 text/markdown，`/versions.json`、`/sections.json` 和 `/hashmap.json` 用 application/json。HTML、机器文稿、映射和索引要重新验证。带内容哈希的块可用长缓存。启用 Brotli 或 gzip，保留上一版块，避免老页面后续翻页失败。
- 站点自身不接收账号或模型调用。搜索在浏览器中完成，关闭搜索后不持久保存关键词。外部链接各自有独立的隐私与账号要求。
- 上线先验证两个语言目录和新机器路径，再开放引用它们的门户版本。回滚时整批切回上次批准的 HTML、块、hashmap、索引和纯文本。要保留旧机器地址。相应官网引用也要一起检查。

## 读者从哪里来

1. `guide/` 负责普通用户的问题。[继续工作](http://localhost:4417/zh/guide/continue)按故障点组织，[离开 Nimi](http://localhost:4417/zh/guide/leave)从一件具体作品核对可带走的范围。[独立性评估](http://localhost:4417/zh/build/independence)供应用作者使用。`KeepCheck.vue` 将用户的选择暂存在同一标签页，可按作品类型分别下载记录。它不访问作品内容，不读取账号，也不代用户判断是否迁移成功。第一次安装、更新修复与卸载、无独显选型、连接故障、应用、伙伴、隐私和版本选择各有地址。`guide/notebook` 里的书店段落是本站编写的练习，读者能自己判断答案有无依据。
2. `desktop/` 保留操作事实。`start/install` 为开发环境，避免把安装 Node.js 当成普通人的准备步骤。`build`、`sdk`、`runtime`、`ship`、`platform`、`avatar`、`reference` 和 `nimicoding` 延续原有技术路径。
3. `/start/develop-with-ai` 提供七项可复制任务。`/agent` 给全新会话判断仓库状态、工具版本和允许的动作。`docs/public/llms.txt` 提供源码维护的全站机器可读索引（由 `node tools/finish.mjs` 对照构建路由校验可达性），`/versions.json` 与十二份 `.md` 机器文稿、`/sections.json`、`/sitemap.xml` 由 `tools/finish.mjs` 从构建产物和正文确定性生成。服务入口、依赖版本和文稿若有差异，以对应版本实测和项目锁文件为准。

## 维护

- 原内容分别在 `docs/` 和 `docs/zh/`。成对维护同一英文路径和显式锚点。新页进入两套侧栏或有清晰的任务入口。`sections.json` 对照两种语言结构相同的章节，优先使用明确约定的稳定 ID。章节拆并后重新验收外部引用。
- 原有 nimi-docs 注释、Source Basis、代码 region 与 [来源清单](source-basis.json)用于复核。清单由 `node tools/receive.mjs <handoff-dir>` 在核验交接快照干净基线与继承域来源后更新（离线未查询 npm 的快照可用 `--apply-basis-only` 仅更新源码基线而不覆盖已核实的 `versions.json`）。某些链接指向公开 main，查历史证据应以清单中的固定提交为准。新增产品指南引用公开资料，未冒充工程规则。新增底层规则映射时请工程侧提供新的绑定。
- 新交接先在独立目录检查差异。上游有变化的正文与本站指南分别复核。保留定制的入口、主题、搜索和机器发行流程。根目录锁定的 `versions.json` 参与检查，在 `agent`、`llms.txt`、`start/install`、`guide/versions` 和实际项目确认兼容范围。历史最低版本与本轮实装组合分开。首次接入使用 `examples/` 中配套材料，独立应用示例需要自己的安装与验收。
- `.vitepress/theme` 位于内容目录中。`Handbook.vue` 负责入口，`Layout.vue` 处理文章布局、章节定位与语言切换，`search-loader.ts` 为每种语言按需生成章节索引，`Finder.vue` 和 `theme/search.ts` 处理检索范围、任务别名与键盘操作。新增目录要登记加载范围，`tools/check-search.mjs` 会对照 sitemap、每个锚点和常见问题。`docs/public/practice/` 原样交付双语 Markdown 练习，`check.mjs` 核对正文引文。`AppPath.vue` 只识别审定的应用标识。`catalog.json` 是随站交付的小型副本。在 Web 侧用 `node tools/facts.mjs --pair` 检查，用 `--sync` 同步已批准的首项任务后重新构建。单独部署不要求两站在同一目录。
- DM Sans 授权随 `docs/public/brand` 保存。Nimi 标记与立体书、文件夹、代码键帽及插头沿用 Web 创作资产。原内容授权见 [LICENSE](docs/LICENSE)。外部链接、标识和第三方示例按各自权利另审。

运行 `pnpm archive nimi-docs-YYYYMMDD` 会生成带产物的可恢复包和校验文件。创作仓内保存在 `.nimi/local/snapshots/docs/`。在独立目录解压，直接 `node tools/serve.mjs` 可预览，重新构建按上面命令执行。Cloudflare 预览、正式发布与回滚规程见 [CLOUDFLARE.md](CLOUDFLARE.md)，另见 [Web 与 Docs 发布交接](../web/docs/release.md)。


## 中断、恢复和离开

从[工作中断](http://localhost:4417/zh/guide/continue)、[离开之前](http://localhost:4417/zh/guide/leave)和[开发者评估](http://localhost:4417/zh/build/independence)开始。原环境可用与已经失去访问是不同情况。请保留证据来源、应用版本、真实尝试和未确认的部分。测试只记录使用者的选择，不访问文件或账号。

`/guide/continue#design` 对应 OpenPencil 访客验证，`#plain-text` 对应 NoteGen 的正文导入。任一产品修改访问范围或存储时，都应重新走一次，核对同一语言下的网页入口与示例角色。[核对单样张](proofs/keep-check.jpg)与[离开指南](proofs/leaving.jpg)保存在构建目录外。

## Philosophy 第一次正式修订

中英文原稿单独接收。`tools/manuscripts.json` 记录已核对的文本版本和摘要，`tools/check-philosophy.mjs` 在资料检查及 VitePress 构建时防止旧稿覆盖。`source-basis.json` 的修订和对象表仍描述当时接收的工程依据，不代表最新思想原稿。不要从上一轮软件发布包或线上仓库恢复文章。正式同步与回滚时，用两份 Philosophy 授权原件分别核对 Web 和 Docs 中的对应副本。

手册保留 Philosophy 的显式章节标识，目录显示到三级。Vision 使用 Web 的独立阅读地址，文稿和平台说明中的相关链接只在渲染时转换。`pnpm test` 检查中英文检索结果，包含 P5 与 P8。两站联动另见 [Web 的母本维护说明](../web/docs/content.md)。

## 搜索与口语问题

本轮验收样张包含[中文提问](proofs/closing/offline-mobile.jpg)、[断网说明](proofs/closing/answer.jpg)和[硬件条件](proofs/closing/hardware.jpg)。

`docs/.vitepress/theme/search.ts` 先看原句和完整标题，再保留领域用语、拆分问法，按任务别名、标题和正文能解释的词排序。中文先匹配长词，避免把「应用」拆成一个动词。英文保留技术标识符，过滤常见问句虚词。检索只在本机按当前语言和所选范围执行，不上传问题。没有可靠依据时保留空结果。新增用语优先补任务或概念，避免把整句提问逐条写成路由。技术文章仍可通过参考范围直达。

`pnpm test` 运行 `tools/check-search.mjs`，用实际生成的语言索引核对落点、章节、日常问法、技术限定和空结果。Web 的 `npm run test:value` 还会在浏览器里打开命中的章节，切换语言并检查返回。增加章节时复核索引、安装和连接相关的旧锚点。

## 本轮构建记录

早期使用 MiniSearch 时，曾观察到并行索引顺序会影响生成文件的哈希。当前按语言生成稳定排序的章节索引。将 VitePress 的 buildConcurrency 设为 1 后，工作目录和独立解压目录在同一 Node 与锁文件下的输出一致。内容规模变化时可以重新计时，但需要保留跨目录逐文件比较。两份搜索索引仍有构建体积提示，按语言请求，首次打开搜索时请检查实际传输和响应。
