# 发布事实对照 · Nimi Home 0.4.0 Beta

由 `npm run facts` 从当前审定内容生成。完整安装、登录、推理、授权和发布端可用性仍由产品团队复核。

- [产品 Release](https://github.com/nimiplatform/nimi/releases/tag/nimi%2Fv0.4.0) 来自 f13a550cffad21ba5a9407235f474bec1ebc8229。工程与文档对应提交为 c2ed680d38b908daea1e88b45defd2021fdd33e1。
- 工程交付目录为 8dbb8e0ccddbb9d9f13995cfb83ea15ae6ce0afe16955fefbef9016c078ee662。当前[公开目录](https://nimi.ai/.well-known/nimi-apps)为 fea8c6b894349ebf428c0889c6cc3c144fb9c9cf38c2f77be6ae11b606e969db。两批分开记录。后续网页更新按公开目录和实际托管页的声明复核。
- 网页复核批次 2026-12-23T10:04:22.162Z。最早的逐项复核截止时间为 2027-01-22T05:26:28.335Z，静态入口最长保留到 2027-01-22T10:04:22.162Z。已知撤回优先。访客条件按版本单独复核。
- 51 项发行，42 项开源适配，9 项原生，49 项有 PC 发行，47 个 Web 地址，7 个通过 PC 应用隧道，30 个已核实访客入口。可操作范围按下表逐项说明，打开入口不代表完成任务。
- 29 项能力契约。独立的公开创作包括 44 个世界和 88 份角色档案，其中 77 份有样音。目录版本不决定样例或角色的身份。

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
| [Actual 预算记账](https://nimi.ai/.well-known/nimi-apps/actual) | [26.12.1](../content/apps/actual.json) | 26.12.1 · 直接 | text.generate · text.generate | 可以进入示例账本的准备页，本次未确认能完成加载。请勿输入真实财务资料。 |
| [asbplayer 字幕精听工坊](https://nimi.ai/.well-known/nimi-apps/asbplayer) | [1.25.1](../content/apps/asbplayer.json) | 1.25.1 · 直接 | text.generate · text.generate | 可从本地字幕和显示设置开始。AI 处理需要另选模型。 |
| [bolt.diy](https://nimi.ai/.well-known/nimi-apps/bolt-diy) | [1.0.5](../content/apps/bolt-diy.json) | 1.0.5 · 直接 | text.generate · text.generate | 访客可起草需求、查看侧栏。构建和运行项目另有环境要求。 |
| [Calino 日历](https://nimi.ai/.well-known/nimi-apps/calino) | [0.44.1](../content/apps/calino.json) | 0.44.1 · 直接 | text.generate · text.generate | 可先查看本地日历。浏览器里的日程和主电脑的资料分开。 |
| [Cboard 沟通板](https://nimi.ai/.well-known/nimi-apps/cboard) | [0.1.3](../content/apps/cboard.json) | 0.1.3 · 直接 | text.generate · text.generate | 可以用沟通板选取和撤回图卡。AI 工作室与电脑同步另有条件。 |
| [Chatbox](https://nimi.ai/.well-known/nimi-apps/chatbox) | [0.0.3](../content/apps/chatbox.json) | 0.0.3 · 直接 | text.generate · text.generate | 免登录可先起草一条消息并查看提示词模板。发送前请检查模型和连接。 |
| [CircuitJS1 电路仿真器](https://nimi.ai/.well-known/nimi-apps/circuitjs1) | [5.0.7](../content/apps/circuitjs1.json) | 5.0.7 · 直接 | text.generate · text.generate | 可在网页浏览电路与示波器，查看仿真设置。 |
| [Data Formulator](https://nimi.ai/.well-known/nimi-apps/data-formulator) | [0.1.2](../content/apps/data-formulator.json) | 0.1.2 · 隧道 | text.generate · text.generate | 需登录 |
| [DeepTutor](https://nimi.ai/.well-known/nimi-apps/deeptutor) | [—](../content/apps/deeptutor.json) | 1.6.24 · 隧道 | — · text.generate | 需登录 |
| [DeerFlow](https://nimi.ai/.well-known/nimi-apps/deer-flow) | [2.3.1](../content/apps/deer-flow.json) | 2.3.1 · 直接 | text.generate · text.generate | 可免登录阅读一份公开研究样例。使用自己的项目需登录并连接主电脑。 |
| [Drawnix 白板](https://nimi.ai/.well-known/nimi-apps/drawnix) | [0.0.5](../content/apps/drawnix.json) | 0.0.5 · 直接 | text.generate · text.generate | 可先在网页打开白板，尝试手绘、形状和箭头。 |
| [GDevelop 游戏引擎](https://nimi.ai/.well-known/nimi-apps/gdevelop) | [5.6.291](../content/apps/gdevelop.json) | 5.6.291 · 直接 | text.generate · text.generate | 可以进入编辑器。账号、AI 和在线服务各有使用条件。 |
| [Hydra 视频合成器](https://nimi.ai/.well-known/nimi-apps/hydra) | [1.5.3](../content/apps/hydra.json) | 1.5.3 · 直接 | text.generate · text.generate | 可以查看代码与补丁库。画面运行取决于浏览器的图形支持。 |
| [心相](https://nimi.ai/.well-known/nimi-apps/inscape) | [0.1.11](../content/apps/inscape.json) | 0.1.11 · 直接 | text.generate · text.generate | 需登录 |
| [AI 角色参考与合成工作台](https://nimi.ai/.well-known/nimi-apps/io-github-nimiplatform-ai-pose-gallery-zh) | [2.0.3](../content/apps/io-github-nimiplatform-ai-pose-gallery-zh.json) | 2.0.3 · 直接 | image.generate · image.generate | 需登录 |
| [Jev Search](https://nimi.ai/.well-known/nimi-apps/jev-search) | [0.1.5](../content/apps/jev-search.json) | 0.1.5 · 直接 | text.decide · text.decide | 免登录可查看搜索入口、输入查询和切换主题。实际检索还要核对服务条件。 |
| [Jev Ultrafast](https://nimi.ai/.well-known/nimi-apps/jev-ultrafast) | [0.1.5](../content/apps/jev-ultrafast.json) | 0.1.4 · 直接 | text.decide / text.generate · text.decide / text.generate | 需登录 |
| [MagicMirror² 魔镜](https://nimi.ai/.well-known/nimi-apps/magicmirror) | [2.38.1](../content/apps/magicmirror.json) | 2.38.1 · 直接 | text.generate · text.generate | 可以在网页查看仪表板和设置。 |
| [Meetily 会议笔记](https://nimi.ai/.well-known/nimi-apps/meetily) | [0.5.0](../content/apps/meetily.json) | — · — | audio.transcribe / text.generate · — | 无此版 |
| [Mol* 3D 分子结构工作台](https://nimi.ai/.well-known/nimi-apps/molstar) | [6.0.2](../content/apps/molstar.json) | 6.0.2 · 直接 | text.generate · text.generate | 可查看结构与视图控制，三维显示需要浏览器图形支持。 |
| [MoneyPrinterTurbo](https://nimi.ai/.well-known/nimi-apps/moneyprinterturbo) | [0.1.4](../content/apps/moneyprinterturbo.json) | 0.1.3 · 隧道 | text.generate · text.generate | 需登录 |
| [Next AI Draw.io](https://nimi.ai/.well-known/nimi-apps/next-ai-draw-io) | [0.4.24](../content/apps/next-ai-draw-io.json) | 0.4.26 · 直接 | text.generate · text.generate | 免登录可起草流程描述、查看提示词。生成图表需要另外配置。 |
| [NextChat](https://nimi.ai/.well-known/nimi-apps/nextchat) | [2.16.2](../content/apps/nextchat.json) | 2.16.5 · 直接 | text.generate · text.generate | 访客可以阅读内置的庭院配文示例对话。使用自己的模型前，请核对账号和主机条件。 |
| [NoteGen](https://nimi.ai/.well-known/nimi-apps/note-gen) | [0.40.2](../content/apps/note-gen.json) | 0.40.4 · 直接 | text.generate · text.generate | 免登录可导入、编辑和下载 Markdown。AI 写作需连接主电脑。草稿留在浏览器，共用设备上请先下载再点「新建」清空。 |
| [奇物局](https://nimi.ai/.well-known/nimi-apps/odd-bureau) | [0.1.7](../content/apps/odd-bureau.json) | 0.1.7 · 直接 | vision.locate / text.generate · vision.locate / text.generate | 需登录 |
| [Open Notebook](https://nimi.ai/.well-known/nimi-apps/open-notebook) | [1.15.3](../content/apps/open-notebook.json) | 1.15.3 · 隧道 | text.generate · text.generate | 需登录 |
| [OpenPencil](https://nimi.ai/.well-known/nimi-apps/open-pencil) | [—](../content/apps/open-pencil.json) | 0.18.5 · 直接 | — · text.generate | 无需登录即可编辑示例设计，下载可继续修改的 .fig 文件。AI 辅助设计另需登录并连接主电脑。 |
| [OpenCut](https://nimi.ai/.well-known/nimi-apps/opencut) | [0.1.1](../content/apps/opencut.json) | 0.1.1 · 直接 | — · — | 免登录可操作样例时间线、选择镜头和逐帧查看。 |
| [openDAW 音乐工作站](https://nimi.ai/.well-known/nimi-apps/opendaw) | [0.5.2](../content/apps/opendaw.json) | 0.5.2 · 直接 | text.generate · text.generate | 可打开浏览器音频工作区。音频设备、工程存储和 AI 功能各有条件。 |
| [OpenMontage](https://nimi.ai/.well-known/nimi-apps/openmontage) | [0.1.5](../content/apps/openmontage.json) | 0.1.5 · 隧道 | text.generate · text.generate | 需登录 |
| [OpenWhispr](https://nimi.ai/.well-known/nimi-apps/openwhispr) | [1.12.9](../content/apps/openwhispr.json) | — · — | audio.transcribe / text.generate · — | 无此版 |
| [Nimi Overtone](https://nimi.ai/.well-known/nimi-apps/overtone) | [0.1.13](../content/apps/overtone.json) | 0.1.13 · 直接 | text.generate / music.generate · text.generate / music.generate | 需登录 |
| [Paperless-AI 文档档案库](https://nimi.ai/.well-known/nimi-apps/paperless-ai) | [4.8.5](../content/apps/paperless-ai.json) | 4.8.5 · 直接 | text.generate · text.generate | 需登录 |
| [Parchment 互动小说](https://nimi.ai/.well-known/nimi-apps/parchment) | [2026.8.23](../content/apps/parchment.json) | 2026.8.23 · 直接 | text.generate · text.generate | 可以从内置文字冒险或自己的故事文件开始。 |
| [ParentOS 成长底稿](https://nimi.ai/.well-known/nimi-apps/parentos) | [0.1.14](../content/apps/parentos.json) | 0.1.14 · 直接 | — · — | 需登录 |
| [Peri 经期记录](https://nimi.ai/.well-known/nimi-apps/peri) | [2.6.8](../content/apps/peri.json) | 2.6.8 · 直接 | text.generate · text.generate | 可查看日历。访客资料会保存在当前浏览器，请避免使用共享设备。 |
| [Presenton](https://nimi.ai/.well-known/nimi-apps/presenton) | [0.9.12](../content/apps/presenton.json) | 0.9.12 · 隧道 | text.generate · text.generate | 需登录 |
| [Prompt Optimizer 提示词优化器](https://nimi.ai/.well-known/nimi-apps/prompt-optimizer) | [2.18.3](../content/apps/prompt-optimizer.json) | 2.18.3 · 直接 | text.generate · text.generate | 访客可编辑草稿，在同一浏览器刷新后继续。调用模型需登录。 |
| [Qwerty Learner](https://nimi.ai/.well-known/nimi-apps/qwerty-learner) | [0.1.0](../content/apps/qwerty-learner.json) | 0.1.0 · 直接 | text.generate · text.generate | 可以在浏览器选择章节和打字练习。 |
| [角色工坊](https://nimi.ai/.well-known/nimi-apps/realm-persona-studio) | [0.1.10](../content/apps/realm-persona-studio.json) | 0.1.10 · 直接 | text.generate · text.generate | 需登录 |
| [Realm World Studio](https://nimi.ai/.well-known/nimi-apps/realm-world-studio) | [0.1.10](../content/apps/realm-world-studio.json) | 0.1.10 · 直接 | text.generate · text.generate | 需登录 |
| [Screenshot to Code 截图转代码](https://nimi.ai/.well-known/nimi-apps/screenshot-to-code) | [0.1.2](../content/apps/screenshot-to-code.json) | 0.1.2 · 直接 | text.generate · text.generate | 无需登录即可看内置示例、手机预览和 HTML。生成自己的页面需登录。 |
| [时镜](https://nimi.ai/.well-known/nimi-apps/shijing) | [0.1.14](../content/apps/shijing.json) | 0.1.14 · 直接 | text.generate · text.generate | 需登录 |
| [SillyTavern](https://nimi.ai/.well-known/nimi-apps/sillytavern) | [1.19.9](../content/apps/sillytavern.json) | 1.19.9 · 隧道 | text.generate · text.generate | 需登录 |
| [Stage](https://nimi.ai/.well-known/nimi-apps/stage) | [0.1.7](../content/apps/stage.json) | 0.1.7 · 直接 | — · — | 可查看舞台与制作入口。使用模型和个人素材前请核对接入条件与授权。 |
| [Storybook](https://nimi.ai/.well-known/nimi-apps/storybook) | [0.1.14](../content/apps/storybook.json) | 0.1.14 · 直接 | — · — | 可免登录翻开内置短篇，试读故事。继续创作要按应用提示接入。 |
| [StoryForge 故事熔炉（小说工作台）](https://nimi.ai/.well-known/nimi-apps/storyforge) | [4.0.13](../content/apps/storyforge.json) | 4.0.13 · 直接 | text.generate / text.generate / text.generate · text.generate / text.generate / text.generate | 可进入写作工作区。浏览器中的项目请及时另存。 |
| [Toonflow](https://nimi.ai/.well-known/nimi-apps/toonflow-app) | [2.0.5](../content/apps/toonflow-app.json) | — · — | text.generate · — | 无此版 |
| [TREK](https://nimi.ai/.well-known/nimi-apps/trek) | [5.3.1](../content/apps/trek.json) | 5.3.1 · 直接 | text.generate · text.generate | 可以查看示例行程和旅行设置。 |
| [VoiceStudio](https://nimi.ai/.well-known/nimi-apps/voicestudio) | [0.5.13](../content/apps/voicestudio.json) | — · — | audio.synthesize · — | 无此版 |
| [青春幻想引擎](https://nimi.ai/.well-known/nimi-apps/youth-fantasy-engine) | [3.9.6](../content/apps/youth-fantasy-engine.json) | 3.9.6 · 直接 | text.generate / text.generate · text.generate / text.generate | 可先看示范项目，再决定是否新建自己的作品。 |
