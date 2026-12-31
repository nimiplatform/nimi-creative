export function cardLines(ctx, value, width, max) {
  let clipped = false
  let line = '',
    rows = []
  const tokens = value.trim().match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*|\r?\n|./gu) || []
  for (const token of tokens) {
    if (rows.length >= max) {
      clipped = true
      break
    }
    if (token === '\n') {
      rows.push(line)
      line = ''
      continue
    }
    if (ctx.measureText(line + token).width <= width) {
      line += token
      continue
    }
    if (line) rows.push(line.trimEnd())
    line = token.trimStart()
    if (ctx.measureText(line).width > width) {
      const chars = Array.from(line)
      line = ''
      for (const c of chars) {
        if (ctx.measureText(line + c).width > width) {
          rows.push(line)
          line = ''
        }
        line += c
      }
    }
  }
  if (line) rows.push(line.trimEnd())
  // A short final line in Chinese is often the last character and a full stop.
  // Rebalance adjacent lines only within a paragraph and keep punctuation attached.
  if (!value.includes('\n')) {
    for (let i = rows.length - 1; i > 0; i--) {
      const prev = Array.from(rows[i - 1])
      if (!prev.some((c) => /\p{Script=Han}/u.test(c))) continue
      while (
        prev.length > 4 &&
        (/^[，。？！、：；）」”》]/.test(rows[i]) || Array.from(rows[i]).length < 5)
      ) {
        let count = 1
        while (count < prev.length && /[，。？！、：；）」”》]/.test(prev.at(-count))) count++
        const piece = prev.slice(-count).join('')
        if (
          count === prev.length ||
          /[a-z0-9]/i.test(piece) ||
          ctx.measureText(piece + rows[i]).width > width
        )
          break
        rows[i] = piece + rows[i]
        prev.splice(-count)
      }
      if (prev.length) rows[i - 1] = prev.join('')
    }
  }
  if (rows.length > max) {
    clipped = true
    rows = rows.slice(0, max)
    rows[max - 1] =
      Array.from(rows[max - 1])
        .slice(0, -1)
        .join('') + '…'
  }
  return { rows, clipped }
}

export function download(blob, name) {
  const a = document.createElement('a')
  a.download = 'Nimi-' + name
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 8000)
}
