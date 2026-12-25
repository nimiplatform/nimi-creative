// Adapted from the two public reader scenes. Source digests are in sources.json.
export type UserBAccessMode = 'guest' | 'connected'
export type UserAModelMode = 'local' | 'cloud'
export const DEVELOPERS_PAGE_COPY = {
  zh: {
    dualWindow: {
      stepTag: '01 · 交互示意',
      title: '同一个网址，连向两个完全独立的个人后端',
      lead: '两位读者打开同一份公开前端 reader.example。作者服务器上不存任何人的书库或密钥，两个窗口各自连接对应用户的个人后端。',
      regionLabel: '双窗口个人后端演示：reader.example',
      originHost: 'reader.example',
      originBadge: '公开静态前端 · 交互示意',
      originCaption: '本例中，书库和密钥由两位读者各自管理。',
      branchCaption: '同一份网页，两台独立的主电脑',
      windowA: {
        userTag: '读者 A',
        title: '读者 A 的浏览器',
        statusBadge: '已连本机 PC Runtime',
        libraryHeading: '读者 A 的私密书库',
        modeAriaLabel: '切换读者 A 的推理方式',
        summarizeButton: '总结这一章',
        summarizingButton: '正在整理章节…',
        illustrativeBadge: '预设样例',
        books: [
          { id: 'ch4', tag: '历史', title: '《大河迁徙史》第 4 章', active: true },
          { id: 'novel', tag: '小说', title: '《群星尽头》人物批注', active: false },
          { id: 'essay', tag: '随笔', title: '个人读书摘录 2026', active: false },
        ],
        modes: {
          local: {
            label: '本地模型',
            routeBadge: '在电脑上处理',
            runtimeTitle: '读者 A 的 PC Runtime',
            detail: '摘要与问答在读者 A 的主电脑执行，私密批注全程不离开设备。',
            hops: ['第 4 章正文', '读者 A Runtime', '本机模型', '返回本章摘要'],
            summaryTitle: '本章摘要（本机模型 · 示意）',
            summaryText: '河流改道，老码头逐渐淤塞。商人沿着新河岸向南搬，市集和客栈也跟了过去。',
          },
          cloud: {
            label: '云端服务',
            routeBadge: '读者 A 自配云端额度',
            runtimeTitle: '读者 A 的 PC Runtime',
            detail: '本例把选中的章节发给 A 选定的模型服务商。密钥由 Runtime 保管，服务商可能按量计费。',
            hops: ['第 4 章正文', '读者 A Runtime', '自配云端模型', '返回本章摘要'],
            summaryTitle: '本章摘要（自配云端 · 示意）',
            summaryText:
              '这次南迁最早的证据藏在客栈的账簿里。河道改变之后，原来住在北岸的商队陆续在南岸落脚。',
          },
        },
      },
      windowB: {
        userTag: '读者 B',
        title: '读者 B 的浏览器',
        modeAriaLabel: '切换读者 B 的连接状态',
        guest: {
          toggleLabel: '访客模式',
          statusBadge: '访客阅读',
          libraryHeading: '公开示例书单（免登录可读）',
          actionButton: '模拟连接主电脑',
          runtimeTitle: '没有连接主电脑',
          routeBadge: '作者开放了试读',
          detail: '这里的书单和样章都由作者公开。读取私人笔记或使用自己的模型时，还需要登录和授权。',
          books: [
            { id: 'sample-1', tag: '公开示例', title: '《开放 Web 协议简史》试读' },
            { id: 'sample-2', tag: '公开示例', title: '《数字排版指南》公开节选' },
            { id: 'sample-3', tag: '公开示例', title: '阅读器快速体验样章' },
          ],
        },
        connected: {
          toggleLabel: '已连接',
          statusBadge: '已连读者 B 的 Runtime · 纯云端',
          libraryHeading: '读者 B 的私密论文与技术笔记',
          actionButton: '切回访客模式',
          runtimeTitle: '读者 B 的 PC Runtime（纯云端配置）',
          routeBadge: '本例使用云模型',
          detail:
            'B 可以读取自己的论文。选用云模型时，发出的选段会交给 B 的服务商。只允许本地执行的任务仍然需要合适的本地模型。',
          books: [
            { id: 'paper-1', tag: '论文', title: 'Raft 共识算法精读批注（PDF）' },
            { id: 'paper-2', tag: '技术笔记', title: '架构评审与基准压测记录' },
            { id: 'paper-3', tag: '待读', title: '多模态检索综述 2026' },
          ],
        },
      },
      coexistBadge: '应用作者的服务',
      coexistText: '如果阅读器有团队批注、会员或订阅，作者仍可用自己的服务器管理。',
    },
  },
  en: {
    dualWindow: {
      stepTag: '01 · Interactive Example',
      title: 'One public URL, two completely separate personal backends',
      lead: 'Two readers open the exact same static site at reader.example. The author stores nobody’s books or keys—each browser connects directly to that person’s own backend.',
      regionLabel: 'Two-window personal backend example: reader.example',
      originHost: 'reader.example',
      originBadge: 'Shared static frontend · Interactive example',
      originCaption: 'Each reader keeps a separate library and credentials in this example.',
      branchCaption: 'One page, two separate computers',
      windowA: {
        userTag: 'Reader A',
        title: 'Reader A’s browser',
        statusBadge: 'Connected to PC Runtime',
        libraryHeading: 'Reader A’s private library',
        modeAriaLabel: 'Switch Reader A’s model route',
        summarizeButton: 'Summarize chapter',
        summarizingButton: 'Reading the chapter…',
        illustrativeBadge: 'Illustrative sample data',
        books: [
          { id: 'ch4', tag: 'History', title: 'River Migrations · Ch. 4', active: true },
          { id: 'novel', tag: 'Novel', title: 'Edge of Stars · Notes', active: false },
          { id: 'essay', tag: 'Essays', title: 'Personal Highlights 2026', active: false },
        ],
        modes: {
          local: {
            label: 'Local model',
            routeBadge: 'On-device · stays local',
            runtimeTitle: 'Reader A’s PC Runtime',
            detail:
              'Summaries and Q&A run directly on Reader A’s primary PC without uploading private notes.',
            hops: ['Ch. 4 text', 'Reader A Runtime', 'Local weights', 'Summary returned'],
            summaryTitle: 'Chapter summary (local model · illustrative)',
            summaryText:
              'When the river changed course, the old docks filled with silt. Traders moved south along the new bank. Markets and inns followed.',
          },
          cloud: {
            label: 'Cloud service',
            routeBadge: 'Reader A’s own cloud quota',
            runtimeTitle: 'Reader A’s PC Runtime',
            detail:
              'A’s provider receives the selected chapter and may charge for use. Runtime keeps the key on A’s computer.',
            hops: ['Ch. 4 text', 'Reader A Runtime', 'User’s cloud API', 'Summary returned'],
            summaryTitle: 'Chapter summary (cloud model · illustrative)',
            summaryText:
              'The earliest evidence of the move appears in inn ledgers. After the river changed course, traders who once stayed on the north bank began booking rooms to the south.',
          },
        },
      },
      windowB: {
        userTag: 'Reader B',
        title: 'Reader B’s browser',
        modeAriaLabel: 'Switch Reader B’s connection state',
        guest: {
          toggleLabel: 'Guest mode',
          statusBadge: 'Signed-out visitor · guest-preview',
          libraryHeading: 'Public sample shelf (no sign-in needed)',
          actionButton: 'Simulate connection',
          runtimeTitle: 'No personal backend connected',
          routeBadge: 'Samples offered by the author',
          detail:
            'The author made this shelf public. Reading private notes or using a personal model requires sign-in and permission.',
          books: [
            { id: 'sample-1', tag: 'Public sample', title: 'A Short History of Open Web Protocols' },
            { id: 'sample-2', tag: 'Public sample', title: 'Field Guide to Digital Typography' },
            { id: 'sample-3', tag: 'Public sample', title: 'Reader Starter Walkthrough' },
          ],
        },
        connected: {
          toggleLabel: 'Connected',
          statusBadge: 'Connected to Reader B · Cloud-only',
          libraryHeading: 'Reader B’s private papers & tech notes',
          actionButton: 'Back to guest view',
          runtimeTitle: 'Reader B’s PC Runtime',
          routeBadge: 'Cloud model in this example',
          detail:
            'B can now read their own papers. Cloud requests send selected passages to B’s provider. Local-only tasks still need a suitable local model.',
          books: [
            { id: 'paper-1', tag: 'Paper', title: 'Raft Consensus · Annotated PDF' },
            { id: 'paper-2', tag: 'Tech notes', title: 'Architecture Review & Benchmarks' },
            { id: 'paper-3', tag: 'Queue', title: 'Multimodal Retrieval Survey 2026' },
          ],
        },
      },
      coexistBadge: 'The author’s own services',
      coexistText:
        'Authors can still run team comments, memberships and subscriptions on their own servers.',
    },
  },
} as const
