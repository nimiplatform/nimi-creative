import fs from 'node:fs'
export const read = (file) => fs.readFileSync(file, 'utf8')
const get = (name) => JSON.parse(read('content/' + name + '.json'))
const { records, src } = get('media'),
  extras = get('extras')
export const revision = get('revision')
export const langs = ['zh', 'en']
export const baseline = get('baseline')
const editions = get('editions')
export const curation = get('curation')
const tierOrder = { S: 0, A: 1, B: 2, C: 3 }
const tierLookup = new Map()
const rankLookup = new Map()
let rankCounter = 1
for (const tier of ['S', 'A', 'C']) {
  for (const slug of curation.tiers[tier] || []) {
    tierLookup.set(slug, tier)
    rankLookup.set(slug, tierOrder[tier] * 1000 + rankCounter++)
  }
}
export const isSensitiveAdult = (a) => {
  const sp = a.technical?.safety_profile || a.web?.safety_profile
  return !!(
    sp?.intended_audience === 'adult' &&
    Array.isArray(sp?.content_descriptors) &&
    sp.content_descriptors.some((d) => ['sexual-content', 'violence'].includes(d))
  )
}
export const isDesktopLessTunnel = (a) =>
  a.pc_targets.length === 0 && a.webInfo?.mode === 'pc-app-tunnel'
export function curatedApps(
  list = apps,
  { excludeSensitive = false, excludeTunnelOnly = false } = {},
) {
  return list
    .filter(
      (a) =>
        (!excludeSensitive || !a.sensitiveAdult) &&
        (!excludeTunnelOnly || !isDesktopLessTunnel(a)),
    )
    .slice()
    .sort((a, b) => a.curatedRank - b.curatedRank || a.name.localeCompare(b.name, lang))
}
export function featuredAppsForCapability(cap, limit = 0) {
  const matching = apps.filter((a) => a.capabilities.includes(cap))
  const preferred = curatedApps(matching, { excludeSensitive: true, excludeTunnelOnly: true })
  const list = preferred.length ? preferred : curatedApps(matching, { excludeSensitive: true })
  return limit > 0 ? list.slice(0, limit) : list
}
const raw = revision.slugs.map((s) => get('apps/' + s))
const ids = get('addresses')
function stableId(type, key) {
  const id = ids[type][key]
  if (!id || !/^[a-z0-9-]+$/.test(id))
    throw Error('Assign a stable address in content/addresses.json for ' + type + ' ' + key)
  return id
}
const host = (process.env.ACCOUNT_ORIGIN || 'https://nimi.ai').replace(/\/$/, '')
if (new URL(host).origin !== host || !host.startsWith('https://'))
  throw Error('ACCOUNT_ORIGIN must be an HTTPS origin without credentials or path')
export let lang, alt, apps, worlds, people, examples, caps, labels, genres, topics, account, docs, all
export const t = (zh, en) => (lang === 'zh' ? zh : en)
export const homeRepo = 'https://github.com/nimiplatform/nimi'
export const discord = 'https://discord.gg/BQwHJvPn'
export const policy = (id) => get(lang + '/' + id)
export const clean = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const translate = (id, l = lang) => '/' + l + '/' + (id ? id + '/' : '')
export const url = (key = '') => {
  if (/^(https?:|mailto:|#|\/)/.test(key)) return key
  const [route, ...rest] = key.split(/(?=[?#])/)
  return translate(route) + rest.join('')
}
const mediaPath = (path) => src['http://localhost:3000' + path] || extras[path]
export function select(l) {
  lang = l
  alt = t('en', 'zh')
  account = host + '/account?lang=' + lang
  docs = 'https://docs.nimi.ai/' + t('zh/', '')
  labels = {
    '': t('首页', 'Home'),
    tasks: t('任务指南', 'Task guides'),
    discover: t('发现', 'Discover'),
    apps: t('应用', 'Apps'),
    worlds: t('伙伴与世界', 'Worlds'),
    characters: t('角色', 'Characters'),
    create: t('创作', 'Create'),
    developers: t('开发者', 'Developers'),
    platform: t('AI 能力', 'AI Capabilities'),
    download: t('下载', 'Download'),
    help: t('帮助', 'Help'),
    home: t('使用 Nimi Home', 'Using Nimi Home'),
    trust: t('信任与开放', 'Trust & openness'),
    about: t('关于 Nimi', 'About'),
    philosophy: t('Nimi 的哲学', 'Philosophy of Nimi'),
    vision: t('Nimi 的愿景', 'Nimi’s Vision'),
    terms: t('服务条款', 'Terms of Service'),
    privacy: t('隐私政策', 'Privacy Policy'),
    'code-signing': t('代码签名政策', 'Code signing policy'),
    search: t('搜索', 'Search'),
    compare: t('对比应用', 'Compare apps'),
    capabilities: t('能力目录', 'Capabilities'),
    collections: t('专题', 'Collections'),
    sources: t('来源与维护', 'Credits & sources'),
  }
  genres = {
    'research-learning': t('研究与学习', 'Research & learning'),
    'creative-studio': t('创作与设计', 'Creative & design'),
    'ai-games': t('游戏与世界', 'Games & stories'),
    'companions-chat': t('伙伴与对话', 'Companions & chat'),
    lifestyle: t('生活与个人', 'Everyday life'),
    'video-media': t('视频与影像', 'Video & media'),
    'audio-music': t('音频与音乐', 'Audio & music'),
    'ai-agents': t('智能体', 'AI agents'),
  }
  const topicsZH = [
    '市井日常',
    '奇幻异域',
    '历史长卷',
    '悬疑推理',
    '未来远方',
    '心动邂逅',
    '山海共生',
    '脑洞轻喜',
    '热血竞技',
    '远行与生存',
  ]
  const topicsEN = [
    'Everyday life',
    'Fantasy',
    'History',
    'Mystery',
    'Future horizons',
    'Romance',
    'Shared habitats',
    'Comedy',
    'Arena',
    'Journeys and survival',
  ]
  topics = Object.fromEntries(topicsEN.map((n, i) => [clean(n), t(topicsZH[i], n)]))
  caps = get(lang + '/capabilities')
  // Use the contract at selection time, not the marketing title of one sample.
  const terminology = {
    'text.generate': [
      '文本生成',
      'Text generation',
      '语言模型可以续写、总结，或按约定格式回答。图片输入与工具调用还取决于模型和应用。',
      'Write, summarize or return structured answers. Image input and tool use depend on the app and model.',
    ],
    'text.embed': [
      '文本向量',
      'Text embeddings',
      '把文本转成向量，便于按语义查找相近内容。更换模型时，已有索引可能需要重建。',
      'Represent passages as vectors to find related material by meaning. A model change may require rebuilding the index.',
    ],
    'realtime.interact': [
      '实时语音对话',
      'Real-time conversation',
      '在双向语音对话中接收语音、回应与处理中断。延迟取决于模型、设备和网络。',
      'Receive speech, reply and handle interruptions in a two-way conversation. Timing depends on the model, device and connection.',
    ],
    'image.upscale': [
      '图像超清',
      'Image upscaling',
      '提高图像分辨率。可用倍率、细节与硬件要求因模型而异。',
      'Increase image resolution. Scale, detail and hardware needs vary by model.',
    ],
    'video.upscale': [
      '视频超清',
      'Video upscaling',
      '提高低分辨率视频清晰度并尽量保持帧间稳定与原片音画同步。具体效果与硬件要求因模型而异。',
      'Enhance low-resolution video locally while preserving frame stability and audio sync. Results and hardware needs vary by model.',
    ],
    'video.face_swap': [
      '视频人像融合',
      'Video face blending',
      '把参考人物的特征融入视频画面。使用前需确认素材与肖像授权。',
      'Apply a reference appearance to a video. Check permissions for both images and likenesses.',
    ],
    'voice.create': [
      '音色创建',
      'Voice creation',
      '使用获准的声音素材或描述定义声线。保存与跨应用复用取决于具体工具和授权。',
      'Define a voice with approved material or a description. Saving and reuse depend on the tool and permissions.',
    ],
  }
  for (const [id, parts] of Object.entries(terminology)) {
    const obj = caps[id]
    obj.sampleName = obj.name
    obj.name = t(parts[0], parts[1])
    obj.body = t(parts[2], parts[3])
  }
  for (const [key, zh, en, a, b] of [
    [
      'text.rerank',
      '文本重排',
      'Text reranking',
      '对初步找到的片段重新排序，把与问题更相关的原文放在前面。',
      'Sort retrieved passages by how well they answer the question.',
    ],
    [
      'document.ocr',
      '文档识别',
      'Optical character recognition',
      '从扫描件或文档图像中识别文字。',
      'Read text from scans and images of documents.',
    ],
    [
      'image.normal_map',
      '法线贴图',
      'Normal maps',
      '为图像估计表面朝向，供后续光照处理。',
      'Estimate surface orientation for lighting effects.',
    ],
    [
      'vision.hand_landmarks',
      '手部关键点',
      'Hand landmarks',
      '在画面中定位手部关键点。',
      'Locate the joints of a hand in an image.',
    ],
  ])
    if (raw.some((app) => app.capabilities.includes(key)))
      caps[key] = { name: t(zh, en), body: t(a, b), examples: [] }
  for (const [id, zh, en, a, b] of [
    [
      'document.layout',
      '文档版面分析',
      'Document layout',
      '从页面图像识别段落、表格和其他区域的边框与类型。',
      'Identify regions such as tables and paragraphs in a page image.',
    ],
    [
      'audio.sound_effect.generate',
      '生成音效',
      'Sound effects',
      '用文字描述声音和时长，由支持的云端模型生成音效素材。',
      'Describe a sound and its duration to a compatible cloud model.',
    ],
    [
      'video.portrait.animate',
      '人像驱动',
      'Portrait animation',
      '用获得授权的人像和动作或声音生成动态画面。使用前确认肖像与声音许可。',
      'Animate an authorized portrait from motion or sound. Check likeness and voice permissions.',
    ],
    [
      'video.transform',
      '视频变换',
      'Video transformation',
      '按提示改变视频或帧的风格，输出文件或会话帧流。',
      'Transform video frames according to a prompt. The output can be a file or a stream of frames.',
    ],
    [
      'world.generate',
      '世界生成',
      'World generation',
      '从场景描述或空间参考生成三维资产。持久世界还需要独立的状态管理。',
      'Create spatial assets from a scene description or reference. Persistent worlds require separate state management.',
    ],
  ])
    caps[id] = { name: t(zh, en), body: t(a, b), examples: [] }
  apps = raw.map((a) => {
    const id = stableId('apps', a.app_id),
      r = records[a.slug],
      local = a.storefront.locales[lang]
    const webInfo = a.web && editions[a.slug]
    const canOpenWeb = !!(
      webInfo?.verified &&
      webInfo.id === a.app_id &&
      webInfo.version === a.web.version
    )
    const onPC = (k) => a.pc_targets.includes('desktop-universal') || a.pc_targets.includes(k)
    const on = [
      onPC('macos-aarch64') && 'mac',
      onPC('windows-x86_64') && 'windows',
      canOpenWeb && 'web',
    ].filter(Boolean)
    const sensitiveAdult = isSensitiveAdult(a)
    const tier = tierLookup.get(a.slug) || 'B'
    const curatedRank = rankLookup.has(a.slug) ? rankLookup.get(a.slug) : tierOrder.B * 1000
    return {
      ...a,
      webInfo,
      canOpenWeb,
      guest: canOpenWeb && webInfo.access === 'guest-preview',
      tier,
      curatedRank,
      sensitiveAdult,
      id,
      path: 'apps/' + id,
      name: a.names[lang],
      alias: a.names[alt],
      local,
      line: local.tagline,
      summary: local.summary,
      platforms: on,
      kind: genres[a.primary_genre],
      icon: r.icon[l],
      art: r.cover[l],
      hero: r.hero[l],
      originLabel:
        a.origin === 'community'
          ? t('社区作品', 'Community')
          : a.upstream
            ? t('开源适配', 'Open-source adaptation')
            : t('Nimi 原生', 'Nimi original'),
      shots: a.storefront.media.showcase.map((v, i) => ({
        title: v.title[l],
        image: r.screens[i][l],
        caption: v.caption[l],
        alt: v.alt[l],
        sample: v.is_fictional_sample,
        target: v.target_carrier,
      })),
    }
  })
  const { cast, settings } = get(lang + '/connections')
  const zh = get('zh/worlds'),
    en = get('en/worlds')
  const portraits = langs.map((code) => get(code + '/portraits').filter((x) => x.name))
  const indexed = portraits.map((group) => new Map(group.map((p) => [p.image, p])))
  for (const [i, m] of indexed.entries())
    if (m.size !== portraits[i].length || m.size !== indexed[0].size)
      throw Error('Unpaired portrait collection')
  const settingsZH = get('zh/connections').settings
  const settingsEN = get('en/connections').settings
  const groups = new Map()
  for (const person of portraits[0]) {
    const enPerson = indexed[1].get(person.image)
    const id = Object.keys(settingsZH).find((k) => settingsZH[k].name === person.world)
    if (!id || !enPerson || enPerson.world !== settingsEN[id]?.name)
      throw Error('Unpaired setting ' + person.name)
    // The address stays with the setting even if the first portrait moves or is withdrawn.
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(person.image)
  }
  for (const [settingId, images] of groups) {
    for (const [index, store] of [zh, en].entries()) {
      const list = images.map((image) => indexed[index].get(image))
      store.push({ settingId, name: list[0].world, extra: true, people: list })
    }
  }
  worlds = t(zh, en).map((w, i) => {
    const id = w.settingId || stableId('worlds', w.image)
    if (!/^[a-z0-9-]+$/.test(id)) throw Error('Verify setting: ' + w.name)
    const list = w.people.map((c, j) => {
      const e = en[i].people[j],
        z = zh[i].people[j],
        slug = stableId('characters', c.image)
      if (e.image !== z.image) throw Error('Bilingual pairing ' + c.name)
      return {
        ...c,
        id: slug,
        path: 'characters/' + slug,
        ...cast[slug],
        art: mediaPath(c.image),
        voice:
          src[z.voice] ||
          ({
            heguan: 'heguan',
            peiyu: 'peiyu',
            'luo-mi': 'luomi',
            'liu-wenxing': 'liuwenxing',
            'tang-long': 'tanglong',
          }[slug]
            ? '/demo/explore/' + slug.replaceAll('-', '') + '-voice.mp3'
            : undefined),
        worldId: id,
        worldName: w.name,
        alias: t(e.name, z.name),
        line: c.tag || c.story,
        kind: t('角色', 'Character'),
      }
    })
    if (w.extra) {
      const info = settings[id]
      if (info.name !== w.name) throw Error('Check localized world name ' + id)
      const map = {
        history: 'history',
        fantasy: 'fantasy',
        future: 'future-horizons',
        ecology: 'shared-habitats',
        journey: 'journeys-and-survival',
        everyday: 'everyday-life',
      }
      const group = info.topics.map((k) => map[k])
      return {
        ...w,
        id,
        path: 'worlds/' + id,
        art: info.image,
        story: info.story,
        tag: group.map((g) => topics[g]).join(' · '),
        tags: ['portraits', ...group],
        people: list,
        kind: t('故事世界', 'Story world'),
        alias: t(en, zh)[i].name,
        line: info.summary,
        intro: info.summary,
      }
    }
    return {
      ...w,
      id,
      path: 'worlds/' + id,
      art: mediaPath(w.image),
      alias: t(en, zh)[i].name,
      line: w.intro || list.map((c) => c.name).join(' · '),
      tags: w.extra
        ? ['portraits']
        : w.tag.split(' · ').map((n) => Object.keys(topics).find((k) => topics[k] === n)),
      people: list,
      kind: t('故事世界', 'Story world'),
    }
  })
  people = worlds.flatMap((w) => w.people)
  const other = get(alt + '/examples')
  examples = get(l + '/examples').map((x, i) => {
    const id = stableId('examples', x.id)
    const shots = x.shots?.length
      ? x.shots.map((s) => ({ ...s, image: extras[s.image] }))
      : [{ title: x.title, image: '/extras/' + l + '-' + x.id + '.jpg', alt: x.short, caption: x.short }]
    return {
      id,
      path: 'examples/' + id,
      name: x.title,
      alias: other[i].title,
      line: x.short,
      art: extras[x.art],
      story: x.lead,
      shots,
      kind: t('界面示例', 'Interface study'),
    }
  })
  const entries = [...apps, ...worlds, ...people, ...examples]
  all = Object.fromEntries(entries.map((o) => [o.path, o]))
  if (entries.some((o) => !o.art || !o.name) || entries.length !== Object.keys(all).length)
    throw Error('Check records')
}
export const related = (app) =>
  apps
    .filter((a) => a.id !== app.id && (!a.sensitiveAdult || app.sensitiveAdult))
    .map((a) => ({
      a,
      score:
        Number(a.primary_genre === app.primary_genre) * 5 +
        a.capabilities.filter((k) => app.capabilities.includes(k) && k !== 'text.generate').length +
        (a.tier === 'S' ? 2 : a.tier === 'A' ? 1 : a.tier === 'C' ? -2 : 0),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.a.curatedRank - b.a.curatedRank || a.a.name.localeCompare(b.a.name, lang))
    .slice(0, 3)
    .map((v) => v.a)
export const deviceNames = () => ({ mac: 'macOS', windows: 'Windows', web: t('网页版', 'Web') })
export const formatSize = (n) => (n ? (n / 1048576).toFixed(1) + ' MiB' : '')
