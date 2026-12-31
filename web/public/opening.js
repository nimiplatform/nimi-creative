import { noteLaunch, openingKey } from './note-launch.js'

const root = document.querySelector('.paper-invite')
const $ = (selector) => root.querySelector(selector)
const t = (zh, en) => (document.body.dataset.lang === 'zh' ? zh : en)
const field = $('#opening-line')
const picker = $('[data-prompt-picker]')
const prompts = [...root.querySelectorAll('[data-prompt-id]')]
const desk = $('.letter-actions a')
const destination = desk.href
const state = $('#opening-state')
const updateLaunch = noteLaunch(root, field)
let stored = true

function show() {
  for (const el of prompts) el.hidden = el.dataset.promptId !== picker.value
  const target = new URL(destination)
  if (stored && field.value.trim()) target.searchParams.set('from', 'opening')
  else target.searchParams.set('prompt', picker.value)
  desk.href = target.href
  const message = !field.value
    ? ''
    : stored
      ? t('只在当前标签页暂存。', 'Kept in this tab only.')
      : t('这句话无法暂存，离开前请先复制。', 'This line could not be saved. Copy it before leaving.')
  if (state.textContent !== message) state.textContent = message
}

function save() {
  try {
    if (field.value)
      sessionStorage.setItem(openingKey, JSON.stringify({ prompt: picker.value, body: field.value }))
    else sessionStorage.removeItem(openingKey)
    stored = true
  } catch {
    stored = false
  }
  show()
}

function restore() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(openingKey))
    field.value = typeof draft?.body === 'string' ? draft.body : ''
    if (prompts.some((el) => el.dataset.promptId === draft?.prompt)) picker.value = draft.prompt
  } catch {
    stored = false
  }
  show()
  updateLaunch()
}

field.oninput = () => {
  updateLaunch()
  save()
}
picker.onchange = save
$('[data-next-prompt]').onclick = () => {
  picker.selectedIndex = (picker.selectedIndex + 1) % prompts.length
  save()
}
desk.onclick = (event) => {
  if (stored || !field.value) return
  if (
    window.confirm(
      t(
        '这句话无法自动带到创作页。要继续打开吗？如需保留文字，请先取消并手动复制。',
        'This browser cannot keep your line for Create. Continue if you have copied it?',
      ),
    )
  )
    return
  event.preventDefault()
  field.focus()
  field.select()
}
restore()
window.addEventListener('pageshow', (event) => {
  if (event.persisted && stored) restore()
})
