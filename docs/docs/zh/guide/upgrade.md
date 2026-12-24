---
description: "更新、修复与卸载 Nimi Home。Nimi Home 0.4.0 Beta 使用指南。"
---
# 更新、修复与卸载 Nimi Home

通过[官网下载页](https://nimi.ai/zh/download/)或[正式发行记录](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0)获取完整安装包，即可原位更新或修复 Nimi Home。安装新版本或重新安装当前版本时，原有的本地数据目录、已下载模型、已安装应用与账号配置都会保留。

## 更新或修复前 {#before}

- 等正在进行的模型下载与长任务结束。使用各应用的导出功能保存重要项目，并单独保留原始素材。若唯一副本暂时打不开，先保留现有安装和数据目录，不要急于覆盖或清理。
- 记录当前系统用户、Nimi 账号与本地数据目录位置。授予系统安装权限前，先[核对完整安装包摘要与签名](./install#verify)。
- Windows 请先退出 Nimi Home 和已打开的桌面应用，再原位运行安装器；macOS 直接运行已签名公证的 PKG 更新主程序与系统辅助服务。

## 重新打开与故障恢复 {#after}

用原系统用户打开 Nimi Home，核对伙伴、模型、已安装应用和正在进行的工作。Home 本身即可直接与伙伴交谈；需要其他独立应用时，按[当前应用目录](https://nimi.ai/zh/apps/)选择安装。

若 Home 无法启动或找不到原有内容，先停下并保留原数据目录与备份，按[登录和连接排查](./connection)检查服务状态。避免跨不同 Nimi 账号复制数据库，也不要用更早期的版本打开已经迁移过的数据目录。

[用副本检查哪些资料能直接带走](./leave#test)

## 卸载与资料保留 {#uninstall}

卸载 Nimi Home 只会移除桌面程序与后台辅助项（macOS 运行 `/Applications/Nimi/Uninstall Nimi.command`，Windows 在 **设置 → 应用 → 已安装的应用** 中卸载）。本地数据目录（默认 `~/.nimi/data` 或安装时选定的 `nimi_data` 路径）、已下载模型、已安装应用与账号凭据都会默认保留，以便修复重装后继续使用。

不要把卸载当作清空个人数据的方式。需要停用或移交电脑时，请先导出所需资料、撤销会话与应用授权，再按[决定离开 Nimi](./leave)手动清理本地目录。

## Source Basis

[Nimi Home 发行说明](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home 操作](/zh/desktop/) · [应用目录](https://nimi.ai/zh/apps/)

