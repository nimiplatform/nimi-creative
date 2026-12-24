---
description: "Choose toolchain versions · Nimi Home 0.4.0 Beta guide."
---
# Choose toolchain versions

This is a reproducible starting point for Home 0.4.0 Beta. Check your project lockfile and installed tools first. Both combinations passed static checks and builds in minimal projects.

## Two combinations {#matrix}

| Tool | Current scaffold (`0.18.3`) | Compatibility pin (`^0.27.0` Shell) |
| --- | --- | --- |
| Node.js / pnpm | 24.24.0 / 10.34.9 | Same |
| App Tools / Nimi Coding | 0.18.3 / 0.7.1 | Same |
| SDK | 0.27.1 | 0.27.1 |
| App Shell | 0.28.0 | 0.27.0 |

App Tools `0.18.3` scaffolds App Shell `^0.28.0` and SDK `^0.27.1`. Existing projects or reference examples retaining `^0.27.0` resolve `0.27.0` unless explicitly upgraded; Shell 0.28.0 requires SDK `^0.27.1`. A hosted shell may update independently. Kit 0.27.1 and the Vercel AI adapter 0.11.0 have separate releases. Published adapter 0.11.0 expects `@nimiplatform/sdk` `^0.27.0`, `ai` 7 and `@ai-sdk/provider` 4.

## What each tool verifies {#proof}

App Tools creates, syncs and checks the project. The SDK calls capabilities. App Shell provides the connection surface and Nimi Center. Kit supplies UI components. Nimi Coding helps generate and check guidance. AGENTS.md carries project rules. The lifecycle Skill provides procedures for the installed version.

Begin with a [read-only assessment](/start/develop-with-ai#audit) or [a new app](/start/create-an-app). For existing integrations, separate [upstream sync and dependency upgrades](/start/develop-with-ai#upgrade-sync). After `check`, `test` and `build`, use Home to test consent, refusal, a real response and reopening the result.

## Source Basis

[Nimi Home release notes](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home guide](/desktop/) · [App catalog](https://nimi.ai/en/apps/) · [Package versions and task references](/agent)

