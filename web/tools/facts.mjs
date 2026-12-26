import fs from 'node:fs'
import { select, apps, baseline, revision, people, worlds, caps } from '../src/data.mjs'
import { release } from '../src/release.mjs'
import { webScope } from '../src/first-task.mjs'
import { checkCatalog } from '../src/check-content.mjs'
import assert from 'node:assert/strict'
select('zh')
checkCatalog()
const path = 'docs/release-facts.md'
const total = (p) => apps.filter(p).length
const rows = apps.map((a) => {
  const required = (a.technical?.ai_slots || [])
    .filter((s) => s.required)
    .map((s) => s.capability_contract)
  const web = (a.webInfo?.slots || []).filter((s) => s.required).map((s) => s.capabilityContract)
  const version = a.web?.version || '—'
  const pc = a.technical?.version || '—'
  const mode = a.webInfo?.mode === 'direct' ? '直接' : a.webInfo ? '隧道' : '—'
  const evidence = a.guest ? webScope(a) : !a.web ? '无此版' : a.canOpenWeb ? '需登录' : '暂停'
  const link = 'https://nimi.ai/.well-known/nimi-apps/' + a.slug
  return `| [${a.name}](${link}) | [${pc}](../content/apps/${a.slug}.json) | ${version} · ${mode} | ${required.join(' / ') || '—'} · ${web.join(' / ') || '—'} | ${evidence} |`
})
const engineeringNote = baseline.workingTreeModified
  ? `${baseline.engineering}（含未提交工作区改动基线）`
  : baseline.engineering
const platformLines = Object.values(release.platforms).length
  ? Object.values(release.platforms)
      .map(
        (a) =>
          `- [${a.name}](${a.url}) · ${a.size} 字节 · 最低 ${a.minimum} · [当前清单](${a.metadata}) · 本批到期 ${a.expires} · SHA-256 ${a.sha256}`,
      )
      .join('\n')
  : '- 当前无激活的公开直链安装包（以官方 GitHub Releases 说明为准）'
const summary = `# 发布事实对照 · Nimi Home ${release.version} ${release.channel}

由 ${'`npm run facts`'} 从当前审定内容生成。完整安装、登录、推理、授权和发布端可用性仍由产品团队复核。

- [产品 Release](${release.page}) 来自 ${baseline.sourceRevision}。工程与文档对应提交为 ${engineeringNote}。
- 工程交付目录为 ${baseline.engineeringCatalog || baseline.catalog}。当前[公开目录](${revision.source})为 ${revision.revision}。两批分开记录。后续网页更新按公开目录和实际托管页的声明复核。
- 网页复核批次 ${baseline.webChecked || baseline.asOf}。已知撤回优先，访客可操作范围按产品能力描述维护。
- ${apps.length} 项发行，${total((a) => a.origin === 'open-source-adapted')} 项开源适配，${total((a) => a.origin === 'nimi-official')} 项原生，${total((a) => a.pc_targets.length)} 项有 PC 发行，${total((a) => a.web)} 个 Web 地址，${total((a) => a.webInfo?.mode === 'pc-app-tunnel')} 个通过 PC 应用隧道，${total((a) => a.guest)} 个已核实访客入口。可操作范围按下表逐项说明，打开入口不代表完成任务。
- [能力目录](../content/model-options.json)对应 ${JSON.parse(fs.readFileSync("content/model-options.json")).snapshot} 的 ${Object.keys(caps).length} 项源码契约。已发布版本的可用性按 Docs 版本说明核对。独立的公开创作包括 ${worlds.length} 个世界和 ${people.length} 份角色档案，其中 ${people.filter((p) => p.voice).length} 份有样音。目录版本不决定样例或角色的身份。

## 安装包

${platformLines}

Mac PKG 签名公证、Windows EXE 未签名的结论来自发行说明与工程交接。网站构建核验签名更新清单和发行字段。安装包整包检查来自工程侧。

## 工具链

${Object.entries(baseline.tools)
  .map(([k, v]) => `- ${k}　${v}`)
  .join('\n')}

新建项目以脚手架的依赖范围和锁文件为准。详见[版本组合](https://docs.nimi.ai/zh/guide/versions)。试玩引擎有独立的锁文件，其历史依赖不用于给新应用选版本。

## 发行目录和访问

点名称查看公开源，点 PC 栏看双语存档。必需能力按桌面与网页分列，空值仅表示未列出或无此载体。登录条件不能从 PC 版代填。[网页记录](../content/editions.json)保留 Shell 版本与实际观察范围。[签名资料](../content/releases/)与[工具及事实来源](../content/baseline.json)分开审阅。

| 应用 | PC | Web | PC 必需 · Web 必需 | 网页访问范围 |
| --- | --- | --- | --- | --- |
${rows.join('\n')}
`
if (process.argv.includes('--check'))
  assert.equal(fs.readFileSync(path, 'utf8'), summary, 'Refresh the fact sheet')
else fs.writeFileSync(path, summary)
if (process.argv.includes('--pair')) {
  const folder = '../docs'
  const target = folder + '/docs/.vitepress/theme/catalog.json'
  const read = (f) => JSON.parse(fs.readFileSync(f))
  assert.deepEqual(read(folder + '/versions.json'), baseline.tools)
  const texts = read('content/manuscripts.json')
  const manual = read(folder + '/tools/manuscripts.json')
  assert.equal(texts.revision, manual.revision, 'Review manuscript revisions')
  for (const l of ['en', 'zh'])
    assert.equal(
      texts.sha256[l + '/philosophy'],
      manual.sha256[l + '/philosophy'],
      'Review manuscript digests',
    )
  for (const l of ['en', 'zh'])
    assert.equal(
      fs.readFileSync('content/' + l + '/philosophy.md', 'utf8'),
      fs.readFileSync(folder + '/docs/' + (l === 'zh' ? 'zh/' : '') + 'philosophy.md', 'utf8'),
    )
  const first = read('content/first-use.json')
  const records = apps.map((a) => {
    assert.ok(first[a.slug]?.length === 2, a.slug)
    return { slug: a.slug, names: [a.names.zh, a.names.en], first: first[a.slug] }
  })
  if (process.argv.includes('--sync')) fs.writeFileSync(target, JSON.stringify(records, null, 2) + '\n')
  else assert.deepEqual(read(target), records, 'Reconcile the permitted first tasks with Docs')
  for (const lang of ['zh/', '']) {
    const reference = fs.readFileSync(folder + '/docs/' + lang + 'reference/capabilities.md', 'utf8')
    const ids = [...reference.matchAll(/^\| `([a-z._]+)` \|/gm)].map((match) => match[1])
    assert.deepEqual(ids.sort(), Object.keys(caps).sort(), 'Reconcile website and Docs capabilities for ' + (lang || 'en'))
  }
}
console.log('Release and app references checked')
