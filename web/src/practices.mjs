import { t, caps } from './data.mjs'
import { esc, join } from './view.mjs'
export const profile = (a) => a.technical?.safety_profile || a.web?.safety_profile
const words = () => ({
  purchase: t('购买', 'Purchases'),
  subscription: t('订阅', 'Subscriptions'),
  advertising: t('广告', 'Advertising'),
  'usage-analytics': t('使用分析', 'Usage analytics'),
  health: t('健康信息', 'Health'),
  contacts: t('联系人', 'Contacts'),
  biometric: t('生物识别信息', 'Biometric data'),
  financial: t('财务信息', 'Financial data'),
  'government-identifier': t('政府签发的身份标识', 'Government IDs'),
  'precise-location': t('精确位置', 'Precise location'),
  'unmoderated-shared-content': t('未审核的分享内容', 'Unmoderated shared content'),
  'sexual-content': t('性相关内容', 'Sexual content'),
  violence: t('暴力内容', 'Violence'),
  'strong-language': t('粗俗语言', 'Strong language'),
  'medical-diagnosis-treatment': t('医疗诊断与治疗', 'Medical diagnosis and treatment'),
  'biometric-identification': t('生物特征识别', 'Biometric identification'),
  public: t('公开', 'Public'),
  private: t('私下', 'Private'),
  optional: t('可选', 'Optional'),
  none: t('无', 'None'),
  required: t('必需', 'Required'),
  adult: t('限成年人', 'Adults only'),
  general: t('一般受众', 'General'),
})
const describe = (x) => words()[x] || x
function declared(values) {
  return values?.length ? values.map(describe).join(' · ') : t('未列出', 'None listed')
}
export function dataRows(a) {
  const d = profile(a),
    p = d?.data_practices
  if (!p) return []
  return [
    [
      t('适用人群', 'Audience'),
      a.id === 'parentos' ? t('面向家长（成年监护人）', 'For parents (adult caregivers)') : describe(d.intended_audience),
    ],
    [t('内容提示', 'Content descriptors'), declared(d.content_descriptors)],
    [t('敏感数据类别', 'Sensitive data categories'), declared(p.sensitive_data_categories)],
    [t('高影响决策用途', 'High-impact uses'), declared(d.high_impact_decision_uses)],
    [t('使用统计', 'Telemetry'), declared(p.telemetry)],
    [t('商业功能', 'Commercial features'), declared(p.commercial_features)],
    [t('用户内容分享', 'Content sharing'), describe(p.user_content_sharing)],
  ]
}
export function quickChecks(a) {
  const p = profile(a)?.data_practices
  if (!p) return ''
  const flags = [
    p.third_party_account === 'required' && t('需要第三方账号', 'Third-party account required'),
    ...p.commercial_features.map(describe),
    ...p.telemetry.map(describe),
    p.sensitive_data_categories.length && t('涉及敏感资料', 'Sensitive data categories'),
  ].filter(Boolean)
  return flags.length
    ? `<a class="flags" href="#permissions">${t('发行方声明', 'Publisher declaration')} · ${esc(flags.join(' / '))} ↘</a>`
    : ''
}
export function comparisonRows(a) {
  const p = profile(a)?.data_practices
  const slots = a.technical?.ai_slots
  return [
    [
      t('网页入口', 'Web access'),
      a.guest
        ? t('网页直开', 'Browser-ready')
        : a.canOpenWeb
          ? a.webInfo.mode === 'pc-app-tunnel'
            ? t('需登录并保持电脑端应用运行', 'Sign in and keep desktop app running')
            : t('需登录并连接主电脑', 'Sign in and connect to PC')
          : a.web
            ? t('暂未开放', 'Unavailable')
            : t('无网页版', 'No web edition'),
    ],
    [
      t('网页版必需能力', 'Required web capabilities'),
      a.webInfo?.slots
        .filter((s) => s.required)
        .map((s) => caps[s.capabilityContract]?.name || s.capabilityContract)
        .join(' · ') || (a.web ? t('未列必需项', 'No required models listed') : '—'),
    ],
    [
      t('桌面版必需能力', 'Required desktop capabilities'),
      slots?.length
        ? slots
            .filter((s) => s.required)
            .map((s) => caps[s.capability_contract]?.name || s.capability_contract)
            .join(' · ') || t('未列必需项', 'No required models listed')
        : t('无桌面声明', 'No desktop declaration'),
    ],
    [t('第三方账号', 'Third-party account'), p ? describe(p.third_party_account) : '—'],
    [t('商业功能', 'Commercial features'), declared(p?.commercial_features)],
    [t('敏感数据类别', 'Sensitive data categories'), declared(p?.sensitive_data_categories)],
    [t('使用统计', 'Telemetry'), declared(p?.telemetry)],
  ]
}
export function setupClass(a) {
  const p = profile(a)?.data_practices
  const slots = a.technical?.ai_slots
  return [
    p?.third_party_account === 'none' && 'noaccount',
    p?.third_party_account === 'required' && 'needaccount',
    slots && !slots.some((s) => s.required) && 'optional',
    slots?.some((s) => s.required) &&
      slots.filter((s) => s.required).every((s) => s.capability_contract === 'text.generate') &&
      'text',
  ]
    .filter(Boolean)
    .join(' ')
}
