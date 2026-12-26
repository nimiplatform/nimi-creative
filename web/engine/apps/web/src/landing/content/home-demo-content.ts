import catalog from '../../../../../../content/model-options.json';
import groups from '../../../../../../content/capability-groups.json';
import zhCaps from '../../../../../../content/zh/capabilities.json';
import enCaps from '../../../../../../content/en/capabilities.json';

/** Web-owned sample data. These are presentation examples, never machine inventory. */
export function createHomeDemoContent(locale: 'zh' | 'en') {
  const t = (zh: string, en: string) => (locale === 'zh' ? zh : en);
  const routes: Record<string, { models: unknown[], providers: string[] }> = catalog.routes;
  const copy: Record<string, { name: string, body: string, localSetup?: string }> = locale === 'zh' ? zhCaps : enCaps;
  const inventory: Record<string, {model: string, size?: string}> = {
    'text.generate': { model: 'Gemma 4', size: '2.36 GB' },
    'text.embed': { model: 'Nomic Embed Text', size: '0.54 GB' },
    'text.decide': { model: 'Laya Decision Engine' },
    'text.annotate': { model: 'Local Syntax Annotator' },
    'image.generate': { model: 'Z-Image Turbo', size: '3.60 GB' },
    'image.upscale': { model: 'SeedVR2 SuperRes' },
    'image.face_swap': { model: 'HyperSwap Studio' },
    'vision.locate': { model: 'LocateAnything' },
    'video.upscale': { model: 'RelayVSR Temporal' },
    'video.face_swap': { model: 'LiveSwap Session' },
    'audio.synthesize': { model: 'Qwen3 TTS CustomVoice', size: '2.33 GB' },
    'audio.transcribe': { model: 'Whisper', size: '1.51 GB' },
    'voice.create': { model: 'Qwen3 VoiceDesign' },
    'audio.speaker.embed': { model: '3D-Speaker ONNX' },
    'audio.separate': { model: 'Demucs' },
    'audio.voice.convert': { model: 'Seed-VC Singing' },
    'music.transcribe': { model: 'Basic Pitch Studio' },
  };
  return {
    badge: t('界面演示 · 示例数据', 'UI tour · Sample data'),
    note: t(
      '仅演示界面与交互，不连接服务、不下载模型，也不会修改你的设备。',
      'Interactive UI tour only. No services are connected, models downloaded, or device settings changed.',
    ),
    greeting: t('下午好，欢迎来到 Nimi Home', 'Welcome to Nimi Home'),
    date: t('12月14日星期一', 'Monday, December 14'),
    prompt: t('想问点什么，或打开一款本机应用？', 'Ask anything, or open a local app…'),
    promptLabel: t('输入问题或开始一项任务', 'Ask a question or start a task'),
    friends: t('好友', 'Friends'),
    partners: t('伙伴', 'Partners'),
    past: t('旧事', 'Past'),
    choosePartner: t('选择首页默认伙伴', 'Choose a default partner'),
    managePartners: t('管理全部伙伴', 'Manage all partners'),
    frequentApps: t('常用应用', 'Apps'),
    allApps: t('全部应用', 'All apps'),
    workReceiver: t('新电脑任务交给', 'Receive new PC tasks in'),
    noReceiver: t('选择应用', 'Choose app'),
    explore: t('探索角色伙伴', 'Explore companions'),
    quickJump: t('快速跳转', 'Quick jump'),
    searchHint: t('搜索应用、伙伴、AI 能力…', 'Search apps, partners, AI capabilities…'),
    noResults: t('未找到匹配的目标页面', 'No matching destinations'),
    more: t('更多', 'More'),
    back: t('返回', 'Back'),
    close: t('关闭', 'Close'),
    search: t('搜索', 'Search'),
    overview: t('总览', 'Overview'),
    ready: t('可用', 'Ready'),
    unset: t('未设置', 'Not set up'),
    messages: t('消息', 'Messages'),
    all: t('全部', 'All'),
    unread: t('未读', 'Unread'),
    pending: t('待处理', 'Needs attention'),
    read: t('标为已读', 'Mark as read'),
    hide: t('隐藏', 'Hide'),
    empty: t('暂无消息', 'No messages'),
    open: t('打开', 'Open'),
    sources: t('全部来源', 'All sources'),
    messageSettings: t('消息与通知设置', 'Message and notification settings'),
    diagnostics: t('高级与诊断', 'Advanced & diagnostics'),
    usage: t('今日已记录 12 次 AI 执行', '12 AI executions recorded today'),
    runtimeOK: t('本机服务正常', 'Local service ready'),
    engineReady: t('本机引擎就绪', 'Engine ready'),
    activity: t('今日 12 次 · 纯本地免费', '12 local calls today · free'),
    capabilities: groups.flatMap(({keys}, group) => keys.map((id) => {
      const { name, body, localSetup } = copy[id]!;
      const { models, providers } = routes[id]!;
      const cloud = !localSetup && models.length === 0 && providers.length > 0;
      const {model = '', size} = inventory[id] ?? {};
      return { id, group, label: name, description: body, model, ready: Boolean(size), size, cloud, localSetup };
    })),
    capabilityGroups: groups.map((group) => group[locale]),
    integrations: [
      { id: 'feishu', name: t('飞书', 'Feishu'), connections: 0 },
      {
        id: 'wechat',
        name: t('个人微信（iLink）', 'WeChat (iLink)'),
        connections: 0,
      },
      { id: 'qq', name: t('QQ 官方机器人', 'QQ Bot'), connections: 0 },
      { id: 'telegram', name: 'Telegram', connections: 1 },
      { id: 'mcp', name: 'MCP', connections: 1 },
      { id: 'onebot', name: 'OneBot v11', connections: 0 },
      {
        id: 'apps',
        name: t('应用提供的集成', 'App integrations'),
        connections: 2,
      },
    ],
    messagesSeed: [
      {
        id: 'notebook',
        source: 'Open Notebook',
        title: t('已整理好《书店的星期四》的引用索引', 'Citations ready for Thursday at the Bookshop'),
        detail: t('3 处原文引用待核对', '3 source citations ready to review'),
        time: '14:20',
        unread: true,
        pending: true,
        appId: 'io.github.nimiplatform.open-notebook',
        destination: 'apps' as const,
      },
      {
        id: 'shijing',
        source: t('时镜', 'ShiJing'),
        title: t('今天的日镜已生成', 'Your daily reflection is ready'),
        detail: t('回顾今日节律，安排下一步。', 'Review today’s rhythm and plan your next step.'),
        time: '12:30',
        unread: true,
        pending: false,
        appId: 'nimi.shijing',
        destination: 'apps' as const,
      },
      {
        id: 'parentos',
        source: 'ParentOS',
        title: t('本周成长记录已整理', 'This week’s growth notes are ready'),
        detail: t('3 条观察 · 1 份周报', '3 observations · 1 weekly report'),
        time: '10:40',
        unread: true,
        pending: false,
        appId: 'nimi.parentos',
        destination: 'apps' as const,
      },
      {
        id: 'download',
        source: t('Nimi · 下载', 'Nimi · Downloads'),
        title: t('Whisper 已下载', 'Whisper downloaded'),
        detail: t('模型文件已保存在本机。', 'Model files are saved on this device.'),
        time: '09:15',
        unread: false,
        pending: false,
        appId: null,
        destination: 'downloads' as const,
      },
    ],
    settingsGroups: [
      {
        label: t('偏好', 'Preferences'),
        items: [
          { id: 'appearance', label: t('外观与语言', 'Appearance & language') },
          { id: 'notifications', label: t('消息与通知', 'Messages & notifications') },
        ],
      },
      {
        label: t('账户', 'Account'),
        items: [
          { id: 'profile', label: t('个人资料', 'Profile') },
          { id: 'privacy', label: t('隐私', 'Privacy') },
          { id: 'security', label: t('账号安全', 'Account security') },
        ],
      },
      {
        label: t('本机管理', 'This device'),
        items: [
          { id: 'data', label: t('存储与数据', 'Storage & data') },
          { id: 'developer', label: t('开发者', 'Developer') },
        ],
      },
      {
        label: t('支持', 'Support'),
        items: [
          { id: 'troubleshooting', label: t('故障排查', 'Troubleshooting') },
          { id: 'logs', label: t('日志导出', 'Export logs') },
        ],
      },
    ],
  };
}
export type HomeDemoContent = ReturnType<typeof createHomeDemoContent>;
export type DemoHomeMessage = HomeDemoContent['messagesSeed'][number];
