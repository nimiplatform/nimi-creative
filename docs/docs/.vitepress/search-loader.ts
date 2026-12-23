import { resolve } from 'node:path';
import { createMarkdownRenderer, createContentLoader } from 'vitepress';

// Index the rendered chapters, so generated anchors (including translated headings) stay exact.
// Pass only text and public locations to the browser. Never serve Markdown source or front matter.
export function chapters(zh: boolean) {
  const text = (s: string) =>
    s
      .replace(/<a class="header-anchor"[^>]*>.*?<\/a>/gs, '')
      .replace(/<!--.*?-->/gs, '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim();
  const folders = [
    'avatar',
    'build',
    'desktop',
    'guide',
    'nimicoding',
    'platform',
    'reference',
    'runtime',
    'sdk',
    'ship',
    'start',
  ];
  const prefix = zh ? 'zh/' : '';
  return createContentLoader(
    ['agent.md', 'philosophy.md', ...folders.map((k) => k + '/**/*.md')].map((file) => prefix + file),
    {
      includeSrc: true,
      async transform(pages) {
        const md = await createMarkdownRenderer(resolve('docs'));
        return pages
          .sort((a, b) => (a.url < b.url ? -1 : 1))
          .flatMap(({ url, src }) => {
            const relativePath = url.slice(1) + (url.endsWith('/') ? 'index' : '') + '.md';
            const html = md.render((src || '').replace(/^<<<.*$/gm, ''), {
              path: resolve('docs', relativePath),
              relativePath,
            });
            const raw = html.split(/<h2 id="source-basis"/)[0].replace(/<pre\b.*?<\/pre>/gs, '');
            const headings = [...raw.matchAll(/<h([1-4])\b[^>]*? id="([^"]+)"[^>]*>(.*?)<\/h\1>/gs)];
            const title = text(headings[0]?.[3] || '');
            return headings.map(([match, level, id, label], i) => ({
              path: url.slice(1 + prefix.length) + (level === '1' ? '' : '#' + id),
              page: title,
              title: text(label),
              text: text(raw.slice(headings[i].index! + match.length, headings[i + 1]?.index)),
            }));
          });
      },
    },
  );
}
