# 发布事实对照 · Nimi Home 0.4.0 Beta

由 `npm run facts` 从当前审定内容生成。完整安装、登录、推理、授权和发布端可用性仍由产品团队复核。

- [产品 Release](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) 来自 f13a550cffad21ba5a9407235f474bec1ebc8229。工程与文档对应提交为 eafaed2e59015dc350722812a25750ae1aef236a。
- 工程交付目录为 8dbb8e0ccddbb9d9f13995cfb83ea15ae6ce0afe16955fefbef9016c078ee662。当前[公开目录](https://nimi.ai/.well-known/nimi-apps)为 f8288d5249df05febf1411f4c0d13b32a58da71721482e18bf1c0f05daf37a47。两批分开记录。后续网页更新按公开目录和实际托管页的声明复核。
- 网页复核批次 2026-12-26T06:23:07.042Z。已知撤回优先，访客可操作范围按产品能力描述维护。
- 54 项发行，45 项开源适配，9 项原生，54 项有 PC 发行，47 个 Web 地址，7 个通过 PC 应用隧道，30 个已核实访客入口。可操作范围按下表逐项说明，打开入口不代表完成任务。
- [能力目录](../content/model-options.json)对应 2026-12-26 的 31 项源码契约。已发布版本的可用性按 Docs 版本说明核对。独立的公开创作包括 44 个世界和 88 份角色档案，其中 77 份有样音。目录版本不决定样例或角色的身份。

## 安装包

- [Nimi-0.4.0-macos-arm64.pkg](https://github.com/nimiplatform/nimi/releases/download/nimi%2Fv0.4.0/Nimi-0.4.0-macos-arm64.pkg) · 389205205 字节 · 最低 26.0 · [当前清单](https://install.nimi.ai/nimi/v2/beta/macos-arm64/latest.json) · 本批到期 2027-01-22T03:07:00Z · SHA-256 2074e1cb16d9056513f51bc30f91bc6888945b6a29f38644cadfa8a202197eda
- [Nimi-0.4.0-windows-amd64.exe](https://github.com/nimiplatform/nimi/releases/download/nimi%2Fv0.4.0/Nimi-0.4.0-windows-amd64.exe) · 239654438 字节 · 最低 10.0.19041 · [当前清单](https://install.nimi.ai/nimi/v2/beta/windows-amd64/latest.json) · 本批到期 2027-01-22T03:07:00Z · SHA-256 49c05dbc11dc719b20eb5a4727874a3d6ffd089c061fe789796c50c0e4630197

Mac PKG 签名公证、Windows EXE 未签名的结论来自发行说明与工程交接。网站构建核验签名更新清单和发行字段。安装包整包检查来自工程侧。

## 工具链

- app-tools　0.18.3
- sdk　0.27.1
- app-shell　0.28.0
- kit　0.27.1
- sdk-adapter-vercel-ai　0.11.0
- nimi-coding　0.7.1
- peer　^0.27.0
- home　0.4.0

新建项目以脚手架的依赖范围和锁文件为准。详见[版本组合](https://docs.nimi.ai/zh/guide/versions)。试玩引擎有独立的锁文件，其历史依赖不用于给新应用选版本。

## 发行目录和访问

点名称查看公开源，点 PC 栏看双语存档。必需能力按桌面与网页分列，空值仅表示未列出或无此载体。登录条件不能从 PC 版代填。[网页记录](../content/editions.json)保留 Shell 版本与实际观察范围。[签名资料](../content/releases/)与[工具及事实来源](../content/baseline.json)分开审阅。

| 应用 | PC | Web | PC 必需 · Web 必需 | 网页访问范围 |
| --- | --- | --- | --- | --- |
| [Actual 预算记账](https://nimi.ai/.well-known/nimi-apps/actual) | [26.12.1](../content/apps/actual.json) | 26.12.1 · 直接 | text.generate · text.generate | 进入示例账本，浏览预算界面。 |
| [asbplayer 字幕精听工坊](https://nimi.ai/.well-known/nimi-apps/asbplayer) | [1.25.3](../content/apps/asbplayer.json) | 1.25.3 · 直接 | text.generate · text.generate | 加载本地字幕并调整显示设置。 |
| [bolt.diy](https://nimi.ai/.well-known/nimi-apps/bolt-diy) | [1.0.6](../content/apps/bolt-diy.json) | 1.0.5 · 直接 | text.generate · text.generate | 起草页面需求、浏览项目侧栏。 |
| [Calino 日历](https://nimi.ai/.well-known/nimi-apps/calino) | [0.44.1](../content/apps/calino.json) | 0.44.1 · 直接 | text.generate · text.generate | 浏览与安排浏览器本地日历。 |
| [Cboard 沟通板](https://nimi.ai/.well-known/nimi-apps/cboard) | [0.1.3](../content/apps/cboard.json) | 0.1.3 · 直接 | text.generate · text.generate | 使用沟通板选取与组合图卡。 |
| [Chatbox](https://nimi.ai/.well-known/nimi-apps/chatbox) | [0.0.3](../content/apps/chatbox.json) | 0.0.3 · 直接 | text.generate · text.generate | 查看提示词模板、起草消息。 |
| [CircuitJS1 电路仿真器](https://nimi.ai/.well-known/nimi-apps/circuitjs1) | [5.0.7](../content/apps/circuitjs1.json) | 5.0.7 · 直接 | text.generate · text.generate | 打开电路仿真器与示波器视图。 |
| [Data Formulator](https://nimi.ai/.well-known/nimi-apps/data-formulator) | [0.1.3](../content/apps/data-formulator.json) | 0.1.2 · 隧道 | text.generate · text.generate | 需登录 |
| [DeepTutor](https://nimi.ai/.well-known/nimi-apps/deeptutor) | [1.6.27](../content/apps/deeptutor.json) | 1.6.24 · 隧道 | text.generate · text.generate | 需登录 |
| [DeerFlow](https://nimi.ai/.well-known/nimi-apps/deer-flow) | [2.3.2](../content/apps/deer-flow.json) | 2.3.1 · 直接 | text.generate · text.generate | 阅读公开研究样例。 |
| [Donetick 家庭家务与维护排程](https://nimi.ai/.well-known/nimi-apps/donetick) | [0.1.93](../content/apps/donetick.json) | — · — | text.generate · — | 无此版 |
| [Drawnix 白板](https://nimi.ai/.well-known/nimi-apps/drawnix) | [0.0.5](../content/apps/drawnix.json) | 0.0.5 · 直接 | text.generate · text.generate | 打开白板，直接手绘、画流程图与思维导图。 |
| [GDevelop 游戏引擎](https://nimi.ai/.well-known/nimi-apps/gdevelop) | [5.6.292](../content/apps/gdevelop.json) | 5.6.291 · 直接 | text.generate · text.generate | 进入游戏编辑器，浏览界面与示例。 |
| [Glance 个人仪表盘](https://nimi.ai/.well-known/nimi-apps/glance) | [0.8.9](../content/apps/glance.json) | — · — | text.generate · — | 无此版 |
| [Homebox 家庭物品资产管理](https://nimi.ai/.well-known/nimi-apps/homebox) | [0.27.2](../content/apps/homebox.json) | — · — | text.generate · — | 无此版 |
| [Hydra 视频合成器](https://nimi.ai/.well-known/nimi-apps/hydra) | [1.5.4](../content/apps/hydra.json) | 1.5.3 · 直接 | text.generate · text.generate | 打开代码编辑器与视觉补丁库。 |
| [心相](https://nimi.ai/.well-known/nimi-apps/inscape) | [0.1.11](../content/apps/inscape.json) | 0.1.11 · 直接 | text.generate · text.generate | 需登录 |
| [AI 角色参考与合成工作台](https://nimi.ai/.well-known/nimi-apps/io-github-nimiplatform-ai-pose-gallery-zh) | [2.0.3](../content/apps/io-github-nimiplatform-ai-pose-gallery-zh.json) | 2.0.3 · 直接 | image.generate · image.generate | 需登录 |
| [Jev Search](https://nimi.ai/.well-known/nimi-apps/jev-search) | [0.1.5](../content/apps/jev-search.json) | 0.1.5 · 直接 | text.decide · text.decide | 浏览搜索界面、起草查询并切换主题。 |
| [Jev Ultrafast](https://nimi.ai/.well-known/nimi-apps/jev-ultrafast) | [0.1.5](../content/apps/jev-ultrafast.json) | 0.1.4 · 直接 | text.decide / text.generate · text.decide / text.generate | 需登录 |
| [MagicMirror² 魔镜](https://nimi.ai/.well-known/nimi-apps/magicmirror) | [2.38.1](../content/apps/magicmirror.json) | 2.38.1 · 直接 | text.generate · text.generate | 预览仪表板模块与布局设置。 |
| [Meetily 会议笔记](https://nimi.ai/.well-known/nimi-apps/meetily) | [0.5.1](../content/apps/meetily.json) | — · — | audio.transcribe / text.generate · — | 无此版 |
| [Mol* 3D 分子结构工作台](https://nimi.ai/.well-known/nimi-apps/molstar) | [6.0.2](../content/apps/molstar.json) | 6.0.2 · 直接 | text.generate · text.generate | 查看 3D 分子结构与视图控制。 |
| [MoneyPrinterTurbo](https://nimi.ai/.well-known/nimi-apps/moneyprinterturbo) | [0.1.5](../content/apps/moneyprinterturbo.json) | 0.1.3 · 隧道 | text.generate · text.generate | 需登录 |
| [Next AI Draw.io](https://nimi.ai/.well-known/nimi-apps/next-ai-draw-io) | [0.4.28](../content/apps/next-ai-draw-io.json) | 0.4.26 · 直接 | text.generate · text.generate | 起草流程图描述、查看提示词。 |
| [NextChat](https://nimi.ai/.well-known/nimi-apps/nextchat) | [2.16.2](../content/apps/nextchat.json) | 2.16.7 · 直接 | text.generate · text.generate | 阅读内置示例对话与角色设定。 |
| [NoteGen](https://nimi.ai/.well-known/nimi-apps/note-gen) | [0.40.4](../content/apps/note-gen.json) | 0.40.4 · 直接 | text.generate · text.generate | 编辑、预览并导出 Markdown 笔记。 |
| [奇物局](https://nimi.ai/.well-known/nimi-apps/odd-bureau) | [0.1.7](../content/apps/odd-bureau.json) | 0.1.7 · 直接 | vision.locate / text.generate · vision.locate / text.generate | 需登录 |
| [Open Notebook](https://nimi.ai/.well-known/nimi-apps/open-notebook) | [1.15.4](../content/apps/open-notebook.json) | 1.15.3 · 隧道 | text.generate · text.generate | 需登录 |
| [OpenPencil](https://nimi.ai/.well-known/nimi-apps/open-pencil) | [0.18.6](../content/apps/open-pencil.json) | 0.18.5 · 直接 | text.generate · text.generate | 编辑示例设计，保存可继续修改的 .fig 文件。 |
| [OpenCut](https://nimi.ai/.well-known/nimi-apps/opencut) | [0.1.1](../content/apps/opencut.json) | 0.1.1 · 直接 | — · — | 操作样例时间线、选择镜头与逐帧查看。 |
| [openDAW 音乐工作站](https://nimi.ai/.well-known/nimi-apps/opendaw) | [0.5.3](../content/apps/opendaw.json) | 0.5.2 · 直接 | text.generate · text.generate | 打开浏览器音频工作区。 |
| [OpenMontage](https://nimi.ai/.well-known/nimi-apps/openmontage) | [0.1.7](../content/apps/openmontage.json) | 0.1.5 · 隧道 | text.generate · text.generate | 需登录 |
| [OpenWhispr](https://nimi.ai/.well-known/nimi-apps/openwhispr) | [1.12.10](../content/apps/openwhispr.json) | — · — | audio.transcribe / text.generate · — | 无此版 |
| [Nimi Overtone](https://nimi.ai/.well-known/nimi-apps/overtone) | [0.1.13](../content/apps/overtone.json) | 0.1.13 · 直接 | text.generate / music.generate · text.generate / music.generate | 需登录 |
| [Paperless-AI 文档档案库](https://nimi.ai/.well-known/nimi-apps/paperless-ai) | [4.8.7](../content/apps/paperless-ai.json) | 4.8.5 · 直接 | text.generate · text.generate | 需登录 |
| [Parchment 互动小说](https://nimi.ai/.well-known/nimi-apps/parchment) | [2026.8.23](../content/apps/parchment.json) | 2026.8.23 · 直接 | text.generate · text.generate | 游玩内置文字冒险或打开本地故事文件。 |
| [ParentOS 成长底稿](https://nimi.ai/.well-known/nimi-apps/parentos) | [0.1.14](../content/apps/parentos.json) | 0.1.14 · 直接 | — · — | 需登录 |
| [Peri 经期记录](https://nimi.ai/.well-known/nimi-apps/peri) | [2.6.8](../content/apps/peri.json) | 2.6.8 · 直接 | text.generate · text.generate | 使用浏览器本地日历记录。 |
| [Presenton](https://nimi.ai/.well-known/nimi-apps/presenton) | [0.9.13](../content/apps/presenton.json) | 0.9.12 · 隧道 | text.generate · text.generate | 需登录 |
| [Prompt Optimizer 提示词优化器](https://nimi.ai/.well-known/nimi-apps/prompt-optimizer) | [2.18.3](../content/apps/prompt-optimizer.json) | 2.18.3 · 直接 | text.generate · text.generate | 编辑与暂存提示词草稿。 |
| [Qwerty Learner](https://nimi.ai/.well-known/nimi-apps/qwerty-learner) | [0.1.0](../content/apps/qwerty-learner.json) | 0.1.0 · 直接 | text.generate · text.generate | 选择词库章节，直接开始打字练习。 |
| [角色工坊](https://nimi.ai/.well-known/nimi-apps/realm-persona-studio) | [0.1.10](../content/apps/realm-persona-studio.json) | 0.1.10 · 直接 | text.generate · text.generate | 需登录 |
| [Realm World Studio](https://nimi.ai/.well-known/nimi-apps/realm-world-studio) | [0.1.10](../content/apps/realm-world-studio.json) | 0.1.10 · 直接 | text.generate · text.generate | 需登录 |
| [Screenshot to Code 截图转代码](https://nimi.ai/.well-known/nimi-apps/screenshot-to-code) | [0.1.2](../content/apps/screenshot-to-code.json) | 0.1.2 · 直接 | text.generate · text.generate | 查看内置示例、桌面与手机预览及 HTML 代码。 |
| [时镜](https://nimi.ai/.well-known/nimi-apps/shijing) | [0.1.14](../content/apps/shijing.json) | 0.1.14 · 直接 | text.generate · text.generate | 需登录 |
| [SillyTavern](https://nimi.ai/.well-known/nimi-apps/sillytavern) | [1.19.10](../content/apps/sillytavern.json) | 1.19.9 · 隧道 | text.generate · text.generate | 需登录 |
| [Stage](https://nimi.ai/.well-known/nimi-apps/stage) | [0.1.7](../content/apps/stage.json) | 0.1.7 · 直接 | — · — | 浏览舞台与制作工作区。 |
| [Storybook](https://nimi.ai/.well-known/nimi-apps/storybook) | [0.1.14](../content/apps/storybook.json) | 0.1.14 · 直接 | — · — | 翻开内置分支短篇，直接试读故事。 |
| [StoryForge 故事熔炉（小说工作台）](https://nimi.ai/.well-known/nimi-apps/storyforge) | [4.0.13](../content/apps/storyforge.json) | 4.0.13 · 直接 | text.generate / text.generate / text.generate · text.generate / text.generate / text.generate | 进入小说写作工作区。 |
| [Toonflow](https://nimi.ai/.well-known/nimi-apps/toonflow-app) | [2.0.7](../content/apps/toonflow-app.json) | — · — | text.generate · — | 无此版 |
| [TREK](https://nimi.ai/.well-known/nimi-apps/trek) | [5.3.1](../content/apps/trek.json) | 5.3.1 · 直接 | text.generate · text.generate | 查看示例行程与旅行规划设置。 |
| [VoiceStudio](https://nimi.ai/.well-known/nimi-apps/voicestudio) | [0.5.13](../content/apps/voicestudio.json) | — · — | audio.synthesize · — | 无此版 |
| [青春幻想引擎](https://nimi.ai/.well-known/nimi-apps/youth-fantasy-engine) | [3.9.6](../content/apps/youth-fantasy-engine.json) | 3.9.6 · 直接 | text.generate / text.generate · text.generate / text.generate | 浏览示范互动项目。 |
