---
description: "Update, repair and uninstall Nimi Home · Nimi Home 0.4.0 Beta guide."
---
# Update, repair and uninstall Nimi Home

Use a verified full installer from the [download page](https://nimi.ai/en/download/) or the [release record](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) to update or repair Nimi Home in place. Installing a newer release or reinstalling the current release preserves your local data folder, downloaded models, installed apps and account settings.

## Before updating or repairing {#before}

- Let active model downloads and long-running jobs finish. Export important projects from each app and keep original source files separately. If your only copy cannot be opened, preserve the current installation and data folder before changing anything.
- Note your OS user, Nimi account and local data folder location. [Verify the installer digest and signature](./install#verify) before granting system permissions.
- On Windows, quit Nimi Home and any open desktop apps before running the installer in place. On macOS, run the signed PKG to update the app bundle and helper services.

## After reopening {#after}

Open Nimi Home as the same OS user. Check your companions, models, installed apps and ongoing work. Home includes companion chat directly; install additional independent apps from the [current catalog](https://nimi.ai/en/apps/) when you need them.

If Home cannot start or items appear missing, pause before modifying files. Keep your existing data folder and backups, then [check sign-in and service connections](./connection). Avoid copying databases across different Nimi accounts or opening a migrated data folder with an older release.

[Test a copy before moving or leaving](./leave#test)

## Uninstall and data retention {#uninstall}

Uninstalling Nimi Home removes the desktop program and helper registration (`/Applications/Nimi/Uninstall Nimi.command` on macOS, or **Settings → Apps → Installed apps** on Windows). It retains your local data folder (`~/.nimi/data` or your chosen `nimi_data` path), downloaded models, installed apps and account credentials so a repair or later reinstall can resume cleanly.

Do not rely on uninstall to wipe personal data. When retiring or handing over a computer, export what you want to keep, revoke sessions or app permissions first, and remove local data folders deliberately—see [Leaving Nimi](./leave).

## Source Basis

[Nimi Home release notes](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home guide](/desktop/) · [App catalog](https://nimi.ai/en/apps/)

