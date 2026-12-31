# 创作资产与重建

## 可编辑三维工程

| 工程 | 用途与来源 | 相机正交宽度 | 输出 |
| --- | --- | --- | --- |
| [day.blend](../art/day.blend) · [night.blend](../art/night.blend) | 03 海岸，同一镜位两次布光，保留 02 的小电脑与禾罐造型 | 22 cm | 3000 × 1560，另导出宽 1600 的 WebP |
| [bookshop.blend](../art/bookshop.blend) | 03 的书店，用在首页、关于和新作《书店的最后一盏灯》 | 10.48 cm | 1600 × 1600 |
| [kit.blend](../art/kit.blend) | 应用目录。工具箱、金属扣、手柄和三枚不同专长的键帽 | 7.78 cm | 1560 × 1248 |
| [cup.blend](../art/cup.blend) | 创作页。书、尺、铅笔、雏菊和釉色杯 | 8.15 cm | 1560 × 1248 |
| [plug.blend](../art/plug.blend) | 平台。三层独立设备、插接线和蓝色笑脸插头 | 7.89 cm | 1560 × 1248 |
| [parcel.blend](../art/parcel.blend) | 下载页。棱角柔和的包裹和下载封签 | 7.62 cm | 1560 × 1248 |

Blender 5.3.1、Cycles、AgX Medium High Contrast、1 BU 为 1 cm，RGBA PNG，透明背景。均为帧 1 到帧 1 的静帧，时间基准 30 fps，36 samples。海岸和书店种子 4413，新四件物品种子 4414。无外部贴图依赖。已另开进程逐个检查，见 [Blender 读取记录](../proofs/blender.txt)。

## 建模来源

* `art/console.py`、`sprout.py`、`figures.py`、`objects.py`、`island.py` 承接指定的 02 与 03 作品。键帽、旋钮、显示器、芽、陶偶、岛屿、材质与基础几何均可继续编辑。新建的 [workbench.py](../art/workbench.py) 调用其中的几何和材质函数。
* [coast.py](../art/coast.py)、[cloud.py](../art/cloud.py) 与 [bookshop.py](../art/bookshop.py) 保留海岸、元球云和书店的建模、相机、灯光与导出设置。云单独渲染为 640 × 280，6.4 cm 正交宽度，12 samples。色彩与相机设置可在文件开头核对。
* [coast.html](../src/coast.html)、[coast.css](../public/coast.css) 和 [scene.js](../public/scene.js) 负责天空、星点、海鸟和屏幕。海岸内的电脑黑色玻璃是有意留白。像素表情由网页实时绘制，三角点投影与按键位置来自 [坐标文件](../src/screen.json)。修改取景后重导坐标，并检查人物、船、灯塔的 CSS 点击区域。
* 页面局部的小书、文件夹、代码键帽等来自 03，三季小岛沿用 02 的成品。标志和图标从此前版本继续发展。标志保留可编辑 SVG。DM Sans 与 Noto Sans SC 的许可文本在 [public/fonts/licenses](../public/fonts/licenses/)。
* 发行方与角色媒体保留原始文件和来源表，没有为原作虚构可编辑分层或作者。卡片和头像是按用途缩小的 WebP。详情和放大图使用本地原图。背景、排印、构图、预览顺序和关联内容在页面源文件中独立可改。

## 如何重建

从仓库的 `web/` 工作目录运行。浏览网页不需要 Blender、Python、ffmpeg 或 cwebp。默认 Blender 为 macOS 应用路径，可通过 BLENDER 环境变量更改。生成程序使用 Blender 自带 Python，WebP 编码需要本机 cwebp。重新生成会覆写相应 .blend 和输出图。手工调整过的版本请用另一个文件名保存。

```sh
./art/workbench.sh 480 6
./art/workbench.sh
./art/render.sh
```

第一行只做低采样预览，第二行重建四份物件工程和网页图，第三行重建海岸、云和书店。中间 PNG 位于 `output/render/`。海岸从代码重建时使用 macOS Arial Bold 绘制机身字标，其他平台可在 console.py 替换为本地字库。已经保存的字标转成了轮廓。

三座小岛需要单独重建时，在 macOS 运行下列命令。选项 0 渲染三个季节，主镜头正交宽度 7.59 cm，1800 × 1440，帧 1–3，每季一帧，30 fps，种子 4412，48 samples。

```sh
BLENDER="/Applications/Blender.app/Contents/MacOS/Blender"
"$BLENDER" -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P art/island.py -- 1800 48 0
for n in 1 2 3; do
  cwebp -quiet -q 92 -sharp_yuv "output/island/$n.png" -o "public/art/island-$n.webp"
done
```

用于 Nimi Home 的截图来自现站演示窗口，不是已登录的真实用户数据。原站可用时手工重取。

```sh
node tools/tour.mjs
for lang in zh en; do
  for n in 0 1 2 4; do
    cwebp -q 93 -sharp_yuv -quiet "output/playwright/$lang-$n.png" -o "public/tour/$lang-$n.webp"
  done
done
```

图像派生用 `npm run thumbs`，字体按 `npm run build`、`npm run fonts`、`npm run build` 更新。字体工具使用已缓存 fontTools 与 Brotli 的 uv 环境，@fontsource/noto-sans-sc 原字库由锁文件指定。新增语言和稀有字时还应检查字形覆盖与系统回退。

## 本轮加入的可编辑源

试玩来自早期交接的独立演示包。原始参考在仓库本机的 `.nimi/local/archive/web/references/nimi-web-demos/`，无需安装这份参考工程。[参考快照的来源记录](../engine/snapshot.json)描述交接当时的文件，校验值不能用来核验本轮改动。`engine/apps/web` 与 `engine/packages` 是项目内实际使用的副本，含各产品实现、原有样式、图像、语音和测试资料。运行与构建不读参考目录。源代码许可见 [MIT 文本](../engine/apps/web/LICENSE)，构建时复制到 `/demo/nimi-web-license.txt`。不要把代码许可视为所有上游素材的授权。

- [应用与 Home](../engine/preview/workspace.tsx)复用会话与窗口实现。[平台舞台](../engine/preview/lab.tsx)按能力 ID 选择交互。[窗口样式](../engine/preview/window.css)适配嵌入宽度、手机、人物近景、媒体和音频控件。[构建配置](../engine/vite.config.ts)分离公共世界数据并按需导入舞台和各款应用。入口只编译 `window.html`。
- [角色与世界来源](../engine/apps/web/public/demo/explore/SOURCES.json)和[平台素材来源](../engine/apps/web/public/platform/capabilities/SOURCES.json)保留交接时记录。平台清单中有未随参考包提供的媒体，清单本身不证明文件存在。涉及的音轨分离、音色转换、音乐生成和转谱在本版用[无声交互图](../engine/preview/signal-study.tsx)说明状态、选择与阈值，没有为缺失素材补录、生成或联网请求录音。奇物局开放照片谜案和物件谈判。Overtone 保留界面流程。
- 声线对照是同一份公开样音的两个片段。说话人页供听觉比较。列车对照用两份 960 × 540 静帧，图像超清用两张 960 × 720 对照图。纸船是五秒的预制无声 MP4。显示规格按实际预览素材标注。这些文件不代表一项模型或设备的实测性能。
- [白鹭练习](../src/fieldnotes.mjs)使用 Open Notebook 双语发行主图。原图不改，取景和色纸在 [CSS](../public/fieldnotes.css)，计数、时长和笔记副本在 [脚本](../public/fieldnotes.js)。[创作卡片](../public/cards.js)由本地 Canvas 绘制，文字和配色来自当前草稿。`npm run proofs` 通过真实页面生成可再打开的 `proofs/idea.md` 和 `proofs/idea.png`。
- 试玩字体与许可保存在 `engine/apps/web/src/fonts` 与 `engine/apps/web/public/fonts`。中文优先使用系统字形，原先依赖远端的装饰字映射到站点已有中文字体。网站的 `npm run fonts` 只重建主体子集。三维工程和原始设计资产沿用上轮，当前验收没有重新渲染七组模型。

制作完整静态产物用 `npm run bootstrap` 和 `npm run build`。试玩资源及 HTML 位于根路径，目录名由 Vite 和原始产品使用的 URL 决定，构建发现覆盖主站同名文件时会报错。若未来迁移到子路径或不同来源，需要同时处理媒体绝对路径、主题字体、跨窗口来源校验与导航。

## 官网交接版的维护入口

原始三维、产品画面和故事人物素材均来自既有授权范围，本轮主要改动在取景、文字、信息层级与状态。`public/finish.css` 负责获取与版本区、条件判断、工作副本、世界入口和小屏布局。`public/read-only.css` 服务于关闭脚本的阅读情境。`public/coast.css` 收紧英文版文字宽度并避开飞鸟。`tools/proof.mjs` 记录桌面、手机与多个有真实输入的状态。

`engine/preview/notes.ts` 提供两款文字样例共用的编辑恢复与白鹭试算材料。独立入口在 `engine/apps/web/src/landing/components/demo-open-notebook-preview.tsx`、`knowledge-previews/writing.tsx`。只在当前工程内维护这些演示改动。参考目录仍保留原交接实现，不执行回写。更换参考版本时对照 `engine/snapshot.json` 和现有局部改动，更新声线、许可和图像来源，重跑真实页面旅程。

交付包用 `python3 tools/package.py` 按名称选择源码、材料与证据。完整包同时带已编译的站点与试玩。归档不含依赖缓存、历史归档、原始检查日志或个人工作区。安装清单是核对过摘要的公开元数据，详见[集成交接](handoff.md)。

## 公开站迁移的来源与重建

- 原公开工程相对路径为 `apps/web/src/pages`。双窗口与双语资料的原始 SHA-256 留在 [sources.json](../engine/editorial/sources.json)。组件主体、文案和入口可分别编辑 [dual-window.tsx](../engine/editorial/dual-window.tsx)、[developers-copy.ts](../engine/editorial/developers-copy.ts)、[readers.tsx](../engine/editorial/readers.tsx)。桌面书封复用[海岸照片](../public/lab/media/coast.webp)，阅读器和代码示例共用[第 47 页的选段](../content/reader-passage.json)。修改选段后需重新构建引擎。[Vercel AI SDK](../content/vercel.txt) 和 [Nimi SDK](../content/snippet.txt) 两个示例可用 `npm run check:snippets` 检查类型。
- [岛上场景](../engine/editorial/everyday.tsx)使用已交接的 `landing-content.utopia.ts`、`demo-utopia-walkers.tsx` 和 `engine/apps/web/public/demo/utopia`。场地、天气叠层与角色动作仍然可以独立编辑。原来未交接的 11 份录音没有补入。双语展卷继续使用已有世界与人物资料。翻阅方式、裁图、说明和分享地址见 [atlas](../src/atlas.mjs) 和 [交互](../public/atlas.js)。
- 模型候选资料来自工程公开模型表，由 [receive.mjs](../tools/receive.mjs) 选择展示字段。旧引擎里的模型演示保持独立。手册复用官方标识、DM Sans 和书本、文件夹、代码键、插头四件立体物件，以 [Handbook.vue](../../docs/docs/.vitepress/theme/Handbook.vue) 编排。已交付的产品原图未被新插画覆盖。
- [两份延迟加载的章节](../engine/editions.config.ts)在主试玩构建之后编译。执行 `npm run build` 时二者都会重建。改过中文后执行 `npm run fonts` 再构建。动态章节文字纳入字形来源。样张可用 `npm run proofs` 更新。页面级样式在 `public/exhibits.css`、`access.css`、`atlas.css` 与 `public-site.css`。样例引擎中的直接定位和 Markdown 导出由本站版本维护，不能整体覆盖成参考工程。

## 《最后一架纸飞机》

- 由本站原创。[绘图程序](../art/plane.mjs)内有独立的纸飞机、教学楼、钟、跑道、篮球架、树木、海面和颜色。固定种子生成树叶与水纹，SVG 的纸面纹理与网点在烘焙时渲染。运行 `npm run art:plane` 会覆盖 [SVG 画稿](../art/paper-plane.svg) 和 [发布用图片](../public/art/paper-plane.jpg)，需安装项目的 Playwright Chromium。普通构建无需重画。
- [页面](../src/folio.mjs) 负责排版与导出所需的静态材料。[同一份脚本](../public/paper.js) 和 [印刷样式](../public/paper.css) 在网站及本地文件里工作。独立副本带有图像数据、字句、批注、示例状态与可执行的本地编辑功能，使用系统字体回退。仅作本站第一版格式，跨设备字体可能不同。
- 复测由 `npm run test:continue` 执行。示例文件与 [打印样张](../proofs/continue/print.pdf) 通过 `npm run proofs:continue` 重建。只使用脚本中的虚构文本。不要用访客工作或私人文件替换样张。
- OpenPencil 新增的 5 份发行方公开媒体按内容地址导入，每份都核对 SHA-256，来源在 `content/media.json`。旧示例画面继续留在示例地址，正式详情使用对应发行材料。导入与试用均不扩展第三方的作品使用授权。

## 复用与发行中的素材

本轮海岸、工具箱、插头和角色作品均沿用原始资产。应用图标、封面、横幅和截图依照已接收的公开清单逐项核对，来源 URL 与本地文件见 `content/media.json`。新增 18 个网页发行的素材用 `tools/listing-art.mjs` 复核，缩略图用 `npm run thumbs` 生成。许可与上游署名仍需逐个确认，公开下载和识别校验都不能授予商业使用权。

`src/reuse.mjs` 控制文字、布局结构与桌面声明来源，`public/reuse.css` 画纸面及连接线，`public/reuse.js` 处理组合。手册练习的中英文 Markdown 在 `docs/docs/public/practice/`（仓库根目录起），图示由 `guide/second-app.md` 和主题 CSS 绘制。两站的 `proofs/value/` 为干净浏览器样张。启动联动预览后在 Web 工程运行 `npm run proofs:value` 重拍。外部走查中的附件、原始复现画面和浏览器记录不进静态站。
