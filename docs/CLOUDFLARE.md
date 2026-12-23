# Nimi Docs · Cloudflare Pages 长期发布、按需预览与回滚规程

`nimi-creative/docs` 独立负责 `https://docs.nimi.ai` 的长期构建、验收、预览、生产部署与回滚。
`nimi.ai` 主站及账号、目录等受信任业务由 Nimi 主仓通过 `portal/vX.Y.Z` 统一合成部署，本工程不持有主站凭据、不操作 `nimi` Pages 项目、也不创建额外预览或生产 Worker。

## 一、生产托管事实与版本体系

| 项目 | 正式配置 |
| --- | --- |
| **Cloudflare Pages 项目名** | **`nimi-doc`**（严禁新建同名项目或切换至 Workers 版本部署） |
| **生产分支（`production_branch`）** | **`web`**（向 `--branch web` 上传即刻生效于 `https://docs.nimi.ai`；严禁使用 `main` 作为生产分支） |
| **Git 自动构建策略** | Production 与 Preview 自动构建均已关闭，统一采用受控 Direct Upload |
| **上传目录边界** | 仅上传已验收的纯静态产物目录 `./dist`（对应构建输出 `docs/.vitepress/dist/`），无 `_worker.js`、无 Functions、无服务绑定 |
| **版本命名契约** | 附注 Tag **`docs/vX.Y.Z`**（与 `web/vX.Y.Z`、`portal/vX.Y.Z` 及桌面/SDK 版本独立递增） |
| **首批基线排除门禁** | `docs/v1.0.0`（指向 `72eb09551943c73e7faaa189412853cb2b94facd`，对应已上线部署 `72c06c90-8137-49d7-a390-7d4ead1f3363`）在准入层永久排除，任何触发器、重跑或手工输入均拒绝重复部署 |

## 二、构建与凭据分离架构

1. **构建与无凭据核验阶段（`build-and-verify`）**：
   - 日常 PR 与 `main` 推送仅在 `ci.yml` 中运行构建、检索索引、机器文稿及双站跨站回归检查，绝不触发部署。
   - 仅当向 `nimiplatform/nimi-creative` 推送主线可达的附注 Tag `docs/vX.Y.Z`（版本严格大于 `1.0.0`）时，构建作业在**零云端凭据**下完成 `pnpm install --frozen-lockfile --ignore-scripts && pnpm test`，并调用 `pnpm run candidate -- docs/vX.Y.Z` 生成跨平台无旁车归档（区分传输包摘要 `archiveSha256` 与部署内容树摘要 `distTreeSha256`）。
2. **受保护生产审批与串行部署阶段（`deploy-production`，环境 `docs-production`）**：
   - 生产作业与回滚作业共享同一串行并发组（`cancel-in-progress: false`），确保不会取消进行中的发布。
   - 审批放行前后均通过 `node tools/pages-release.mjs preflight` 调用 Cloudflare Pages API 核对：
     - 目标项目必须为 `nimi-doc` 且 `production_branch === "web"`；
     - 核对当前 `canonical_deployment.id` 在审批等待期间未被另一场并发发布改写；
     - 若线上已处于相同 `docs/vX.Y.Z` 且 `distTreeSha256` 一致，重跑自动幂等跳过（`skip-identical`）；若版本号相同但树摘要不同，或线上已是更高版本，则立即报错阻断。
   - 从受控构件提取并运行 `node verify.mjs` 复核逐文件摘要后，使用固定版本 `wrangler@4.177.0` 仅将 `./dist` 上传至 `--project-name nimi-doc --branch web`。
   - 部署后自动运行 `node tools/pages-release.mjs verify-deployment`，同时对固定部署地址（`--expect-noindex`）与正式域 `https://docs.nimi.ai` 执行 `tools/verify-deploy.mjs --dist ./dist` 全量核验，并固化新旧生产部署 UUID 与回滚指令。
3. **按需隔离预览（`workflow_dispatch` → `preview`，环境 `docs-preview`）**：
   - 显式要求 `preview-<slug>` 分支名（`tools/pages-release.mjs check-preview-branch` 严禁传入 `web`、`main`、`production` 等分支）。
   - 上传同一受验 `./dist` 至 Pages 预览分支，通过固定预览地址核验 `X-Robots-Tag: noindex`、双语检索分块、12 份机器 `.md` 及 HTTP `404`。

## 三、响应头、缓存与 Scrape Shield 代码保护

- `docs/public/_headers`（随构建进入 `dist/_headers`）：
  - HTML、`/llms.txt`（`text/plain`）、`/*.md`（`text/markdown`）、`/*.json`（`application/json`）：`public, max-age=0, must-revalidate`
  - `/assets/*`（带内容哈希的脚本、样式与 `en.data.*.js` / `zh.data.*.js` 搜索分块）：`public, max-age=31536000, immutable`
  - `/404.html`：`no-store` + `X-Robots-Tag: noindex`
  - `https://:project.pages.dev/*` 与 `https://:version.:project.pages.dev/*`：`X-Robots-Tag: noindex`
- **npm `@version` 邮箱混淆防护**：`docs/.vitepress/config.ts` 在 `transformHtml` 中于 `#app` 外层包裹 Cloudflare 官方 `<!--email_off-->...<!--/email_off-->` 注释，既避免开启区域级 Scrape Shield 时将原始 HTML 中的 `app-tools@0.18.3` 改写为 `__cf_email__`，又保持 `#app` 内部 DOM 结构与 Vue 3 SSR 水合完全一致。

## 四、生产回滚规程

1. **首选：Cloudflare Pages 历史生产部署 UUID 秒级回滚**
   - 确认目标 UUID 在 `nimi-doc` 中存在、`environment === "production"` 且 `latest_stage.status === "success"`（严禁将预览部署 UUID 作为生产回滚目标）：
     ```sh
     CLOUDFLARE_ACCOUNT_ID=<ACCOUNT_ID> \
     CLOUDFLARE_API_TOKEN=<PAGES_WRITE_TOKEN> \
     node tools/pages-release.mjs rollback <TARGET_PRODUCTION_UUID> --dist ./dist --baseline current
     ```
   - 若需紧急回退至接管前旧版基线（如 `a93ac7c1-f8cf-4e48-a8cd-356573b7a30a`，不含新版 `/llms.txt` 与 `/agent`），传入 `--baseline legacy` 并同步通知主站核查跨站链接。
2. **备选：已批准恢复包重传（仅当历史 UUID 超过 Pages 保留期被清理时）**
   - 在空目录校验恢复归档 SHA-256 并执行严格解包，仅将其中经核对的 `dist/` 通过 `wrangler@4.177.0 pages deploy ./dist --project-name nimi-doc --branch web` 上传，记录新生成的生产 UUID 并按对应基线复验。
