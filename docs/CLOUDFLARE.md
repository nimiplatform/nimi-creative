# Nimi Docs · Cloudflare 预览、正式发布与回滚规程

`nimi-creative/docs` 独立负责 `https://docs.nimi.ai` 的长期构建、预览、正式发布与回滚。
`nimi.ai` 主站及账号、目录等受信任业务由 Nimi 主仓统一集成部署，本目录绝不触碰 `nimi.ai` 生产项目或主仓业务凭据。

## 一、架构与环境隔离

1. **构建与发布凭据分离**
   - **构建阶段（无云端凭据）**：在干净环境中执行 `pnpm install --frozen-lockfile --ignore-scripts && pnpm test && pnpm run verify:deploy`，并通过 `pnpm run candidate -- <tag>` 生成带完整文件清单与 `SHA256SUMS` 的确定性发布包。
   - **预览阶段（`docs-preview` 隔离凭据）**：仅消费已通过校验的构建产物上传至预览环境（`nimi-docs-preview` 或预览分支），自动带有 `X-Robots-Tag: noindex`，不绑定 `docs.nimi.ai`。
   - **生产阶段（`docs-production` 受控凭据）**：仅提升已经通过预览核验的确定版本产物至 `docs.nimi.ai`。

2. **静态托管与响应语义**
   - 部署根目录固定为构建生成的 `docs/.vitepress/dist/`（候选包内为 `dist/`）。
   - `wrangler.jsonc` 使用 Cloudflare Workers Static Assets 原生能力：
     - `html_handling: "auto-trailing-slash"`：目录返回 `index.html`（`/zh` 自动 `308` 至 `/zh/`），无后缀路径解析同名 `.html`（如 `/agent`、`/zh/agent`、`/start/develop-with-ai`），深链接可直接刷新。
     - `not_found_handling: "404-page"`：未知路径返回 `404.html` 且保持 **HTTP 404** 状态码，绝不回退为首页 `200`。
   - `docs/public/_headers`（随构建进入 `dist/_headers`，同时兼容 Cloudflare Workers Static Assets 与 Cloudflare Pages）：
     - `/llms.txt` → `text/plain; charset=utf-8`
     - `/*.md`（12 份机器可读文稿与 2 份练习文件）→ `text/markdown; charset=utf-8`
     - `/*.json`（`/versions.json`、`/sections.json`、`/hashmap.json`）→ `application/json; charset=utf-8`
     - `/assets/*`（带内容哈希的脚本、样式与按语言拆分的搜索索引块）→ `public, max-age=31536000, immutable`
     - HTML、机器文稿与 JSON 映射 → `public, max-age=0, must-revalidate`，确保修订与回滚立即生效
     - `*.pages.dev` 与 `*.workers.dev` 预览域名强制附加 `X-Robots-Tag: noindex`。

## 二、首次云端接入前的只读核查（防止重复建项）

获得 Cloudflare 授权凭据后，**禁止直接新建重复生产项目或改写正式 DNS**。先执行只读盘点：

```sh
# 1. 核查当前账号与已存在的 Workers / Pages 项目
npx wrangler@4 whoami
npx wrangler@4 deployments list --name nimi-docs || true
npx wrangler@4 pages project list
```

- **情形 A：`docs.nimi.ai` 尚未绑定 Pages，或已采用 Workers Static Assets**
  使用本目录 [`wrangler.jsonc`](wrangler.jsonc) 的 `nimi-docs`（生产）与 `nimi-docs-preview`（预览），在完成版本上传与预览验收后，于 Cloudflare Custom Domains 将 `docs.nimi.ai` 绑定至 `nimi-docs`。
- **情形 B：`docs.nimi.ai` 当前绑定在既有 Cloudflare Pages 项目上**
  复用该既有 Pages 项目名称 `<EXISTING_DOCS_PAGES_PROJECT>`，不另建重名生产项目：
  - 预览上传：`npx wrangler@4 pages deploy ./dist --project-name <EXISTING_DOCS_PAGES_PROJECT> --branch preview`
  - 正式上传：`npx wrangler@4 pages deploy ./dist --project-name <EXISTING_DOCS_PAGES_PROJECT> --branch main`
  `dist/_headers` 与根目录 `404.html` 在 Cloudflare Pages Direct Upload 下具有完全一致的 HTTP 行为。

## 三、标准发布流程

### 1. 本地或 CI 生成受检候选包（零云端凭据）

```sh
cd docs
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
pnpm run verify:deploy
pnpm run candidate -- 20261223-r1
```

候选包输出至 `.nimi/local/handoffs/web-docs-v1/candidates/docs-20261223-r1/` 及同名 `.tar.gz`、`.tar.gz.sha256`。

### 2. 预览部署与自动核验

进入解压后的候选包目录，先核对完整性再上传预览：

```sh
node verify.mjs
npx wrangler@4 versions upload --config wrangler.jsonc --env preview
```

用返回的预览地址从 `docs/` 执行全量 HTTP 契约检查：

```sh
node tools/verify-deploy.mjs --url https://<preview-url> --expect-noindex
```

### 3. 正式生产放行（先 Docs，后 Web）

当 Web 存在指向新增手册章节或机器文稿的链接时，**必须先完成 `docs.nimi.ai` 上线与核验，再由主仓切换 `nimi.ai`**。

```sh
# 在已通过 node verify.mjs 核验的候选包目录执行：
npx wrangler@4 versions upload --config wrangler.jsonc
# 记录输出的 Version ID，并在其版本预览地址通过 verify-deploy.mjs 后正式切流：
npx wrangler@4 versions deploy <VERSION_ID>@100% --config wrangler.jsonc -y

# 正式域名线上验收（确认无 noindex、404 语义、机器入口、搜索块与双语章节全部正常）：
cd /path/to/nimi-creative/docs
node tools/verify-deploy.mjs --url https://docs.nimi.ai
```

## 四、回滚规程

1. **前置核对**：确认目标回滚版本未重新引入已废弃的软件指引或旧版未经授权的思想文稿（核对候选包 `manifest.json` 中的 `inputs.manuscripts` 与 `inputs.packages`）。
2. **Workers Static Assets 秒级版本回滚**：
   ```sh
   npx wrangler@4 rollback <PREVIOUS_APPROVED_VERSION_ID> --config wrangler.jsonc -y
   ```
   Cloudflare Workers 版本与对应的静态资产清单绑定为同一不可变快照，回滚会原子恢复上一版的 HTML、`hashmap.json`、搜索索引块、`/assets/*` 与 12 份机器文稿。
3. **Pages 项目回滚**（若沿用既有 Pages 项目）：
   在 Cloudflare Dashboard → Workers & Pages → `<EXISTING_DOCS_PAGES_PROJECT>` → Deployments 对上一批准生产部署执行 **Rollback**，或从本地留存的上一批准候选包重新执行 `wrangler pages deploy ./dist --branch main`。
4. **回滚后必查**：
   ```sh
   node tools/verify-deploy.mjs --url https://docs.nimi.ai
   ```
   同时通知主仓核对 `nimi.ai` 上是否存在依赖已回滚新路径的官网入口。
