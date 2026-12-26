// Verify the actual lazy search chunks, public DOM anchors and representative reader intents.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { rank } from '../docs/.vitepress/theme/search.ts';
const root = 'docs/.vitepress/dist/';
const read = (file) => fs.readFileSync(root + file, 'utf8');
for (const lang of ['zh', 'en']) {
  const prefix = lang === 'zh' ? 'zh/' : '';
  const chunk = fs
    .readdirSync(root + 'assets/chunks')
    .filter((name) => name.startsWith(lang + '.data.') && name.endsWith('.js'));
  assert.equal(chunk.length, 1);
  const { data } = await import(pathToFileURL(root + 'assets/chunks/' + chunk[0]).href);
  const files = new Map();
  const seen = new Set();
  for (const row of data) {
    const [key, anchor] = row.path.split('#');
    assert.ok(row.title && !seen.has(row.path), row.path);
    seen.add(row.path);
    if (!files.has(key))
      files.set(key, read(prefix + key + (key.endsWith('/') ? 'index' : '') + '.html'));
    if (anchor) assert.ok(files.get(key).includes('id="' + anchor + '"'), row.path);
  }
  const expected = [...read('sitemap.xml').matchAll(/<loc>https:\/\/docs\.nimi\.ai\/([^<]*)/g)]
    .map((m) => m[1])
    .filter((key) => key.startsWith('zh/') === !!prefix && key !== prefix);
  assert.deepEqual([...files.keys()].map((k) => prefix + k).sort(), expected.sort());
  for (const [q, want] of lang === 'zh'
    ? [
        ['断网', 'guide/connection#offline'],
        ['模型', 'guide/models'],
        ['笔记', 'guide/second-app'],
        ['macOS', 'guide/install#device'],
        ['离线', 'guide/connection#offline'],
        ['接入成本', 'build/independence#cost'],
        ['离线能用吗', 'guide/connection#offline'],
        ['能不能离线用', 'guide/connection#offline'],
        ['请问，断网了还可以继续使用吗？', 'guide/connection#offline'],
        ['如何使用本地模型', 'guide/models'],
        ['我没有显卡', 'guide/models#hardware'],
        ['没有独显可以运行本地模型吗', 'guide/models#hardware'],
        ['请问如何在自己的电脑上配置本地模型？', 'guide/models#test'],
        ['怎么安装', 'guide/install#device'],
        ['Windows 上如何安装 Nimi Home？', 'guide/install#device'],
        ['安装包打不开', 'guide/install#verify'],
        ['我想安装应用', 'guide/first-app'],
        ['第一次登录失败', 'guide/connection#login'],
        ['怎么撤销授权', 'guide/continue#revoke'],
        ['怎么卸载', 'guide/upgrade'],
        ['SDK', 'sdk/'],
        ['token 刷新', 'runtime/account-and-session'],
      ]
    : [
        ['models', 'guide/models'],
        ['second app', 'guide/second-app'],
        ['offline', 'guide/connection#offline'],
        ['How can I use it offline?', 'guide/connection#offline'],
        ['How do I use local models?', 'guide/models'],
        ['I have no GPU', 'guide/models#hardware'],
        ['Where can I download models?', 'guide/models#test'],
        ['How do I install Nimi on a Mac?', 'guide/install#device'],
        ['How do I install an app?', 'guide/first-app'],
        ['How do I revoke access?', 'guide/continue#revoke'],
        ['How do I uninstall Nimi?', 'guide/upgrade'],
        ['token refresh', 'runtime/account-and-session'],
        ['AI coding', 'start/develop-with-ai'],
        ['first reply', 'guide/models#reply'],
      ])
    assert.equal(rank(data, q, 0)[0]?.path, want, lang + ' ' + q);
  for (const [q, target] of [
    ['vision.head_reconstruct', 'runtime/multimodal#head-reconstruction'],
    ['vision.face_track', 'runtime/multimodal#face-tracking'],
    [lang === 'zh' ? '三维头部重建' : '3D head reconstruction', 'runtime/multimodal#head-reconstruction'],
    [lang === 'zh' ? '面部动作追踪' : 'Facial motion tracking', 'runtime/multimodal#face-tracking'],
    [lang === 'zh' ? '三维头模' : 'head reconstruction', 'runtime/multimodal#head-reconstruction'],
    [lang === 'zh' ? '面部跟踪' : 'face tracking', 'runtime/multimodal#face-tracking'],
    ['P8', 'philosophy#p8'],
    [
      lang === 'zh' ? '公共协调权的中立行使' : 'Neutrality in coordinating shared infrastructure',
      'philosophy#p5',
    ],
    [
      lang === 'zh'
        ? '协调权的边界与无关事务的延续'
        : 'The limits of a coordinator’s authority and the continuity of unrelated work',
      'philosophy#p8',
    ],
    [lang === 'zh' ? '认知分化' : 'cognitive differentiation', 'philosophy#t1'],
  ])
    assert.equal(rank(data, q, 0)[0]?.path, target, q);
  const scoped = rank(data, lang === 'zh' ? '离线' : 'offline', 3);
  assert.ok(scoped.length && scoped.every((r) => r.section === 3));
  assert.equal(rank(data, 'xyz不存在的词', 0).length, 0);
  for (const q of ['?!', '怎么', 'how can I', 'xyz无关ab123'])
    assert.equal(rank(data, q, 0).length, 0, q);
  assert.ok(
    rank(data, lang === 'zh' ? '离线能用吗' : 'Can I work offline?', 3).some((r) =>
      r.path.includes('runtime/account-and-session'),
    ),
  );
  assert.ok(
    rank(data, lang === 'zh' ? '怎么开发应用' : 'How to build an app?', 2).every((r) => r.section === 2),
  );
  assert.equal(
    read('practice/bookstore-' + lang + '.md'),
    fs.readFileSync('docs/public/practice/bookstore-' + lang + '.md', 'utf8'),
  );
  console.log(lang, files.size, 'searchable pages,', seen.size, 'verified destinations');
}
