# 一个旧地址，带着原来的目的抵达

这是 12 月 17 日迁移决策的存档。当前目录、应用状态与上线前核对请读[本轮交接](release.md)。

Nimi 公开站交付说明 · 2026 年 12 月 17 日 · [迁移前的审计](public-site-audit/README.md) · [证据](../proofs/checks.json) · [验收](acceptance.md)

公开网站从 Web 04 演进为 Nimi Web。后续开发、构建和交接以仓库的 `web/` 为根目录。原业务工程保留，未切换域名。账号、登录、登录后 Nimi Home Web 控制台、真实主机、API、发行与认证不在这里实现。所有例子都可在 4414 单独打开。原站只在明确执行重新采集和政策比对时需要。

## 一次访问的完整去向

从[旧目录](http://localhost:4414/apps?lang=zh&carrier=hosted-web&os=macos&sort=updated)开始。22 款同时有网页入口和 Mac 发行，按更新时间查看。找 Open Notebook，查看署名、两个版别和存储声明，展开「权限与数据」打开 Home。演示直接进入这款应用的 Nimi Access，退出回到原文。切换英文再返回目录也能找到原卡片。分享产品时省略筛选来路和 Home 的返回意图。

从[接入检查](http://localhost:4414/apps/open-notebook?lang=zh&from=open-notebook)进入同一对象，会多一个回到 Home 查看接入状态的入口。只有唯一且与当前已发行 Web 产品匹配的 slug 才显示。目标按已配置来源、固定路径和已知 slug 生成。参数不提供权限。账号服务仍需自行确认身份、设备及访问范围。

从[白鹭观测](http://localhost:4414/zh/collections/fieldnotes/?west=30#field)继续，可以把试算结果带到笔记里，检查引用，写下自己的判断并导出。朋友拿到公开链接，看到的是同一组假设。私人文字留在当前标签页的副本或使用者下载的文件里。

## 公开站如何吸收原作

| 旧入口或资产 | 今天的去处 | 保留和改变的理由 |
| --- | --- | --- |
| 首页与 Home 三步引导 | [海岸](http://localhost:4414/zh/)和[Home](http://localhost:4414/zh/home/#desktop) | 保留日夜、控制键和访客亲自走一遍的机会。旧 `#hero-demo` 直接打开演示。模型、记忆、权限可从相应问题直达 |
| Home 公开世界与伙伴日常 | [世界展卷](http://localhost:4414/zh/worlds/?world=whalebone-post#worlds)和[岛上生活](http://localhost:4414/zh/home/?habitat=polar-station&sky=changed#everyday) | 拖动、按键、邻景、试听、人物档案与画册共用对象。沿用原场景、行走动作和居民安排。公开地址只带地点和天气 |
| 发行目录、应用详情、试玩间 | [应用](http://localhost:4414/zh/apps/)和[试玩](http://localhost:4414/zh/play/) | 保留独立产品画面、原作者与适配关系。32 项发行和 23 项额外示例有不同获取条件。正式版本不从演示界面的设备徽标推断 |
| AI 能力、模型及授权 | [能力目录](http://localhost:4414/zh/capabilities/#text.embed)、[实验室](http://localhost:4414/zh/platform/#lab)、[授权](http://localhost:4414/zh/platform/#permission) | 公开资料只能列候选模型、服务与已声明需要的应用。配置示例以同一能力打开。两项授权分别撤销，保留已交付结果。四个音频相关样例仍是无声图解 |
| 开发者 | [网页与桌面联动](http://localhost:4414/zh/developers/#readers)、[论文交接](http://localhost:4414/en/developers/#relay)、[代码](http://localhost:4414/en/developers/?snippet=vercel#code) | 保留原锚点。读者可以直接用自己的 AI 总结选段，也能单独保存访客批注，两项操作共用一次模拟登录授权。论文四步逐一给出材料和依据，保留五条任务路线。接入细节交给 [Web 指南](https://docs.nimi.ai/zh/start/connect-web-app) 与 [应用创建指南](https://docs.nimi.ai/zh/start/create-an-app) |
| 系统判断、政策和帮助 | [VoiceStudio](http://localhost:4414/zh/download/?app=voicestudio)、[连接帮助](http://localhost:4414/zh/help/#web-failure)及独立政策页 | 先判断目标应用与电脑，再判断 Nimi。手机可以复制入口。公开说明与校验信息仍可读。条款、隐私、签名政策保留原文 |
| 人数、费用推演、滚动舞台与旋转应用墙 | 研究资料与指定原作 | 缺少可核实的吞吐和结算条件，保留为研究。没有用第二套完整叙事或重复应用墙挤占首页 |

审计列出的 38 条应用与能力联想不能批量转成使用记录。只有发行资料明确列出的契约才进入声明清单。某张预览图由谁制作、应用是否能直接互调，都需要独立证据。图像、样音和商标的正式使用授权继续由内容责任人确认。

## 主机接入

把 [public-routing.mjs](../tools/public-routing.mjs) 作为无框架依赖的函数，与本批 `dist/routes.json` 一起审查。示意调用如下。

```js
const known = new Set(routes)
const result = publicRoute(requestURL, path => known.has(path), preferredLanguage)
```

| 结果 | 正式系统处理 |
| --- | --- |
| `service` | `/account`、`/login`、`/register`、`/api`、`/.well-known` 及子路径交给原服务，保留方法、参数和响应语义。预览不代理，返回 404。部署前逐项补核其他身份回调和私有路径 |
| `page` | 以返回路径对应的 `index.html` 提供相同语言的正文。检查 `pageHeaders`、版本、缓存及实际响应叠加情况 |
| `redirect` | 返回给定状态和站内位置。显式 lang、locale、已有语言路径、托管侧传入偏好依次处理。预览无偏好时用中文。偏好参与的响应避免跨用户共享缓存 |
| `asset` | 按允许的公开静态资源读取，缺失时返回 404 和恢复页。不能用首页无条件兜底。音视频保留 Range 支持 |
| `gone` | 保留 Blueyard 的 410。若日后另有正式撤回，需按决定补入规则和缓存清理 |

原 `.html` 与历史入口保留语言和可识别的条件。片段由[到达处理](../public/arrivals.js)在页面内映射。静态站一次展示当前筛选全集，旧分页参数 after、limit 会收到提示。旧 sitemap 中的 zhiyu、vane、polyagent、videolingo 暂时转到同名示例。正式撤销应覆盖这条规则，后续同 ID 重新发行时优先正式页面。旧路由矩阵只覆盖已知样本，未读取公网访问日志。

普通页拒绝被嵌入，仅 `/window.html` 接受同源父页。响应头需从最终托管节点核对。全站叠加 DENY 会留下能打开却没有内容的外框。对照 [MDN 的 frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) 及 [X-Frame-Options](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Frame-Options)。窗口与页面同源是当前可信代码的前提。不要把演示当作任意代码的沙箱。若改为独立域名，重做编辑副本、下载、消息源验证与测试。

## 发版前的四次交接

1. **内容与发行。** `npm run capture:catalog` 只创建候选。对照修订、字段、许可、图像、模型、页面动作和命名，更新带日期的审定输入。网站构建在独立目录完成后才替换本地 dist。已知下架不能依赖构建失败时留下的旧版，由真实服务先停止交付，再更新网站并清缓存。
2. **原应用与素材责任人。** 确认作者、可公开媒体、访客范围、深链接和实际条件。核实原应用是否仍接受官网的入口。对撤回表述和旧素材直链分开处理。
3. **工程与安全。** 正式域名下配置 `SITE_ORIGIN`、`ACCOUNT_ORIGIN`。核实旧地址、脚本隔离、老页面延迟加载的块、实名入口、签名、到期与发布指针。为生产部署保留上个审定版本及撤回清单。预览服务不负责部署。
4. **体验验收。** 用隔离测试身份和真实主机走通拒绝、同账号、断连、重试及退出。请未接触项目的人说明切换一侧的读者、撤回翻译、允许伙伴问候分别改变了什么。无需为了观察理解程度接入记录私人行为的系统。

详细操作见[内容维护](content.md)、[正式接手说明](handoff.md)和[内部研究](research.md)。原工程保留的登录与控制台不随本地归档交付。
