// 模拟 Messages API：按请求里的 JSON Schema 生成占位内容并逐段流式返回，用于界面测试
import http from 'node:http'

const FILL = '日主有根而食神透出，做事有章法，也愿意把话讲清楚。逢合则聚，逢冲则动，宜先稳住节奏，再图开展。这一点在月令上看得最明白，平日里也常常体现出来。'
const text = (desc = '') => {
  const n = Number(/(\d+)\s*字/.exec(desc)?.[1]) || (/一到|两到|四字以内|二到四/.test(desc) ? 4 : 0) || (/七言/.test(desc) ? 7 : 0) || 14
  if (/可用时留空/.test(desc)) return ''
  return FILL.repeat(4).replace(/，$/, '').slice(0, n)
}
const COUNT = { 八: 8, 六: 6, 五: 5, 四: 4, 三: 3, 十: 12 }
function fill(s, path, ctx) {
  if (s.enum) return s.enum[(path.at(-2) ?? 0) % s.enum.length] ?? s.enum[0]
  if (s.type === 'object') return Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, fill(v, [...path, k], ctx)]))
  if (s.type === 'array') { const key = path.at(-1); const n = key === 'points' && s.items.properties?.x ? (path.at(-2) % 3 === 0 ? 5 : 1) : COUNT[(/[八六五四三十]/.exec(s.description || '') || [])[0]] || 2; return Array.from({ length: n }, (_, i) => fill(s.items, [...path, i], ctx)) }
  if (s.type === 'boolean') return true
  if (s.type === 'integer') {
    const key = path.at(-1); const i = path.findLast((x) => typeof x === 'number') ?? 0; const m = path.filter((x) => typeof x === 'number')[0] ?? 0
    if (key === 'x') return Math.round(ctx.w * (0.25 + 0.12 * (m % 5) + 0.05 * i)); if (key === 'y') return Math.round(ctx.h * (0.2 + 0.1 * m + 0.03 * i))
    if (key === 'index') return i + 1; if (key === 'year') return 2027 + i * 3; if (key === 'from') return 1995 + i * 22; if (key === 'to') return 2016 + i * 22
    return 58 + ((i * 17) % 38)
  }
  if (path.at(-1) === 'given') return ['知远', '昭宁', '景桐', '予岑', '沐言', '书钰', '若棠', '清越'][path.at(-2)]
  if (path.at(-1) === 'english') return ['Miles', 'Clara', 'Jaden', 'Ethan', 'Milo', 'Pearl', 'Hazel', 'River'][path.at(-2)]
  return text(s.description)
}

export function startMock({ delay = 4, port = 0 } = {}) {
  const requests = []; const state = { mode: 'ok' }
  const server = http.createServer(async (req, res) => {
    res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', '*, x-api-key, anthropic-beta, anthropic-version, content-type, anthropic-dangerous-direct-browser-access, authorization, ' + (req.headers['access-control-request-headers'] || '')); res.setHeader('access-control-allow-methods', '*')
    if (req.method === 'OPTIONS') { res.writeHead(204).end(); return }
    let raw = ''; for await (const c of req) raw += c
    const json = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
    if (state.mode === 'auth') return json(401, { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } })
    if (req.url.startsWith('/v1/models')) return json(200, { type: 'model', id: 'claude-opus-5-6', display_name: 'Claude Opus 5.6', created_at: '2026-01-01T00:00:00Z' })
    const body = JSON.parse(raw); requests.push({ headers: req.headers, body, url: req.url })
    const image = body.messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).find((b) => b.type === 'text' && /宽 (\d+) 像素、高 (\d+)/.test(b.text))
    const [, w, h] = image ? /宽 (\d+) 像素、高 (\d+)/.exec(image.text).map(Number) : [0, 1000, 1000]
    const schema = body.output_config.format?.schema
    const out = schema ? JSON.stringify(fill(schema, [], { w, h })) : `**先说结论**：${FILL}\n\n## 依据\n\n- 月令得气\n- 食神透干\n\n1. 先稳住\n2. 再开展\n\n${FILL}`
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const send = (e) => res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`)
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    send({ type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1800, output_tokens: 1 } } })
    send({ type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } })
    for (const t of ['推敲月令与格局\n', '', '比对大运与流年\n']) { send({ type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: t } }); await wait(delay * 20) }
    send({ type: 'content_block_delta', index: 0, delta: { type: 'signature_delta', signature: 'sig' } }); send({ type: 'content_block_stop', index: 0 })
    if (state.mode !== 'refusal') {
      send({ type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } })
      const cut = state.mode === 'schema' ? out.slice(0, out.length / 2) : out
      for (let i = 0; i < cut.length; i += 60) { if (res.destroyed) return undefined; send({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text: cut.slice(i, i + 60) } }); await wait(delay) }
      send({ type: 'content_block_stop', index: 1 })
    }
    send({ type: 'message_delta', delta: { stop_reason: { refusal: 'refusal', schema: 'schema_enforcement_failed' }[state.mode] || 'end_turn', stop_sequence: null }, usage: { output_tokens: 2400 } })
    send({ type: 'message_stop' }); res.end()
    return undefined
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, requests, state, close: () => { server.closeAllConnections(); server.close() } })))
}
