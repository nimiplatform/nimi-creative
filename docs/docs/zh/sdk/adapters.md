<!-- nimi-docs: {"authority":["rule.nimi.sdks.feature-clients.r005"],"sources":["sdks/typescript/adapters/vercel-ai/package.json","sdks/typescript/adapters/vercel-ai/index.ts","examples/sdk/04-vercel-ai-sdk.ts"]} -->

# 在 Vercel AI SDK 7 中使用 Nimi

保留应用现有的 `generateText`、`streamText`、工具回调和界面。用当前 Nimi 客户端创建模型，再传给 Vercel 的调用。用户可以在 Nimi Center 切换兼容模型。

## 接入适配器

通过 [App Shell](/zh/build/app-shell) 取得已连接的客户端，再绑定 `nimi.app.yaml` 声明的文本槽位。Runtime 负责检查权限、选择执行路径并保管服务商凭据。适配器需要单独安装，请核对以下依赖。

| 包名 | 版本 / Peer 范围 |
| --- | --- |
| `@nimiplatform/sdk-adapter-vercel-ai` | `0.11.0` |
| `@nimiplatform/sdk`（peer） | `^0.27.0` |
| `ai`（peer） | `^7.0.0` |
| `@ai-sdk/provider`（peer） | `^4.0.0` |

该适配器返回的是 `LanguageModelV4` 实例，不兼容 AI SDK 6。安装时请参考[环境准备](/zh/start/install)保持 SDK、App Shell 与适配器版本一致。

### 在 Nimi App 中执行单轮生成

将 `@nimiplatform/app-shell` 提供的 `shell.scope.client.ai` 以及 `slotId`（若需在整个多步工具循环期间锁定同一份模型配置版本，也可传入 `selection: { slotId, expectedRevision }`，当用户在循环中途切换配置时将显式报版本冲突）传入 `createNimiLocalAppVercelLanguageModel`。适配器内部会复用 `createNimiLocalAppTextModel`，并在调度前自动通过 Runtime 上传本地媒体字节：

<<< ../../../examples/sdk/04-vercel-ai-sdk.ts#generate

### 流式生成

配合 `streamText` 使用时，显式传入 `executionMode: 'stream'` 并透传 `abortSignal`，以便界面取消时同步终止底层 Runtime 流：

<<< ../../../examples/sdk/04-vercel-ai-sdk.ts#stream

### 多步调用方工具

结合 Vercel AI SDK 7 的 `tool`、`jsonSchema` 与 `stopWhen: isStepCount(...)`，即可由应用驱动多步工具调用循环，而每一轮模型推理仍经由 Nimi Runtime 分发。工具执行、用户确认、文件读写与业务状态均归应用自身掌控；适配器**仅**在单步模型调用收到成功终态证据后才向上层发出工具调用，中途失败或中断的步骤不会误触发工具回调：

<<< ../../../examples/sdk/04-vercel-ai-sdk.ts#tools

### 包装任意 `NimiAiModel`（`createNimiVercelLanguageModel`）

在独立 Node.js 集成（`@nimiplatform/sdk/ai` 的 `createNimiRuntimeAIModel`）或单元测试（`@nimiplatform/sdk/testing` 的 `createNimiMockModel`）中，可以直接包装任意 `NimiAiModel` 实例：

下面的单元测试使用模拟回复。要验证实际模型调用，请用已配置的槽位运行前面的应用示例。

```ts
import { generateText } from 'ai';
import { createNimiVercelLanguageModel } from '@nimiplatform/sdk-adapter-vercel-ai';
import { createNimiMockModel } from '@nimiplatform/sdk/testing';

const model = createNimiVercelLanguageModel({
  model: createNimiMockModel({ text: 'Verified adapter response.' }),
});

const { text } = await generateText({ model, prompt: 'Ping' });
```

## 错误契约与媒体边界

- **多模态附件与体积边界**：图片、WAV（`audio/wav`）、MP3（`audio/mpeg`）、MP4（`video/mp4`）以及 PDF（`application/pdf`，要求所选文本模型声明 `input.pdf`）均以二进制字节传入。适配器会在需要时解码 base64 并调用 `ai.artifacts.uploadStream` 上传，受对应媒体类型的体积上限与所选模型输入能力约束。对话历史中请持久化原始文件或应用私有存储路径，不要跨会话缓存临时 Runtime `artifactId`。
- **未支持特性快速失败**：当请求了 Nimi 不开放的能力——如服务商侧执行工具（provider-executed calls）、服务商预定义工具（provider-defined tools）、服务商审批响应（provider approval responses）、未声明的 provider 选项或自定义请求头、原始思考载荷，或对未暴露 `streamText` 的 `NimiAiModel` 调用 `doStream`——适配器会抛出 `NimiVercelAiUnsupportedFeatureError`，`code` 固定为 `'SDK_ADAPTER_FEATURE_UNSUPPORTED'`（常量 `NIMI_VERCEL_AI_UNSUPPORTED_FEATURE_CODE`），并由 `feature` 字段标明被拒绝的能力。
- **阻止客户端私自下载明文 HTTP**：仅图片允许通过 `https://` URL 引用。`createNimiLocalAppVercelLanguageModel` 将 `supportedUrls` 设为全匹配规则，让 Vercel AI SDK 将原始 URL 交给 Nimi 输入边界校验，而不是在前端私自拉取明文 `http://` 资源；随后 Nimi 会在执行前显式拒绝明文 `http://` URL。
- **遵循 Runtime 既有前提**：适配器不会注入密钥、绕过 `AIConfig` 槽位解析或跳过 `runtime.consume` 权限检查。Runtime 返回的异常仍保持标准 `NimiError` 结构，可通过 `isNimiError` / `extractNimiErrorFields` 统一分流（见[传输、错误处理与测试](/zh/sdk/transport-and-error)）。

## 其他框架说明

`@nimiplatform/sdk-adapter-vercel-ai` 是当前仓库唯一维护的第三方框架适配器。旧版 `@nimiplatform/sdk/ai-provider` 子路径及早期源码适配（`langgraph`、`llamaindex`、`next`、`openai-compatible`、`react`、`mastra`）均已移除。使用其他框架的应用请直接基于 `createNimiLocalAppTextModel`（`@nimiplatform/sdk/ai`）或 `client.ai` 集成。

## Source Basis

- [`sdks/typescript/adapters/vercel-ai/package.json`](https://github.com/nimiplatform/nimi/blob/main/sdks/typescript/adapters/vercel-ai/package.json)
- [`sdks/typescript/adapters/vercel-ai/index.ts`](https://github.com/nimiplatform/nimi/blob/main/sdks/typescript/adapters/vercel-ai/index.ts)
- [`sdks/typescript/adapters/vercel-ai/README.md`](https://github.com/nimiplatform/nimi/blob/main/sdks/typescript/adapters/vercel-ai/README.md)
- [`examples/sdk/04-vercel-ai-sdk.ts`](https://github.com/nimiplatform/nimi/blob/main/examples/sdk/04-vercel-ai-sdk.ts)
- [`.nimi/spec/sdks/feature-clients.authority.yaml`](https://github.com/nimiplatform/nimi/blob/main/.nimi/spec/sdks/feature-clients.authority.yaml)
- [`.nimi/spec/sdks/client-core.authority.yaml`](https://github.com/nimiplatform/nimi/blob/main/.nimi/spec/sdks/client-core.authority.yaml)
