import { t } from './data.mjs'

// Editorial copy for discovery. Contracts, examples, routes and app membership come from the catalog.
export function capabilityGuide() {
  return {
    'text.generate': {
      outcome: t(
        '读懂你提供的材料，写出回答、摘要或指定格式的文字。',
        'Turn source material into answers, summaries or structured text.',
      ),
      demo: t('杯子照片配文', 'Caption a mug'),
      terms:
        '写文章 总结文档 提取信息 看图问答 文本生成 摘要 翻译 产品说明书 尺寸和重量 product manual chat summarization writing LLM',
      also: 'image document audio video',
      app: 'nextchat',
      use: t(
        '在对话中附上照片，选能读图的模型写说明。',
        'Attach the photo in chat and ask a vision model for a caption.',
      ),
    },
    'text.embed': {
      outcome: t(
        '把文字或图片转成向量，让检索工具按意思找出相似内容。',
        'Turn text or images into vectors to find similar material by meaning.',
      ),
      demo: t('海边摄影笔记', 'Find a photo tip'),
      terms:
        '语义搜索 按含义搜索 搜图片 搜照片 以文搜图 图像检索 图片搜索 相似度 语义检索 找照片 向量化 semantic search image search embeddings',
      also: 'image',
      app: 'open-notebook',
      use: t(
        '给笔记建立索引，再用自己的话搜索。',
        'Index your notes with an embedding model, then search in your own words.',
      ),
    },
    'text.decide': {
      outcome: t(
        '给出判断标准，让模型逐项选答案、判对错或评等级。',
        'Give a rubric to get a choice, a yes/no answer or a rating for each item.',
      ),
      demo: t('搜索结果评分', 'Rate search results'),
      terms: '打分 相关性 评级 分类 选择题 判断题 score classification grading rubric',
      unconfirmed: {
        terms:
          '评估文章阅读难度 文章评分 阅读难度分级 证据完整度 评估文章难度 文章分级 article grading reading difficulty reading level readability',
        note: t(
          '本站暂无应用明确声明支持文章分级或阅读难度评估。这里演示的是给搜索结果评分。',
          'No listed app confirms article grading or reading difficulty assessment. This demo rates search results.',
        ),
      },
      also: 'image document audio video',
      local: t('本地需 Laya', 'Local via Laya'),
      app: 'jev-search',
      use: t(
        '逐条评估网页相关性。实际搜索需自备 Search1API 密钥。',
        'Rate each result for relevance. Live searches require your own Search1API key.',
      ),
    },
    'text.rerank': {
      outcome: t(
        '把已有的候选结果按相关性排序，让最有用的排在前面。',
        'Put the most relevant passages or supported images first in an existing set of results.',
      ),
      demo: t('退票条款排序', 'Rank ferry rules'),
      terms: '搜索排序 相关性排序 重排序 排序 检索排名 reranking rank results',
      also: 'image',
      local: t('本地需重排模型', 'Local reranker'),
      app: 'note-gen',
      use: t('为笔记检索选择文档重排序模型。', 'Choose a document reranker for note searches.'),
    },
    'text.annotate': {
      outcome: t(
        '标出句子的边界、词性和词语之间的关系。',
        'Mark sentence boundaries, parts of speech and relationships between words.',
      ),
      demo: t('车站广播断句', 'Split subtitles'),
      terms: '分词 标注 句法分析 断句 tokenization NLP',
      local: t('本地需语言包', 'Local language pack'),
    },
    'document.ocr': {
      outcome: t(
        '把扫描件或照片里的字变成可搜索的文字，保留每个词的位置。',
        'Extract searchable text and word positions from a scan or photo.',
      ),
      demo: t('扫描页找词', 'Search a scan'),
      terms:
        '识别文字 图片转文字 扫描件识别 图片提取文字 提取文字 提取图片文字 识别扫描件 识图 文字提取 扫描文档 scan image to text optical character recognition',
      also: 'image text',
      local: t('本地需 OCR 引擎和语言数据', 'Local OCR engine and language data'),
      app: 'paperless-ai',
      use: t(
        '开启 OCR，下载带文字层的 PDF 后即可搜词。',
        'Enable searchable PDFs and download the copy with a text layer.',
      ),
    },
    'document.layout': {
      outcome: t(
        '找出文档中标题、段落和表格各自占据的区域。',
        'Find the bounds of headings, paragraphs and tables on a page.',
      ),
      demo: t('报告表格定位', 'Locate a table'),
      terms: '提取表格 表格识别 版面识别 排版分析 划分区域 page layout table detection',
      also: 'image',
      local: t('本地需版面模型', 'Local layout model'),
    },
    'image.generate': {
      outcome: t(
        '根据描述生成图片，或借助参考图修改画面。',
        'Create a picture from a description or edit an existing image.',
      ),
      demo: t('蓝杯换色', 'Recolor a mug'),
      terms: '画图 生图 文生图 图生图 修图 局部重绘 生成图片 图片生成 text to image inpainting',
      app: 'chatbox',
      use: t(
        '在「创建图片」中添加参考图，写下新颜色。',
        'Add a reference in Create Image and describe the new color.',
      ),
    },
    'image.upscale': {
      outcome: t(
        '放大图片并估算细节，得到分辨率更高的版本。',
        'Enlarge an image with estimated detail at a higher resolution.',
      ),
      demo: t('茶杯细节对照', 'Inspect the glaze'),
      terms: '图片放大 高清 修复照片 图片超分辨率 提高清晰度 super resolution enhance photo',
    },
    'image.face_swap': {
      outcome: t(
        '将获授权的参考人脸融入另一张图片。',
        'Blend a face from an authorized reference into another picture.',
      ),
      demo: t('车站分镜试妆', 'Compare a portrait'),
      terms: '照片换脸 人脸替换 face swap',
      local: t('本地需检测和融合模型', 'Local detection and blending models'),
    },
    'image.normal_map': {
      outcome: t(
        '把纹理照片转成法线贴图，在三维场景中呈现表面起伏。',
        'Make a normal map from a texture photo to show relief under 3D lighting.',
      ),
      demo: t('砖墙光照', 'Light a wall'),
      terms: '纹理贴图 法线图 材质 normal maps textures',
      app: 'toonflow-app',
      use: t(
        '在「制作贴图」中选「照片转法线图」，调整强度。',
        'Convert the texture photo to a normal map and adjust its strength.',
      ),
    },
    'vision.locate': {
      outcome: t(
        '说出要找的物件，得到它在图片中的坐标或边框。',
        'Name an object to get its coordinates or bounding box in a picture.',
      ),
      demo: t('桌面物件定位', 'Locate desk items'),
      terms: '物体检测 目标检测 框选 识别物体 object detection grounding',
      also: 'image',
      app: 'odd-bureau',
      use: t(
        '选择桌面照片，点选识别到的物件开始探案。',
        'Pick a desk photo and click the detected objects to investigate.',
      ),
    },
    'vision.hand_landmarks': {
      outcome: t(
        '从手部图片中标出手指关节、指尖和手腕的位置。',
        'Locate fingers, joints and the wrist in a hand image.',
      ),
      demo: t('手势骨架', 'Inspect a hand pose'),
      terms: '手势识别 骨骼 手部追踪 hand pose skeleton',
      also: 'image',
      app: 'toonflow-app',
      use: t(
        '在「绘画参考」选「画出手部骨架」，得到透明底参考图。',
        'Use the hand skeleton tool to create a transparent pose guide.',
      ),
    },
    'vision.head_reconstruct': {
      outcome: t(
        '从获授权的单人照片重建可驱动的三维头模。',
        'Reconstruct a rigged 3D head from an authorized portrait.',
      ),
      demo: t('头模表情', 'Pose a 3D head'),
      terms: '人脸重建 3D建模 头像建模 3d face model',
      also: 'image',
      local: 'Windows x64 · CPU',
    },
    'vision.face_track': {
      outcome: t(
        '从获授权的单人视频提取面部动作，让角色跟随表情变化。',
        'Extract facial motion from an authorized clip of one person to animate a character.',
      ),
      demo: t('表情跟随', 'Track expressions'),
      terms: '表情捕捉 面捕 动作捕捉 face tracking motion capture',
      also: 'video',
      local: 'Windows x64 · NVIDIA',
    },
    'video.generate': {
      outcome: t(
        '从文字、图片或首尾帧生成一段新视频。',
        'Create a new clip from text, a picture or start and end frames.',
      ),
      demo: t('纸船漂流', 'Animate a boat'),
      terms: '文生视频 图生视频 生成视频 做视频 动画 text to video image to video',
      also: 'image',
      app: 'stage',
      use: t(
        '在 Production 中用图片制作短片，先确认模型支持图生视频。',
        'Start with an image in Production. Check that the model supports image-to-video.',
      ),
    },
    'video.upscale': {
      outcome: t(
        '提高已有视频的分辨率，尽量保留原来的构图和节奏。',
        'Raise the resolution of existing footage while preserving timing and framing.',
      ),
      demo: t('纸船细节放大', 'Inspect the ripples'),
      terms: '视频放大 视频超分 高清修复 视频增强 video enhancement',
      app: 'stage',
      use: t(
        '选择视频超清任务，按模型支持的尺寸放大。',
        'Choose video upscaling and a size the model supports.',
      ),
    },
    'video.face_swap': {
      outcome: t(
        '用获授权的人像替换视频画面中的面部特征。',
        'Replace facial features in footage using an authorized reference.',
      ),
      demo: t('播报人像对照', 'Compare presenters'),
      terms: '视频换脸 人脸替换 face swap',
      local: t('本地需人像融合模型', 'Local face blending model'),
    },
    'video.portrait.animate': {
      outcome: t('用一段语音让已获授权的人像开口说话。', 'Animate an authorized portrait using speech.'),
      demo: t('人像播天气', 'Animate a forecast'),
      terms: '照片说话 数字人 会说话的照片 talking head',
      also: 'image voice',
      app: 'stage',
      use: t(
        '在 Production 里用录音驱动单人肖像。',
        'Animate a single portrait with your recording in Production.',
      ),
    },
    'video.transform': {
      outcome: t(
        '在已有视频里替换背景、改变风格或同步口型。',
        'Change a background, restyle footage or sync lips in an existing video.',
      ),
      demo: t('人物镜头换景', 'Restyle a shot'),
      terms: '换背景 虚拟试衣 换风格 对口型 视频编辑 lip sync video editing',
      app: 'stage',
      use: t(
        '可编辑已有视频。应用说明未确认支持海岸换景或彩绘效果。',
        'Edit existing footage. The app does not confirm these two effects.',
      ),
    },
    'audio.synthesize': {
      outcome: t(
        '把一段文字读成语音，选择合适的声线和语速。',
        'Read text aloud with the voice and pacing a model supports.',
      ),
      demo: t('旁白选声', 'Cast a narrator'),
      terms: 'TTS 配音 朗读 文字转语音 文本转语音 文字转声音 念出来 text to speech narration',
      also: 'voice',
      app: 'voicestudio',
      use: t(
        '为角色分配声线，输入台词试听旁白。',
        'Assign voices to characters and preview the script.',
      ),
    },
    'audio.transcribe': {
      outcome: t(
        '把讲话录音转成文字，部分模型还能标出时间和说话人。',
        'Transcribe speech, with timestamps or speaker labels on supported models.',
      ),
      demo: t('天气播报转写', 'Transcribe a forecast'),
      terms:
        'ASR STT 听写 录音转文字 语音转文字 音频转文字 录音转写 会议记录 会议纪要 语音识别 转录 生成字幕 speech to text dictation transcription',
      also: 'voice text',
      app: 'voicestudio',
      use: t(
        '上传录音，对照波形回听并校对转写文字。',
        'Upload audio and check the transcript against waveform playback.',
      ),
    },
    'voice.create': {
      outcome: t(
        '根据描述或获授权的录音创建一款可供朗读的音色。',
        'Create a voice from a description or an authorized recording.',
      ),
      demo: t('旁白音色对照', 'Compare two lines'),
      terms: '声音克隆 音色克隆 声音复刻 克隆声音 创建音色 voice cloning voice design',
      also: 'audio',
      app: 'voicestudio',
      use: t(
        '用获授权的参考录音创建声线，再用兼容的朗读模型试读。',
        'Create a voice from an authorized clip and try it with a compatible speech model.',
      ),
    },
    'audio.speaker.embed': {
      outcome: t(
        '提取声音特征，比较录音片段中说话人的声音有多相似。',
        'Compare voice features across clips without establishing identity.',
      ),
      demo: t('说话人对照', 'Compare speakers'),
      terms: '说话人匹配 说话人识别 区分说话人 speaker matching voiceprint',
      also: 'voice',
      local: t('本地需说话人编码模型', 'Local speaker encoder'),
      app: 'openwhispr',
      use: t(
        '配置说话人识别模型，开启会议录音的说话人检测。',
        'Set up speaker detection to group speech in meeting recordings.',
      ),
    },
    'realtime.interact': {
      outcome: t(
        '用语音或文字来回交流，可以在对方说话时插话。',
        'Have a live conversation by voice or text and interrupt a spoken reply.',
      ),
      demo: t('中途插话', 'Interrupt a reply'),
      terms: '语音通话 实时语音 语音聊天 口语练习 live chat voice conversation',
      also: 'audio voice',
      app: 'stage',
      use: t(
        '在托管对话中点 Interrupt 暂停播放，麦克风仍可能开启。',
        'Use Interrupt in a hosted chat to pause playback. The microphone may stay on.',
      ),
    },
    'music.generate': {
      outcome: t(
        '描述想要的风格和乐器，创作一段音乐。',
        'Describe a style and instruments to create a piece of music.',
      ),
      demo: t('两版配乐试听', 'Compare scores'),
      terms: '作曲 生成音乐 编曲 配乐 写歌 compose soundtrack',
      also: 'audio',
      app: 'overtone',
      use: t(
        '按不同风格生成小样，在录音架上用 A/B 试听。',
        'Generate different takes and compare them using A/B playback.',
      ),
    },
    'music.transcribe': {
      outcome: t(
        '从演奏录音里识别音符和节奏，得到可校对的乐谱。',
        'Estimate notes and timing from a recording to produce a score for review.',
      ),
      demo: t('钢琴录音转谱', 'Check piano notes'),
      terms: '扒谱 音频转MIDI 录音转乐谱 转成谱子 sheet music music transcription',
      also: 'audio',
      app: 'overtone',
      use: t(
        '从录音生成 ABC 乐谱草稿，再校对音高和节拍。',
        'Generate an ABC score draft from a recording and review pitch and timing.',
      ),
    },
    'audio.separate': {
      outcome: t(
        '将人声和伴奏分成独立音轨，分别试听或编辑。',
        'Split vocals and accompaniment into separate tracks.',
      ),
      demo: t('分离播报人声', 'Isolate narration'),
      terms: '人声分离 消除人声 提取人声 提取伴奏 去人声 分轨 vocal removal stems',
      also: 'music',
      app: 'overtone',
      use: t(
        '选择整段或局部录音，分离人声和伴奏。',
        'Split a recording or a selected passage into voice and backing tracks.',
      ),
    },
    'audio.voice.convert': {
      outcome: t(
        '用获授权的声线演绎已有歌声，保留原来的旋律和节奏。',
        'Change a singer’s timbre with an authorized voice while retaining melody and timing.',
      ),
      demo: t('换声与移调', 'Compare vocal takes'),
      terms: '变声 歌声换声 翻唱 音色转换 voice conversion',
      also: 'music voice',
      app: 'overtone',
      use: t(
        '选定源人声和参考录音，按半音调整音高。',
        'Choose a vocal and a reference recording, then transpose in semitones.',
      ),
    },
    'audio.sound_effect.generate': {
      outcome: t(
        '描述声音和时长，生成一段独立的环境声或音效。',
        'Describe a sound and its duration to create an effect or ambience.',
      ),
      demo: t('码头船钟', 'Hear a pier bell'),
      terms: '生成音效 环境音 拟音 sound effects SFX',
      app: 'stage',
      use: t(
        '在音效任务中写下钟声描述和起止秒数。',
        'Describe the bell and set its start and end times in seconds.',
      ),
    },
    'world.generate': {
      outcome: t(
        '从场景描述或参考图生成可在三维工具中查看的空间。',
        'Turn a description or reference image into a space for a compatible 3D viewer.',
      ),
      demo: t('环游灯塔岛', 'Orbit an island'),
      terms: '三维场景 3D世界 生成世界 3D场景 3d world environment',
      also: 'image',
    },
  }
}
