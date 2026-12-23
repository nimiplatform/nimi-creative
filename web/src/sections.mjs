import { t, apps } from './data.mjs'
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
      'download#fit',
      t('值得为了手头的工作换过来吗？', 'Is it worth moving my work?'),
      t('保留原件，用一个小项目试试。', 'Keep the original and test a small project.'),
      '是否值得安装 迁移成本 开始使用 switch migration cost',
    ],
    [
      'trust#continuity',
      t('明天，能接着做吗？', 'Can I still work tomorrow?'),
      t('换工具、断网或账号失效时先做什么。', 'What to do when access changes.'),
      '继续工作 服务中断 恢复 退出 数据主权 continuity recover keep work',
    ],
    ...(apps.some((a) => a.guest && ['note-gen', 'storybook', 'open-pencil'].includes(a.id))
      ? [
          [
            '#in-browser',
            t('免登录用网页应用', 'Use a web app as a guest'),
            t(
              '写笔记、读一篇内置故事，或带走一份可编辑的设计。',
              'Write, read a story or keep an editable design.',
            ),
            '访客 网页应用 guest preview 无需安装',
          ],
        ]
      : []),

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
      t('从 0.3.0 升级', 'Upgrading from 0.3.0'),
      t('备份、导出、完整安装和恢复。', 'Back up, export, reinstall and recover.'),
      '更新升级 旧版 数据迁移 upgrade update',
    ],

    [
      'home#desktop',
      t('早期 Home 交互样例', 'Early Home prototype'),
      t('从对话、应用、模型或授权入口打开桌面示例。', 'Open a sample desktop at a specific task.'),
      'Home 演示 桌面模拟 home demo',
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
      '能力演示 多模态 AI Capabilities model demos',
    ],
    [
      'developers#readers',
      t('两位读者的书房', 'Two readers, separate libraries'),
      t(
        '用同一个阅读器示例比较访客书单和个人书库。',
        'Compare a public shelf and a personal library in a sample app.',
      ),
      '双窗口 访客模式 独立后端 guest mode guest-preview two readers personal backend',
    ],
    [
      'developers#relay',
      t('一篇论文，四次交接', 'One paper, four steps'),
      t(
        '分步了解工具间交接所需的材料、支持和许可。',
        'Inspect the inputs, support and permissions each step would need.',
      ),
      '工具互调 应用间协作 工程切片 app collaboration handoff',
    ],
    [
      'developers#code',
      t('Nimi SDK 和 Vercel AI SDK', 'Nimi SDK and Vercel AI SDK'),
      t('比较文字请求的两种 TypeScript 写法。', 'Compare two TypeScript examples of a text request.'),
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
