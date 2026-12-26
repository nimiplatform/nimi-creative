export type Row = { path: string; page: string; title: string; text: string };
const terms: Record<string, string[]> = {
  'philosophy#t1': ['认知分化', '经验修正', 'cognitive differentiation'],
  'philosophy#p2': ['个体发展', '遗忘', 'individual development', 'forgetting'],
  'guide/connection#offline': [
    '离线',
    '断网',
    '离线模式',
    '不联网',
    '没联网',
    '无网络',
    '离线使用',
    '没有网',
    '没有网络',
    '没网',
    'offline',
    'working offline',
    'no internet',
    'without internet',
    'without a connection',
    'offline mode',
  ],
  'guide/connection#host': [
    '连接',
    '直连',
    '主机',
    '连不上',
    '主电脑',
    '手机',
    '平板',
    'connection',
    'primary computer',
    'phone',
  ],
  'guide/connection#login': ['登录', '登陆', '登录失败', 'login', 'sign in', 'sign-in'],
  'guide/connection#support': ['帮助', '反馈', 'support', 'help', 'bug'],
  'guide/models': [
    '模型',
    '本地模型',
    '配置模型',
    '云模型',
    '模型下载',
    '模型库',
    'ai 能力',
    '能力',
    'model',
    'models',
    'local model',
    'local models',
    'cloud model',
  ],
  'guide/models#reply': ['第一次使用', '第一条回复', '问一句', 'first reply', 'try home'],
  'guide/models#hardware': [
    '独立显卡',
    '独显',
    '显存',
    '硬件要求',
    '内存要求',
    '没有独立显卡',
    '无独显',
    '显卡',
    'gpu',
    'no gpu',
    'dedicated gpu',
    'graphics card',
    'discrete gpu',
  ],
  'guide/models#test': [
    '密钥',
    'api key',
    '云服务',
    '模型配置',
    '下载本地模型',
    '配置云服务',
    '下载模型',
    '配置本地模型',
    'model setup',
    'configure models',
    'download models',
    'download model',
    'set up model',
    'set up local models',
    'setup',
    '模型设置',
  ],
  'desktop/': ['nimi', 'home', 'nimi home', '首页', '首次使用'],
  'guide/install#device': [
    '安装',
    '下载安装',
    '安装包',
    '系统要求',
    'mac os',
    '苹果电脑',
    'installer',
    'mac',
    'macos',
    'windows',
    'linux',
    'intel mac',
    '电脑配置',
    '兼容性',
    'download',
    'install',
    'installation',
    'compatibility',
  ],
  'guide/install#verify': ['签名', '核对文件', '安装器', 'signature', 'verify installer', 'checksum'],
  'guide/companions': [
    '记忆',
    '伙伴',
    '角色',
    '织羽',
    '聊天',
    '试聊',
    'memory',
    'companion',
    'zhiyu',
    'chat',
  ],
  'guide/privacy': [
    '隐私',
    '数据',
    '权限',
    '云端',
    '授权',
    '撤销',
    'privacy',
    'permissions',
    'data',
    'cloud',
  ],
  'guide/upgrade': [
    '升级',
    '更新',
    '修复',
    '重装',
    '卸载',
    'upgrade',
    'update',
    'repair',
    'reinstall',
    'uninstall',
  ],
  'guide/first-app': [
    '应用',
    '安装应用',
    '安装软件',
    '下载应用',
    '安装第一款应用',
    '网页应用',
    'app',
    'first app',
    'install an app',
    'install apps',
  ],
  'guide/notebook': [
    '读书',
    '看书',
    '论文',
    '读懂一篇论文',
    '阅读',
    'open notebook',
    'open-notebook',
    'read a book',
    'read a paper',
  ],
  'guide/second-app': [
    '写笔记',
    '笔记',
    '第二款应用',
    '共用模型',
    '复用',
    '账号默认配置',
    'notegen',
    'note-gen',
    'reuse',
    'second app',
    'account defaults',
    'notes',
  ],
  'guide/leave': ['退出', '离开', '导出', '备份', '迁移', 'export', 'leave', 'backup', 'migration'],
  'guide/models#change': [
    '换模型',
    '更换模型',
    '切换模型',
    'switch models',
    'change models',
    'change model',
  ],
  'guide/continue': ['中断', '找回', '恢复', 'recover', 'recovery'],
  'guide/continue#device': ['换电脑', '换机', '电脑坏了', 'new computer', 'switch computers'],
  'guide/continue#revoke': [
    '撤销授权',
    '撤回授权',
    '取消授权',
    '撤销权限',
    '撤销访问',
    'revoke access',
    'revoke permission',
  ],
  'guide/continue#account': [
    '无法登录',
    '不能登录',
    '登录不了',
    'cannot log in',
    'can’t sign in',
    'lose access account',
    'locked out',
  ],
  'guide/versions': ['工具链', '版本', 'versions', 'compatibility matrix'],
  'build/independence#cost': ['接入成本', '开发成本', 'integration costs', 'cost of adoption'],
  'start/develop-with-ai': [
    'ai coding',
    'ai 开发',
    '开发应用',
    '开发app',
    '创建应用',
    '新建应用',
    '创建app',
    'build an app',
    'create an app',
    '适配',
    '开发者',
    'prompts',
    'developer',
    'develop with ai',
  ],
  'sdk/': ['sdk', '软件开发包'],
  'runtime/multimodal#head-reconstruction': [
    '三维头部重建',
    '头模重建',
    '人像重建',
    '三维头模',
    '3d head reconstruction',
    'head reconstruction',
    'vision.head_reconstruct',
    'vision-head-reconstruct',
  ],
  'runtime/multimodal#face-tracking': [
    '面部动作追踪',
    '面部跟踪',
    '面部动作跟踪',
    '面部追踪',
    'face tracking',
    'facial motion tracking',
    'vision.face_track',
    'vision-face-track',
  ],
  'runtime/account-and-session': [
    'offline authentication',
    'token refresh',
    'token刷新',
    '令牌刷新',
    '离线身份',
    '会话恢复',
  ],
  agent: ['编程助手', 'agent', 'agent bootstrap', 'coding agent', 'llms.txt'],
};
const normal = (s: string) => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
export function group(key: string) {
  if (key === 'guide/versions' || /^(build|start|ship|agent)(\/|#|$)/.test(key)) return 2;
  if (/^(desktop|avatar|guide)\//.test(key)) return 1;
  return 3;
}
// Keep exact chapter and identifier matches. For a question, protect known task
// phrases before removing conversational words, e.g. 用 inside 应用 or 能 in 能力.
// A small shared vocabulary avoids shipping a general-purpose segmentation model.
const taskWords = [
  ...new Set(
    Object.values(terms)
      .flat()
      .filter((k) => /^[\p{Script=Han}]+$/u.test(k)),
  ),
].sort((a, b) => b.length - a.length);
const joiner =
  /^(?:能不能|可不可以|有没有|请问|请教|麻烦|想知道|我想|我的|我们|自己|怎么样|怎样|怎么|如何|是否|可以|能否|需要|哪里|在哪|进行|使用|正常|已经|继续|支持|一个|一下|什么|能|用|吗|呢|了|还|我|的|在|上|要|就|没|有|想|再|该|去|让|把|给|请|是)/;
const fillers = new Set(
  'the a an from how can could do does i you my our on in with to would like use using is are it work works run for of want please where what nimi home if'.split(
    ' ',
  ),
);
// Drop context only when a more specific subject remains.
const context = new Set([
  '电脑',
  '第一次',
  '个人',
  '当前',
  '这个',
  '功能',
  '里面',
  '想要',
  '笔记本',
  '运行',
  '操作',
]);
function concepts(q: string) {
  const tokens: string[] = [];
  for (const match of q.match(/[\p{Script=Han}]+|[a-z0-9]+(?:[._-][a-z0-9]+)*/gu) || []) {
    if (!/^\p{Script=Han}/u.test(match)) {
      if (!fillers.has(match)) tokens.push(match);
      continue;
    }
    let rest = match,
      unknown = '';
    function flush() {
      if (unknown.length >= 2) tokens.push(unknown);
      unknown = '';
    }
    while (rest) {
      const known = taskWords.find((k) => rest.startsWith(k));
      const skip = known || rest.match(joiner)?.[0];
      if (skip) {
        flush();
        if (known) tokens.push(known);
        rest = rest.slice(skip.length);
      } else {
        unknown += rest[0];
        rest = rest.slice(1);
      }
    }
    flush();
  }
  const subjects = tokens.filter((k) => !context.has(k));
  return subjects.length ? subjects : tokens;
}
export function rank(rows: Row[], term: string, scope: number) {
  const q = normal(term.slice(0, 256))
    .replace(/[?!.。！？，,]+$/u, '')
    .trim();
  if (!q) return [];
  const parts = concepts(q);
  if (
    !parts.length &&
    (joiner.exec(q)?.[0] === q || (!/nimi|home/.test(q) && q.split(/\s+/).every((w) => fillers.has(w))))
  )
    return [];
  const intent = parts.join(' ').replace(/(?<=\p{Script=Han}) | (?=\p{Script=Han})/gu, '');
  const words = [...new Set(parts)];
  return rows
    .flatMap((row) => {
      const section = group(row.path);
      if (scope && section !== scope) return [];
      const heading = normal(row.title),
        content = normal(row.text);
      const aliases = terms[row.path] || [];
      let score = aliases.includes(q)
        ? 180
        : heading === q
          ? 170
          : heading.includes(q)
            ? 130
            : content.includes(q)
              ? 50
              : 0;
      if (intent && aliases.includes(intent)) score = Math.max(score, 150);
      if (words.length && score < 130) {
        let coverage = 0,
          named = 0,
          titled = 0;
        for (const word of words) {
          const name = aliases.includes(word);
          const title = heading.includes(word);
          if (name || title || content.includes(word)) coverage++;
          if (name) named++;
          if (title) titled++;
        }
        // Partial matches require an explicit task alias and a majority of query terms.
        if (coverage === words.length || (named && coverage * 2 > words.length)) {
          score = Math.max(
            score,
            Math.round(
              (48 * coverage) / words.length +
                (53 * named) / words.length +
                (23 * titled) / words.length,
            ),
          );
        }
      }
      if (!score) return [];
      const found = content.indexOf(q);
      const start = found >= 0 ? found : (words.map((w) => content.indexOf(w)).find((n) => n >= 0) ?? 0);
      const pos = Math.max(0, start - 34);
      return [
        {
          ...row,
          section,
          score: score + (section === 1 ? 7 : 0),
          excerpt: (pos ? '…' : '') + row.text.slice(pos, pos + 130),
        },
      ];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
}
