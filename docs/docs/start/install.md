<!-- nimi-docs: {"authority":["rule.nimi.platform.governance-release.p-gov-026-positioning","rule.nimi.platform.app-ecosystem.p-scaf-001a"],"sources":["app-tools/package.json","packages/app-shell/package.json","config/published-installers.json","sdks/typescript/package.json","kit/package.json","sdks/typescript/adapters/vercel-ai/package.json","app-tools/scripts/dev-shell.mjs","apps/desktop/src-electron/local-development-plan.ts"]} -->

# Set up your computer for app development

You can build a standalone app in its own repository. A live desktop reply needs a compatible Nimi Home, a model that can generate text and the JavaScript tools below.

Just here to use an app? Start with [installing Home](/guide/install). The Node.js and pnpm steps below are for development.

## Check Nimi Home first

**Desktop development for `schema_version: 2` apps targets the current Nimi Home release (Public Beta **`0.4.0`** on the [download page](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0)).** If an earlier build is installed, update Nimi Home with the latest full installer and restart it. You only need a source host (`pnpm dev:desktop` in [`LOCAL_DEVELOPMENT.md`](https://github.com/nimiplatform/nimi/blob/main/LOCAL_DEVELOPMENT.md)) when testing an unreleased host or contributing to the monorepo.

The desktop installer supports Apple Silicon Macs running macOS 26.0+ and Windows x64 build 10.0.19041 or later.

1. Open Nimi Home. Sign in to your Nimi account in the system browser and return to Home.
2. In **AI Capabilities** or **Cloud Services**, [prepare a text model](/desktop/local-ai). For local generation, check that the engine and model files are ready. For an existing local/LAN service (such as Ollama or ComfyUI) or cloud provider, configure and test an [External Executor or Cloud Connector](/runtime/connectors-and-providers). Remote providers receive the text you send and may charge for requests.
3. Turn on **Settings → Developer Mode** and keep Home open. This lets Home register and launch the local project when you run `pnpm dev`.

Home manages your available models. In the app, Nimi Center lets you choose which compatible model handles each feature.

## Check Node.js and pnpm

```bash
node --version
pnpm --version
```

Use Node.js `>=24.24.0 <25.0.0` and pnpm `10.34.9`. Only [Android projects](/start/connect-android-app) also need JDK 21 and the Android SDK (Android 12+, API 31).

**Ready?** [Create a new app](/start/create-an-app) or [connect an existing project](/build/#adopt).

## Package versions for existing projects {#packages}

New projects get the package ranges from App Tools. To check an existing project, run `pnpm list --depth 0` in its root and compare with the versions used in these guides.

These are published versions. New projects use the ranges and lockfile from their starter. Check App Shell and SDK dependencies together before upgrading.

| Package | Version |
| --- | --- |
| `@nimiplatform/app-tools` | `0.18.3` |
| `@nimiplatform/app-shell` | `0.28.0` |
| `@nimiplatform/sdk` | `0.27.1` |
| `@nimiplatform/nimi-coding` | `0.7.1` |
| `@nimiplatform/kit` | `0.27.1` |
| `@nimiplatform/sdk-adapter-vercel-ai` | `0.11.0` |

Install `@nimiplatform/nimi-coding` (`>= 0.7.1`, providing the `nimicoding` executable invoked by `nimi-app init`, `sync`, and `check`) as a project development dependency. Use Kit for a native Electron host or when you choose its UI components. The Vercel adapter is optional and targets AI SDK 7.

Keep `pnpm-lock.yaml` in version control. After editing dependency ranges, run `pnpm install` and `pnpm exec nimi-app check`. If an older template generated a v1 manifest, [migrate the project](/build/#upgrade). For testing unpublished local `.tgz` package archives, see [CLI Reference — Local Package Archives](/reference/cli#local-archives).

[Diagnose setup problems](/start/troubleshooting)

## Source Basis

- [`config/published-installers.json`](https://github.com/nimiplatform/nimi/blob/main/config/published-installers.json)
- [`app-tools/package.json`](https://github.com/nimiplatform/nimi/blob/main/app-tools/package.json)
- [`packages/app-shell/package.json`](https://github.com/nimiplatform/nimi/blob/main/packages/app-shell/package.json)
- [`sdks/typescript/package.json`](https://github.com/nimiplatform/nimi/blob/main/sdks/typescript/package.json)
- [`kit/package.json`](https://github.com/nimiplatform/nimi/blob/main/kit/package.json)
- [`sdks/typescript/adapters/vercel-ai/package.json`](https://github.com/nimiplatform/nimi/blob/main/sdks/typescript/adapters/vercel-ai/package.json)
- [`app-tools/README.md`](https://github.com/nimiplatform/nimi/blob/main/app-tools/README.md)
- [`LOCAL_DEVELOPMENT.md`](https://github.com/nimiplatform/nimi/blob/main/LOCAL_DEVELOPMENT.md)
- [`.nimi/spec/platform/governance-release.authority.yaml`](https://github.com/nimiplatform/nimi/blob/main/.nimi/spec/platform/governance-release.authority.yaml)
- [`.nimi/spec/platform/app-ecosystem.authority.yaml`](https://github.com/nimiplatform/nimi/blob/main/.nimi/spec/platform/app-ecosystem.authority.yaml)
- [`app-tools/scripts/dev-shell.mjs`](https://github.com/nimiplatform/nimi/blob/main/app-tools/scripts/dev-shell.mjs)
- [`apps/desktop/src-electron/local-development-plan.ts`](https://github.com/nimiplatform/nimi/blob/main/apps/desktop/src-electron/local-development-plan.ts)
