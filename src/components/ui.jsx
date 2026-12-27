import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Copy, MessageCircle, Printer, RefreshCw, Share2, Square, X } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { MODEL_LABEL } from '../lib/model.js'

export const go = (path) => { location.hash = `#/${path}` }
export const cx = (...a) => a.filter(Boolean).join(' ')
export const clamp100 = (n) => Math.max(0, Math.min(100, Number(n) || 0))

export function Page({ title, lead, actions, children, wide }) {
  return <main className={cx('page', wide && 'page-wide')} id="main">
    <header className="page-head"><div><h1>{title}</h1>{lead && <p>{lead}</p>}</div>{actions && <div className="page-actions">{actions}</div>}</header>
    {children}
  </main>
}

export function Segmented({ options, value, onChange, label }) {
  return <div className="seg" role="radiogroup" aria-label={label}>{options.map((o) => {
    const [v, text] = Array.isArray(o) ? o : [o, o]
    return <button type="button" role="radio" aria-checked={v === value} key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{text}</button>
  })}</div>
}
export function Switch({ checked, onChange, label, note }) {
  return <label className="switch-row"><span><b>{label}</b>{note && <small>{note}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} /></label>
}

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    return () => { if (el?.open) el.close() }
  }, [])
  return <dialog ref={ref} className={cx('modal', wide && 'modal-wide')} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => { if (e.target === ref.current) onClose() }}>
    <div className="modal-body"><header><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="关闭"><X size={18} /></button></header>{children}</div>
  </dialog>
}

function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  return <span className="num">{Math.max(0, Math.round((now - since) / 1000))} 秒</span>
}
export const Spinner = ({ size = 34 }) => <svg className="spinner" width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
  <circle r="17" /><g>{Array.from({ length: 28 }, (_, i) => <line key={i} x1="0" y1="-16.5" x2="0" y2={i % 7 ? -14 : -10} transform={`rotate(${(i * 360) / 28})`} />)}</g><circle r="1.6" className="dot" />
</svg>

export function Progress({ reading, label = '正在推演' }) {
  return <div className="progress" role="status"><Spinner /><div><b>{reading.status === 'writing' ? '正在落笔' : reading.title || label}</b><small>{reading.status === 'writing' ? '边写边显示，可以先看' : '切到别的页面也会继续'} · <Elapsed since={reading.startedAt} /></small></div><button type="button" className="btn btn-sm" onClick={reading.stop}><Square size={11} fill="currentColor" />停止</button></div>
}

export function ErrorNote({ error, onRetry }) {
  const { openSettings } = useStore()
  const setup = ['auth', 'nokey', 'config', 'network', 'billing'].includes(error.kind)
  return <div className="error-note" role="alert"><div><b>{error.message}</b>{error.detail && <small>{error.detail}</small>}</div><div className="row">{setup && <button type="button" className="btn btn-sm" onClick={() => openSettings(true)}>打开设置</button>}{onRetry && <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>重试</button>}</div></div>
}

/** AI 结果的统一外壳：未开始 / 推演中 / 出错 / 完成 */
export function ReadingShell({ reading, onStart, startLabel, intro, disabled, children, onShare, followUp, sample }) {
  const { connected } = useStore()
  const { data, busy, status, error } = reading
  return <section className="reading-shell">
    {status === 'error' && <ErrorNote error={error} onRetry={onStart} />}
    {!data && !busy && <div className="start card"><div className="start-text">{intro}</div><div className="start-side"><button type="button" className="btn btn-primary btn-lg" onClick={onStart} disabled={disabled}>{startLabel}<ArrowRight size={17} /></button><small>{connected ? `由 ${MODEL_LABEL} 推演` : `需要先连接 ${MODEL_LABEL}`}</small>{sample}</div></div>}
    {busy && <Progress reading={reading} />}
    {data && <div className={cx('report', busy && 'is-writing')} aria-busy={busy}>{children(data)}</div>}
    {data && !busy && <ReportActions onAgain={onStart} onShare={onShare} followUp={followUp} cost={reading.record?.cost} />}
  </section>
}
export function ReportActions({ onAgain, onShare, followUp, cost }) {
  return <footer className="report-foot"><div className="row">{followUp && <button type="button" className="btn btn-primary" onClick={followUp}><MessageCircle size={16} />就此追问</button>}{onShare && <button type="button" className="btn" onClick={onShare}><Share2 size={16} />存成图片</button>}<button type="button" className="btn" onClick={() => print()}><Printer size={16} />打印</button>{onAgain && <button type="button" className="btn" onClick={onAgain}><RefreshCw size={16} />重新推演</button>}</div><small>命理是传统文化里的观察角度，供参考，不作医疗、投资、法律依据。{cost ? ` 本次约 $${cost.toFixed(3)}` : ''}</small></footer>
}

export const Basis = ({ children }) => (children ? <span className="basis"><i>据</i>{children}</span> : null)
export function Meter({ label, value, note }) {
  const known = value !== undefined
  return <div className="meter"><div className="meter-top"><span>{label}</span><b className="num">{known ? clamp100(value) : '–'}</b></div><i><em style={{ width: `${known ? clamp100(value) : 0}%` }} /></i>{note && <p>{note}</p>}</div>
}
export const Words = ({ list, none }) => (list.length ? <span className="words">{list.map((w) => <span key={w}>{w}</span>)}</span> : none)
export const Tone = ({ tone }) => (tone ? <span className={`tone tone-${tone}`}>{tone}</span> : null)
export function CopyButton({ text }) {
  const [ok, setOk] = useState(false)
  return <button type="button" className="icon-btn" aria-label="复制" title="复制" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500) } catch { /* 浏览器不允许时忽略 */ } }}>{ok ? <Check size={15} /> : <Copy size={15} />}</button>
}
export function NeedProfile({ what }) {
  const { editProfile } = useStore()
  return <div className="start card"><div className="start-text"><h2>先排一张命盘</h2><p>{what}需要出生日期、时间和地点。资料只存在这台设备的浏览器里。</p></div><div className="start-side"><button type="button" className="btn btn-primary btn-lg" onClick={() => editProfile({})}>填写生辰<ArrowRight size={17} /></button></div></div>
}
