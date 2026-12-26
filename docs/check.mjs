import './tools/check-philosophy.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checkDocsSources } from './scripts/lib/docs-source.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const basis = JSON.parse(read('source-basis.json'));
const versions = JSON.parse(read('versions.json'));
const manuscripts = JSON.parse(read('tools/manuscripts.json'));
assert.match(basis.revision || '', /^[0-9a-f]{40}$/u, 'source-basis.json must record a clean 40-hex revision');
assert(Object.keys(basis.authority || {}).length > 0 && Object.keys(basis.objects || {}).length > 0, 'source-basis.json mappings missing');
for (const lang of ['en', 'zh']) {
  assert.match(manuscripts.sha256?.[lang + '/philosophy'] || '', /^[0-9a-f]{64}$/u, `manuscripts.json missing ${lang}/philosophy digest`);
}
const report = checkDocsSources('.',{
  authority:new Map(Object.entries(basis.authority).map(([id,file])=>[id,{file}])),
  sources:new Set(Object.keys(basis.objects)),
});
assert.deepEqual(report.errors,[]);
const entries = ['docs/agent.md','docs/zh/agent.md','docs/public/llms.txt','docs/start/install.md','docs/zh/start/install.md'];
for(const file of entries){
  const source = read(file);
  for(const [pkg,version] of Object.entries(versions)){
    if(pkg==='peer') continue;
    const lines=source.split('\n').filter(line=>pkg==='home'?line.includes('Beta'):line.includes('@nimiplatform/'+pkg));
    assert(lines.some(line=>line.includes(version)), `${file}: ${pkg} expected ${version}`);
  }
}
for (const file of [
  ...entries,
  'docs/guide/install.md',
  'docs/zh/guide/install.md',
  'docs/guide/upgrade.md',
  'docs/zh/guide/upgrade.md',
  'docs/desktop/index.md',
  'docs/zh/desktop/index.md',
]) {
  const source = read(file);
  assert(!/0\.3\.0(?:-rc\.1)?|bundled Zhiyu|内置织羽/u.test(source), `${file}: retired 0.3.0 migration or dev-floor guidance re-entered`);
}
for (const prefix of ['', 'zh/']) {
  for (const rel of ['guide/versions.md', 'sdk/index.md', 'sdk/adapters.md']) {
    const body = read('docs/' + prefix + rel);
    assert(body.includes(versions['sdk-adapter-vercel-ai']) && body.includes(versions.peer), `docs/${prefix}${rel}: adapter/peer mismatch with versions.json`);
  }
}
const mdFiles = fs.readdirSync('docs', { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => path.join('docs', f));
for (const file of [...mdFiles, 'docs/public/llms.txt']) {
  const source = read(file);
  for (const line of source.split('\n')) {
    if (/\bpnpm\s+dlx\b/u.test(line) && /\bnimi-app\b/u.test(line) && !/never|切勿|不要|写成|rather than|报错|fails|exits/u.test(line)) {
      assert(/--package=@nimiplatform\/app-tools/u.test(line), `${file}: pnpm dlx invoking nimi-app must pass --package=@nimiplatform/app-tools`);
    }
    if (/\b(?:pnpm\s+exec\s+)?nimi-app\s+(?:doctor|update|publish)\b/u.test(line) && !/not|没有|不存在/u.test(line)) {
      assert.fail(`${file}: references non-existent nimi-app doctor/update/publish subcommand`);
    }
  }
}
for (const prefix of ['', 'zh/']) {
  const sheet=read('docs/public/practice/bookstore-'+(prefix?'zh':'en')+'.md');
  for(const guide of ['notebook','second-app']){
    const quote=read('docs/'+prefix+'guide/'+guide+'.md').match(/^> .+$/m)?.[0]
    assert(quote&&sheet.includes(quote),'Missing practice quote '+prefix+guide)
  }
  const page=read('docs/'+prefix+'start/develop-with-ai.md');
  for(const id of ['create','audit','adapt','iterate','troubleshoot','ship','upgrade-sync'])
    assert(page.includes('{#'+id+'}'), 'Missing prompt '+prefix+id);
}
if(process.argv.includes('--dist')){
  await import('./tools/check-search.mjs');
  const dist='docs/.vitepress/dist/';
  const html = fs.readdirSync(dist,{recursive:true}).filter(file=>file.endsWith('.html'));
  // Check the published rows, including the labels required before a mobile deep link scrolls.
  for (const [page, count] of [['reference/capabilities', 31], ['runtime/multimodal', 26]]) {
    const rows = prefix => {
      const html = read(dist + prefix + page + '.html');
      const ids = Array.from(
        html.matchAll(/<tr><td data-heading="[^"]+"><code>([\w.-]+)<\/code><\/td>/gu),
        match => match[1],
      );
      assert.equal(ids.length, count, prefix + page + ' row count');
      assert.equal(new Set(ids).size, count, prefix + page + ' duplicate ID');
      return ids.sort();
    };
    assert.deepEqual(rows('zh/'), rows(''), page + ' translated IDs');
  }
  const links = new Set();
  for(const file of html){
    const body=read(dist+file);
    assert(!/Snippet error|Code snippet path not found|Invalid code snippet|\/Users\/|\/private\/tmp\//u.test(body),file);
    for(const [,href] of body.matchAll(/\bhref="(\/[^"?#]*)/gu)) if(!href.startsWith('//')) links.add(href);
  }
  for(const [,link] of read('docs/public/llms.txt').matchAll(/https:\/\/docs\.nimi\.ai(\/[^\s)#?]*)/gu)) links.add(link);
  for(const link of links){
    const file=path.join(dist,decodeURIComponent(link));
    assert([file+'.html',file,path.join(file,'index.html')].some(f=>fs.statSync(f,{throwIfNoEntry:false})?.isFile()),'Missing route or asset '+link);
  }
  for(const name of ['agent.html','zh/agent.html','start/develop-with-ai.html','zh/start/develop-with-ai.html','llms.txt'])
    assert(fs.statSync(dist+name).size>100,name);
  console.log(`${html.length} HTML files, ${links.size} unique internal paths`);
}
console.log(`${report.pages} pages, ${report.mappedPages} mappings`);
