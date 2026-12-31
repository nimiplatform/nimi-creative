// One named, local action for every application. No credential or native service.
import fs from 'node:fs/promises'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const base = process.env.BASE_URL || 'http://localhost:4414'
const labels = {
  dsh: '拒绝',
  openwhispr: '统计',
  videolingo: '批量处理',
  'ai-pose-gallery-zh': '服装',
  airi: '我能帮忙吗',
  'anything-llm': '设计工作室',
  'bolt-diy': '批准示例修改',
  chatbox: '旅行规划师',
  'data-formulator': '制作预算',
  'deer-flow': 'counts.csv',
  dyad: '批准方案',
  'jev-search': '查看示例搜索结果',
  'jev-ultrafast': '探索示例',
  mealie: '柠檬燕麦饼',
  meetily: '摘要',
  'next-ai-draw-io': '添加示例步骤',
  nextchat: '直接开始',
  'note-gen': '预览',
  'open-design': '幻灯片',
  'open-notebook': '城市花园',
  'open-pencil': '标题',
  opencut: '文本',
  'paperless-ai': '采用建议的文档信息',
  pdfmathtranslate: '预览示例译文',
  presenton: '添加示例幻灯片',
  'prompt-optimizer': '优化',
  'reactive-resume': '设计',
  readest: '高亮末段',
  'resume-matcher': '投递看板',
  'screenshot-to-code': '手机',
  shinsekai: '花园里的约定',
  'toonflow-app': '添加文本节点',
  weknora: '访客指南.pdf',
  'langcore-live2d-studio': '水平镜像',
  'moneyprinterturbo.studio': '查看创作参数',
  avatar: '形象设置',
  harness: '拒绝',
  inscape: '关系之间',
  lab: '图像生成',
  'odd-bureau': '调查杯子',
  overtone: '创作设置',
  parentos: '成长随记',
  polyagent: '订单账本',
  'realm-persona-studio': '素材库',
  'realm-world-studio': '草稿',
  shijing: '月镜',
  stage: '制作',
  storybook: '我的足迹',
  utopia: '全景俯瞰',
  zhiyu: '发现角色',
  vane: '资料库',
  voicestudio: '深夜电台',
  'openmontage.studio': '制作设置',
  deeptutor: '沉浸阅读',
  sillytavern: '世界信息',
}
const queue = Object.keys(JSON.parse(await fs.readFile('engine/preview-map.json')).previews)
const browser = await chromium.launch()
const folder = 'output/actions'
await fs.mkdir(folder, { recursive: true })
const records = []
try {
  const c = await browser.newContext({
    viewport: { width: 1230, height: 726 },
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  await c.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort(),
  )
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      const p = await c.newPage()
      let errors = []
      p.setDefaultTimeout(4200)
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 110)))
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
      })
      p.on('request', (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(base + '/')) errors.push('remote request')
      })
      const state = (app) =>
        app.evaluate((root) =>
          JSON.stringify([
            root.innerText,
            [
              ...root.querySelectorAll('button,[role=tab],input,textarea,img,select,[aria-pressed]'),
            ].map((x) => [
              x.className,
              x.src,
              x.value,
              x.checked,
              x.getAttribute('aria-pressed'),
              x.getAttribute('aria-selected'),
              x.getAttribute('aria-expanded'),
              x.getAttribute('data-state'),
              x.getAttribute('data-active'),
            ]),
          ]),
        )
      while (queue.length) {
        const id = queue.shift()
        const slug = id.replace(
          /^(?:ai\.nimi|io\.github\.nimiplatform|nimi|nimiplatform|org\.nimiplatform)\./,
          '',
        )
        const label = labels[slug]
        errors = []
        const row = { id, label, errors }
        try {
          if (!label) throw Error('Missing action')
          await p.goto(base + '/window.html?lang=zh&app=' + id)
          // The Home catalog behind the active app contains similarly named controls.
          const app = p.locator('[data-demo-app-id="' + id + '"]:visible')
          await app.waitFor()
          await app.locator('.tour-load-state').waitFor({ state: 'detached' })
          const action = app
            .locator('button:visible,[role=tab]:visible')
            .filter({ hasText: label })
            .or(app.locator('button[aria-label*="' + label + '"]:visible'))
            .first()
          await action.waitFor()
          await p.waitForTimeout(130)
          const old = await state(app)
          await action.click()
          await p.waitForTimeout(300)
          row.changed = old !== (await state(app))
          await p.screenshot({ path: folder + '/' + id + '.jpg', quality: 80 })
        } catch (e) {
          errors.push(e.message.slice(0, 220))
        }
        if (errors.length || !row.changed)
          console.log(id, label, row.changed, errors[0] || 'check manually')
        records.push(row)
      }
    }),
  )
} finally {
  await browser.close()
  await fs.writeFile(folder + '/result.json', JSON.stringify(records, null, 2))
}
console.log(records.length, 'tested', records.filter((r) => r.changed).length, 'changed')
assert.equal(records.filter((r) => r.errors.length).length, 0)
assert.ok(
  records.every((r) => r.changed),
  'Review actions without a visible state change',
)
