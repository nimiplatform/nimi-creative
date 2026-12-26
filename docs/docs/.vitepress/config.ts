import '../../tools/check-philosophy.mjs';
import { defineConfig } from 'vitepress';
import { navEn } from './nav-en';
import { navZh } from './nav-zh';
import { sidebarEn } from './sidebar-en';
import { sidebarZh } from './sidebar-zh';

export default defineConfig({
  title: 'Nimi Docs',
  description:
    'Build and publish independent apps on Nimi—user-controlled local, external, and cloud AI capabilities, companions, and permissioned app integrations.',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' }],
    ['link', { rel: 'icon', href: '/favicon.ico', sizes: 'any' }],
  ],

  cleanUrls: true,
  // Search document IDs follow the order in which files finish indexing.
  // One queue keeps ID order and all downstream asset hashes reproducible.
  buildConcurrency: 1,
  transformPageData(page) {
    if (/^(?:zh\/)?philosophy\.md$/.test(page.relativePath)) {
      page.frontmatter.outline = [2, 3];
      page.frontmatter.pageClass = 'philosophy-reader';
    }
  },
  transformHead({ pageData }) {
    const key = pageData.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
    if (key === '404') return [['meta', { name: 'robots', content: 'noindex' }]];
    const base = 'https://docs.nimi.ai/';
    const path = key.replace(/^zh\//, '');
    return [
      ['link', { rel: 'canonical', href: base + key }],
      ...[
        ['zh-CN', 'zh/'],
        ['en', ''],
        ['x-default', ''],
      ].map(([hreflang, prefix]) => [
        'link',
        { rel: 'alternate', hreflang, href: base + prefix + path },
      ]),
      ['meta', { property: 'og:title', content: pageData.title + ' · Nimi Docs' }],
      ['meta', { property: 'og:type', content: 'article' }],
      ['meta', { property: 'og:url', content: base + key }],
      ['meta', { property: 'og:image', content: base + 'brand/book.webp' }],
      ['meta', { name: 'twitter:card', content: 'summary' }],
    ] as any;
  },
  lastUpdated: false,
  appearance: true,
  metaChunk: true,
  // Wrap #app externally so Cloudflare Scrape Shield Email Obfuscation does not rewrite
  // npm package version specifiers (e.g. app-tools@0.18.3) in raw HTML, while keeping
  // #app's internal DOM identical for Vue 3 SSR client hydration.
  transformHtml(code) {
    return code
      .replace('<div id="app">', '<!--email_off--><div id="app">')
      .replace('</body>', '<!--/email_off--></body>');
  },

  markdown: {
    config(md) {
      // Render the narrow layout before the browser jumps to a section below a long matrix.
      const openTable = md.renderer.rules.table_open!;
      md.renderer.rules.table_open = (tokens, index, options, env, renderer) =>
        tokens[index].attrGet('class')?.includes('capability-table')
          ? renderer.renderToken(tokens, index, options)
          : openTable(tokens, index, options, env, renderer);
      md.core.ruler.after('inline', 'capability-tables', (state) => {
        if (!/^(?:zh\/)?(?:reference\/capabilities|runtime\/multimodal)\.md$/.test(state.env.relativePath)) return;
        let labels: string[] = [];
        let column = 0;
        state.tokens.forEach((token, i) => {
          if (token.type === 'table_open') {
            token.attrJoin('class', 'capability-table stack-small');
            labels = [];
          } else if (token.type === 'th_open') {
            labels.push(state.tokens[i + 1].content.replaceAll('`', ''));
          } else if (token.type === 'tr_open') {
            column = 0;
          } else if (token.type === 'td_open') {
            token.attrSet('data-heading', labels[column++]);
          }
        });
      });
      // Only published reading links change. Keep the source Markdown exactly as received.
      md.core.ruler.after('inline', 'local-vision', (state) => {
        const rel = state.env?.relativePath || '';
        if (!/^(?:zh\/)?(?:philosophy|platform\/index)\.md$/.test(rel)) return;
        for (const token of state.tokens) {
          for (const link of token.children || []) {
            if (link.type !== 'link_open') continue;
            const href = link.attrGet('href') || '';
            const clean = href.replace(/^\.\//, '');
            if (clean === 'VISION.zh-CN.md' || href === 'https://github.com/nimiplatform/nimi/blob/main/VISION.zh-CN.md')
              link.attrSet('href', 'https://nimi.ai/zh/vision/');
            else if (clean === 'VISION.md' || href === 'https://github.com/nimiplatform/nimi/blob/main/VISION.md')
              link.attrSet('href', 'https://nimi.ai/en/vision/');
            else if (clean === 'PHILOSOPHY.zh-CN.md')
              link.attrSet('href', '/zh/philosophy');
            else if (clean === 'PHILOSOPHY.md')
              link.attrSet('href', '/philosophy');
            else if (clean === 'README.zh-CN.md' || clean === 'README.md')
              link.attrSet('href', 'https://github.com/nimiplatform/nimi/blob/main/' + clean);
            else if (href.startsWith('https://docs.nimi.ai/'))
              link.attrSet('href', href.slice('https://docs.nimi.ai'.length));
          }
        }
      });
      // Keep the source checker’s marker and the public #source-basis URL stable.
      md.core.ruler.before('inline', 'local-basis', (state) => {
        if (!state.env?.relativePath?.startsWith('zh/') || state.env.relativePath === 'zh/philosophy.md')
          return;
        state.tokens.forEach((token, i) => {
          if (
            token.type === 'inline' &&
            token.content === 'Source Basis' &&
            state.tokens[i - 1]?.type === 'heading_open'
          )
            token.content = '资料依据 {#source-basis}';
        });
      });
    },
    lineNumbers: false,
    theme: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
  },

  // Exclude contributor-facing files from the published site.
  // These files document authoring rules for contributors and are not
  // part of the reader-facing docs.
  srcExclude: ['**/AGENTS.md', 'superpowers/**', 'public/practice/*.md'],

  locales: {
    root: {
      label: 'English',
      lang: 'en',
      themeConfig: {
        nav: navEn,
        sidebar: sidebarEn,
      },
    },
    zh: {
      label: '中文',
      lang: 'zh-CN',
      title: 'Nimi Docs',
      description:
        '基于 Nimi 开发和发布独立应用，接入用户自主掌控的本地、外部与云端 AI 能力、本机伙伴及授权应用协作。',
      themeConfig: {
        nav: navZh,
        sidebar: sidebarZh,
        outline: {
          label: '本页目录',
        },
        docFooter: {
          prev: '上一页',
          next: '下一页',
        },
        lastUpdated: {
          text: '最后更新',
        },
        returnToTopLabel: '返回顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '深色模式',
        langMenuLabel: '语言',
        footer: {
          message: 'Nimi · 用户自主掌控的跨终端开源 AI 基座',
          copyright: 'Copyright 2026-present Nimi Network Limited',
        },
      },
    },
  },

  themeConfig: {
    logo: '/brand/nimi.svg',

    socialLinks: [
      { icon: 'github', link: 'https://github.com/nimiplatform/nimi' },
      { icon: 'discord', link: 'https://discord.gg/BQwHJvPn' },
    ],

    footer: {
      message: 'Nimi · Open-source, user-controlled cross-terminal AI foundation',
      copyright: 'Copyright 2026-present Nimi Network Limited',
    },
  },
});
