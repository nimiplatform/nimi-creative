---
description: "Choose a model that works · Nimi Home 0.4.0 Beta guide."
---
# Choose a model that works

Start with a task. Asking about a passage needs text generation. Semantic search may also need embeddings. Reading aloud uses speech synthesis. Turning an interview into text uses transcription. Check the required and optional slots in the app listing.

## If you have no dedicated GPU {#hardware}

You can install Home without a dedicated GPU if you meet the [system requirements](./install#device). Running a particular local model depends on the engine, memory, graphics memory and storage. Check your machine under **AI capabilities** before choosing a model. Where allowed, use an external executor or a cloud provider. A local-only task still needs a suitable local setup.

## Run a small test {#test}

1. For local inference, open **AI capabilities**. Download or import model weights, prepare the required dependencies and engine, and choose a default for text generation on this computer.
2. For cloud inference, start in **Cloud services**. Configure the provider account and credentials, check quota and test the connection. Confirm that you can share the relevant text, file excerpts or memories. Check the provider’s rates and retention policy.
**Pick either local or cloud to start.** Check the selected model in Home. If you are already in another app, check its choice in **Nimi Center**.

## Get a reply right in Home {#reply}

Try a task you can check yourself on the Home screen. For instance, write a notice for a bookstore door.

> We usually close at 6 pm on Thursdays. Starting this week we will stay open two hours later on Thursdays. Write a one-line sign giving just the new Thursday closing time.

<CopyPassage />

Look for Thursday and 8 pm. A reply that changes other days proves the model can answer, but the sign needs an edit. To check a claim against a longer source, [read a page in Open Notebook](./notebook). To keep talking, [meet a companion in Home](./companions).

**Configured** means a selection exists. **Ready** means the prerequisites are met. Check a running task or engine for execution. If there is no answer, start with the capability that particular action requires.

## When you switch {#change}

Apps following this computer’s default can reuse it. Individual overrides can stay in place. A text model change can alter results and tool calls. Before changing embedding models, check whether you need to rebuild the index. Projects, bills and credentials do not move with the model.

[Try a simulated change](https://nimi.ai/en/platform/#switch) · [Configuration and external executors](/desktop/local-ai) · [Data and exit](./privacy)

[If the provider becomes unavailable](./continue#model)

[Use the same model to review a note in NoteGen →](./second-app)

## Source Basis

[Nimi Home release notes](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) · [Home guide](/desktop/) · [App catalog](https://nimi.ai/en/apps/)

