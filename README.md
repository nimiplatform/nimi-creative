# Nimi Creative

在这里写作、设计、制作影片，也试验还不知道该叫什么的作品。

[Nimi Web](web/README.md) 和 [Nimi Docs](docs/README.md) 各自长期维护。一次发布、一部短片、一个角色、一次交互实验，都可以在 [Projects](projects/README.md) 里独立完成。比如为网站试做五个不同的首页，试作留在项目里，最终选定的设计随网站继续演进。

## 从哪里开始

| 目标 | 入口 |
| --- | --- |
| 开发、构建或接手 nimi.ai 公开网站 | [web/](web/README.md) 是唯一正式工程。部署产物位于 `web/dist/` |
| 理解网站的设计和内容维护 | [产品规划](web/docs/plan.md) · [设计](web/docs/design.md) · [内容与来源](web/docs/content.md) · [集成交接](web/docs/handoff.md) |
| 建设 Nimi 产品文档 | [docs/](docs/README.md) |
| 创作、重制或审阅 Nimi 世界和角色 | 在仓库根目录或 [forge/](forge/README.md) 打开 Codex，用 `$nimi-forge` 开始 |
| 尝试一个新想法 | [projects/](projects/README.md) |

### 本地运行网站

从仓库根目录进入网站工程。使用 Node.js 24 和 npm，首次运行或依赖锁文件变化后执行 bootstrap。

```sh
cd web
npm run bootstrap
npm run dev
```

[中文预览](http://localhost:4414/zh/) · [English](http://localhost:4414/en/)。发布前在同一目录执行 `npm run build` 与 [验收命令](web/README.md#复核)。网站的安装、构建和日常测试不依赖本机归档。

## 带什么进来

有时一句委托就够了。涉及现有产品时，可以从指定的公开页面重新体验，也可以接收一份独立导出的资料。两种方式都能在没有产品源码的环境里工作。

例如，要重做一个下载页，可以交来各平台的版本、可用的下载地址、适用条件和不能安装时会发生什么。旧页面的栏目、按钮文案和排版可以单独留作参考。若需要重现某个版本，保留出处和日期会很有用。

资料随作品保存。想独立探索时，给新会话目标和必要材料就够了。续作时，再带上选定的版本与决定。

<details>
<summary>请产品侧整理资料时，可以这样说</summary>

> 请把【范围】整理成一份离开本仓库也能使用的资料，供【受众与用途】的创作使用。保留真实内容、可公开的样例和素材，说明人在什么条件下做什么、会得到什么结果。标明对应版本、出处和还未确认的部分。旧设计和历史意见如有保留，请与事实分开。无需转交工程指令，也无需替创作者决定怎么呈现。

</details>

## 把作品交出去

让体验者从真正的入口试用。需要工程核查时，把候选版本、目标受众和待核对的行为交给产品侧独立查证。收到具体差异后，在这里改进作品。

### 双仓正式发布职责边界

- **本仓库（`nimi-creative`）**负责公共 Web（`web/`）与 Docs（`docs/`）的内容创作、视觉体验与独立静态构建：
  - 公共 Web 通过主线附注标签 **`web/v*`**（`> 1.0.0`，例如 `web/v1.1.0`）产出经校验的候选静态构建归档与路由适配器。
  - Nimi Docs 通过主线附注标签 **`docs/v*`**（`> 1.0.0`）独立交付并部署 `https://docs.nimi.ai`（详见 [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md)）。
- **Nimi 主仓（`nimi`）**负责认证、Account Web（`/login`、`/register`、`/account/*`）、Runtime Manager、Storefront API（`/.well-known/nimi-apps`）、边缘路由及最终门户发布，使用 **`portal/v*`**（`> 1.0.0`）锁定并合成已核验的 `web/v*` 公共站点产物与受信任 Account Web。
- `docs/v1.0.0`、`web/v1.0.0` 与主仓 `portal/v1.0.0` 均为已完成的首次生产切换回填基线，不作为常规发布目标；主仓已退役的旧 Landing 与旧 `docs/` 不作为本仓库的开发、构建或内容判断依赖。

## 本地工作

- [协作指引](AGENTS.md) 适用于整个创作空间。各作品在自己的目录内维护依赖、源文件和运行方法。
- [Forge](forge/README.md) 的作品与素材保存在 `.nimi/local/forge-v2/`，原样式库保留在 `.nimi/forge/`。两处均由 Git 忽略。新作和网站构建无需本机已有素材。
- `.nimi/local/` 由 Git 忽略。私人和未清权材料放在 `materials/`，导出文件放在 `exports/`，旧作品及参考工程放在 `archive/`，里程碑交付包放在 `snapshots/`。不要把这些路径作为正式工程的必需输入。
- 网站生成的 `web/dist/`、`web/engine/dist/` 和 `web/output/` 由开发工具在本机创建。进入版本库的源文件和素材应有相应使用权限。仅将审核通过的公开产物交给托管侧。
