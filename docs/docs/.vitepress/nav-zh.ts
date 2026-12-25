import type { DefaultTheme } from 'vitepress';

export const navZh: DefaultTheme.NavItem[] = [
  { text: 'Nimi Home', link: '/zh/guide/install', activeMatch: '^/zh/(guide|desktop|avatar)/' },
  {
    text: '开发应用',
    items: [
      { text: '用 AI 开发', link: '/zh/start/develop-with-ai' },
      { text: '开始', link: '/zh/start/' },
      { text: '接入已有应用', link: '/zh/build/' },
      { text: '发布', link: '/zh/ship/' },
      { text: 'Agent Bootstrap', link: '/zh/agent' },
    ],
  },
  {
    text: '技术参考',
    items: [
      { text: 'SDK', link: '/zh/sdk/' },
      { text: 'Runtime', link: '/zh/runtime/' },
      { text: '架构', link: '/zh/platform/' },
      { text: '命令与参考', link: '/zh/reference/' },
      { text: 'Nimi Coding · 核心贡献者', link: '/zh/nimicoding/' },
    ],
  },
  { text: '官网', link: 'https://nimi.ai/zh/' },
];
