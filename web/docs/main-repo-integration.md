# Nimi Web · 主仓生产集成规范与职责边界

本文档面向 Nimi 主仓（`nimi`）的 `nimi.ai` 正式生产集成流程，基于 `web/tools/portal.mjs`、`web/tools/public-routing.mjs` 与当前公共网站构建产物整理。

公共 Web 工程（`nimi-creative/web`）仅生成静态公共内容与无依赖路由适配函数，**不持有任何正式账号、Realm、OAuth 或目录服务凭据，也不直接部署或覆盖 `nimi.ai` 生产 Cloudflare Pages / Worker 项目**。

---

## 一、静态产物结构与必要响应行为

1. **构建与产物根目录**
   - 工作目录：`web/`
   - 安装命令：`npm run bootstrap`（分别按 `web/package-lock.json` 与 `web/engine/package-lock.json` 执行 `npm ci --ignore-scripts`）
   - 构建命令：`SITE_ORIGIN=https://nimi.ai ACCOUNT_ORIGIN=https://nimi.ai npm run build`
   - 正式候选复核命令：`npm run release`（构建前后联网校验签名更新网关与线上公开目录批次一致性，无上传动作）
   - 独立交付包命令：`npm run candidate -- <tag>`（输出仅含 `dist/`、`adapter/`、完整性清单与零依赖 `verify.mjs` 的候选交付包）

2. **`dist/` 关键路径清单**
   - `/routes.json`：全部规范双语公共页面路径数组（形如 `"/zh/"`、`"/en/apps/open-notebook/"`，以 `/` 开头并以 `/` 结尾；当前基线 436 个规范路径，随正式应用目录与专题滚动生成），作为 `publicRoute()` 与 `portal()` 的唯一已知页面表。
   - `/index.html`：默认中文首页副本（供无动态重定向环境兜底；正式门户应由 `portal.mjs` 按语言规则返回 `302` 至 `/zh/` 或 `/en/`）。
   - `/{zh,en}/*/index.html`：双语规范静态页面（含首页、`home`、`apps`、`apps/:slug`、`worlds`、`characters/:slug`、`tasks/:id`、`compare`、`create`、`developers`、`platform`、`capabilities`、`download`、`help`、`trust`、`about`、`philosophy`、`vision`、`privacy`、`terms`、`code-signing`、`sources`、`search`、`collections/*`、`works/*`；已退出的 `/play/` 与 `/examples/*` 由 `public-routing.mjs` 返回 308 指向正式应用页或 Home 试玩）。
   - `/{zh,en}/search.json`、`/{zh,en}/compare.json`、`/{zh,en}/previews.json`、`/{zh,en}/inspiration.json`：浏览器端按需读取的本地检索、选型对比、164 个试玩入口与创作灵感映射。
   - `/texts/{zh,en}/{philosophy,vision}.md`：与授权母本逐字节一致的原稿下载文件（`text/markdown; charset=utf-8`）。
   - `/window.html`、`/experience-assets/*`、`/exhibits/*`：同源按需加载的试玩窗口与双窗口/岛上生活交互分块（含 `readers-<hash>.js`、`everyday-<hash>.js` 在内的全部 `/exhibits/*` 文件均带内容哈希，与主仓 `Cache-Control: public, max-age=31536000, immutable` 及 `_routes.json` 静态直出策略严格匹配）。
   - `/demo/*`、`/art/*`、`/media/*`、`/extras/*`、`/thumb/*`、`/tour/*`、`/fonts/*`、`/*.css`、`/*.js`：公共媒体、样音（MP3）、无声示意视频（MP4）、3D 渲染 WebP、子集化字体及原生交互脚本。
   - `/demo/nimi-web-license.txt`：试玩演示代码 MIT 许可声明。
   - `/sitemap.xml`、`/robots.txt`、`/404.html`：站点地图（排除 `/search/`）、爬虫入口与双语 404 恢复页。

3. **必要 HTTP 响应行为**
   - **方法限制**：公共门户仅接受 `GET` 与 `HEAD`，其他 HTTP 方法在公共路径返回 `405`（受信任业务路径在分流后按原服务契约处理）。
   - **安全与嵌入头（`pageHeaders(path)`）**：
     - 所有公共路径设置：
       - `Strict-Transport-Security: max-age=31536000`
       - `X-Content-Type-Options: nosniff`
       - `Referrer-Policy: no-referrer`
       - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
     - **普通公共页与静态资源**：`X-Frame-Options: DENY`，`Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-src 'self'; frame-ancestors 'none'`。
     - **唯一同源嵌入例外 `/window.html`**：`X-Frame-Options: SAMEORIGIN`，`Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-src 'self'; frame-ancestors 'self'`，并附加 `X-Robots-Tag: noindex`。
   - **字节范围与条件请求**：静态资源读取器需透传 `Range`、`If-Range`、`If-None-Match`、`If-Modified-Since`（用于人物样音 MP3 / 视频 MP4 的 `206 Partial Content` 与 `304 Not Modified`），且**严禁将请求中的 `Cookie` 转发给静态资产层**。
   - **缓存分层（`portal.mjs` 内置）**：
     - `/experience-assets/*-<hash>.*` 与 `/exhibits/*-<hash>.*`：`public, max-age=31536000, immutable`
     - `/demo/*`、`/story/*`、`/art/*`、`/media/*`、`/thumb/*`：`public, max-age=300, must-revalidate`
     - HTML 页面、JSON 索引、原稿 `.md`、未带哈希的根脚本/样式与 `sitemap.xml`：`public, max-age=0, must-revalidate`
     - `>=400` 错误响应：`no-store`；语言协商重定向：`private, no-store`。
   - **缺失路径**：未知公共路径必须返回 `dist/404.html` 且保持 **HTTP 404**，不得回退为 `200 index.html`。

---

## 二、语言、域名别名与历史地址规则

1. **门户别名域归一（`308`）与独立应用子域保护**
   - 仅将 `www.nimi.ai`、`web.nimi.ai`、`nimi.xyz`、`www.nimi.xyz` 的请求以 `308` 重定向至 `https://nimi.ai`，完整保留原始路径与查询参数。
   - **严禁**匹配或拦截 `*.nimi.xyz`（如 `note-gen.nimi.xyz`、`open-notebook.nimi.xyz` 等独立 Hosted Web App 子域）。`portal.mjs` 对非 `https://nimi.ai` 且不在上述四个别名集合内的来源直接返回 `404`。

2. **语言决策与查询参数迁移（`publicRoute`）**
   - 语言优先级：显式查询参数 `?lang=zh|en`（或 `?locale=zh|en`，兼容 `zh-CN` 等前缀） → URL 已有的 `/zh/` 或 `/en/` 前缀 → 宿主注入的 `language(request)` 偏好 → 默认 `'zh'`。
   - 命中已知页面时，剥离 `lang` 与 `locale` 参数并保留其余全部公开参数（如 `?q=`、`?carrier=`、`?os=`、`?sort=`、`?app=`、`?next=`、`?from=`、`?try=`、`?west=`），规范化至 `/{zh|en}/<key>/`。
   - 状态码：无语言前缀或携带显式 `?lang=`/`?locale=` 的跳转使用 **`302`**（且 `Cache-Control: private, no-store`，防止跨用户缓存语言偏好）；已带语言前缀的历史路径规范化（如 `/zh/terms.html` → `/zh/terms/`、`/en/index.html` → `/en/`）使用 **`308`**。

3. **旧地址、下架地址与页面内片段承接**
   - 历史 `.html` 与 `/index.html`（如 `/index.html`、`/home.html`、`/apps.html`、`/platform.html`、`/developers.html`、`/download.html`、`/code-signing.html`、`/terms.html`、`/privacy.html`）自动跳转至对应双语规范目录。
   - 旧站点地图中的 4 个未作为正式产品上架的历史条目（`/apps/zhiyu`、`/apps/polyagent`、`/apps/vane`、`/apps/videolingo`）以及已退出的 `/play/`、`/examples/*`，在同名正式应用尚未上架前自动以 308 跳转至 `/{locale}/home/?try=home`（附带对应 `&app=...` 或 `&surface=apps`）；已正式上架的条目（如 `/examples/open-pencil/`、`/examples/stage/`）以及未来新上架的同名条目，自动优先进入 `/{locale}/apps/{slug}/`。
   - 已退役的 `/blueyard`、`/blueyard.html`、`/zh/blueyard`、`/en/blueyard` 返回 **`410 Gone`**；宿主还可通过 `portal({ withdrawn: [...] })` 动态追加紧急下架路径（立即返回 `410`，同时拦截指向该路径的重定向）。
   - 客户端片段（URL `#hash`，不发往服务端）由 `public/arrivals.js` 在浏览器内承接（如旧首页 `#hero-demo` 打开导览演示，旧 `?sample=...#lab` 迁移至平台能力实验室）。

---

## 三、必须由主仓保留或接管的受信任业务路由

以下路由前缀在 `publicRoute()` 中标记为 `type: 'service'`，在 `portal.mjs` 中**先于任何静态页面匹配与重定向**直接分流给主仓处理器，原样保留 HTTP 方法、请求头、Cookie 与全部查询参数：

| 路由前缀 | 主仓职责与注入接口 | 关键兼容要求 |
| --- | --- | --- |
| `/login`（及子路径） | `account(request)`（Realm / 登录前端与认证流程） | 保留登录参数、返回地址白名单校验与凭据隔离；不得被公共静态页缓存 |
| `/register`（及子路径） | `account(request)`（注册流程） | 同上 |
| `/account` 与 `/account/*` | `account(request)`（登录后 Nimi Home Web 控制台及深链） | 必须支持 `/account`、`/account/apps`、`/account/apps/:slug`、`/account/explore`、`/account/profile`、`/account/friends`、`/account/privacy`、`/account/security`、`/account/sessions`、`/account/data`、`/account/delete`、`/account/download`、`/account/runtime`、`/account/2fa`、`/account/recovery`、`/account/oauth/callback`、`/account/connect` 直接刷新；**特别保留 `/account/connect` 的 `Referrer-Policy: strict-origin` 与 `Cache-Control: no-store`** |
| `/.well-known` 与 `/.well-known/nimi-apps*` | `directory(request)`（Storefront v2 公开目录服务） | 保留匿名 `GET`/`HEAD`、`/home`、`?after=&limit=`、`/:slug`、`ETag` 与 `If-None-Match` (`304`) 语义 |
| `/api` 与 `/api/*` | `portal.mjs` 直接返回 `404`（`no-store`） | 门户层不暴露或新建同名 `/api` 代理；账户和业务交互继续直接遵循 Realm 独立域名契约（`https://realm.nimi.ai`） |

> 若主仓生产环境中还存在上表之外的历史认证回调或受信任私有路由，集成前必须在门户分流层逐项核对并置于 `portal()` 之前或并入 `account` 分流规则。

---

## 四、正式应用目录与安装器的依赖关系

1. **Nimi Home 安装器与签名更新清单**
   - 公共网站**不托管**安装包二进制，也不在浏览器端跨域请求更新网关做运行时验签；而是在受控构建阶段读取并验签 `install.nimi.ai/nimi/v2/beta/{macos-arm64,windows-amd64}/latest.json` 的原始签名字节（见 `content/releases/` 与 `src/release/product-update-contract.mjs`）。
   - `npm run release` 在构建前后各执行一次在线 `check:live`，确保两份线上网关信封与本地审定信封完全一致。
   - 若清单已过 `expiresAt` 或 `content/releases/index.json` 中 `withdrawn: true`，静态构建与前端运行时（`public/start.js`）均会自动收起直接下载按钮，降级为官方说明与 GitHub Releases 入口。

2. **公开应用目录与 Hosted Web 访客入口**
   - 目录快照来自 `https://nimi.ai/.well-known/nimi-apps`（Storefront v2），保存在 `content/revision.json`、`content/taxonomy.json` 与 `content/apps/*.json`，媒体按 `media.nimi.ai` 内容寻址核对后收于 `public/media/` 与 `public/thumb/`。
   - 各应用的网页版可用性、访问模式（`direct` / `pc-app-tunnel`、`guest-preview` / `auth-required`）与实测时间记录在 `content/editions.json`，免登录产品能力简介维护在 `content/guest-tasks.json`（不与补丁版本号绑定）。前台页面不再设 30 天定时自动失效；发行复核周期保留在发布流程中，已知 `blocked`、故障或撤回项由真实服务停发并通过 `verified: false` / 下架后重新构建即时撤下。
   - 公共详情页识别 `?from=<slug>` 时，仅在 `slug` 精确匹配当前已发行网页应用时生成指向 `ACCOUNT_ORIGIN/account/apps/<slug>` 的返回入口；该链接仅表达导航意图，不携带任何令牌或授权状态。

---

## 五、公共资源与账号业务之间的潜在路径与配置冲突

主仓集成时请重点核查以下 5 项冲突点：

1. **`/home` 与 `/apps` 的登录前后语义分界**
   - `/home`（重定向至 `/{locale}/home/`）是**匿名公开介绍与模拟导览页**；登录后的真实个人控制台在 **`/account`**（及 `/account/runtime`）。
   - `/apps` 与 `/apps/:slug`（重定向至 `/{locale}/apps/...`）是**匿名公开应用目录与详情**；登录后的个人应用页在 **`/account/apps`**，机器可读 JSON 接口在 **`/.well-known/nimi-apps`**。三者不可混用或互相回退。
2. **SPA 通配回退（`*`）抢占边界**
   - 主仓合成器（`scripts/release/compose-official-web.mjs`）通过 `config/creative-public-web.json` 锁定已核验的 `nimi-creative` `web/v*`（`> 1.0.0`）构件，并与受信任 Account Web 合成统一站点及 `_routes.json`。
   - **只能对 `/login`、`/register`、`/account/*` 启用账户前端 SPA 路由回退**；决不能对未知公共路径返回账户 SPA `index.html`（`200`），也决不能让静态站的 `404.html` 拦截 `/account/*` 深链。主仓已退役的旧 Landing 与旧 `docs/` 不再参与任何构建或回退。
3. **全局 `_headers` 的 `X-Frame-Options: DENY` 与 `/window.html` 同源框架例外**
   - 若在边缘 `_headers` 保留无差别的 `/* -> X-Frame-Options: DENY` 或 `frame-ancestors 'none'`，会覆盖 `/window.html` 必需的 `SAMEORIGIN` / `frame-ancestors 'self'`，导致全站试玩窗口打开为空白框。
   - 主仓门户合成层与 `portal.mjs`（借助 `pageHeaders(path)`）必须保持一致：对普通公共页输出 `DENY` / `frame-ancestors 'none'`，并为 `/window.html` 单独保留 `SAMEORIGIN` / `frame-ancestors 'self'` 与 `X-Robots-Tag: noindex`。
4. **`Referrer-Policy` 与 `Cookie` 隔离冲突**
   - 公共页面统一使用 `Referrer-Policy: no-referrer`；但桌面授权页 **`/account/connect` 必须保持 `Referrer-Policy: strict-origin`** 以确保表单提交携带精确 `Origin`。`portal.mjs` 在命中 `/account` 时直接透传上游响应头，不覆盖账户响应头。
   - 访问公共静态资源时必须像 `portal.mjs` 一样仅构造白名单缓存/范围请求头，不把同域下的会话 Cookie 传入静态存储层或公开缓存键。
5. **静态文件名阴影冲突**
   - 账户 SPA 构建出的静态 JS/CSS 资源目录（若与公共站同域部署）必须放置在独立前缀（例如账户自有子路径或带独立前缀的 `/assets/`），避免与公共站根目录下的 `/ui.js`、`/site.css`、`/window.html`、`/experience-assets/*`、`/exhibits/*` 发生同名覆盖。

---

## 六、`portal.mjs` 与 `public-routing.mjs` 的接入方式与责任边界

候选交付包（`web-<tag>/`）内的 `adapter/portal.mjs` 与 `adapter/public-routing.mjs` 为零依赖标准 Web Fetch API 模块（`Request` → `Promise<Response>`），可直接运行于 Cloudflare Workers / Pages Functions 或 Node 24：

- **Creative 交付模块负责**：门户别名域 `308` 归一、非门户域拒绝、HTTP 方法限制（`GET`/`HEAD`）、`/api` `404` 阻断、业务前缀原样转交、紧急 `withdrawn` `410` 阻断、双语及历史 URL 重定向、静态资产请求头净化（剥离 Cookie）、`pageHeaders` 安全头及 `/window.html` 同源框架例外、按指纹分层的 `Cache-Control`。
- **主仓宿主负责**：注入真实的 `account(request)`、`directory(request)`、`assets(key, init)`、可选的 `language(request)` 与 `withdrawn` 列表；管理 Cloudflare 生产域名绑定、Realm 环境变量、凭据密钥、边缘缓存清理与分阶段切流。

---

## 七、正式部署前置要求

1. **构建环境与三轨标签契约**：固定使用 Node.js `24.24.x`，正式候选构建必须确认 `SITE_ORIGIN=https://nimi.ai`、`ACCOUNT_ORIGIN=https://nimi.ai`（默认值，构建产物 `sitemap.xml`、canonical、hreflang、Open Graph 与账号入口均绑定该来源）。Creative 使用 `docs/v*`（`> 1.0.0`）独立发布 Docs，使用 `web/v*`（`> 1.0.0`，如 `web/v1.1.0`）交付公共 Web 候选包；主仓使用 `portal/v*`（`> 1.0.0`）锁定 `web/v*` 产物并与 Account Web 合成发布（`docs/v1.0.0`、`web/v1.0.0`、`portal/v1.0.0` 均为已完成的首次切换回填基线，不再重复用作常规发布标签）。
2. **跨站上线顺序**：**先完成 `https://docs.nimi.ai` 正式发布与线上核验，再切换 `https://nimi.ai`**，确保官网指向的新手册指南、`/agent`、`/llms.txt` 与章节锚点全部可达。
3. **原子切换与延迟加载块平滑过渡**：以通过 `verify.mjs` 校验的整批候选产物原子切换；若存在灰度切流或长生命周期打开的标签页，建议在边缘静态层短期保留上一版的 `/experience-assets/*` 与 `/exhibits/*` 哈希分块，避免老页面点击试玩时出现分块 404。
