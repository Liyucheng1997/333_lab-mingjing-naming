import { useMemo, useRef, useState } from 'react'

const W = 1080; const H = 380; const PAD = { l: 34, r: 14, t: 18, b: 62 }
/** 人生 K 线：每年一根，红涨绿跌，实体为年初到年末，影线为十二个月的波动。 */
export function KLine({ curve, luck, year, onPick, span }) {
  const now = new Date().getFullYear()
  const data = useMemo(() => (span === '十年' ? curve.filter((p) => p.year >= now - 2 && p.year <= now + 9) : span === '三十年' ? curve.filter((p) => p.year >= now - 9 && p.year <= now + 20) : curve), [curve, span, now])
  const [hover, setHover] = useState(null)
  const svg = useRef(null)
  const inner = W - PAD.l - PAD.r; const step = inner / data.length; const body = Math.max(3, Math.min(26, step * 0.62))
  const y = (v) => PAD.t + (1 - v / 100) * (H - PAD.t - PAD.b)
  const x = (i) => PAD.l + step * (i + 0.5)
  const locate = (e) => { const box = svg.current.getBoundingClientRect(); const i = Math.floor((((e.clientX - box.left) / box.width) * W - PAD.l) / step); return i >= 0 && i < data.length ? i : null }
  const bands = luck.map((l) => { const a = data.findIndex((p) => p.year >= l.startYear && p.year <= l.endYear); const b = data.findLastIndex((p) => p.year >= l.startYear && p.year <= l.endYear); return a < 0 ? null : { ...l, a, b } }).filter(Boolean)
  const p = hover !== null ? data[hover] : null
  const every = data.length > 60 ? 10 : data.length > 20 ? 5 : 1
  const key = (e) => { const i = data.findIndex((d) => d.year === year); const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null; if (j === null) return; e.preventDefault(); if (data[j]) onPick(data[j].year) }
  return <div className="kline">
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} tabIndex={0} role="application" aria-label={`人生曲线，当前选中 ${year} 年，左右方向键切换年份`} onKeyDown={key} onPointerMove={(e) => setHover(locate(e))} onPointerLeave={() => setHover(null)} onClick={(e) => { const i = locate(e); if (i !== null) onPick(data[i].year) }}>
      {[20, 40, 60, 80].map((v) => <g key={v}><line className="grid" x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} /><text className="axis" x={PAD.l - 8} y={y(v)} dy="0.35em" textAnchor="end">{v}</text></g>)}
      {bands.map((b, k) => <g key={b.index}><rect className={k % 2 ? 'band alt' : 'band'} x={x(b.a) - step / 2} width={step * (b.b - b.a + 1)} y={H - 34} height="26" /><text className="band-label" x={(x(b.a) + x(b.b)) / 2} y={H - 21} dy="0.36em">{step * (b.b - b.a + 1) > 36 ? b.ganzhi || (step * (b.b - b.a + 1) > 60 ? '未起运' : '') : ''}</text></g>)}
      {data.map((d, i) => (d.year % every === 0 ? <text key={d.year} className="axis" x={x(i)} y={H - 44} textAnchor="middle">{d.year}</text> : null))}
      {data.map((d, i) => { const up = d.close >= d.open; return <g key={d.year} className={`${up ? 'up' : 'down'}${d.year > now ? ' future' : ''}`}><line x1={x(i)} x2={x(i)} y1={y(d.high)} y2={y(d.low)} /><rect x={x(i) - body / 2} width={body} y={y(Math.max(d.open, d.close))} height={Math.max(2, Math.abs(y(d.open) - y(d.close)))} rx="1.5" /></g> })}
      {[[now, 'today'], [year, 'picked']].map(([v, c]) => { const i = data.findIndex((d) => d.year === v); return i < 0 ? null : <g key={c} className={c}><line x1={x(i)} x2={x(i)} y1={PAD.t - 6} y2={H - PAD.b + 4} />{c === 'today' && <text x={x(i)} y={PAD.t - 8} textAnchor="middle" className="axis">今年</text>}</g> })}
      {p && <line className="cross" x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} />}
    </svg>
    {p && <div className="tip" style={{ left: `${Math.min(82, Math.max(9, (x(hover) / W) * 100))}%` }}><b>{p.year} {p.ganzhi}</b><span>虚岁 {p.age}，{p.luck ? `${p.luck}运` : '未起运'}</span><span className="num">{p.open} → {p.close}（{p.close >= p.open ? '升' : '降'} {Math.abs(p.close - p.open)}）</span><span className="num">波动 {p.low}–{p.high}</span></div>}
    <div className="legend"><span><i className="sw up" />比上年顺</span><span><i className="sw down" />比上年缓</span><span><i className="wick" />流月波动</span></div>
  </div>
}
export function MonthBars({ months, notes }) {
  return <ol className="months">{months.map((m, i) => { const n = notes?.find((x) => x.index === i + 1); return <li key={m.term}><div className="col"><span className="num">{m.score}</span><i style={{ height: `${m.score}%` }} /></div><b>{m.ganzhi}</b><small>{m.term}起</small>{n && <p><strong>{n.keyword}</strong>{n.note}</p>}</li> })}</ol>
}
