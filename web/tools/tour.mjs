import { chromium } from 'playwright'
const browser = await chromium.launch()
try {
  for (const l of ['zh', 'en']) {
    const p = await browser.newPage({ viewport: { width: 1518, height: 980 }, reducedMotion: 'reduce' })
    await p.goto('http://localhost:3000/?lang=' + l)
    await p
      .getByRole('button', { name: l === 'en' ? 'Enlarge demo' : '放大演示', exact: true })
      .first()
      .click()
    const d = p.locator('[role=dialog] .hero-demo-frame')
    for (const [n, z, e] of [
      [0, '首页', 'Home'],
      [1, 'AI 能力', 'AI Capabilities'],
      [2, '应用', 'Apps'],
      [4, '探索', 'Explore'],
    ]) {
      await d
        .getByRole('button', { name: l === 'en' ? e : z, exact: true })
        .first()
        .click({ timeout: 5000 })
      await p.waitForTimeout(680)
      await d.screenshot({ path: 'output/playwright/' + l + '-' + n + '.png' })
    }
    await p.close()
  }
} finally {
  await browser.close()
}
