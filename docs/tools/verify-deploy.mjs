// Offline artifact contract check and live/preview HTTP smoke verifier for Nimi Docs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('docs/.vitepress/dist');
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const [idx, raw] of text.split(/\r?\n/).entries()) {
    const lineNo = idx + 1;
    if (!raw.trim() || raw.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      current = { pattern: raw.trim(), lineNo, actions: [] };
      rules.push(current);
      continue;
    }
    assert.ok(current, `_headers:${lineNo} indented header without path pattern`);
    const trimmed = raw.trim();
    if (trimmed.startsWith('!')) {
      assert.match(trimmed, /^! [A-Za-z0-9-]+$/, `_headers:${lineNo} detach syntax requires "! Header-Name"`);
      current.actions.push({ type: 'detach', name: trimmed.slice(2).toLowerCase() });
    } else {
      const colon = trimmed.indexOf(':');
      assert.ok(colon > 0, `_headers:${lineNo} invalid header line`);
      current.actions.push({
        type: 'set',
        name: trimmed.slice(0, colon).trim().toLowerCase(),
        rawName: trimmed.slice(0, colon).trim(),
        value: trimmed.slice(colon + 1).trim(),
      });
    }
  }
  assert.ok(rules.length > 0 && rules.length <= 100, `Unexpected _headers rule count: ${rules.length}`);
  return rules;
}

function compileRuleRegex(pattern) {
  let hostRegex = null;
  let pathPattern = pattern;
  if (/^https?:\/\//.test(pattern)) {
    const slash = pattern.indexOf('/', pattern.indexOf('://') + 3);
    const originPart = slash === -1 ? pattern : pattern.slice(0, slash);
    pathPattern = slash === -1 ? '/' : pattern.slice(slash);
    const hostEscaped = originPart
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/:([A-Za-z]\w*)/g, '[^./]+')
      .replace(/\*/g, '.*');
    hostRegex = new RegExp('^' + hostEscaped + '$');
  }
  const pathEscaped = pathPattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/:([A-Za-z]\w*)/g, '[^/]+')
    .replace(/\*/g, '.*');
  return { hostRegex, pathRegex: new RegExp('^' + pathEscaped + '$') };
}

function evaluateHeaders(rules, fullUrl) {
  const u = new URL(fullUrl);
  // Cloudflare evaluates _headers rules in UTF-8 byte (lexicographical) order of pattern.
  const ordered = rules
    .slice()
    .sort((a, b) => Buffer.compare(Buffer.from(a.pattern), Buffer.from(b.pattern)));
  const map = new Map();
  for (const rule of ordered) {
    const { hostRegex, pathRegex } = compileRuleRegex(rule.pattern);
    if (hostRegex && !hostRegex.test(u.origin)) continue;
    if (!pathRegex.test(u.pathname)) continue;
    for (const action of rule.actions) {
      if (action.type === 'detach') map.delete(action.name);
      else {
        const list = map.get(action.name) || [];
        list.push(action.value);
        map.set(action.name, list);
      }
    }
  }
  return map;
}

function verifyOfflineArtifact() {
  assert.ok(fs.existsSync(dist), 'Missing docs/.vitepress/dist — run pnpm build or pnpm test first');
  const required = [
    'index.html',
    'zh/index.html',
    '404.html',
    'llms.txt',
    'versions.json',
    'sections.json',
    'hashmap.json',
    'sitemap.xml',
    'robots.txt',
    '_headers',
    'agent.html',
    'zh/agent.html',
    'philosophy.html',
    'zh/philosophy.html',
    'start/develop-with-ai.html',
    'zh/start/develop-with-ai.html',
    'practice/bookstore-en.md',
    'practice/bookstore-zh.md',
  ];
  for (const rel of required) {
    const full = path.join(dist, rel);
    assert.ok(fs.existsSync(full) && fs.statSync(full).size > 0, 'Missing dist file: ' + rel);
  }

  const versions = JSON.parse(fs.readFileSync(path.join(dist, 'versions.json'), 'utf8'));
  assert.equal(versions.documents.length, 12, 'Expected 12 machine Markdown documents');
  for (const doc of versions.documents) {
    const rel = new URL(doc.url).pathname.slice(1);
    const buf = fs.readFileSync(path.join(dist, rel));
    assert.equal(sha256(buf), doc.sha256, 'SHA-256 mismatch for ' + rel);
    const htmlRel = rel.replace(/\.md$/, '.html');
    assert.ok(fs.existsSync(path.join(dist, htmlRel)), 'Missing HTML twin for ' + rel);
  }

  for (const [rel, visionUrl] of [
    ['philosophy.html', 'https://nimi.ai/en/vision/'],
    ['zh/philosophy.html', 'https://nimi.ai/zh/vision/'],
  ]) {
    const html = fs.readFileSync(path.join(dist, rel), 'utf8');
    for (const anchor of ['id="thesis"', 'id="p5"', 'id="p8"', 'id="self-test"', visionUrl]) {
      assert.ok(html.includes(anchor), `${rel} missing ${anchor}`);
    }
  }

  const chunks = fs.readdirSync(path.join(dist, 'assets/chunks'));
  for (const lang of ['en', 'zh']) {
    assert.equal(
      chunks.filter((n) => n.startsWith(lang + '.data.') && n.endsWith('.js')).length,
      1,
      'Missing search chunk for ' + lang,
    );
  }

  const rules = parseHeadersFile(fs.readFileSync(path.join(dist, '_headers'), 'utf8'));
  const cases = [
    {
      url: 'https://docs.nimi.ai/zh/',
      cache: 'public, max-age=0, must-revalidate',
      noindex: false,
    },
    {
      url: 'https://docs.nimi.ai/llms.txt',
      cache: 'public, max-age=0, must-revalidate',
      type: 'text/plain; charset=utf-8',
      noindex: false,
    },
    {
      url: 'https://docs.nimi.ai/zh/agent.md',
      cache: 'public, max-age=0, must-revalidate',
      type: 'text/markdown; charset=utf-8',
      noindex: false,
    },
    {
      url: 'https://docs.nimi.ai/versions.json',
      cache: 'public, max-age=0, must-revalidate',
      type: 'application/json; charset=utf-8',
      noindex: false,
    },
    {
      url: 'https://docs.nimi.ai/assets/app.hash1234.js',
      cache: 'public, max-age=31536000, immutable',
      noindex: false,
    },
    {
      url: 'https://docs.nimi.ai/brand/dm.woff2',
      cache: 'public, max-age=3600, must-revalidate',
      noindex: false,
    },
    {
      url: 'https://docs.nimi.ai/404.html',
      cache: 'no-store',
      noindex: true,
    },
    {
      url: 'https://nimi-docs.pages.dev/zh/',
      cache: 'public, max-age=0, must-revalidate',
      noindex: true,
    },
    {
      url: 'https://nimi-docs-preview.account.workers.dev/zh/',
      cache: 'public, max-age=0, must-revalidate',
      noindex: true,
    },
  ];
  for (const c of cases) {
    const h = evaluateHeaders(rules, c.url);
    assert.deepEqual(h.get('cache-control'), [c.cache], `Duplicate or wrong Cache-Control on ${c.url}`);
    assert.deepEqual(h.get('x-content-type-options'), ['nosniff'], c.url);
    assert.deepEqual(h.get('x-frame-options'), ['DENY'], c.url);
    assert.ok(h.get('content-security-policy')?.[0]?.includes("frame-ancestors 'none'"), c.url);
    if (c.type) assert.deepEqual(h.get('content-type'), [c.type], c.url);
    assert.equal(Boolean(h.get('x-robots-tag')?.includes('noindex')), c.noindex, `noindex mismatch on ${c.url}`);
  }
  console.log('Offline Docs deploy contract verified (_headers, 12 machine docs, search chunks, 404, Philosophy/Vision links)');
}

async function verifyLiveOrigin(origin, expectNoindex) {
  const base = origin.replace(/\/$/, '');
  const req = (pathname, redirect = 'error') =>
    fetch(base + pathname, { redirect, credentials: 'omit', cache: 'no-store' });

  // 1. Directory trailing-slash redirect (/zh -> /zh/)
  const slashRes = await req('/zh', 'manual');
  assert.ok([301, 308].includes(slashRes.status), `/zh expected 308/301, got ${slashRes.status}`);
  assert.ok(slashRes.headers.get('location')?.endsWith('/zh/'), `/zh redirect location: ${slashRes.headers.get('location')}`);

  // 2. Bilingual entries, clean URLs, deep links, and Philosophy -> Vision links
  const htmlChecks = [
    ['/', 'lang="en"', 'rel="canonical" href="https://docs.nimi.ai/"'],
    ['/zh/', 'lang="zh-CN"', 'rel="canonical" href="https://docs.nimi.ai/zh/"'],
    ['/agent', 'Nimi', 'rel="canonical" href="https://docs.nimi.ai/agent"'],
    ['/zh/agent', 'Nimi', 'rel="canonical" href="https://docs.nimi.ai/zh/agent"'],
    ['/start/develop-with-ai', 'id="audit"', 'id="create"'],
    ['/zh/start/develop-with-ai', 'id="audit"', 'id="create"'],
    ['/guide/second-app', 'bookstore-en.md', 'Open Notebook'],
    ['/zh/guide/second-app', 'bookstore-zh.md', 'Open Notebook'],
    ['/philosophy', 'id="p8"', 'https://nimi.ai/en/vision/'],
    ['/zh/philosophy', 'id="p8"', 'https://nimi.ai/zh/vision/'],
  ];
  for (const [route, ...needles] of htmlChecks) {
    const r = await req(route);
    assert.equal(r.status, 200, `${route} status ${r.status}`);
    assert.ok(r.headers.get('content-type')?.includes('text/html'), `${route} content-type`);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff', `${route} nosniff`);
    assert.ok(r.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"), `${route} CSP`);
    const robots = r.headers.get('x-robots-tag') || '';
    if (expectNoindex) assert.ok(robots.includes('noindex'), `${route} expected X-Robots-Tag: noindex on preview`);
    else assert.ok(!robots.includes('noindex'), `${route} unexpected noindex on production`);
    const body = await r.text();
    for (const needle of needles) assert.ok(body.includes(needle), `${route} missing ${needle}`);
  }

  // 3. Machine entrypoints: llms.txt, versions.json, sections.json, hashmap.json, 12 .md files + 2 practice .md files
  const llmsRes = await req('/llms.txt');
  assert.equal(llmsRes.status, 200);
  assert.ok(llmsRes.headers.get('content-type')?.includes('text/plain'), 'llms.txt MIME');
  const llmsText = await llmsRes.text();
  assert.ok(llmsText.includes('https://docs.nimi.ai/versions.json'), 'llms.txt versions.json link');

  for (const jsonRoute of ['/versions.json', '/sections.json', '/hashmap.json']) {
    const r = await req(jsonRoute);
    assert.equal(r.status, 200, jsonRoute);
    assert.ok(r.headers.get('content-type')?.includes('application/json'), `${jsonRoute} MIME`);
  }
  const versions = await (await req('/versions.json')).json();
  assert.equal(versions.documents.length, 12);
  for (const doc of versions.documents) {
    const route = new URL(doc.url).pathname;
    const r = await req(route);
    assert.equal(r.status, 200, route);
    assert.ok(r.headers.get('content-type')?.includes('text/markdown'), `${route} MIME: ${r.headers.get('content-type')}`);
    const text = await r.text();
    assert.equal(sha256(text), doc.sha256, `${route} SHA-256 mismatch`);
  }
  for (const practice of ['/practice/bookstore-en.md', '/practice/bookstore-zh.md']) {
    const r = await req(practice);
    assert.equal(r.status, 200, practice);
    assert.ok(r.headers.get('content-type')?.includes('text/markdown'), `${practice} MIME`);
  }

  // 4. Search chunks reachable if local dist exists
  if (fs.existsSync(path.join(dist, 'assets/chunks'))) {
    for (const chunk of fs
      .readdirSync(path.join(dist, 'assets/chunks'))
      .filter((n) => /^(en|zh)\.data\..+\.js$/.test(n))) {
      const r = await req('/assets/chunks/' + chunk);
      assert.equal(r.status, 200, chunk);
      assert.ok(r.headers.get('content-type')?.includes('javascript'), chunk);
    }
  }

  // 5. Missing route returns HTTP 404 with 404.html (never 200 SPA fallback)
  const miss = await req('/__nonexistent_docs_probe__');
  assert.equal(miss.status, 404, 'Missing route must return HTTP 404, not SPA 200');
  const missBody = await miss.text();
  assert.ok(missBody.includes('404'), 'Missing route must render 404.html');

  console.log(`Live Docs HTTP smoke verification passed against ${base} (expectNoindex=${expectNoindex})`);
}

const urlIdx = process.argv.indexOf('--url');
if (urlIdx !== -1) {
  const targetUrl = process.argv[urlIdx + 1];
  assert.ok(targetUrl, 'Provide URL after --url');
  const expectNoindex = process.argv.includes('--expect-noindex');
  await verifyLiveOrigin(targetUrl, expectNoindex);
} else {
  verifyOfflineArtifact();
}
