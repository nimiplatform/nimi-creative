---
description: "Install Nimi Home · Nimi Home 0.4.0 Beta guide."
---
# Install Nimi Home

Install on the computer that will run your AI. You need internet access and a Nimi account for first sign-in. On a phone or tablet, you can [try web apps with guest access](https://nimi.ai/en/apps/?platform=guest#browse).

## Choose an installer {#device}

| Computer | Home 0.4.0 Beta |
| --- | --- |
| Apple silicon Mac | Signed and notarized PKG. Minimum macOS 26.0. This release lists 26 and 27. |
| Windows x64 | Build 10.0.19041 or later. The EXE is unsigned. Check its digest before granting permission. |
| Intel Mac, Windows on ARM, Linux | No Home installer in this release. |

Choose a package on the [download page](https://nimi.ai/en/download/). Updating, repairing or removing an existing installation? See [Update, repair and uninstall](./upgrade). The standalone Runtime has a different platform list.

## Check the file before opening it {#verify}

Expand **Check file & source**. Match the version, name, byte count and SHA-256 to the [release record](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0). Run the commands for your platform from the download folder.

```sh
shasum -a 256 Nimi-0.4.0-macos-arm64.pkg
pkgutil --check-signature Nimi-0.4.0-macos-arm64.pkg
```

```powershell
Get-FileHash -Algorithm SHA256 .\Nimi-0.4.0-windows-amd64.exe
Get-AuthenticodeSignature .\Nimi-0.4.0-windows-amd64.exe
```

Stop if the hash differs, the source is unclear, or your organization requires a signed Windows installer. Leave system protections enabled. The [code signing policy](https://nimi.ai/en/code-signing/#verification) distinguishes a signed update manifest from an installer signature.

If the installer won’t open, check the system, processor and file against the release before trying again.

## Sign in and choose a folder {#sign-in}

1. Follow the installer prompts for system services or background items. Open Nimi Home.
2. Finish sign-in, any second factor and consent in the system browser. Return to Home. Enter your password only on the official sign-in page.
3. Choose a writable local folder with room for apps and models. Select **Continue**. Avoid drive roots, temporary, cloud-synced or removable folders. Some model operations require hard links. Completed steps may be skipped.

**When you see Home**, you can start configuring it. [Set up a text model](./models#test) and [ask a question in Home](./models#reply). You can [install your first app](./first-app) when you have a task for it. If sign-in or a service check stalls, [troubleshoot the connection](./connection) before making changes to your data folder.

## Source Basis

[Nimi Home release notes](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home guide](/desktop/) · [App catalog](https://nimi.ai/en/apps/)

