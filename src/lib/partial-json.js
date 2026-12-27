// 容错解析尚未收完的 JSON，用来一边接收一边把报告画出来。
export function parsePartial(text) {
  let i = 0
  const END = Symbol('end')
  const ws = () => { while (i < text.length && ' \n\r\t'.includes(text[i])) i++ }

  function string() {
    i++
    let out = ''
    while (i < text.length) {
      const c = text[i]
      if (c === '"') { i++; return { value: out, done: true } }
      if (c === '\\') {
        const n = text[i + 1]
        if (n === undefined) { i = text.length; break }
        if (n === 'u') {
          const hex = text.slice(i + 2, i + 6)
          if (hex.length < 4) { i = text.length; break }
          out += String.fromCharCode(parseInt(hex, 16)); i += 6
        } else { out += { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' }[n] ?? n; i += 2 }
      } else { out += c; i++ }
    }
    return { value: out, done: false }
  }

  function value() {
    ws()
    const c = text[i]
    if (c === undefined) return END
    if (c === '"') return string().value
    if (c === '{') {
      i++; const obj = {}
      for (;;) {
        ws()
        if (i >= text.length) return obj
        if (text[i] === '}') { i++; return obj }
        if (text[i] === ',') { i++; continue }
        if (text[i] !== '"') return obj
        const key = string()
        if (!key.done) return obj
        ws()
        if (text[i] !== ':') return obj
        i++
        const v = value()
        if (v === END) return obj
        obj[key.value] = v
      }
    }
    if (c === '[') {
      i++; const arr = []
      for (;;) {
        ws()
        if (i >= text.length) return arr
        if (text[i] === ']') { i++; return arr }
        if (text[i] === ',') { i++; continue }
        const before = i; const v = value()
        if (v === END || i === before) return arr
        arr.push(v)
      }
    }
    const m = /^[^\s,\]}]+/.exec(text.slice(i))
    if (!m) return END
    i += m[0].length
    const finished = i < text.length
    if (m[0] === 'true') return true
    if (m[0] === 'false') return false
    if (m[0] === 'null') return null
    const n = Number(m[0])
    // 数字没收完时先不显示，避免 8 → 85 的跳动
    return finished && Number.isFinite(n) ? n : END
  }

  const v = value()
  return v === END ? null : v
}
