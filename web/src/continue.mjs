import { t, docs } from './data.mjs'
import { actionLinks, details, join, line, pill } from './view.mjs'

// A change, what remains possible, and a check the reader can perform.
function questions() {
  return [
    [
      'provider',
      t('模型服务明天停了呢？', 'What if my provider cuts off access?'),
      [
        [
          t('能直接接续的：', 'What keeps working: '),
          t(
            '模型与应用、文件相互解耦。在 Home 或应用内的 Nimi Center，可随时为受影响的任务改选其他云端厂商、已就绪的本地模型或 Ollama 等外部执行器，本地文稿与伙伴记忆不会随之丢失，也不影响其他应用的模型选择。',
            'Models are decoupled from your apps and files. In Nimi Home or an app’s Nimi Center, you can switch affected tasks to another cloud provider, a prepared local model or an external executor such as Ollama—without losing local drafts or companion memories, and without changing other apps’ choices.',
          ),
        ],
        [
          t('会受影响的：', 'What stops or needs attention: '),
          t(
            '依赖该停服厂商的新请求会暂停；若工程只存在原服务商云端，Nimi 无法替你取回。更换向量模型时，通常需按应用提示重建索引。',
            'New requests to the unavailable provider stop. If a project exists only on that provider’s cloud, Nimi cannot retrieve it. Switching an embedding model usually requires rebuilding the app’s index.',
          ),
        ],
      ],
      t(
        '用副本试一次你常做的任务。切换模型后，核对结果、引用和保存的内容。',
        'Try a typical task on a copy. After switching models, check the result, citations and saved work.',
      ),
      'guide/continue#model',
      t('查看模型切换与替代方案', 'See model switching & alternatives'),
      '模型服务中断 换模型 停止付费 服务商 provider outage subscription service unavailable',
    ],
    [
      'editor',
      t('换了软件，文件还能改吗？', 'Can I keep editing in another app?'),
      [
        [
          t('能跨软件延续的：', 'What carries across apps: '),
          t(
            '你配好的本地或云端模型、AI 伙伴与授权能力，新应用获准后可直接复用，不必重头搭建；导出为 Markdown、.fig 等通用或开放格式的作品，也能带入兼容工具继续编辑。',
            'Your configured local and cloud models, AI companions and granted capabilities can be reused by a new approved app without starting over. Work exported in open or standard formats such as Markdown or .fig can move to compatible tools for further editing.',
          ),
        ],
        [
          t('属于专业工具的边界：', 'Where each specialized tool draws the line: '),
          t(
            '图层、引用定位、批注与插件效果承载着每款专业软件的独特结构，Nimi 不强行把它们压平为单一格式——两款软件共用同一模型，不代表能无损打开彼此的私有工程。',
            'Layers, citation anchors, annotations and plug-in effects reflect each professional tool’s own domain model. Nimi does not flatten them into a lowest common format—two apps sharing one model cannot automatically open each other’s native projects.',
          ),
        ],
      ],
      t(
        '选定目标工具前，拿一份工作副本导出、改一处并重开保存，就能一眼看清保留了什么。',
        'Before switching tools, export a working copy, edit one detail, save and reopen it in the new app to see exactly what stays editable.',
      ),
      'guide/continue#app',
      t('核对文件导出与工作副本', 'Check exports & working copies'),
      '换软件 工程文件 导出 迁移 工作副本 project editable export import',
    ],
    [
      'partner',
      t('换了聊天窗口，伙伴还记得我吗？', 'Will my companion remember me in another app?'),
      [
        [
          t('能跨窗口延续的：', 'What carries across chat windows: '),
          t(
            '伙伴由本机 Runtime 运行，Cognition 在电脑上保存长期记忆。Nimi Home 和支持会话接续的应用可以连接同一位伙伴，接着上一次已提交的对话继续聊。',
            'Your local Runtime runs your companion, and Cognition stores long-term memory on your computer. Nimi Home and apps that support conversation handoff can resume the same companion’s last committed conversation.',
          ),
        ],
        [
          t('需要满足的条件：', 'Conditions that apply: '),
          t(
            '必须使用同一账号、连接同一台主电脑，且目标应用已获准对话权限——仅仅名字相同不代表是同一伙伴；未发出的草稿留在原窗口，换模型或声音后表达风格也会随之变化。',
            'Continuity requires the same account, the same primary PC and explicit conversation access for that app—a matching character name alone does not make it the same companion. Unsent drafts stay in the original window, and changing models or voices changes style and tone.',
          ),
        ],
      ],
      t(
        '先另存未发出的草稿。换到新窗口后，核对伙伴、会话和最后一条已提交的消息。',
        'Save any unsent drafts separately. In the new window, check the companion, conversation and last committed message.',
      ),
      'guide/continue#partner',
      t('了解伙伴跨应用接续', 'Learn how companions carry across apps'),
      '智能伙伴 记忆 聊天窗口 对话 身份 chat companion memory',
    ],
    [
      'computer',
      t('换设备，或者原电脑坏了呢？', 'What if I switch devices or lose my PC?'),
      [
        [
          t('临时换手机、平板或另一台电脑：', 'Using a phone, tablet or second computer: '),
          t(
            '获准的网页端或 Android 应用可通过端对端 WebRTC 直连在线主电脑，直接调用上面的模型、应用与伙伴，数据不经云端中继，也不必在新设备重装环境。',
            'An approved web or Android app connects directly to your online primary PC over peer-to-peer WebRTC—reusing your models, apps and companions with no cloud relay and no need to reinstall everything on the second device.',
          ),
        ],
        [
          t('主电脑损坏或彻底换机：', 'If your primary PC fails or you replace it: '),
          t(
            '因为 Nimi 坚持本地优先、不自动上传你的硬盘文件与伙伴记忆，账号只管理身份，不提供整机云备份。原电脑损坏或无法开机时，直连会中断，新电脑的恢复取决于你保留的独立备份与导出文件。',
            'Because Nimi is local-first and does not quietly upload your disk files or companion memories to the cloud, your account manages identity rather than full-machine cloud backup. If the primary PC goes down, remote connections stop, and recovery on a new machine depends on your own independent backups and exports.',
          ),
        ],
      ],
      t(
        '重要资料定期留一份在主电脑之外，换机时先在新设备打开试存，再停用旧环境。',
        'Keep copies of important material outside your primary PC; when migrating, verify reading and saving on the new machine before retiring the old one.',
      ),
      'guide/continue#device',
      t('查看换机与恢复指南', 'Read the migration & recovery guide'),
      '换电脑 电脑损坏 换设备 备份 迁移 backup computer loss device',
    ],
    [
      'grant',
      t('撤回一个权限，会影响别的工作吗？', 'Does revoking access interrupt other work?'),
      [
        [
          t('不会波及无关工作：', 'Unrelated work stays untouched: '),
          t(
            'Nimi 按应用和具体操作独立授权。在 Home 撤回某款应用的一项权限，只会即时中止依赖该权限的新操作；其他应用的授权照常保留，此前已经生成并保存的成果也不会被收回。',
            'Permissions are isolated per app and per operation. Revoking an app’s permission in Home immediately stops new actions that depend on it, while other apps keep their own grants and previously saved results remain intact.',
          ),
        ],
        [
          t('影响面更大的例外：', 'Wider changes and limits: '),
          t(
            '如果停用的是多款应用共用的模型服务、停止主电脑 Runtime 或退出账号，依赖它们的任务会一并暂停。撤回只阻止后续访问，无法收回此前已发往第三方服务的内容。',
            'Stopping a shared model service, shutting down your primary PC’s Runtime or signing out affects every task that depends on it. Revocation blocks future access; it cannot recall data already sent to a third-party service.',
          ),
        ],
      ],
      t(
        '可以在平台的授权演示里试着撤回翻译权限，亲眼看看查词和已有译文如何保持不受影响。',
        'Try revoking translation permission in the platform walkthrough to see glossary lookups and existing translations stay unaffected.',
      ),
      'platform#permission',
      t('试一次授权与撤回', 'Try granting and revoking access'),
      '权限 取消授权 撤销 revoke access permission',
    ],
    [
      'identity',
      t('暂时断网和账号失效，有什么区别？', 'Is losing a connection like losing an account?'),
      [
        [
          t('暂时断网（或在线令牌过期）：', 'Temporary outage (or expired online token): '),
          t(
            '只要本机可信身份和应用授权仍有效，就能继续使用已准备好的本地模型和已验证安装的应用的本地功能。云服务、远程直连和账号同步需要联网。恢复连接后，部分操作可能需要用同一账号重新认证。',
            'With a trusted local identity and valid permissions, you can use prepared local models and offline features of verified apps. Cloud services, remote connections and account sync need a network. You may need to sign in again with the same account after reconnecting.',
          ),
        ],
        [
          t('主动退出、切号、吊销或封禁：', 'Signing out, switching accounts, revocation or suspension: '),
          t(
            '属于安全保护机制——为防止设备离手或凭据异常时被继续访问，Runtime 会立即清空本地身份并中止活跃会话与任务。本地数据目录仍留在硬盘上，但受账号隔离保护的资料需恢复有效身份后才能重新打开。',
            'These trigger an immediate security boundary—to protect your local data and compute if a device changes hands or credentials are revoked, Runtime clears local identity and ends active sessions and tasks. Your local data folder stays on disk, but account-scoped data requires restoring a valid identity to reopen.',
          ),
        ],
      ],
      t(
        '遇到连接异常时先保留当前窗口与本地文件，确认是网络波动还是账号状态变化，避免急着卸载或清空目录。',
        'When something interrupts access, keep open windows and local files intact and check whether it is a network drop or an account state change—avoid uninstalling or clearing folders in a hurry.',
      ),
      'guide/continue#account',
      t('按当前状态排查', 'Troubleshoot by current state'),
      '不能登录 无法登录 封禁 停用 登录失败 离线 断网 account suspended cannot sign in offline',
    ],
    [
      'shutdown',
      t('如果有一天，Nimi 也停了呢？', 'What if Nimi itself shuts down?'),
      [
        [
          t('留在你电脑上的：', 'What stays on your computer: '),
          t(
            '已下载的模型权重、本地应用数据与伙伴记忆保存在主电脑上。本机身份和授权仍有效、依赖已就绪时，可以离线运行本地模型、使用已验证安装的应用的本地功能或与本机伙伴对话。自己配置的云端 API 仍需联网，并取决于服务商和你的访问权限。',
            'Downloaded models, local app data and companion memories stay on your primary PC. With valid local access and the required dependencies, you can run local models, use offline features of verified apps and chat with local companions. Your own cloud APIs still require a network, a working provider and valid credentials.',
          ),
        ],
        [
          t('会随线上服务中断的：', 'What stops with online services: '),
          t(
            '新设备登录与重新认证、网页和手机远程直连、官方目录安装更新，以及跨设备的伙伴身份延续，目前无法保证停服后继续可用。',
            'Signing in on a new device, signing back in after signing out, remote web or mobile connections, catalog installs and updates, and carrying a companion’s identity across devices—we cannot guarantee those after a shutdown.',
          ),
        ],
        [
          t('开源与边界：', 'Open source and its limits: '),
          t(
            'Nimi Home 桌面端、Runtime、Cognition 与 SDK 的源码可供审查与维护。各款应用的源码和许可见应用详情。个人文件需要单独备份。',
            'You can inspect and maintain the source for desktop Nimi Home, Runtime, Cognition and the SDK. Check individual app listings for source and license details. Back up your files separately.',
          ),
        ],
      ],
      t(
        '随时为重要作品导出通用格式原件，并用另一款工具改存一次，主动权就一直在你手里。',
        'Export an independent copy of important work in a standard format and test saving an edit in another tool—you can keep that agency today.',
      ),
      'guide/leave',
      t('如何带走作品和数据', 'Take your work and data with you'),
      '停服 离开 Nimi 不再运营 退出 迁出 离线 本地数据 shutdown leaving nimi exit service ends offline local data',
    ],
  ]
}
const bodyText = (body) => (Array.isArray(body) ? body.map(([k, v]) => k + v).join(' ') : body)
const bodyHtml = (body) =>
  Array.isArray(body)
    ? join(body, ([k, v]) => `<p class="life-point"><strong>${k}</strong>${v}</p>`)
    : `<p>${body}</p>`
export function continuityIndex() {
  return questions().map(([id, title, body, , , , tags]) => ({
    path: 'trust#change-' + id,
    title,
    desc: bodyText(body),
    tags,
    kind: t('信任与选择', 'Trust and choice'),
    group: 'site',
  }))
}
export function continuity() {
  return `<section class="life-check" id="continuity"><div class="wrap block">
 <div class="life-check-head"><div><span class="eyebrow">${t('当条件改变时', 'When things change')}</span>
 <h2>${t('明天，能接着做吗？', 'Can I still work tomorrow?')}</h2></div>
 <p>${t('先想一件你不愿意丢掉的工作。再选一个可能发生的变化。', 'Think of a project you want to keep. Pick one thing that might change.')}</p></div>
 <div class="life-check-list">${join(questions(), ([id, h, body, test, target, label]) => details(h, `${bodyHtml(body)}<p class="try-check">${test}</p><div class="actions">${line(target.startsWith('guide/') ? docs + target : target, label)}</div>`, 'change-' + id))}</div>
 <div class="actions">${pill('works/paper-plane', t('随手写，试着留下一句话', 'Write a line to keep'), '')}${actionLinks(
    line('philosophy#continuity-dimensions', t('延续的五个维度', 'Five kinds of continuity')),
  )}</div>
 </div></section>`
}
