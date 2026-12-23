import './tools/check-philosophy.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checkDocsSources } from './scripts/lib/docs-source.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const basis = JSON.parse(read('source-basis.json'));
const versions = JSON.parse(read('versions.json'));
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
