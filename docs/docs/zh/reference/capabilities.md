<!-- nimi-docs: {"authority":["rule.nimi.platform.core-protocol.p-capcat-001a","rule.nimi.platform.app-ecosystem.p-napp-005a"],"sources":["config/platform-canonical-capability-catalog.yaml"]} -->

# 为槽位选择 AI 能力

先明确用户想做什么。以播客编辑器为例，`audio.transcribe` 将录音转为文字，`text.generate` 再概括文字内容。在 [`nimi.app.yaml`](/zh/reference/manifest) 中分别为两项功能声明槽位，填写各自的 `ai_slots[].capability_contract`。

能力 ID 采用 `config/platform-canonical-capability-catalog.yaml` 中的准确拼写。Runtime 使用用户配置的[本机模型](/zh/runtime/local-models)、[云服务或外部执行器](/zh/runtime/connectors-and-providers)。可用模型、支持的输入和数据去向取决于用户选择的执行路径。

## 能力 ID 与执行方式

当前源码目录有 **31 项能力**。其中 4 项可同步调用，26 项可提交为异步任务，另有 1 项实时交互。流式文本和部分视频会话复用相同的能力 ID。

**接入前核对版本。** 本站示例锁定的 `@nimiplatform/sdk` 0.27.1 尚未声明 `vision.head_reconstruct` 和 `vision.face_track` 两种任务。使用前请检查项目的 App 工具、SDK、目标 Runtime 和本机模型是否都支持。见[两项任务的硬件与输入要求](/zh/runtime/multimodal#face-motion)。

下表列出内置路由。同步调用使用 `client.ai.scenario.execute`，异步任务使用 `client.ai.scenarioJobs.submit`。每种模型支持的输入与可选结果可能不同。

### 文本、决策与检索 {#text}

[对话与工具调用](/zh/sdk/first-ai-call)可流式返回。向量、重排与决策用[同步调用](/zh/sdk/tools-and-structured)，语言学标注用[异步任务](/zh/sdk/runtime-client)。

| 能力 ID | 输入 | 结果 | 调用与路由 |
| --- | --- | --- | --- |
| `text.generate` | 对话消息与可选工具。模型支持时可附图片、音频、视频或 PDF 原件 | 文本、结构化结果或工具调用 | 同步或流式 · 本地或云端 |
| `text.annotate` | 同一种语言的一批文本 | 分词、原文位置、分句、词性和依存关系 | 任务 · 本地 |
| `text.decide` | 共用的文本、JSON 或受支持的媒体，以及一组问题 | 选项概率、为真的概率或分级评分（依实现而定）。本地 Laya 支持单选和布尔判定 | 同步 · 本地或云端 |
| `text.embed` | 一批文本，或在支持图像的模型上提交一批图片 | 每项一个向量，另附向量空间 `spaceId` | 同步 · 本地或云端 |
| `text.rerank` | 文字查询与一批候选文本，或在支持图像的模型上提交一批候选图片 | 按相关性降序排列的分数及原始下标 | 同步 · 本地或云端 |

### 语音、音色与音乐 {#audio}

以下各项均为[异步媒体任务](/zh/runtime/multimodal)。想用同一自定义音色朗读下一段，请保留[音色资产 ID](/zh/runtime/voice-asset-lifecycle)。

| 能力 ID | 输入 | 结果 | 调用与路由 |
| --- | --- | --- | --- |
| `audio.synthesize` | 文本、预置或自定义音色及音频参数 | 朗读音频，可选词级或字级时间对齐 | 任务 · 本地或云端 |
| `voice.create` | 参考音频，或音色描述与试听文案 | 可供兼容语音合成模型复用的音色资产 | 任务 · 本地或云端 |
| `audio.transcribe` | 录音，可选语言提示、时间戳或说话人分段 | 转写文本或无语音状态。支持时可返回词级时间和各说话人的发言区间 | 任务 · 本地或云端 |
| `audio.speaker.embed` | 一段简短语音 | 说话人向量，可在相同表示空间内比较 | 任务 · 本地 |
| `audio.separate` | 一段混音 | 默认分离人声和伴奏两轨，可按模型支持情况另取鼓、贝斯等乐器分轨 | 任务 · 本地 |
| `music.generate` | 提示词，可附歌词和模型支持的音频、视频或乐谱参考 | 音乐混音，支持时可另取乐谱 | 任务 · 本地或云端 |
| `music.transcribe` | 录音或指定片段、所需声部与格式 | 估算的 ABC 乐谱、MIDI 或音符时间轴，附完整性状态 | 任务 · 仅本地 |
| `audio.voice.convert` | 歌唱人声、目标音色和可选移调量 | 更换音色后的歌声轨 | 任务 · 仅本地 |
| `audio.sound_effect.generate` | 音效描述，可指定时长、循环意图或时间提示 | 可播放的音效 | 任务 · 云端 |

### 图像、文档与视觉 {#vision}

[媒体任务](/zh/runtime/multimodal)可以返回文件或结构化数据。要区分页面区域用版面分析，要读取文字用 OCR。

| 能力 ID | 输入 | 结果 | 调用与路由 |
| --- | --- | --- | --- |
| `image.generate` | 提示词，支持时可加参考图、控制图或蒙版 | 生成或编辑后的图片 | 任务 · 本地或云端 |
| `image.upscale` | PNG 或 JPEG，指定 2 倍或 4 倍 | 放大后的 PNG | 任务 · 本地 |
| `image.face_swap` | 单人参考脸与目标图片 | 替换目标人脸后的图片 | 任务 · 本地 |
| `image.normal_map` | 纹理照片，可选 OpenGL 或 DirectX 约定与强度 | 与原图像素对齐的切线空间法线贴图 | 任务 · 本地 |
| `document.layout` | 单页文档图像 | 区域类别、归一化边框与置信度 | 任务 · 本地 |
| `document.ocr` | 单页文档图像与识别语言 | 按阅读顺序排列的词、位置及所属文本块与行 | 任务 · 本地 |
| `vision.locate` | 图像、目标描述与定位方式 | 符合描述的目标框或点位 | 任务 · 本地 |
| `vision.hand_landmarks` | 单张静态图片 | 按手分组的手腕和手指关节坐标 | 任务 · 本地 |
| `vision.head_reconstruct` | 一张 JPEG 或 PNG 人像，Windows x64 CPU | 可驱动的 GLB 三维头模，含 68 个表情目标 | 任务 · 本地 |

### 视频与面部动作 {#video}

需要完整文件时提交[异步任务](/zh/runtime/multimodal)。摄像头画面、实时语音驱动或逐帧处理，可按能力选择[实时会话](/zh/runtime/streaming)。

| 能力 ID | 输入 | 结果 | 调用与路由 |
| --- | --- | --- | --- |
| `video.generate` | 提示词，按模式选填首帧、首尾帧或参考素材 | 生成的视频 | 任务 · 本地或云端 |
| `video.transform` | 源视频与变换方式，可选风格迁移、虚拟试穿、主体替换、背景替换或口型同步 | 保留原动作和时间轴的视频。摄像头会话支持前四种变换 | 任务或会话 · 云端 |
| `video.portrait.animate` | 单张人像和驱动语音，可附文字、参考图或定时动作 | 口播人像视频或实时画面 | 任务或会话 · 云端 |
| `video.face_swap` | 参考脸与目标视频，指定无人脸帧处理方式。也可实时逐帧提交 | 换脸视频及帧统计，或会话中的逐帧结果 | 任务或会话 · 本地 |
| `video.upscale` | 本地 MP4 与 2 倍或 4 倍倍率，或云端可访问的 HTTPS 视频地址与目标分辨率 | 放大后的视频 | 任务 · 本地或云端 |
| `vision.face_track` | 单人短视频 MP4，Windows x64 与 NVIDIA 显卡 | 按原时间戳记录 68 个表情权重、头部和双眼旋转的 JSON 轨迹，另附跟踪统计 | 任务 · 本地 |

### 实时交互与三维世界 {#live}

要对话就开[实时会话](/zh/runtime/streaming)，要保留生成的场景就提交[异步任务](/zh/runtime/multimodal)。

| 能力 ID | 输入 | 结果 | 调用与路由 |
| --- | --- | --- | --- |
| `realtime.interact` | 实时文字、音频和轮次控制 | 文字和音频事件。支持的托管对话还可协商视觉输出 | 会话 · 本地或云端 |
| `world.generate` | 场景描述，或支持的参考图、360° 全景图 | 可保存的三维场景资产，实际比例和地面位置可能尚未标定 | 任务 · 云端¹ |

¹ 能力目录允许本地或云端。当前列出的世界生成服务是云端的 `spaitial` 和 `worldlabs`，上传参考图前请确认服务商。

> [!NOTE] 外部执行器路由（`external`）
> 若所选能力支持外部执行器，槽位的 `allowed_routes` 允许 `external`，且用户选择了已登记的[外部执行器](/zh/runtime/connectors-and-providers)（如本机或局域网中的 Ollama、ComfyUI），请求数据会直接发往该外部执行器端点。

## 在 `nimi.app.yaml` 中声明槽位

在 `app_access` 中加入 `runtime.consume`，并将所需规范能力 ID 绑定到语义化 `ai_slots`：

```yaml
app_access:
  - runtime.consume
ai_slots:
  - slot_id: main
    capability_contract: text.generate
    label: 主对话模型
    required: true
  - slot_id: illustration
    capability_contract: image.generate
    label: 场景配图
    allowed_routes:
      - local
      - cloud
```

若槽位声明了 `local_only: true`，即使底层能力本身同时支持云端与本地，Runtime 也会拒绝任何非本地路由；标注为“仅本地”或“云端”的能力也仅在对应支持的路由上运行。

## 相关文档

- [App 清单参考（`nimi.app.yaml` v2）](/zh/reference/manifest)
- [AI 配置界面与槽位](/zh/sdk/ai-config-surface)
- [本地模型与 Loadout](/zh/runtime/local-models)
- [Connector 与服务商](/zh/runtime/connectors-and-providers)

## Source Basis

- [`.nimi/spec/platform/core-protocol.authority.yaml`](https://github.com/nimiplatform/nimi/blob/main/.nimi/spec/platform/core-protocol.authority.yaml)
- [`config/platform-canonical-capability-catalog.yaml`](https://github.com/nimiplatform/nimi/blob/main/config/platform-canonical-capability-catalog.yaml)
- [`app-tools/lib/canonical-capability-ids.generated.mjs`](https://github.com/nimiplatform/nimi/blob/main/app-tools/lib/canonical-capability-ids.generated.mjs)
