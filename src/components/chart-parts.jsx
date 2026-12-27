import { useEffect, useId, useRef, useState } from 'react'
import { BRANCH_ELEMENT, ELEMENTS, STAR_NOTES, STEM_ELEMENT, generates, lifeCurve, seasonState, yearGanzhi } from '../lib/bazi.js'
import { cx } from './ui.jsx'

export const El = ({ e }) => <span className={`el el-${ELEMENTS.indexOf(e)}`}>{e}</span>

export function Stele({ chart }) {
  const rows = [
    ['十神', (p) => p.god], ['天干', (p) => <span className="gz">{p.stem}<El e={STEM_ELEMENT[p.stem]} /></span>], ['地支', (p) => <span className="gz">{p.branch}<El e={BRANCH_ELEMENT[p.branch]} /></span>],
    ['藏干', (p) => <span className="hidden-stems">{p.hidden.map((h) => <span key={h.stem}><b>{h.stem}</b>{h.god}</span>)}</span>], ['纳音', (p) => p.nayin], ['长生', (p) => p.stage],
    ['神煞', (p) => <span className="stars-col">{p.stars.length ? p.stars.map((s) => <span key={s} title={STAR_NOTES[s]}>{s}</span>) : '–'}</span>],
  ]
  return <table className="stele"><thead><tr><th><span className="sr">项目</span></th>{chart.pillars.map((p) => <th key={p.key} className={p.key === 'day' ? 'day' : ''}>{p.label}</th>)}{!chart.hourKnown && <th>时柱</th>}</tr></thead>
    <tbody>{rows.map(([name, cell], r) => <tr key={name} className={cx((r === 1 || r === 2) && 'major')}><th>{name}</th>{chart.pillars.map((p) => <td key={p.key} className={p.key === 'day' ? 'day' : ''}>{cell(p)}</td>)}{!chart.hourKnown && (r === 0 ? <td rowSpan={rows.length} className="unknown">时辰<br />不详</td> : null)}</tr>)}</tbody></table>
}

const spot = (i, r = 100) => { const a = ((i * 72 - 90) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r] }
/** 五行流转：圆的面积即占比，外圈箭头为相生次序，日主所属居上。 */
export function ElementWheel({ chart }) {
  const id = useId().replace(/:/g, '')
  const order = []; let e = chart.dayElement
  for (let i = 0; i < 5; i++) { order.push(e); e = generates(e) }
  const radius = (x) => Math.max(9, Math.sqrt(chart.power[x]) * 6.6)
  return <svg className="wheel" viewBox="-160 -156 320 306" role="img" aria-label={ELEMENTS.map((x) => `${x}${chart.power[x]}%`).join('，')}>
    <defs><marker id={id} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" /></marker></defs>
    {order.map((x, i) => { const [x1, y1] = spot(i); const [x2, y2] = spot((i + 1) % 5); const d = Math.hypot(x2 - x1, y2 - y1); const a = (radius(x) + 5) / d; const b = 1 - (radius(order[(i + 1) % 5]) + 7) / d; return b > a ? <line key={x} className="flow" x1={x1 + (x2 - x1) * a} y1={y1 + (y2 - y1) * a} x2={x1 + (x2 - x1) * b} y2={y1 + (y2 - y1) * b} markerEnd={`url(#${id})`} /> : null })}
    {order.map((x, i) => { const [cx0, cy] = spot(i); return <g key={x}><circle cx={cx0} cy={cy} r={radius(x)} className={`fill-${ELEMENTS.indexOf(x)}`} /><text x={cx0} y={cy} dy="0.36em" className={radius(x) > 17 ? 'on' : 'off'} dx={radius(x) > 17 ? 0 : radius(x) + 12}>{x}</text></g> })}
  </svg>
}
export function ElementRows({ chart }) {
  const max = Math.max(...Object.values(chart.power))
  const me = chart.dayElement
  const role = (e) => ({ [me]: '同我', [generates(me)]: '我生' }[e] || (generates(e) === me ? '生我' : generates(generates(me)) === e ? '我克' : '克我'))
  return <div className="el-rows">{ELEMENTS.map((e, i) => <div key={e}><b>{e}</b><small>{role(e)}</small><i><em className={`bg-${i}`} style={{ width: `${(chart.power[e] / max) * 100}%` }} /></i><span className="num">{chart.power[e]}%</span><small>{seasonState(e, chart.pillars[1].branch)}</small></div>)}</div>
}

export function LuckLine({ chart }) {
  const now = new Date().getFullYear()
  const current = chart.luck.find((l) => now >= l.startYear && now <= l.endYear)
  const [open, setOpen] = useState(current?.index ?? 1)
  const row = useRef(null)
  // 窄屏放不下十步运，先滚到当前这一步
  useEffect(() => { const el = row.current?.querySelector('.now'); if (el) row.current.scrollLeft = el.offsetLeft - row.current.offsetLeft - (row.current.clientWidth - el.offsetWidth) / 2 }, [])
  const selected = chart.luck.find((l) => l.index === open)
  const curve = lifeCurve(chart, 100)
  const mean = (l) => { const xs = curve.filter((p) => p.year >= l.startYear && p.year <= l.endYear); return Math.round(xs.reduce((s, p) => s + p.close, 0) / (xs.length || 1)) }
  return <div className="luck">
    <div className="luck-row" ref={row} role="tablist" aria-label="大运">{chart.luck.map((l) => <button type="button" role="tab" aria-selected={l.index === open} key={l.index} className={cx(l.index === open && 'on', l === current && 'now')} onClick={() => setOpen(l.index)}>
      <small className="num">{l.startAge}–{l.endAge}岁</small><b>{l.ganzhi ? <>{l.ganzhi[0]}<br />{l.ganzhi[1]}</> : <span className="pre">未起运</span>}</b><small>{l.god}</small><i><em style={{ height: `${mean(l)}%` }} /></i></button>)}</div>
    {selected && <div className="years" role="tabpanel">{curve.filter((p) => p.year >= selected.startYear && p.year <= selected.endYear).map((p) => <a key={p.year} href={`#/fortune?year=${p.year}`} className={p.year === now ? 'now' : ''}><small className="num">{p.year}</small><b>{yearGanzhi(p.year)}</b><span className="num">{p.close}</span></a>)}</div>}
  </div>
}
