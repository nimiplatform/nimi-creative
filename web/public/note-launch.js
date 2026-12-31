// Only a deliberate copy can move words between the site and the web editor.
// The launch URL is supplied by the current app listing, never by the draft.
export const openingKey = 'nimi:draft:1:opening'
const t = (zh, en) => (document.body.dataset.lang === 'zh' ? zh : en)

export function noteLaunch(root, body, title) {
  const offer = root.querySelector('.note-launch')
  if (!offer) return () => {}
  const link = offer.querySelector('a')
  const copy = offer.querySelector('button')
  const hint = offer.querySelector('small')
  const manual = offer.querySelector('textarea')
  const initial = hint.textContent
  const text = () => [title?.value, body.value].filter(Boolean).join('\n\n')
  const reset = () => {
    const writing = !!text().trim()
    manual.hidden = true
    manual.value = ''
    copy.hidden = !writing
    link.hidden = writing
    const message = writing
      ? t(
          '打开后，在「编辑」栏粘贴。访客草稿会保留在浏览器里。',
          'Paste in the editor after opening. Guest drafts stay in this browser.',
        )
      : initial
    if (hint.textContent !== message) hint.textContent = message
  }
  copy.onclick = async () => {
    const value = text()
    if (!value.trim() || !link.href) return
    copy.disabled = true
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      if (value !== text() || !link.href) return
      copy.hidden = true
      link.hidden = false
      manual.hidden = false
      manual.value = value
      manual.focus()
      manual.select()
      hint.textContent = t(
        '请手动复制选中的文字，再打开 NoteGen 粘贴。',
        'Copy the selection manually, then open NoteGen and paste.',
      )
      return
    } finally {
      copy.disabled = false
    }
    if (value !== text() || !link.href) return
    // Keep the direct link available if this browser blocks a new tab.
    copy.hidden = true
    link.hidden = false
    hint.textContent = t(
      '已复制。请粘贴到「编辑」栏。没打开？再点一次上方链接。',
      'Copied. Paste in the editor. If no tab opened, use the link above.',
    )
    link.click()
  }
  return reset
}
