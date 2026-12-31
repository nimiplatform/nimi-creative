// Use the releases and links rendered by the storefront for this page.
const t = (zh, en) => document.body.dataset.lang === 'zh' ? zh : en
const header = document.querySelector('.product-info')
const product = JSON.parse(document.getElementById('store-product').textContent || '{}')
const summary = header.querySelector('[data-store="summary"]')
// A new publisher description supersedes the copy for the reviewed listing.
if (product.app_id === 'io.github.nimiplatform.open-notebook' && summary?.textContent.trim() === t(
  '注重隐私的个人研究工作区：将论文、图表与笔记整理进本地笔记本，通过带引用的问答与跨资料检索核对依据，并将选定资料合成为多发言人播客。',
  'Privacy-first research workspace for organizing documents, web pages, and notes, asking grounded questions with clickable citations, and turning sources into multi-speaker podcasts via Nimi AI.',
)) {
  summary.textContent = t(
    '把论文、网页和访谈录音放进同一个笔记本。\n选好资料提问，点开回答中的引用，回到原文核对。',
    'Collect papers, web pages and interviews in one notebook. Ask about selected sources and follow citations back to the original passages.',
  )
}

const platforms = header.querySelector('[data-store="versions"]')
if (platforms) {
  const targets = product.pc_targets ?? platforms.textContent.split('·').map(item => item.trim().split(/\s+/)[0])
  const labels = []
  if (targets.includes('desktop-universal')) {
    labels.push('macOS', 'Windows')
  } else {
    if (targets.includes('macos-aarch64')) labels.push(t('Mac（Apple 芯片）', 'Mac (Apple silicon)'))
    if (targets.includes('windows-x86_64')) labels.push('Windows x64')
  }
  if (labels.length) platforms.textContent = labels.join(' · ')
}

const webLink = header.querySelector('[data-store="web"][href]')
if (webLink) {
  const access = header.querySelector('[data-web-access]')
  const instructions = document.getElementById('web-instructions')
  const web = product.web
  const permissions = document.querySelector('#permissions [data-store="permissions"]')?.textContent
  if (web?.access_mode === 'guest-preview' && web.url === webLink.href && !header.querySelector('.age')) {
    access.textContent = t('可免登录预览', 'Guest preview')
    instructions.textContent = t(
      '直接在浏览器中体验。使用个人 AI 时需登录并连接主电脑。',
      'Try it in your browser. Sign in and connect to your primary computer to use personal AI.',
    )
  } else if (web?.mode === 'pc-app-tunnel' || (!web?.mode && permissions?.split(/\s*·\s*/).includes('remote.tunnel'))) {
    const name = header.querySelector('h1').textContent
    access.textContent = t('需连接在线的主电脑', 'Requires an online primary computer')
    instructions.textContent = t(
      `在主电脑上运行 Nimi Home 和 ${name}。\n用同一账号登录网页版，在主电脑上允许连接。`,
      `Keep Nimi Home and ${name} running on your primary computer. Sign in with the same account and approve the connection there.`,
    )
  } else if (web?.access_mode === 'auth-required') {
    access.textContent = t('需登录', 'Sign-in required')
    instructions.textContent = t(
      '用同一账号登录网页版，连接运行 Nimi Home 的主电脑。',
      'Sign in with the same account and connect to your primary computer running Nimi Home.',
    )
  }
}
