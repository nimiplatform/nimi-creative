---
description: Use a reading app to assess the benefits of adopting Nimi, the dependencies it introduces and what it would take to leave.
---

# What if your app leaves Nimi?

A reader reaches page 47, marks a sentence and writes two lines disagreeing with the author. Later they ask AI to find related passages.

If the AI service goes away, should the reader still find page 47 and those two lines? What if you stop distributing the app through Nimi? Decide both before changing code.

## Start with the cost of one action {#cost}

Take “explain this passage.” Who pays for inference, stores provider credentials, chooses a model version and handles exhausted quotas today? If a reader already has a text model in Home, try sending only the passage they selected to their environment. For a cloud route, show who receives the text, how much and who pays.

Budget for differences between machines, version support and interrupted connections. Use one passage in three sessions. Try a guest, a connected computer and a reader who declines access. Record time to explanation, decisions required and whether the reader can still annotate after an error. If you keep the existing service, include the cost of supporting both paths.

[Try a web note in the desktop reader](https://nimi.ai/en/developers/#readers) · [Check how to use an existing setup](/sdk/ai-config-surface)

## Decide who should own each task {#boundary}

| Question | What Nimi offers | What the app still decides |
| --- | --- | --- |
| Text questions | Slots, Nimi Center and Runtime can route a task to a compatible model prepared by the reader. | When to send a request, which passage to include, how to check citations and what to preserve on failure |
| Books and notes | Account-scoped app storage and asset APIs | Durable formats, upgrades, export, import, attribution and correction. Managed storage adds a runtime dependency. |
| Working with other tools | Integration discovery, scoped calls and permissions | Who initiates the action, how inputs, delivery and cancellation work, and whether a retry might duplicate a write |
| Distribution and relationships | A public listing and approved host entry points | Your repository, product design, upstream licenses, customer accounts, support and pricing. Review source, licensing, access and disclosure requirements for public releases. |

A single text feature is a good trial if readers already use several tools and want to share model setup and permission management. If a proprietary service holds the context your product depends on, or your entire product must work without Home, preserve the standalone path first. Assess the cost of a separate integration. A Nimi edition must meet its carrier and inference requirements. Do not silently redirect requests to another provider.

## Try a fixture book {#test}

1. Record a baseline. Take a passage you can redistribute. Record the version, document ID, location and annotation. Close, reopen and edit it in the current product.
2. Start with one action, such as explaining a selection. Request only the capability it needs. Keep reading, location, editing and export separate from inference. Preserve a rollback copy before migrating data.
3. Test a missing model, refusal, cancellation, interruption and resubmission. An incomplete answer must not replace the reader’s note. Distinguish failure, unknown outcome and success before repeating a request.
4. Use a supported export. Open the copy in an independent environment. Check text, location, attachments, sources and a second save. Record each loss. You may need a different format, permission or another tool.
5. Report separate results for the original product, the Nimi edition and any web guest experience. Mark real account, host and execution checks as unverified if you could not run them. [Test guest access](/start/connect-web-app#guest).

## If you remove the integration {#exit}

Notify people who rely on it. While the old environment still works, offer a supported export, a recovery exercise and a way to report problems. Then address the listing, releases, registered origins, task receivers, credentials and retention of server data. Ending distribution does not erase every installed copy.

Read `storage_policy` in `nimi.app.yaml`. Runtime provides the private space for `nimi-mediated-default`. A standalone edition cannot assume direct access to it. Eligible native apps using `app-owned-os-storage` still need to explain locations, cleanup and recovery. Removing an SDK dependency will not migrate a reader’s work.

## A read-only brief for a coding assistant {#audit}

<PromptBox label="Adoption and exit assessment">

Review this project in read-only mode. Do not install, write, initialize, access private data, contact live services or publish. Trace one complete user task through its inputs, state, persistence, model calls and permissions. Compare today’s behavior, adopting one capability, losing the model, losing Nimi and removing the integration. Separate any operations you can retire from new costs for devices, permissions, versions and support. Avoid invented estimates. For each, cite code evidence, remaining actions, data recovery, likely losses, a test and open responsibilities. Preserve authorship, licensing and the original product path. Recommend a trial, deferral or further investigation. Start with https://docs.nimi.ai/agent and https://docs.nimi.ai/build/independence .

</PromptBox>

## Source Basis

[Integration choices](/build/) · [Storage and access](/build/storage-and-access) · [App integrations](/runtime/integrations) · [Release requirements](/ship/) · [Test a copy as a user](/guide/leave#test) · [Creator independence](https://nimi.ai/en/philosophy/#p3)
