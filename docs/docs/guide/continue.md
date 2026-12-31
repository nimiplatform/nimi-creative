---
description: Find the next safe step when your model provider stops, an app is unavailable, a device breaks or account access changes.
---
# Pick up yesterday’s work

Preserve any edits you can still see. Hold off on reinstalling, signing out or clearing data. Identify which step stopped working. Can you open the project, edit it, request AI help and save the result?

If the original environment still works, rehearse with a small copy first. If access has already changed, use only the actions still available to you. Check whether a request was committed before trying it again.

## The provider stopped but the app is open {#model}

1. Try saving in the app. Keep your unsent draft, completed responses and essential references separately. The app may also depend on an external login or storage service.
2. Check the model for this task in Nimi Center. To leave other apps alone, look for an override for this task or app first. A change to the computer default affects apps following that default.
3. Check **AI capabilities** or **Cloud services** for a compatible option. Review input types, tools, context length, local-only restrictions, data recipients and cost. Losing the network cannot prepare a local model for you.
4. Test with a small passage you can share. Before switching providers, confirm permission to send context to the new recipient. If there is no substitute, keep organizing the material and record the step that needs to wait.

**The book opens but search feels different.** Generating text, retrieving passages and reading images are separate tasks. An embedding change may require a new index. Preserve your sources, citations and original project before following the app’s rebuild procedure. Check the results against a familiar passage.

[Configure a model](./models) · [Compare defaults and overrides](https://nimi.ai/en/platform/#switch) · [Capability reference](/reference/capabilities)

## I need another app {#app}

Check what the old app exports and the new one imports. Test links, embedded images and footnotes. PDF can preserve the look of a page. Markdown can carry the words. Neither usually preserves all the state of a working project. If there is no supported export, ask the author about recovery while keeping your existing installation and sole copy intact.

### Try a real save and reopen in OpenPencil {#design}

Open [OpenPencil on the web](https://nimi.ai/en/apps/open-pencil/) and use the built-in demo. This exercise needs no Home installation, sign-in or personal upload.

1. In Demo.fig, expand “1 · Hello” and “Heading” in the layer tree. Select Title, press Enter, change the heading to Tomorrow. and press Escape.
2. Choose **File → Save**. Keep an editable .fig file. Your browser may offer a location or download a copy. Verify that you have it. Keep the original.
3. Open the editor in a separate browser window and drag the copy onto its canvas. Find your changed heading at the same place in the layer tree. Zoom may differ.
4. Change that text again and save another copy. Editing the original text layer shows more than a matching image would. A PNG is useful for delivery but generally loses the text layer.

We tested two edits and saves with the **demo file in Web 0.18.5**. The second editor was loaded before the network was disconnected and the local file reopened. This does not demonstrate a cold start offline, lossless round trips for other designs, cloud data recovery or compatibility with other editors.

### What survives a text export? {#plain-text}

Write a caption and a note on the [yearbook page](https://nimi.ai/en/works/paper-plane/#yearbook). Choose **Save text only .md**. In [NoteGen on the web](https://nimi.ai/en/apps/note-gen/), first download any existing draft. Then use **Import .md**. Look for the title and caption in the preview. The editable HTML copy keeps the layout, illustration and note.

We loaded NoteGen Web 0.40.4, disconnected the network and imported sample text into the preview. Guest drafts can remain in this browser. On shared computers, download and verify your work first, then use **New** to clear the draft as instructed by the app. Closing a tab or signing out may leave it behind.

## Can another chat window pick up my conversation? {#partner}

Check the account, reachable PC, companion and conversation. The receiving app must support the handoff and have permission. Check the last committed message. Keep unsent text separately. A new default does not move every open window. A different model may change the tone and judgment you hear.

When handing off work, check the brief and recipient. Changing your default receiver will not move a running task. [Companions and tasks](./companions) · [Conversation recovery](/desktop/conversations)

## Another screen, a new computer or a broken drive {#device}

- **Another screen.** The original PC is still running the work. An approved browser connects directly. Check the device, account and site origin. Tunneled apps need a working PC workspace too. [Check the connection](./connection#host)
- **The original computer still starts.** Export files and projects, keep a separate backup, then test a copy on the new computer. Check reading, editing and saving before rebinding.
- **The original computer has failed.** Avoid writing to damaged media. Check independent backups, exported files and any sync service the app provides. If irreplaceable material has no backup, consult a trusted recovery service. An account record cannot recreate a local library.

## I can’t sign in to Nimi {#account}

| Situation | What to expect |
| --- | --- |
| No previous sign-in | First setup requires internet. Website content, public guides and supported guest features are available independently. |
| Temporary outage or natural expiry of a short-lived online credential | A trusted local identity for the same account, verified installation, valid app permissions, running services and prepared local dependencies can keep some work available. Online features have separate requirements. |
| `online-auth-required` | The request needs online verification. Authenticate again in Home as the same user on the original computer. Preserve work and check for a prior submission first. |
| Signed out, switched accounts, confirmed revocation, suspension or account closure | Active sessions and local tasks stop. Use the official recovery or support process. Access to the old workspace is not guaranteed. |
| An app is disabled | After Runtime observes an official disable flag it blocks relaunch even offline. A missing listing or temporary network problem alone does not establish this status. |

Preserve your files and unsent text. Share only necessary versions, messages and steps with [official support](https://nimi.ai/en/help/). Keep keys, callback URLs, private chats and client files out of public posts.

## Stop a specific grant {#revoke}

Check origins in **Connections & access** and operations under **Integrations**. Identify which actions depend on the grant. Stopping all of Runtime affects other apps and requires a restart at the PC. Revocation cannot remove data already delivered to third parties.

[Try a working-copy check](./leave#test) · [If you decide to leave Nimi](./leave)

## Source Basis

[Runtime accounts and sessions](/runtime/account-and-session) · [Models and execution](/desktop/local-ai) · [Storage and access](/build/storage-and-access) · [Integration](/runtime/integrations) · [Uninstall guidance](https://nimi.ai/en/code-signing/#uninstallation)
