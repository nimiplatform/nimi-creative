import { t } from './data.mjs'
// Each result must answer a question independently. Check all fragment targets at build time.
export function interactiveSections() {
  const topics = [
    [
      'home#reuse',
      t('第二款应用还能用同一个模型吗？', 'Can my next app use the same model?'),
      t('任选两款桌面应用，核对必需能力。', 'Check the requirements for two desktop apps.'),
      '复用模型 已有模型 为什么安装 第二个应用 账号默认配置 reuse defaults second app',
    ],
    [
      'trust#continuity',
      t('明天，能接着做吗？', 'Can I still work tomorrow?'),
      t('换工具、断网或账号失效时先做什么。', 'What to do when access changes.'),
      '继续工作 服务中断 恢复 退出 数据主权 continuity recover keep work',
    ],
    [
      '#in-browser',
      t('浏览器直接打开网页应用', 'Open browser-ready web apps'),
      t('筛选可免登录体验的应用。', 'Find apps you can try without signing in.'),
      '访客 网页应用 网页直开 guest preview 无需安装',
    ],

    [
      'platform#switch',
      t('换个模型，书还在吗？', 'What survives a model change?'),
      t(
        '更换本机默认模型，保留应用的单独选择。',
        'Change a computer default while keeping an app override.',
      ),
      '换模型 模型切换 本地优先 switch models local first',
    ],
    [
      'download#upgrade',
      t('更新、修复与卸载', 'Updates, repair and uninstall'),
      t('完整安装、同源修复、数据保护与安全卸载。', 'Full-installer updates, repair, data protection and safe uninstall.'),
      '更新升级 修复 卸载 数据保护 upgrade update repair uninstall',
    ],

    [
      'home#desktop',
      t('浏览 Nimi Home 界面演示', 'Explore the Nimi Home UI tour'),
      t('无需安装，在浏览器中翻看 Nimi Home 桌面界面、模型配置、应用与伙伴设定。', 'Explore the Nimi Home desktop interface, models, apps and companions in your browser.'),
      'Home 界面演示 界面导览 试玩 演示 桌面模拟 home demo playground tour preview',
    ],
    [
      'home#everyday',
      t('岛上的一天', 'A day on the island'),
      t(
        '在画卷里改变天气，决定伙伴何时可以问候你。',
        'Change the weather and set quiet hours for a companion.',
      ),
      '极光 问候 独处 免打扰 作息 主动联系 aurora NimiUtopia quiet hours greetings',
    ],
    [
      'home#companion',
      t('伙伴与记忆', 'Companions and memory'),
      t(
        '看一条记忆怎样得到更正，原来的对话会发生什么。',
        'Edit an example memory and see what happens to the original conversation.',
      ),
      '添加伙伴 忘掉 删除记忆 纠正记忆 edit memory forget',
    ],
    [
      'platform#permission',
      t('撤回授权', 'Revoke access'),
      t(
        '在示例中收回翻译器或术语工具的权限，查看已交付的结果。',
        'Revoke access for one of two tools and check the result already delivered.',
      ),
      '撤销权限 取消授权 取消权限 云端费用 revoke permission consent access',
    ],
    [
      'platform#lab',
      t('AI 能力实验室', 'AI capability lab'),
      t(
        '用样例材料观察输入和输出，查阅模型和服务商。',
        'Inspect sample inputs, outputs, models and providers.',
      ),
      '能力 能力演示 能力实验室 多模态 视觉 视频 语音 音乐 文本 AI Capabilities model demos lab multimodal',
    ],
    [
      'developers#readers',
      t('在网页上读书，用自己的 AI', 'Read on the web. Bring your own AI.'),
      t(
        '用读者自己的本地或云端模型总结选段，也可以单独体验访客批注和保存到主电脑。',
        'Summarize a passage with your own local or cloud model, or take a guest note and save it to your PC.',
      ),
      '双窗口 网页版 桌面版 阅读器 访客模式 个人后端 guest mode guest-preview web desktop reader personal backend',
    ],
    [
      'developers#relay',
      t('如果应用之间也能协作呢？', 'What if apps could work together too?'),
      t(
        '分步了解工具间交接所需的材料、支持和许可。',
        'Inspect the inputs, support and permissions each step would need.',
      ),
      '工具互调 应用间协作 工程切片 app collaboration handoff',
    ],
    [
      'developers#code',
      t('Nimi SDK 和 Vercel AI SDK', 'Nimi SDK and Vercel AI SDK'),
      t('用读者选择的模型总结原文，比较两种 TypeScript 写法。', 'Compare two ways to summarize a passage in TypeScript with the reader’s chosen model.'),
      '接入代码 代码片段 TypeScript code sample',
    ],
  ]
  return topics.map(([path, title, desc, tags]) => ({
    path,
    title,
    desc,
    tags,
    group: 'site',
    kind: t('交互示例', 'Interactive example'),
  }))
}
