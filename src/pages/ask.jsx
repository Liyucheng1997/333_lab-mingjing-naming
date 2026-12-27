import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Plus, Square, Trash2 } from 'lucide-react'
import { CopyButton, ErrorNote, Spinner, cx, go } from '../components/ui.jsx'
import { Markdown } from '../components/markdown.jsx'
import { CHAT_STARTERS, chatSystem } from '../lib/prompts.js'
import { uid, useChat, useStore } from '../lib/store.jsx'

let pending = null
/** 从任意报告进入追问：开一段新对话，把报告带进开场。 */
export function startChat(store, { context = '', title = '', question = '' } = {}) {
  const { profile, chart, setChats } = store
  const conv = { id: uid(), profileId: profile?.id || null, title, topic: title, system: chatSystem(chart, profile, context), messages: [], at: Date.now() }
  setChats((all) => [conv, ...all.filter((c) => c.messages.length)].slice(0, 30))
  pending = { id: conv.id, question }
  go('ask')
}
const textOf = (m) => (typeof m.content === 'string' ? m.content : m.content.filter((b) => b.type === 'text').map((b) => b.text).join(''))

export default function AskPage() {
  const store = useStore(); const { chats, setChats, profile, chart } = store
  const [first] = useState(() => pending)
  const [id, setId] = useState(first?.id || chats.find((c) => c.profileId === (profile?.id || null))?.id || null)
  const [draft, setDraft] = useState(first?.question || '')
  const conv = chats.find((c) => c.id === id)
  const chat = useChat(conv)
  const end = useRef(null); const box = useRef(null)
  useEffect(() => { pending = null; box.current?.focus({ preventScroll: true }) }, [])
  const count = conv?.messages.length || 0
  useEffect(() => { if (count) end.current?.scrollIntoView({ block: 'end' }) }, [id, count, chat.status])
  useEffect(() => { const near = innerHeight + scrollY > document.body.scrollHeight - 220; if (near && chat.text) end.current?.scrollIntoView({ block: 'end' }) }, [chat.text])
  const fresh = () => ({ id: uid(), profileId: profile?.id || null, title: '', system: chatSystem(chart, profile), messages: [], at: Date.now() })
  const send = (text) => { const t = text.trim(); if (!t || chat.busy) return; if (!store.connected) { store.openSettings(true); return } const c = conv || fresh(); setId(c.id); setDraft(''); chat.send(c, t) }
  const list = chats.filter((c) => c.messages.length)
  return <main id="main" className="ask">
    <aside className="ask-list"><button type="button" className="btn btn-block" onClick={() => { setId(null); box.current?.focus() }}><Plus size={16} />新的对话</button>{list.map((c) => <div key={c.id} className={cx('ask-item', c.id === id && 'on')}><button type="button" onClick={() => setId(c.id)}><b>{c.title}</b><small>{new Date(c.at).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</small></button><button type="button" className="icon-btn" aria-label={`删除对话 ${c.title}`} onClick={() => { setChats((all) => all.filter((x) => x.id !== c.id)); if (c.id === id) setId(null) }}><Trash2 size={14} /></button></div>)}</aside>
    <section className="ask-main">
      {!count && <div className="ask-empty"><h1>{conv?.topic || '想问什么？'}</h1><p>{conv?.topic ? '刚才那份报告已经带进来了，直接问就好。' : chart ? `已带上${profile.name || '当前'}的命盘：${chart.pillars.map((p) => p.ganzhi).join(' ')}` : '还没有命盘，先排盘会答得更具体。'}</p>{!conv?.topic && <div className="chips">{CHAT_STARTERS.map((q) => <button type="button" className="chip" key={q} onClick={() => send(q)}>{q}</button>)}</div>}</div>}
      <div className="messages">{conv?.messages.map((m, i) => (m.role === 'user' ? <div key={i} className="me">{textOf(m)}</div> : <article key={i} className="sage"><Markdown text={textOf(m)} /><CopyButton text={textOf(m)} /></article>))}
        {chat.status === 'writing' && <article className="sage"><Markdown text={chat.text} /></article>}
        {chat.status === 'thinking' && <div className="thinking" role="status"><Spinner size={26} />{chat.title || '正在看盘'}</div>}
        {chat.status === 'error' && <ErrorNote error={chat.error} onRetry={chat.retry} />}<div ref={end} className="ask-end" /></div>
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(draft) }}><textarea ref={box} rows={1} value={draft} placeholder="把你的事说具体些" aria-label="输入问题" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft) } }} />{chat.busy ? <button type="button" className="send" onClick={chat.stop} aria-label="停止"><Square size={14} fill="currentColor" /></button> : <button className="send" disabled={!draft.trim()} aria-label="发送"><ArrowUp size={19} /></button>}</form>
    </section>
  </main>
}
