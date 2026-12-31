# Nimi Web

当前基线为 **Home 0.4.0 Beta**。先看 [发布与回滚](docs/release.md) · [应用与安装包事实](docs/release-facts.md) · [两站验收](docs/acceptance.md) · [产品手册](http://localhost:4417/zh/)。

这里是 nimi.ai 公开网站的正式工程。开发、构建和部署都以本目录为起点。网站自身的规划和工程资料在 [docs/](docs/plan.md)，产品文档的独立工作区在仓库根目录。

[中文首页](http://localhost:4414/zh/)　[English](http://localhost:4414/en/)　[试玩 Nimi Home](http://localhost:4414/zh/home/?try=home)　[两款应用](http://localhost:4414/zh/home/#reuse)　[能力实验室](http://localhost:4414/zh/platform/#lab)　[写一张卡片](http://localhost:4414/zh/create/?tab=story&from=works/bookshop#draft)

![海岸](proofs/value/coast.jpg)

本阶段的交付依据见[收尾验收](docs/acceptance.md)和[集成条件](docs/handoff.md)。按访问目的复看[设备组合](http://localhost:4414/zh/download/?app=open-notebook&next=openwhispr)、[两款应用复用](http://localhost:4414/zh/home/#reuse)与[自然语言搜索](http://localhost:4417/zh/)。

上一轮从[装好之后，能多做什么](docs/value.md)开始。用[复用检查](src/reuse.mjs)挑两款应用，去[书店练习](http://localhost:4417/zh/guide/second-app)核对一段文字。正式目录滚动发布，数量以[本次核准版本](docs/release-facts.md)为准。

本地独立的双语静态网站。页面与检索数量随目录更新，构建和 `npm run test:contract` 输出当批数量。页面由 Node 生成，浏览器用原生 JavaScript 处理检索、比较、分享与创作。需要体验 Nimi Home 或能力样例时，再按需加载本项目内的 React 试玩窗口；全部 55 款交互样例统一收敛在 Nimi Home 试玩环境内打开，不再单独对外暴露独立试玩页。账号、主电脑、正式安装包和独立应用由各自的服务提供。没有部署，没有接入真实用户数据。

2026 年 12 月 17 日，Web 04 承接原站的公开页面与交互，随后提升为仓库的 `web/`。后续迭代直接在这里进行，已退出的 `/play/`、`/examples/*` 等旧入口通过 308 重定向平稳承接到正式应用介绍页或 Nimi Home 试玩。登录与个人控制台仍由正式系统提供。旧链接、数据和托管行为请看[迁移说明](docs/migration.md)，可逐条对照[迭代前审计](docs/public-site-audit/README.md)。当前内容与发布边界见[集成交接](docs/handoff.md)，未成立的联合产品需求见[内部研究](docs/research.md)。以上资料和归档均在 Web 根目录之外。正式托管只使用审核通过的 `dist/`。

## 先试一次

- [随手写](http://localhost:4414/zh/works/paper-plane/)可以直接打开 NoteGen 网页版。也可以先选个情境写一句，点「复制并打开 NoteGen」，在编辑栏粘贴。免登录的访客草稿会保留在应用所在的浏览器里。
- [创作页](http://localhost:4414/zh/create/#write)可接着写「随手写」的开头，也可以换一封灵感来信，或从毕业纪念册把图注带到新的一页。每页可单独下载为普通 Markdown，点「打开文字稿」可继续写。便签只在当前标签页暂存。下方的[创作卡片](http://localhost:4414/zh/create/#draft)仍用「打开本站草稿」恢复结构化内容。

- [改一页毕业纪念册](http://localhost:4414/zh/works/paper-plane/#yearbook)。给纸飞机找个落点。下载自己的 HTML，在离线浏览器另存第二份。或打开[已经做好的样张](proofs/continue/page-17.html)与[不含批注的清样](proofs/continue/print.pdf)。
- [换工具后会发生什么](http://localhost:4414/zh/trust/#continuity) · [离开 Nimi 以前](http://localhost:4417/zh/guide/leave) · [开发者退出评估](http://localhost:4417/zh/build/independence)
- 本轮范围、真实访客体验和验收限制见[继续工作专项记录](docs/continuity.md)。
- [从旧目录链接开始](http://localhost:4414/apps?lang=zh&carrier=hosted-web&os=macos&sort=updated)。进入 Open Notebook 查看桌面版安装与网页版连接条件，返回目录会定位原卡片。
- [试玩 Nimi Home](http://localhost:4414/zh/home/?try=home)。在 Home 的「应用」中打开 NoteGen 改写笔记，关闭应用再重新打开，核对当前标签页的会话暂存；点击顶栏复制链接，打开分享链接仍停留在 Nimi Home 试玩环境内。
- 在[阅读器双窗口](http://localhost:4414/zh/developers/#readers)里直接用自己的 AI 总结选段，或单独写下访客批注、保存到主电脑。两项操作共用一次模拟授权。[一份 PDF](http://localhost:4414/zh/platform/#permission)可以单独撤回翻译或选词授权。二者都用预设材料。
- [逛鲸骨邮局](http://localhost:4414/zh/worlds/?world=whalebone-post#worlds)，或在[极地等一场极光](http://localhost:4414/zh/home/?habitat=polar-station&sky=changed#everyday)。天气可以分享，个人相处设置不会出现在链接里。
- 在[闻溪的档案](http://localhost:4414/zh/characters/wen-xi/)听一句样音。
- 在[白鹭观察](http://localhost:4414/zh/collections/fieldnotes/#field)改变西岸观察时长，比较折算结果。用地址栏里的网址重新打开，核对观察时长。
- 从[做一个角色](http://localhost:4414/zh/tasks/character/)进入比较，选择 Mac，勾选已有能力。下载一份可在另一台设备上阅读的核对清单。
- 从[书店的一个分支](http://localhost:4414/zh/works/bookshop/#part-2)开始写作。试试[样稿](proofs/idea.md)，把它下载到本地，在创作页选择“打开本站草稿”，或查看[导出的卡片](proofs/idea.png)。下载的完整草稿可继续编辑，试玩窗口里另存的纯文本副本不会回写。

## 运行

使用 Node.js 24（本次验证版本 24.24.0）与 npm。站点与 `engine/` 各有一份锁文件。第一次安装要能取得锁定的包，已有 npm 缓存可用离线模式。无需启动原站、参考工程、Blender、个人主机或模型。从仓库根目录先执行 `cd web`。独立交付包解压后直接进入含有 `package.json` 的工程根目录。

```sh
npm run bootstrap
npm run dev
```

开发命令先构建，再监听 `src`、`content`、`public` 和 `tools`。刷新即可查看静态页面改动。修改 `engine` 后重新执行 `npm run build`。已有服务在运行时无需再开一个。

```sh
npm run build
npm start
```

构建产物在 `dist/`，可通过 `node tools/serve.mjs` 单独预览。默认仅监听 localhost 的 4414 端口，根路径进入中文。要另开预览，可以用 `PORT=4424 SITE_ORIGIN=http://localhost:4424 npm run dev`。`SITE_ORIGIN`、`ACCOUNT_ORIGIN` 在构建时生效。构建会清理没有对应源文件的旧产物，请不要直接修改 dist。

## 构建与托管

从仓库安装时，工作目录为 `web/`，安装命令为 `npm run bootstrap`，构建命令为 `npm run build`，静态资源目录为 `dist/`。两份 npm 锁文件分别管理站点和试玩引擎。页面生成依赖引擎产物，完整构建会按顺序生成两者。

生产候选命令为 `npm run release`。会联网核对两份带签名的网关记录，无发布动作。普通商品页由主仓使用 `_storefront/zh.tpl` 和 `_storefront/en.tpl` 实时生成。本地 `npm start` 和双站回归使用现有审定样本预览分页与商品模板。与实际目录联调时使用主仓合成预览，正式站点不包含本地预览程序。正式交付使用主线附注标签 **`web/v*`**（`> 1.0.0`，例如 `web/v1.1.0`，由 `npm run candidate -- web/vX.Y.Z` 与 `.github/workflows/web-release.yml` 生成不可变候选构件），再由主仓通过 `portal/v*` 锁定并与受信任 Account Web 合成发布（`web/v1.0.0`、`docs/v1.0.0`、`portal/v1.0.0` 属于已完成的首次生产切换回填基线，不再作为新发布目标）。默认正式来源为 https://nimi.ai。需要不同域名时设置 `SITE_ORIGIN` 与 `ACCOUNT_ORIGIN`，让规范链接、分享图与账号入口指向核准的域名。只将 `web/dist/` 用作静态内容源。保留原有业务服务的优先路由，按[托管说明](docs/migration.md)审查旧地址、试玩窗口响应头与用户返回路径。预览服务仅在本地运行。

## 从哪里接手

| 内容 | 入口 |
| --- | --- |
| 产品判断与页面职责 | [全站规划](docs/plan.md) · [从访问到参与](docs/participation.md) |
| 设计与材料 | [设计判断](docs/design.md) · [资产与重建](docs/assets.md) |
| 来源、权限与更新 | [内容维护](docs/content.md) · [稳定地址](content/addresses.json) · [发行修订](content/revision.json) |
| 公共页面 | [生成器](tools/build.mjs) · [数据](src/data.mjs) · [页面骨架](src/view.mjs) · [本地服务](tools/serve.mjs) |
| 试玩、任务与关系 | [公开入口](src/experiences.mjs) · [映射](engine/preview-map.json) · [窗口](engine/preview/) · [任务](src/activities.mjs) · [开发者路径](src/coding.mjs) |
| 浏览器交互 | [导航、检索和比较](public/ui.js) · [试玩与实验室](public/participate.js) · [草稿和卡片](public/cards.js) |
| 发布资料 | [安装器记录](content/releases/) · [一致性检查](src/check-content.mjs) · [交接边界](docs/handoff.md) · [主仓生产集成规范](docs/main-repo-integration.md) |
| 检查记录 | [验收报告](docs/acceptance.md) · [可复看画面](proofs/) · [数据](proofs/checks.json) |

## 复核

`npm run check:engine` 执行类型检查。`npm run test:engine` 运行组件挂载检查。其余浏览器命令需启动本地预览，缺少引擎时先用 `npx playwright install chromium webkit firefox` 配置 Playwright。可设 `BASE_URL` 测试另一个本机预览。

```sh
npm test
ENGINES=firefox npm run flows
npm run test:entries
npm run test:actions
npm run test:screens
npm run test:lab
npm run test:recovery
npm run test:handoff
npm run test:contract
npm run test:lifecycle
npm run test:viewports
npm run test:portal
npm run check:facts
node tools/facts.mjs --pair --check
npm run test:docs
npm run test:manuscripts
npm run test:agent
npm run test:pair
npm run test:continue
npm run test:value
ENGINES=chromium,webkit,firefox npm run test:migration
npm run check:catalog
npm run review
npm run performance
npm run proofs
```

联调前从本目录启动 `npm run start:pair`，在相邻 Docs 工程完成 `pnpm test` 后启动 `pnpm preview:pair`。联调检查包括事实对照、链接与章节、机器入口、两站往返、离线与第二款应用。单站构建不依赖另一站。本轮样张用 `npm run proofs:value`。旧版验收证据仍在原位置。

默认旅程运行 Chromium 和 WebKit。单独指定 Firefox 时可用 `EXE` 传入兼容可执行文件。浏览器脚本将日志写到 output，`npm run proofs` 会更新精选截图和样稿。`node tools/fidelity.mjs` 访问正式站复核六份政策。部分采集脚本会覆盖快照，更新前请读[维护说明](docs/content.md)。正式资料时间与版本见 [baseline.json](content/baseline.json)。

`npm run capture:catalog` 把正式公开目录采集到独立候选文件夹。`npm run check:snippets` 在临时目录按独立锁文件安装示例类型依赖，编译检查两种接入示例，不执行示例。这两步均为可选复核。

公开索引可通过 `npm run check:catalog -- /path/to/catalog.json` 离线比对；如需在线查看当前静态目录快照与实时 Storefront 的版本差异摘要，可运行 `node --use-env-proxy tools/check-live.mjs --report-drift`。可选的 `npm run check:links` 在运行站内 audit 后，对其收集的独立公开 HTTPS 目的地只做 HEAD 请求。Docs 由本地跨站检查处理，更新网关使用 GET 和签名复核，跳过账号路由。后者会访问外网。日常构建、运行和本地旅程均不依赖旧网站、工程仓库或真实应用服务。

## 归档与恢复

日常开发以 Git 中的工程、素材和说明为准。完整归档适合里程碑留存或独立交付。工程不依赖本机历史目录。

在本目录完成构建和检查后，给每个包选择一个未用过的名称。完整包包含源文件、两套锁文件、素材、可编辑三维工程、文稿、验收记录与构建产物。仅源码的包排除两处 dist，解压后需重新构建。

```sh
npm run archive -- nimi-web-YYYYMMDD
npm run archive -- nimi-web-source-YYYYMMDD --source-only
```

在 nimi-creative 仓库中，输出写入仓库根目录下的 `.nimi/local/snapshots/web/`。独立工程的默认输出是工程内的 `output/snapshots/`。脚本同时输出同名 SHA-256 校验文件，拒绝覆盖已有归档。

在存放压缩包和对应校验文件的目录中执行下列命令，将示例文件名替换为要恢复的版本。旧 Web 04 包也保存在本地同一目录，目录内的校验文件已改用相对文件名。仅源码包在解压后按上面的运行步骤安装和构建。

```sh
archive=nimi-web-YYYYMMDD.tar.gz
shasum -a 256 -c "$archive.sha256"
restore=$(mktemp -d)
tar -xzf "$archive" -C "$restore"
(cd "$restore" && PORT=4424 node tools/serve.mjs)
```
