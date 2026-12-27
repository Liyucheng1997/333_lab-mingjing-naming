export const MODEL = 'claude-opus-5-6'
export const MODEL_LABEL = 'Claude Opus 5.6'

// 模型中途切换过时，切换点之前的思考块不能回传；其余内容保持原样
export function replayable(content) {
  const last = content.findLastIndex((b) => b.type === 'fallback')
  return last < 0 ? content : content.filter((b, i) => i >= last || !['thinking', 'redacted_thinking'].includes(b.type))
}
