import type { DefaultTheme } from 'vitepress';

export const navEn: DefaultTheme.NavItem[] = [
  { text: 'Nimi Home', link: '/guide/install', activeMatch: '^/(guide|desktop|avatar)/' },
  {
    text: 'Build',
    items: [
      { text: 'Develop with AI', link: '/start/develop-with-ai' },
      { text: 'Get started', link: '/start/' },
      { text: 'Adapt an app', link: '/build/' },
      { text: 'Publish', link: '/ship/' },
      { text: 'Agent Bootstrap', link: '/agent' },
    ],
  },
  {
    text: 'Reference',
    items: [
      { text: 'SDK', link: '/sdk/' },
      { text: 'Runtime', link: '/runtime/' },
      { text: 'Architecture', link: '/platform/' },
      { text: 'CLI & reference', link: '/reference/' },
      { text: 'Nimi Coding · Core contributors', link: '/nimicoding/' },
    ],
  },
  { text: 'Website', link: 'https://nimi.ai/en/' },
];
