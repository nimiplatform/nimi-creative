# Nimi Docs · Cloudflare Pages 长期发布、按需预览与回滚规程

`nimi-creative/docs` 独立负责 `https://docs.nimi.ai` 的长期构建、验收、预览、生产部署与回滚。
`nimi.ai` 主站及账号、目录等受信任业务由 Nimi 主仓通过 `portal/vX.Y.Z` 统一合成部署，本工程不持有主站凭据、不操作 `nimi` Pages 项目、也不创建额外预览或生产 Worker。

## 一、生产托管事实、统一内容摘要与历史基线映射

| 项目 | 正式配置 |
| --- | --- |
| **Cloudflare Pages 项目名** | **`nimi-doc`**（严禁新建同名项目或切换至 Workers 版本部署） |
| **生产分支（`production_branch`）** | **`web`**（向 `--branch web` 上传即刻生效于 `https://docs.nimi.ai`；严禁使用 `main` 作为生产分支） |
| **Git 自动构建策略** | Production 与 Preview 自动构建均已关闭，统一采用受控 Direct Upload |
| **上传目录边界** | 仅上传已验收的纯静态产物目录 `./dist`（对应构建输出 `docs/.vitepress/dist/`），无 `_worker.js`、无 Functions、无服务绑定 |
| **统一部署内容树摘要（`distTreeSha256`）** | 对 `./dist` 内全部常规文件保留 `dist/` 前缀并按字典序排列，逐行拼接 `${fileSha256}  dist/${relPath}\n` 后计算 SHA-256（与 CF0 / CF2 口径完全一致） |
| **首批历史生产基线映射（`docs/v1.0.0`）** | 源提交 `72eb09551943c73e7faaa189412853cb2b94facd`，线上部署 UUID `72c06c90-8137-49d7-a390-7d4ead1f3363`（元数据 `nimi-creative Docs W1 20261223 tree 93dfe07493b4`）；其中 W1 494 项候选包装树摘要 `93dfe07493b494a7b29fea3c1d97c211f8d0f51964e110854a039422322512bb`（含已退役 `wrangler.jsonc`）在控制器中显式映射至统一 493 项 `distTreeSha256` **`5ed909599eccd0af953d2997a7e6ab6be7c89f124fc0171fb1c346f6ce108d00`** |
| **接管前旧站基线映射（`legacy`）** | 线上历史部署 UUID `a93ac7c1-f8cf-4e48-a8cd-356573b7a30a`（来源 `nimiplatform/nimi` `web` 分支 `b8454b7807bcd5a7ae44bedaea876b4faff4ccdf`），映射为 `baseline: "legacy"` |
| **版本命名与基线排除门禁** | 附注 Tag **`docs/vX.Y.Z`**（`> 1.0.0`）；`docs/v1.0.0`、`web/v1.0.0`、`portal/v1.0.0` 在准入层永久排除 |

## 二、构建分离、审批前后强制 UUID 锁与内容幂等架构

1. **零凭据构建与验证阶段（`build-and-verify`，无云端环境）**：
   - 日常 PR 与 `main` 推送仅运行 `ci.yml` 检查与构建。
   - 推送主线可达的附注 Tag `docs/vX.Y.Z`（`> 1.0.0`）时，在**零云端凭据**下完成 `pnpm install --frozen-lockfile --ignore-scripts && pnpm test`，调用 `pnpm run candidate -- docs/vX.Y.Z` 生成跨平台无旁车归档与统一 `distTreeSha256`，并上传 90 天保留期的不可变构件 `docs-vX.Y.Z`。
2. **审批前强制生产指针快照阶段（`snapshot-production-pointer`，环境 `docs-preflight`）**：
   - 在进入 `docs-production` 人工审批前，使用最小只读凭据（优先 `CLOUDFLARE_PAGES_READ_TOKEN` `Cloudflare Pages: Read`，兼容 `CLOUDFLARE_API_TOKEN`）调用 `node tools/pages-release.mjs snapshot-pointer`（回滚时为 `snapshot-rollback-pointer`）查询 `nimi-doc` 当前实际生产 `canonical_deployment.id`，输出强制快照 `pre_approval_deployment_id`。
   - **默认内容级幂等跳过**：无论重跑相同 Tag、创建了内容未变的新 Tag，还是当前线上仍处于手工上线的 W1 生产基线（`72c06c90…` / `5ed90959…`），只要目标 `distTreeSha256` 与线上实际部署内容完全一致，均默认返回 `skip-identical`，校验正式域后直接退出，不产生重复生产部署。若相同 Tag 内容不同或请求了低于线上版本的 Tag，则立即报错阻断。
3. **受保护生产审批与审批后指针复核阶段（`deploy-production`，环境 `docs-production`）**：
   - 生产发布与生产回滚共享同一串行并发组（`cancel-in-progress: false`），需要受保护环境人工审批。
   - 审批放行后，第一步强制执行 `node tools/pages-release.mjs preflight <TAG> <DIST_TREE_SHA> --require-previous-uuid "$PRE_APPROVAL_UUID"`：重新查询 `nimi-doc` 实时 `canonical_deployment.id`，**一旦审批等待期间生产 UUID 发生变化（或缺失快照），立即终止发布**，绝不覆盖并发上线版本。
   - 仅将已核验构件解包后的 `./dist` 通过 `wrangler@4.177.0 pages deploy "$DIST_DIR" --project-name nimi-doc --branch web` 上传，并对固定部署地址（`--expect-noindex`）和 `https://docs.nimi.ai` 执行全量验证（覆盖双语检索分块、全部带哈希 CSS、12 份机器 `.md` 及机器 JSON 精确 SHA-256）。
4. **按需隔离预览（`workflow_dispatch` → `preview`，环境 `docs-preview`）**：
   - 显式要求 `preview-<slug>` 分支名（严禁 `web`、`main`、`production` 等），上传同一受验 `./dist` 并校验固定预览地址的 `X-Robots-Tag: noindex`。

## 三、历史版本回滚与目标受审产物验收规程

回滚操作**严禁使用当前工作流检出的 `HEAD` 重新构建产物作为参考 `dist`**（否则新旧版本的搜索分块哈希、CSS 文件名与文稿摘要差异会导致误报失败或漏检）：

1. **审批前后双阶段校验**：
   - `snapshot-rollback-pointer` 在审批前核验目标 UUID 为 `nimi-doc` 下 `environment === "production"` 且 `latest_stage.status === "success"` 的历史生产部署（拒绝任何 Preview UUID），自动识别目标版本时代（`current` `v1.0.0+` 或接管前 `legacy`），并锁定当前生产 `pre_approval_deployment_id`。
   - 审批通过后，`rollback` 通过 `--require-previous-uuid "$PRE_APPROVAL_UUID"` 再次确认生产指针未漂移。
2. **目标历史部署受审参考产物自动解析与摘要强校验（`resolveHistoricalRollbackReference`）**：
   - 对 `v1.0.0+` 历史生产部署，按优先级解析该部署对应的受审产物，且**每条路径都必须先通过 `computeDocsDistTreeSha256(refDist) === targetDistTreeSha256` 强校验**：
     1. 显式传入的受审归档 `--reference-archive <docs-vX.Y.Z.tar.gz>`（兼容本机保留的 `docs-w1-20261223.tar.gz`）；
     2. 显式传入且树摘要与目标历史版本完全匹配的 `--dist <historical-dist>`（若误传不同版本的 `dist` 会立即报错拒绝）；
     3. GitHub Actions 中未过期的目标版本不可变构件 `docs-vX.Y.Z`（校验归档 SHA-256、`verify.mjs` 与 `distTreeSha256`）；
     4. 基于目标历史附注 Tag（如 `docs/v1.0.0`）或部署 `commit_hash`（如 `72eb09551943c73e7faaa189412853cb2b94facd`）创建的隔离 `git worktree` 锁定构建，并在回滚前先证明重建结果的 `distTreeSha256` 与该历史部署记录完全一致。
   - 调用 Cloudflare Pages Rollback API 切换至目标生产 UUID 后，使用上述**目标历史版本自己的受审 `dist`**（包含该版本对应的 `en.data.*.js`、`zh.data.*.js` 搜索分块、`assets/*.css`、`versions.json`、`hashmap.json` 与 12 份 `.md` 摘要）对 `https://docs.nimi.ai` 完成精确验收；若回退至接管前 `a93ac7c1-f8cf-4e48-a8cd-356573b7a30a`（`legacy`），则按旧版基线验收并提示通知主站核查跨站链接。

## 四、GitHub Environments 最小权限配置清单（由 Cloudflare Session / 管理员配置）

| GitHub Environment | 审批要求 | 所需 Secrets |
| --- | --- | --- |
| `docs-preflight` | 无需人工审批（用于审批前锁定实时生产 UUID 快照） | `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_PAGES_READ_TOKEN`（仅 `Cloudflare Pages: Read` 只读权限） |
| `docs-production` | **开启 Required reviewers 人工审批** | `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`（`Cloudflare Pages: Edit`） |
| `docs-preview` | 按团队预览策略配置 | `CLOUDFLARE_ACCOUNT_ID`、`CLOUDFLARE_API_TOKEN`（`Cloudflare Pages: Edit`） |
