// 浏览器直连 Claude。密钥由使用者自己填写，只存在本机浏览器，绝不写进代码或构建产物。
import Anthropic from '@anthropic-ai/sdk'
import { MODEL, MODEL_LABEL } from './model.js'
import { parsePartial } from './partial-json.js'

const BETAS = ['server-side-fallback-2026-07-01', 'thinking-display-titles-2026-12-01']
const PRICE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 } // 美元 / 百万 token

export class ReadingError extends Error {
  constructor(message, { kind = 'other', detail = '' } = {}) { super(message); this.kind = kind; this.detail = detail }
}

function client({ apiKey, baseURL }) {
  return new Anthropic({ apiKey, ...(baseURL ? { baseURL } : {}), dangerouslyAllowBrowser: true })
}

function explain(error) {
  if (error instanceof ReadingError) return error
  if (error instanceof Anthropic.APIUserAbortError) return new ReadingError('已停止推演', { kind: 'abort' })
  const detail = error?.error?.error?.message || error?.message || ''
  if (error instanceof Anthropic.AuthenticationError) return new ReadingError('API 密钥无效或已失效，请在设置里检查', { kind: 'auth', detail })
  if (error instanceof Anthropic.PermissionDeniedError) return new ReadingError('这个密钥没有调用该模型的权限', { kind: 'auth', detail })
  if (error instanceof Anthropic.NotFoundError) return new ReadingError(`当前账户或接口地址找不到 ${MODEL}`, { kind: 'config', detail })
  if (error instanceof Anthropic.RateLimitError) return new ReadingError('请求太频繁，稍等片刻再试', { kind: 'rate', detail })
  if (error instanceof Anthropic.BadRequestError) {
    if (/credit balance/i.test(detail)) return new ReadingError('账户余额不足，请到 Claude Console 充值', { kind: 'billing', detail })
    return new ReadingError('请求没有被接受', { kind: 'bad', detail })
  }
  if (error instanceof Anthropic.APIConnectionError) return new ReadingError('连不上 Claude，请检查网络或代理设置', { kind: 'network', detail })
  if (error instanceof Anthropic.APIError) return new ReadingError(error.status >= 500 || error.status === 529 ? 'Claude 暂时繁忙，稍后再试' : '推演中断了，请重试', { kind: 'server', detail })
  return new ReadingError('推演中断了，请重试', { detail })
}

export function costOf(usage) {
  if (!usage) return 0
  return ((usage.input_tokens || 0) * PRICE.input + (usage.output_tokens || 0) * PRICE.output + (usage.cache_read_input_tokens || 0) * PRICE.cacheRead + (usage.cache_creation_input_tokens || 0) * PRICE.cacheWrite) / 1e6
}

/**
 * 一次推演。传 schema 时返回结构化结果，并通过 onPartial 持续给出已收到的部分。
 */
export async function consult({ settings, system, messages, schema, effort, maxTokens = 32000, signal, onTitle, onText, onPartial }) {
  if (!settings?.apiKey) throw new ReadingError('还没有连接 Claude', { kind: 'nokey' })
  let stop = () => {}
  try {
    const stream = client(settings).beta.messages.stream({
      model: MODEL,
      max_tokens: maxTokens,
      betas: BETAS,
      fallbacks: 'default',
      thinking: { type: 'adaptive', display: 'titles' },
      cache_control: { type: 'ephemeral' },
      output_config: { effort: effort || settings.effort || 'medium', ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
      system,
      messages,
    }, { signal })

    let text = ''; let frame = 0; let open = true
    stop = () => { open = false }
    // 收完之后排队中的那一帧要作废，否则会把“完成”改回“进行中”
    const flush = () => { frame = 0; if (!open) return; if (schema) { const v = parsePartial(text); if (v && typeof v === 'object') onPartial?.(v) } else onText?.(text) }
    const schedule = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16)
    for await (const event of stream) {
      if (event.type !== 'content_block_delta') continue
      if (event.delta.type === 'thinking_delta') { const title = event.delta.thinking.trim(); if (title) onTitle?.(title.split('\n').at(-1)) }
      if (event.delta.type === 'text_delta') { text += event.delta.text; if (!frame) frame = schedule(flush) }
    }
    open = false
    const message = await stream.finalMessage()
    if (message.stop_reason === 'refusal') throw new ReadingError('Claude 没有回答这个问题，换个问法再试', { kind: 'refusal', detail: message.stop_details?.explanation || '' })
    if (message.stop_reason === 'max_tokens') throw new ReadingError('内容过长被截断了，请重试或把推演深度调低一档', { kind: 'length' })
    if (message.stop_reason === 'schema_enforcement_failed') throw new ReadingError('这次结果格式不完整，请重试', { kind: 'schema' })

    const usage = { ...message.usage, cost: costOf(message.usage) }
    const full = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
    if (!schema) return { text: full, content: message.content, usage }
    let data
    try { data = JSON.parse(full) } catch { throw new ReadingError('这次结果格式不完整，请重试', { kind: 'schema' }) }
    return { data, usage }
  } catch (error) {
    stop()
    throw explain(error)
  }
}

// 列模型不计费，用来验证密钥与网络
export async function verify(settings) {
  try {
    const info = await client(settings).models.retrieve(MODEL)
    return info.display_name || MODEL_LABEL
  } catch (error) { throw explain(error) }
}
