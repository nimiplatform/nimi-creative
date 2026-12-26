<!-- nimi-docs: {"authority":["rule.nimi.platform.core-protocol.p-capcat-001a","rule.nimi.platform.app-ecosystem.p-napp-005a"],"sources":["config/platform-canonical-capability-catalog.yaml"]} -->

# Choose an AI capability for a slot

Describe what the user needs to do. For a podcast editor, `audio.transcribe` turns a recording into text and `text.generate` summarizes that text. Declare each capability in its own `ai_slots[].capability_contract` field in [`nimi.app.yaml`](/reference/manifest).

Use the exact IDs in `config/platform-canonical-capability-catalog.yaml`. Runtime uses the user’s configured [local model](/runtime/local-models), [cloud provider or external executor](/runtime/connectors-and-providers). Available models, supported inputs and where data goes depend on the selected route.

## Capability IDs and execution modes

The current source catalog defines **31 capabilities**. Four accept synchronous calls, 26 accept durable jobs and one handles realtime interaction. Text streaming and certain video sessions reuse those IDs.

**Check versions before integrating.** The `@nimiplatform/sdk` 0.27.1 types used by the examples here omit `vision.head_reconstruct` and `vision.face_track`. Check your App tools, SDK, target Runtime and local model before using either job. See [hardware and input requirements](/runtime/multimodal#face-motion).

The tables show built-in routes. Use `client.ai.scenario.execute` for synchronous calls and `client.ai.scenarioJobs.submit` for jobs. Check the selected model for supported inputs and optional results.

### Text, decisions and retrieval {#text}

[Chat and tools](/sdk/first-ai-call) can stream. Use [synchronous calls](/sdk/tools-and-structured) for embeddings, reranking and decisions. Submit linguistic annotation as a [job](/sdk/runtime-client).

| Capability ID | Input | Result | Call and route |
| --- | --- | --- | --- |
| `text.generate` | Messages and optional tools. Compatible models also accept images, audio, video or the original PDF. | Text, structured output or tool calls | Sync or stream · Local or cloud |
| `text.annotate` | One language and a batch of texts | Tokens, source offsets, sentence boundaries, parts of speech and dependencies | Job · Local |
| `text.decide` | Shared text, JSON or supported media and a set of questions | Choice probabilities, a true probability or a rubric score where supported. Local Laya supports choices and booleans. | Sync · Local or cloud |
| `text.embed` | A batch of texts or, where supported, images | One vector per input and a shared `spaceId` | Sync · Local or cloud |
| `text.rerank` | A text query and candidates, either all passages or all images where supported | Relevance scores and original indices in descending score order | Sync · Local or cloud |

### Speech, voices and music {#audio}

Use [media jobs](/runtime/multimodal) for these outputs. To narrate another passage in the same custom voice, keep the [voice asset ID](/runtime/voice-asset-lifecycle).

| Capability ID | Input | Result | Call and route |
| --- | --- | --- | --- |
| `audio.synthesize` | Text, preset or custom voice and audio settings | Speech audio, optionally with word or character timing | Job · Local or cloud |
| `voice.create` | Reference audio or a voice description and preview text | A reusable voice asset for compatible synthesis models | Job · Local or cloud |
| `audio.transcribe` | Recording, optional language hint, timing or diarization request | Transcript or no-speech status, with optional timestamps and speaker intervals. | Job · Local or cloud |
| `audio.speaker.embed` | A short speech sample | Speaker vector for comparisons within one representation space | Job · Local |
| `audio.separate` | A mixed recording | Vocals and backing by default, optionally drums, bass and other parts where available | Job · Local |
| `music.generate` | Prompt, optional lyrics and supported audio, video or score references | A mixed track and, where supported, an optional score | Job · Local or cloud |
| `music.transcribe` | Recording or selected range, parts and output formats | Estimated ABC or MIDI scores or an event timeline, with a completeness status | Job · Local only |
| `audio.voice.convert` | A singing vocal, target voice and optional pitch shift | Converted singing vocal track | Job · Local only |
| `audio.sound_effect.generate` | Sound description, optional duration, looping or timing cues | Playable sound effect | Job · Cloud |

### Images, documents and vision {#vision}

[Media jobs](/runtime/multimodal) can return files or structured observations. Use layout to find regions and OCR to read the words inside them.

| Capability ID | Input | Result | Call and route |
| --- | --- | --- | --- |
| `image.generate` | Prompt, optional reference, control image or mask as supported | Generated or edited image | Job · Local or cloud |
| `image.upscale` | PNG or JPEG, 2× or 4× | Upscaled PNG | Job · Local |
| `image.face_swap` | One reference face and one target image | Image with the target face replaced | Job · Local |
| `image.normal_map` | Texture photo, optional OpenGL or DirectX convention and strength | Tangent-space normal map aligned to source pixels | Job · Local |
| `document.layout` | One page image | Region roles, normalized boxes and confidence scores | Job · Local |
| `document.ocr` | One page image and recognition languages | Words in reading order, with locations and block and line IDs | Job · Local |
| `vision.locate` | Image, target description and desired geometry | Boxes or points for matching targets | Job · Local |
| `vision.hand_landmarks` | One still image | Wrist and finger joints for each visible hand | Job · Local |
| `vision.head_reconstruct` | One JPEG or PNG portrait on a Windows x64 CPU | Rigged GLB head with 68 expression targets | Job · Local |

### Video and facial motion {#video}

Choose a [job](/runtime/multimodal) for a complete file. Use a [live session](/runtime/streaming) only for operations that support a camera, live speech or frame submission.

| Capability ID | Input | Result | Call and route |
| --- | --- | --- | --- |
| `video.generate` | Prompt and, where supported, a first frame, first and last frames or references | Generated video | Job · Local or cloud |
| `video.transform` | Source video and style transfer, virtual try-on, subject replacement, background replacement or lip sync | Edited video retaining source motion and timing. Camera sessions support the first four operations. | Job or session · Cloud |
| `video.portrait.animate` | One still portrait and supplied speech, with optional text, references or timed actions | Speaking portrait video or a live presentation | Job or session · Cloud |
| `video.face_swap` | A reference face and a video with an explicit missing-face policy, or live frames | Face-swapped video and frame counts, or per-frame session results | Job or session · Local |
| `video.upscale` | Local MP4 and 2× or 4× scale, or HTTPS URL and cloud target resolution | Upscaled video | Job · Local or cloud |
| `vision.face_track` | One short MP4 of one performer on Windows x64 with an NVIDIA GPU | Timed JSON track of 68 expression weights, head and eye rotations, plus tracking coverage | Job · Local |

### Realtime interaction and 3D worlds {#live}

Use a [session](/runtime/streaming) for conversation and a [job](/runtime/multimodal) for a scene you want to keep.

| Capability ID | Input | Result | Call and route |
| --- | --- | --- | --- |
| `realtime.interact` | Live text, audio and turn controls | Text and audio events. Compatible hosted conversations can negotiate visual output. | Session · Local or cloud |
| `world.generate` | A scene description or supported image references, including a 360° panorama | Portable 3D scene assets. Scale and ground calibration may be unknown. | Job · Cloud¹ |

¹ The catalog permits local or cloud execution. The current world generation providers, `spaitial` and `worldlabs`, are cloud services. Check the provider before sending reference images.

> [!NOTE] External executor routing (`external`)
> When the selected capability and slot permit `external` (`allowed_routes`) and the user selects a registered [External Executor](/runtime/connectors-and-providers) (such as local/LAN Ollama or ComfyUI), requests go to that configured executor endpoint instead.

## Using Capabilities in `nimi.app.yaml`

Bind one or more canonical IDs to semantic `ai_slots` in `nimi.app.yaml` (and include `runtime.consume` in `app_access`):

```yaml
app_access:
  - runtime.consume
ai_slots:
  - slot_id: main
    capability_contract: text.generate
    label: Main Chat Model
    required: true
  - slot_id: illustration
    capability_contract: image.generate
    label: Scene Illustration
    allowed_routes:
      - local
      - cloud
```

When a slot is configured with `local_only: true`, Runtime rejects any non-local route even if the capability itself supports both local and cloud providers. Capabilities whose catalog data movement is `local-only` or `cloud-by-selected-route` only execute on routes that support them.

## Related Documentation

- [App Manifest Reference (`nimi.app.yaml` v2)](/reference/manifest)
- [AI Config Surface & Slots](/sdk/ai-config-surface)
- [Local Models & Loadouts](/runtime/local-models)
- [Connectors & Providers](/runtime/connectors-and-providers)

## Source Basis

- [`.nimi/spec/platform/core-protocol.authority.yaml`](https://github.com/nimiplatform/nimi/blob/main/.nimi/spec/platform/core-protocol.authority.yaml)
- [`config/platform-canonical-capability-catalog.yaml`](https://github.com/nimiplatform/nimi/blob/main/config/platform-canonical-capability-catalog.yaml)
- [`app-tools/lib/canonical-capability-ids.generated.mjs`](https://github.com/nimiplatform/nimi/blob/main/app-tools/lib/canonical-capability-ids.generated.mjs)
