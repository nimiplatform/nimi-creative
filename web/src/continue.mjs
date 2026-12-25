import { t, docs } from './data.mjs'
import { copy, details, join, line, pill } from './view.mjs'

// A change, what remains possible, and a check the reader can perform.
function questions() {
  return [
    [
      'provider',
      t('模型服务明天停了呢？', 'What if my provider cuts off access?'),
      t(
        '依赖那项服务的新请求会停。能否打开昨天的文稿，取决于应用把它放在哪里、打开时是否另需登录。Nimi 可以为支持的任务改选相容模型，无法替你取回只在原服务里的一份工程。',
        'New requests to that provider stop. The app decides where yesterday’s draft lives and whether opening it requires another sign-in. Nimi can route supported tasks to a compatible model. It cannot retrieve a project held only by the previous service.',
      ),
      t(
        '拿一份副本试着改一句，再换模型。若换的是向量模型，先确认索引能重建。',
        'Edit a copy before switching. For an embedding model, check that you can rebuild the index.',
      ),
      'guide/continue#model',
      t('检查替代方案', 'Check alternatives'),
      '模型服务中断 换模型 停止付费 服务商 provider outage subscription service unavailable',
    ],
    [
      'editor',
      t('换了软件，文件还能改吗？', 'Can I keep editing in another app?'),
      t(
        '图片可以保留成稿，却没有图层。笔记正文可以导出，引用、附件和批注却可能分开保存。不同应用即使共用一个模型，也不一定能打开彼此的工程。',
        'A flattened image keeps the picture but loses the layers. Exported notes may leave references, files and comments behind. Even apps using the same model may have incompatible project formats.',
      ),
      t(
        '在目标软件里改一处，另存，关闭后再打开。核对引用、布局与可编辑的部分。',
        'Change one detail in the destination app. Save, close and reopen. Check references, layout and what you can still edit.',
      ),
      'guide/continue#app',
      t('验证工作副本', 'Test your copy'),
      '换软件 工程文件 导出 迁移 工作副本 project editable export import',
    ],
    [
      'partner',
      t('换了聊天窗口，伙伴还记得我吗？', 'Will my companion remember me in another app?'),
      t(
        '在同一台主电脑上，获准的兼容聊天应用可以接续同一伙伴已提交的会话。新窗口里的同名角色未必是同一个伙伴。记忆、声音和回复风格也有各自的条件。',
        'An approved, compatible chat app can resume a committed conversation with the same companion on the same PC. A matching character name does not establish identity. Memory, voice and tone depend on separate choices.',
      ),
      t(
        '先用一段无隐私的对话核对最后一条已提交消息，另存未发草稿。',
        'Check the last committed message in a non-sensitive exchange. Save unsent drafts separately.',
      ),
      'guide/continue#partner',
      t('接续同一段对话', 'Resume the conversation'),
      '智能伙伴 记忆 聊天窗口 对话 身份 chat companion memory',
    ],
    [
      'computer',
      t('换设备，或者原电脑坏了呢？', 'What if I switch devices or lose my PC?'),
      t(
        '另一台设备可以经授权连接在线主电脑。原电脑损坏时，这条路也会断。账号绑定不提供整机备份。没有第二份材料，就无法保证能恢复。',
        'An approved device can connect to a reachable PC. If that computer fails, the connection goes with it. Account binding supplies no full backup. Recovery depends on what survived elsewhere.',
      ),
      t(
        '旧电脑还在时，把副本放到独立位置，在第二台设备试读和保存。',
        'While the old computer still works, keep a separate copy and test a save on a second device.',
      ),
      'guide/continue#device',
      t('准备换机与恢复', 'Plan for device failure'),
      '换电脑 电脑损坏 换设备 备份 迁移 backup computer loss device',
    ],
    [
      'grant',
      t('撤回一个权限，会影响别的工作吗？', 'Does revoking access interrupt other work?'),
      t(
        '撤回一项独立授权会影响依赖它的操作。其他应用自己的授权可以保留。共用的服务停止、账号退出，影响面则可能更大。已经交付的结果不会被自动收回。',
        'Revoking one permission affects operations that depend on it. Other apps can retain separate permissions. Stopping a shared service or signing out can affect more than one task. Delivered results are not recalled.',
      ),
      t(
        '在示例里撤回翻译权限，看看查词和已经得到的译文。',
        'Try revoking translation in the walkthrough. Check the glossary and the earlier translation.',
      ),
      'platform#permission',
      t('试一次撤回', 'Try revocation'),
      '权限 取消授权 撤销 revoke access permission',
    ],
    [
      'identity',
      t('暂时断网和账号失效，有什么区别？', 'Is losing a connection like losing an account?'),
      t(
        '暂时离线时，可信登录、有效授权和已准备好的本地依赖可以支持部分工作。主动退出、切换账号、确认吊销或封禁会中止本地任务和应用会话。文件仍在硬盘上，也可能需要身份才能重新打开。',
        'A trusted local identity, valid permissions and prepared dependencies can support some offline work. Signing out, switching accounts, confirmed revocation or suspension ends local tasks and app sessions. Files on disk can still require an identity to reopen.',
      ),
      t(
        '遇到异常先保留现场，核对同一账号的状态。不要用注销账号来测试。',
        'Preserve any open work and check the account status. Never test this by deleting an account.',
      ),
      'guide/continue#account',
      t('按当前状态排查', 'Identify the interruption'),
      '不能登录 无法登录 封禁 停用 登录失败 离线 断网 account suspended cannot sign in offline',
    ],
    [
      'shutdown',
      t('如果有一天，Nimi 也停了呢？', 'What if Nimi itself shuts down?'),
      t(
        '我们目前无法保证届时可重新登录、恢复授权、重装应用或延续伙伴身份。已经独立保存并用其他工具验证过的文件，对 Nimi 服务的依赖最少。开源能让人检查和维护部分软件，不能代替服务和数据备份。',
        'We cannot guarantee future sign-in, renewal of permissions, software installation or continuity of a companion’s identity. Files already saved and tested in independent tools have the fewest dependencies on Nimi. Open code can help people inspect and maintain software. It cannot preserve a hosted service or back up your work.',
      ),
      t(
        '在账号和原应用仍然可用时，试着离开一次，保留原件。',
        'While your account and tools still work, rehearse leaving with a copy. Keep the original.',
      ),
      'guide/leave',
      t('如果有一天，你决定离开 Nimi', 'If you decide to leave Nimi'),
      '停服 离开 Nimi 不再运营 退出 迁出 shutdown leaving nimi exit service ends',
    ],
  ]
}
export function continuityIndex() {
  return questions().map(([id, title, desc, , , , tags]) => ({
    path: 'trust#change-' + id,
    title,
    desc,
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
 <div class="life-check-list">${join(questions(), ([id, h, body, test, target, label]) => details(h, `<p>${body}</p><p class="try-check">${test}</p><div class="actions">${line(target.startsWith('guide/') ? docs + target : target, label)} ${copy(t('分享这个问题', 'Share question'), 'change-' + id)}</div>`, 'change-' + id))}</div>
 <div class="actions">${pill('works/paper-plane', t('用一页校样试试', 'Try a yearbook page'))}${line(docs + 'guide/leave', t('离开 Nimi 前', 'Before you leave'))}${line('philosophy#continuity-dimensions', t('延续的五个维度', 'Five kinds of continuity'))}</div>
 </div></section>`
}
