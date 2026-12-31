# AI 能力演示的素材与维护

[平台页](http://localhost:4414/zh/platform/)与[能力目录](http://localhost:4414/zh/capabilities/)共用 `window.html?lang=zh&cap=…`。中英文说明位于 `content/{zh,en}/capabilities.json`，分组见 `content/capability-groups.json`，入口见 `engine/preview/lab.tsx` 和 `engine/preview-map.json`。平台页从三维头模开始，首页从画面定位开始。分享链接可以用 `?sample=vision.face_track#lab` 定位。

网站播放已准备的素材，执行本地渲染、视角控制、波形与片段切换。访问者无须装模型，网页不发起推理，不读取摄像头或麦克风。样例展示的单个模型、素材和参数不代表所有运行环境。能力声明与安装版本取决于 Nimi 和对应应用。

## 素材来源

| 能力 | 生成与交互依据 |
| --- | --- |
| 三维头模、表情轨迹 | 原创合成人像经 Nimi Runtime 的 GNM v4 重建。Google GNM 团队的 Veo 合成视频用面部追踪模型生成 100 帧动作，驱动另一张脸。Three.js 显示骨骼与 68 个表情目标。详情及 Apache 2.0 许可见 [face/NOTICE.txt](../public/lab/face/NOTICE.txt)。 |
| 世界、法线 | [空间演示说明](../engine/preview/spatial/sources.md)记录原创 Three.js 建模、实拍材质与法线贴图。灯塔岛用于体验空间浏览，光照在客户端计算。无 WebGL 2 时显示同一头模和海岛的离线渲染。 |
| 手部 | 原创合成手部照片由 [MediaPipe Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) 提取 21 个点，浏览器旋转的是相对深度骨架。 |
| OCR、版面 | 同一页自制英文潮汐研究样稿使用模拟数据。Tesseract 5.5 按阅读顺序保留 288 个词元及识别误差，[PP-DocLayout-S](https://huggingface.co/stefanj0/PP-DocLayout-S-ONNX) 以 0.55 为阈值检出 19 个区域。切换界面语言保留原稿。 |
| 检索、重排 | Qwen3-Embedding-0.6B 输出 1024 维向量，图中展示前 48 维。重排由 [multilingual-reranker-small](https://huggingface.co/Horizon-Labs/multilingual-reranker-small) 分别计算两种语言各 3 个查询与 6 个片段的分数。 |
| 文本生成、判断和标注 | Qwen3.5-4B 读取杯子照片，工具请求只展示参数。判断与评分共用 [Jev Search 试玩](../engine/apps/web/src/landing/content/landing-content.third-party.ts)的查询、网页摘要和逐项相关度，使用预写分值，未执行在线搜索或模型推理。spaCy en_core_web_sm 3.8 标注了两句英文。 |
| 图像与定位 | 既有蓝杯编辑、人像融合和桌面照片为 ImageGen 样图，坐标用于演示定位。图像超清对照使用低清副本与原始参考图。原始文件见 [素材清单](../engine/apps/web/public/platform/capabilities/SOURCES.json)。 |
| 视频生成与超清 | 本地 Wan 2.2 TI2V 5B 以纸船为参考生成 81 帧视频。ESPCN 逐帧将 240 × 138 放大三倍。左侧采用线性插值放大便于比较。 |
| 人像驱动、视频融合与变换 | [Ditto](https://github.com/antgroup/ditto-talkinghead) 用站内天气语音驱动原创人像，并分别驱动两张已备好的人像融合对照图。MediaPipe Selfie Segmentation 替换背景，Fast Neural Style Mosaic 逐帧迁移风格。对照素材横向合并在同一视频内，确保拖动时各个版本始终同帧。 |
| 朗读、音色、转写、实时对话 | 站内已有样音。音色对照来自同一段录音的两句话。天气预报由 faster-whisper 识别并按词对齐，人工分段、加标点及英文字幕。插话模拟截断预录回复。 |
| 说话人 | 用 sherpa-onnx 及 3D-Speaker CAM++ 计算两段样音首尾片段的相似度。网页仅保留波形汇总、起止时间及四个余弦值。 |
| 音效、音乐、转谱、分离 | OpenAI Sound 为本站生成三段音效及两段原创配乐。Basic Pitch ONNX 估算钢琴音符，阈值只影响显示。HTDemucs 处理配乐和中文天气预报的混音。 |
| 歌声转换 | 从 Nimi 原有素材库按 SHA-256 恢复四份授权样音，包含 Seed-VC 转换及 Rubber Band 移调。署名、许可、修改说明见 [media/NOTICE.txt](../public/lab/media/NOTICE.txt)。 |

## 更新与检查

替换媒体时同步更新来源、字幕、分段、模型输出和实际波形。不要将原始模型、私有录音、音频延续文件或离线推理环境放入公开目录。音频与视频在选中对应能力后才加载。

在 web 目录运行 `npm run check:engine`、`npm run test:engine`、`npm run build`。预览运行时执行 `npm run test:lab`，可通过 EXE 指定本机 Chromium。另用 `node tools/facts.mjs --check --pair` 核对相邻 Docs 的中英能力表。
