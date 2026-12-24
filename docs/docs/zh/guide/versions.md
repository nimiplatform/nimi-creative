---
description: "选择工具链版本。Nimi Home 0.4.0 Beta 使用指南。"
---
# 选择工具链版本

这组版本用于复查 Home 0.4.0 Beta 的公开接入。先读项目的锁文件和已安装工具。下面两种组合都已在独立最小项目里通过静态检查和构建。

## 两种组合 {#matrix}

| 工具 | 当前脚手架默认（`0.18.3`） | 保留旧范围（`^0.27.0` Shell） |
| --- | --- | --- |
| Node.js / pnpm | 24.24.0 / 10.34.9 | 相同 |
| App Tools / Nimi Coding | 0.18.3 / 0.7.1 | 相同 |
| SDK | 0.27.1 | 0.27.1 |
| App Shell | 0.28.0 | 0.27.0 |

App Tools `0.18.3` 新建项目默认写入 App Shell `^0.28.0` 与 SDK `^0.27.1`。较早创建的项目或兼容性示例若保留 `^0.27.0`，不会自动选择 `0.28.0`；显式升级到 App Shell 0.28.0 时要求 SDK `^0.27.1`。托管网页加载的 Shell 也可能独立更新。Kit 0.27.1 与 Vercel AI 适配器 0.11.0 是独立包，已发布的 0.11.0 要求 `@nimiplatform/sdk` `^0.27.0`、`ai` 7 和 `@ai-sdk/provider` 4。

## 一次只核实一件事 {#proof}

App Tools 创建项目、同步约定并执行检查。SDK 调用能力。App Shell 提供接入入口和 Nimi Center。Kit 提供界面组件。Nimi Coding 参与生成项目指引及检查。AGENTS.md 保留本项目的约定，生命周期 Skill 提供对应版本的操作步骤。

从[只读评估](/zh/start/develop-with-ai#audit)或[新建项目](/zh/start/create-an-app)开始。已有接入请按[升级与上游同步](/zh/start/develop-with-ai#upgrade-sync)分开验证。`check`、`test`、`build` 通过后，还要在实际 Home 上核对授权、拒绝、真实回复和重开后的结果。

## Source Basis

[Nimi Home 发行说明](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home 操作](/zh/desktop/) · [应用目录](https://nimi.ai/zh/apps/) · [包版本和操作指南](/zh/agent)

