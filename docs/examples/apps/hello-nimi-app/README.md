# Hello Nimi Notes

Turn a meeting note into a short summary. This small desktop and browser App leaves model selection to the user. It shows the response as it arrives, supports cancellation, and saves the original note and its summary only when the user chooses **Save Note**.

## Run the example

Use Node.js `>=24.24.0 <25`, pnpm `10.34.9`, and a compatible [Nimi development setup](https://docs.nimi.ai/start/install). For the desktop route, keep the current Nimi Home release (Public Beta `0.4.0` or newer) open and signed in, enable **Settings → Developer Mode**, and prepare a text model in **AI Capabilities**.

Copy this directory into a standalone folder outside the workspace. From that copy, adopt the existing project to keep the custom Vite configuration (the [blank starter](https://docs.nimi.ai/start/create-an-app) uses `init` without `--adopt`). Check the [dependency ranges](package.json) before installing; if you ever need to test unpublished local `.tgz` package builds in a standalone copy, see [Testing local package archives](https://docs.nimi.ai/reference/cli#local-archives).

```bash
pnpm install
pnpm exec nimi-app init --adopt
pnpm install
pnpm run sync
pnpm run check
pnpm run build
pnpm dev
```

For a separate browser run, stop the desktop dev command and run `pnpm exec nimi-app dev --platform web`. Follow the [local Web connection steps](https://docs.nimi.ai/start/connect-web-app). Local development uses a direct connection to your PC without production TLS or a Registry listing.

Production desktop packaging (`pnpm exec nimi-app build --target desktop-universal --production && pnpm exec nimi-app pack --target desktop-universal --production`, or `pnpm exec nimi-app check --production`) requires adding a Git-tracked root `LICENSE` file (byte-for-byte identical to its tracked Git blob; add `LICENSE -text` in `.gitattributes` on `core.autocrlf` setups) and a square 512x512 PNG `metadata.icon` asset in `nimi.app.yaml`.

## Try one note

1. If you see **Choose Model**, select a text model for **Note Summarizer** in Nimi Center. A cloud model receives the note and may charge for the request.
2. Paste “We chose Friday for the demo. Sam will test audio. Jo will invite the team.” Click **Summarize** and watch **Streaming Summary**.
3. When the summary finishes, click **Save Note**. Close and reopen the same App under the same account. Look for both texts under **Saved Notes**.
4. Start another summary and select **Cancel** before it finishes. The partial output should leave the saved list unchanged.

A selected route can still fail on first use. If you cannot generate text, check the local model's readiness or the cloud connection in Home. For session or launch errors, use [troubleshooting](../../../docs/start/troubleshooting.md).

## Reuse the parts you need

| File | What to look for |
| --- | --- |
| [nimi.app.yaml](nimi.app.yaml) | One `text.generate` slot named `main`, `runtime.consume`, private storage and two development targets. |
| [vite.config.ts](vite.config.ts) and [index.html](index.html) | How the plugin loads App Shell and the page mounts the model picker. |
| [src/main.ts](src/main.ts) | How to get a connected client, update buttons and clear stale results when accounts or permissions change. |
| [src/notes-store.ts](src/notes-store.ts) | How to require a complete stream and distinguish a missing `notes/saved.json` from a failed read. |
| [English](NIMI_APP.md) and [Chinese](NIMI_APP.zh.md) introductions | What Home tells users about first steps, privacy and saving. |

Follow the [Notes walkthrough](https://docs.nimi.ai/start/hello-nimi-notes) to build the same behavior from a fresh project.
