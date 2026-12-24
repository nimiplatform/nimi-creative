---
description: "第一次安装 Nimi Home。Nimi Home 0.4.0 Beta 使用指南。"
---
# 第一次安装 Nimi Home

在准备运行 AI 的那台电脑上安装。第一次需要联网和 Nimi 账号。使用手机或平板时，可以先[试用开放访客功能的网页应用](https://nimi.ai/zh/apps/?platform=guest#browse)。

## 选择正确的安装包 {#device}

| 电脑 | Home 0.4.0 Beta |
| --- | --- |
| Apple 芯片 Mac | 使用已签名并公证的 PKG。最低 macOS 26.0，本版列出 26 和 27 |
| Windows x64 | 最低 10.0.19041。EXE 尚无系统签名，授权前必须核对摘要 |
| Intel Mac、Windows ARM、Linux | 本轮无对应 Home 安装包 |

从 [Nimi 下载页](https://nimi.ai/zh/download/)选包。需要原位更新、修复或卸载已有安装时，见[更新、修复与卸载](./upgrade)。开发 Runtime 的平台清单不能用来判断 Home 能否安装。

## 打开前先核对 {#verify}

在下载页展开「核对文件与来源」，确认版本、文件名、字节数和 SHA-256 与[发行记录](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0)一致。在保存文件的目录中执行对应命令。

```sh
shasum -a 256 Nimi-0.4.0-macos-arm64.pkg
pkgutil --check-signature Nimi-0.4.0-macos-arm64.pkg
```

```powershell
Get-FileHash -Algorithm SHA256 .\Nimi-0.4.0-windows-amd64.exe
Get-AuthenticodeSignature .\Nimi-0.4.0-windows-amd64.exe
```

安装包打不开时，先核对系统、芯片和文件。摘要不同、来源无法确认或单位要求安装器签名时先停下。请保留系统保护。更新清单签名和操作系统安装器签名分别核对，详见[代码签名政策](https://nimi.ai/zh/code-signing/#verification)。

## 登录，选好存储位置 {#sign-in}

1. 按安装器提示完成安装，按需允许后台项目或系统服务。打开 Nimi Home。
2. 在系统浏览器完成登录、必要的二次验证与授权，再回到 Home。密码只在正式登录页输入。
3. 选择一个本机可读写、空间足够的文件夹，点「继续」。避免根目录、临时盘、云同步文件夹和会断开的磁盘。某些模型操作需要支持硬链接。已经完成的步骤可能跳过。

**看到首页**表示可以开始设置。[准备一款文字模型](./models#test)就能在 Home [试一句](./models#reply)。想读资料或写笔记，再[安装第一款应用](./first-app)。如果停在浏览器或服务检查，先[按现象排查](./connection)，保留原数据目录。

## Source Basis

[Nimi Home 发行说明](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home 操作](/zh/desktop/) · [应用目录](https://nimi.ai/zh/apps/)

