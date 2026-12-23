// Offline artifact contract check and live/preview HTTP smoke verifier for Nimi Docs (Cloudflare Pages `nimi-doc`).
// Always validates an explicit `--dist` directory (fails if search chunks are missing), consumes/cancels
// all HTTP response bodies so Node exits cleanly, and verifies headers, caching, MIME, search, 404, noindex & indexability.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { computeDocsDistTreeSha256, sha256 } from '../../tools/release-lib.mjs';

export const W1_DOCS_DIST_TREE_SHA256 = '5ed909599eccd0af953d2997a7e6ab6be7c89f124fc0171fb1c346f6ce108d00';

export function parseHeadersFile(text) {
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

export function evaluateHeaders(rules, fullUrl) {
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

export function inspectVerifiedDist(distDir) {
  const resolved = path.resolve(distDir);
  assert.ok(
    fs.existsSync(resolved) && fs.statSync(resolved).isDirectory(),
    `Missing verified Docs dist directory: ${resolved}`,
  );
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
    const full = path.join(resolved, rel);
    assert.ok(fs.existsSync(full) && fs.statSync(full).size > 0, `Missing dist file: ${rel}`);
  }

  const chunksDir = path.join(resolved, 'assets/chunks');
  assert.ok(
    fs.existsSync(chunksDir) && fs.statSync(chunksDir).isDirectory(),
    `Missing search chunks directory: ${chunksDir}`,
  );
  const chunkFiles = fs.readdirSync(chunksDir);
  const searchChunks = {};
  for (const lang of ['en', 'zh']) {
    const matches = chunkFiles.filter((n) => n.startsWith(lang + '.data.') && n.endsWith('.js'));
    assert.equal(matches.length, 1, `Expected exactly 1 ${lang} search chunk in ${chunksDir}, found ${matches.length}`);
    const rel = `assets/chunks/${matches[0]}`;
    const buf = fs.readFileSync(path.join(resolved, rel));
    assert.ok(buf.length > 100, `Empty search chunk: ${rel}`);
    searchChunks[lang] = { rel, sha256: sha256(buf), bytes: buf.length };
  }

  const assetFiles = fs
    .readdirSync(path.join(resolved, 'assets'))
    .filter((n) => n.endsWith('.css'))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  assert.ok(assetFiles.length > 0, 'Expected at least 1 hashed CSS asset in dist/assets');
  const cssAssets = assetFiles.map((fileName) => {
    const rel = `assets/${fileName}`;
    const buf = fs.readFileSync(path.join(resolved, rel));
    return { rel, sha256: sha256(buf), bytes: buf.length };
  });
  const sampleCssRel = cssAssets[0].rel;
  const sampleCssSha256 = cssAssets[0].sha256;

  const exactFileDigests = {};
  for (const rel of [
    'llms.txt',
    'versions.json',
    'sections.json',
    'hashmap.json',
    'sitemap.xml',
    'robots.txt',
    'practice/bookstore-en.md',
    'practice/bookstore-zh.md',
  ]) {
    exactFileDigests[rel] = sha256(fs.readFileSync(path.join(resolved, rel)));
  }
  const distTreeSha256 = computeDocsDistTreeSha256(resolved);

  return {
    resolved,
    distTreeSha256,
    searchChunks,
    cssAssets,
    sampleCssRel,
    sampleCssSha256,
    exactFileDigests,
  };
}

export function verifyOfflineArtifact(
  distDir = path.resolve('docs/.vitepress/dist'),
  { allowHistoricalV100 = false } = {},
) {
  const { resolved, distTreeSha256 } = inspectVerifiedDist(distDir);

  const versions = JSON.parse(fs.readFileSync(path.join(resolved, 'versions.json'), 'utf8'));
  assert.equal(versions.documents.length, 12, 'Expected 12 machine Markdown documents');
  for (const doc of versions.documents) {
    const rel = new URL(doc.url).pathname.slice(1);
    const buf = fs.readFileSync(path.join(resolved, rel));
    assert.equal(sha256(buf), doc.sha256, 'SHA-256 mismatch for ' + rel);
    const htmlRel = rel.replace(/\.md$/, '.html');
    assert.ok(fs.existsSync(path.join(resolved, htmlRel)), 'Missing HTML twin for ' + rel);
  }

  // Verify email_off Scrape Shield protection wraps #app on agent pages containing npm @version strings
  // (historical W1 docs/v1.0.0 predated email_off and is exempted only when explicitly verifying historical baseline)
  if (!(allowHistoricalV100 && distTreeSha256 === W1_DOCS_DIST_TREE_SHA256)) {
    for (const agentHtmlRel of ['agent.html', 'zh/agent.html']) {
      const html = fs.readFileSync(path.join(resolved, agentHtmlRel), 'utf8');
      assert.ok(
        html.includes('<!--email_off--><div id="app">') && html.includes('<!--/email_off-->'),
        `${agentHtmlRel} missing <!--email_off--> protection against Cloudflare npm @version obfuscation`,
      );
    }
  }

  for (const [rel, visionUrl] of [
    ['philosophy.html', 'https://nimi.ai/en/vision/'],
    ['zh/philosophy.html', 'https://nimi.ai/zh/vision/'],
  ]) {
    const html = fs.readFileSync(path.join(resolved, rel), 'utf8');
    for (const anchor of ['id="thesis"', 'id="p5"', 'id="p8"', 'id="self-test"', visionUrl]) {
      assert.ok(html.includes(anchor), `${rel} missing ${anchor}`);
    }
  }

  const robotsTxt = fs.readFileSync(path.join(resolved, 'robots.txt'), 'utf8');
  assert.ok(robotsTxt.includes('Allow: /') && robotsTxt.includes('https://docs.nimi.ai/sitemap.xml'), 'Invalid robots.txt');

  const rules = parseHeadersFile(fs.readFileSync(path.join(resolved, '_headers'), 'utf8'));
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
      url: 'https://nimi-doc.pages.dev/zh/',
      cache: 'public, max-age=0, must-revalidate',
      noindex: true,
    },
    {
      url: 'https://72c06c90.nimi-doc.pages.dev/zh/',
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
  console.log('Offline Docs deploy contract verified (_headers, 12 machine docs, search chunks, 404, email_off, Philosophy/Vision links)');
}

export async function verifyLiveOrigin(origin, { distDir = path.resolve('docs/.vitepress/dist'), expectNoindex = false } = {}) {
  const { distTreeSha256, searchChunks, cssAssets, exactFileDigests } = inspectVerifiedDist(distDir);
  const base = origin.replace(/\/$/, '');
  const isLocalServe = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/u.test(base);

  async function fetchOnceWithRetry(url, redirect) {
    let lastErr;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await fetch(url, {
          redirect,
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(30_000),
        });
      } catch (err) {
        lastErr = err;
        if (err?.name === 'AssertionError') throw err;
        await delay(500 * (attempt + 1));
      }
    }
    throw lastErr;
  }

  async function req(pathname, { redirect = 'error', retry404 = true } = {}) {
    const url = base + pathname;
    let res = await fetchOnceWithRetry(url, redirect);
    if (retry404 && !isLocalServe && res.status === 404) {
      for (const waitMs of [1000, 2000, 4000, 8000]) {
        await res.body?.cancel();
        await delay(waitMs);
        res = await fetchOnceWithRetry(url, redirect);
        if (res.status !== 404) break;
      }
    }
    return res;
  }

  function assertRevalidateCache(res, label) {
    const cc = (res.headers.get('cache-control') || '').toLowerCase();
    if (isLocalServe) {
      assert.ok(cc.includes('no-cache') || cc.includes('max-age=0'), `${label} cache-control: ${cc}`);
    } else {
      assert.ok(cc.includes('max-age=0') && cc.includes('must-revalidate'), `${label} expected revalidate cache-control, got: ${cc}`);
    }
  }

  // 1. Directory trailing-slash redirect (/zh -> /zh/) — cancel body cleanly
  const slashRes = await req('/zh', { redirect: 'manual', retry404: false });
  try {
    assert.ok([301, 308].includes(slashRes.status), `/zh expected 308/301, got ${slashRes.status}`);
    assert.ok(slashRes.headers.get('location')?.endsWith('/zh/'), `/zh redirect location: ${slashRes.headers.get('location')}`);
  } finally {
    await slashRes.body?.cancel();
  }

  // 2. Bilingual entries, clean URLs, deep links, Philosophy -> Vision links, indexability & security headers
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
    if (!isLocalServe) {
      assert.equal(r.headers.get('x-frame-options'), 'DENY', `${route} X-Frame-Options`);
    }
    assertRevalidateCache(r, route);
    const robots = r.headers.get('x-robots-tag') || '';
    const body = await r.text();
    if (expectNoindex) {
      assert.ok(robots.includes('noindex'), `${route} expected X-Robots-Tag: noindex on preview`);
    } else {
      assert.ok(!robots.includes('noindex'), `${route} unexpected X-Robots-Tag: noindex on production`);
      assert.ok(!/<meta[^>]+name=["']robots["'][^>]+noindex/iu.test(body), `${route} unexpected meta noindex on production`);
    }
    for (const needle of needles) assert.ok(body.includes(needle), `${route} missing ${needle}`);
  }

  // 3. Indexability resources: robots.txt and sitemap.xml (verified against target dist digests)
  const robotsRes = await req('/robots.txt');
  assert.equal(robotsRes.status, 200, '/robots.txt');
  assert.ok(robotsRes.headers.get('content-type')?.includes('text/plain'), '/robots.txt MIME');
  const robotsBuf = Buffer.from(await robotsRes.arrayBuffer());
  const robotsBody = robotsBuf.toString('utf8');
  assert.ok(robotsBody.includes('Allow: /') && robotsBody.includes('https://docs.nimi.ai/sitemap.xml'), '/robots.txt content');
  assert.equal(sha256(robotsBuf), exactFileDigests['robots.txt'], '/robots.txt SHA-256 mismatch against target dist');

  const sitemapRes = await req('/sitemap.xml');
  assert.equal(sitemapRes.status, 200, '/sitemap.xml');
  assert.ok((sitemapRes.headers.get('content-type') || '').includes('xml'), '/sitemap.xml MIME');
  const sitemapBuf = Buffer.from(await sitemapRes.arrayBuffer());
  const sitemapBody = sitemapBuf.toString('utf8');
  assert.ok(sitemapBody.includes('<loc>https://docs.nimi.ai/zh/</loc>'), '/sitemap.xml zh entry');
  assert.equal(sha256(sitemapBuf), exactFileDigests['sitemap.xml'], '/sitemap.xml SHA-256 mismatch against target dist');

  // 4. Machine entrypoints: llms.txt, versions.json, sections.json, hashmap.json, 12 .md files + 2 practice .md files
  const llmsRes = await req('/llms.txt');
  assert.equal(llmsRes.status, 200);
  assert.ok(llmsRes.headers.get('content-type')?.includes('text/plain'), 'llms.txt MIME');
  assertRevalidateCache(llmsRes, '/llms.txt');
  const llmsBuf = Buffer.from(await llmsRes.arrayBuffer());
  const llmsText = llmsBuf.toString('utf8');
  assert.ok(llmsText.includes('https://docs.nimi.ai/versions.json'), 'llms.txt versions.json link');
  assert.equal(sha256(llmsBuf), exactFileDigests['llms.txt'], '/llms.txt SHA-256 mismatch against target dist');

  let versions = null;
  for (const jsonRoute of ['/versions.json', '/sections.json', '/hashmap.json']) {
    const r = await req(jsonRoute);
    assert.equal(r.status, 200, jsonRoute);
    assert.ok(r.headers.get('content-type')?.includes('application/json'), `${jsonRoute} MIME`);
    assertRevalidateCache(r, jsonRoute);
    const buf = Buffer.from(await r.arrayBuffer());
    const relKey = jsonRoute.slice(1);
    assert.equal(sha256(buf), exactFileDigests[relKey], `${jsonRoute} SHA-256 mismatch against target dist`);
    const parsed = JSON.parse(buf.toString('utf8'));
    if (jsonRoute === '/versions.json') versions = parsed;
  }
  assert.equal(versions?.documents?.length, 12, 'Expected 12 documents in /versions.json');

  for (const doc of versions.documents) {
    const route = new URL(doc.url).pathname;
    const r = await req(route);
    assert.equal(r.status, 200, route);
    assert.ok(r.headers.get('content-type')?.includes('text/markdown'), `${route} MIME: ${r.headers.get('content-type')}`);
    assertRevalidateCache(r, route);
    const buf = Buffer.from(await r.arrayBuffer());
    assert.equal(sha256(buf), doc.sha256, `${route} SHA-256 mismatch`);
  }

  for (const practice of ['/practice/bookstore-en.md', '/practice/bookstore-zh.md']) {
    const r = await req(practice);
    assert.equal(r.status, 200, practice);
    assert.ok(r.headers.get('content-type')?.includes('text/markdown'), `${practice} MIME`);
    const buf = Buffer.from(await r.arrayBuffer());
    assert.ok(buf.length > 40, `${practice} empty body`);
    assert.equal(sha256(buf), exactFileDigests[practice.slice(1)], `${practice} SHA-256 mismatch against target dist`);
  }

  // 5. Mandatory search chunks & all immutable hashed CSS assets verification against target dist
  for (const [lang, info] of Object.entries(searchChunks)) {
    const r = await req('/' + info.rel);
    assert.equal(r.status, 200, `Search chunk ${info.rel} HTTP ${r.status}`);
    assert.ok(r.headers.get('content-type')?.includes('javascript'), `${info.rel} MIME`);
    if (!isLocalServe) {
      const cc = r.headers.get('cache-control') || '';
      assert.ok(cc.includes('max-age=31536000') && cc.includes('immutable'), `${info.rel} immutable cache: ${cc}`);
    }
    const buf = Buffer.from(await r.arrayBuffer());
    assert.equal(sha256(buf), info.sha256, `Search chunk ${lang} (${info.rel}) SHA-256 mismatch against dist`);
  }

  for (const cssInfo of cssAssets) {
    const cssRes = await req('/' + cssInfo.rel);
    assert.equal(cssRes.status, 200, `CSS asset ${cssInfo.rel} HTTP ${cssRes.status}`);
    assert.ok(cssRes.headers.get('content-type')?.includes('text/css'), `${cssInfo.rel} MIME`);
    if (!isLocalServe) {
      const cc = cssRes.headers.get('cache-control') || '';
      assert.ok(cc.includes('max-age=31536000') && cc.includes('immutable'), `${cssInfo.rel} immutable cache: ${cc}`);
    }
    assert.equal(
      sha256(Buffer.from(await cssRes.arrayBuffer())),
      cssInfo.sha256,
      `${cssInfo.rel} SHA-256 mismatch against target dist`,
    );
  }

  // 6. Missing route returns HTTP 404 with 404.html, no-store, and noindex (never 200 SPA fallback)
  const miss = await req('/__nonexistent_docs_probe__', { retry404: false });
  assert.equal(miss.status, 404, 'Missing route must return HTTP 404, not SPA 200');
  const missBody = await miss.text();
  assert.ok(missBody.includes('404'), 'Missing route must render 404.html');
  if (!isLocalServe) {
    assert.ok((miss.headers.get('cache-control') || '').includes('no-store'), '404 must use Cache-Control: no-store');
  }
  const has404Noindex =
    (miss.headers.get('x-robots-tag') || '').includes('noindex') ||
    /<meta[^>]+name=["']robots["'][^>]+noindex/iu.test(missBody);
  assert.ok(has404Noindex, '404 response must carry noindex via X-Robots-Tag header or 404.html meta tag');

  console.log(
    `Live Docs HTTP smoke verification passed against ${base} (expectNoindex=${expectNoindex}, distTree=${distTreeSha256.slice(0, 12)}…, searchChunks=en+zh, cssAssets=${cssAssets.length})`,
  );
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2).filter((a) => a !== '--');
  const distIdx = args.indexOf('--dist');
  const distDir = distIdx !== -1 ? path.resolve(args[distIdx + 1]) : path.resolve('docs/.vitepress/dist');
  const urlIdx = args.indexOf('--url');
  if (urlIdx !== -1) {
    const targetUrl = args[urlIdx + 1];
    assert.ok(targetUrl && !targetUrl.startsWith('--'), 'Provide URL after --url');
    const expectNoindex = args.includes('--expect-noindex');
    await verifyLiveOrigin(targetUrl, { distDir, expectNoindex });
  } else {
    verifyOfflineArtifact(distDir);
  }
}
