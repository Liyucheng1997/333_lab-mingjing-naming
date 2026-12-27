import { useMemo, useRef } from 'react'
import { BRANCHES } from '../lib/bazi.js'
import { FIGURES, LABELS, MANSIONS, STARS, TERMS } from '../lib/sky.js'

const R = 300
const rad = (d) => (d * Math.PI) / 180
const project = (raDeg, dec) => { const r = ((90 - dec) / 118) * R; return [-Math.sin(rad(raDeg)) * r, -Math.cos(rad(raDeg)) * r] }
const polar = (deg, r) => [Math.sin(rad(deg)) * r, -Math.cos(rad(deg)) * r]
const ECLIPTIC = Array.from({ length: 73 }, (_, i) => { const l = rad(i * 5); const e = rad(23.44); const p = project((Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) * 180) / Math.PI, (Math.asin(Math.sin(e) * Math.sin(l)) * 180) / Math.PI); return p.map((n) => n.toFixed(1)).join(',') }).join(' ')

// 让圆环总是沿近的一侧转过去
function useNearest(target) {
  const last = useRef(target)
  const delta = ((((target - last.current) % 360) + 540) % 360) - 180
  last.current += delta
  return last.current
}

/** 圆心为北极，天顶子午线朝上；外圈依次为二十八宿、二十四节气、十二时辰。 */
export function SkyPlate({ sidereal, term, branch, mansion, label }) {
  const sky = useNearest(sidereal)
  const termAt = Math.max(0, TERMS.indexOf(term))
  const termTurn = useNearest(-termAt * 15)
  const branchTurn = useNearest(branch ? -BRANCHES.indexOf(branch) * 30 : 0)
  const mansions = useMemo(() => { let at = 201.3; return MANSIONS.map(([name, width]) => { const from = at; const span = (width * 360) / 365; at += span; return { name, from, mid: from + span / 2, span } }) }, [])
  return <svg className="sky" viewBox="-500 -500 1000 1000" role="img" aria-label={label || '星盘'}>
    <circle r="492" className="rim" /><circle r="484" /><circle r="430" /><circle r="380" /><circle r="338" /><circle r={R} className="strong" />
    <g className="turn" style={{ transform: `rotate(${sky}deg)` }}>
      {mansions.map((m) => <g key={m.name}><line {...line(-m.from, 22, 338)} className="faint" /><text className={m.name === mansion ? 'lit' : ''} transform={`rotate(${-m.mid}) translate(0 -319)`} dy="0.36em" fontSize={m.span < 4 ? 11 : 19}>{m.name}</text></g>)}
      <circle r={(90 / 118) * R} className="faint dash" /><polyline points={ECLIPTIC} className="ecliptic" /><circle r={(35 / 118) * R} className="faint" />
      {FIGURES.map((f, i) => <polyline key={i} className="figure" points={f.map((n) => project(STARS[n][0] * 15, STARS[n][1]).join(',')).join(' ')} />)}
      {Object.entries(STARS).map(([name, [ra, dec, mag]]) => { const [x, y] = project(ra * 15, dec); return <circle key={name} className="star" cx={x} cy={y} r={Math.max(1.5, 5.4 - mag * 1.15)} /> })}
      {LABELS.map((name) => { const [x, y] = project(STARS[name][0] * 15, STARS[name][1]); return <g key={name} transform={`translate(${x} ${y})`}><text className="turn star-name" style={{ transform: `rotate(${-sky}deg)` }} x="11" dy="0.35em" textAnchor="start" fontSize="13">{name}</text></g> })}
    </g>
    <g className="turn slow" style={{ transform: `rotate(${termTurn}deg)` }}>{TERMS.map((t, i) => <g key={t}><line {...line(i * 15 - 7.5, 338, 380)} className="faint" /><text className={t === term ? 'lit' : ''} transform={`rotate(${i * 15}) translate(0 -359)`} dy="0.36em" fontSize="19">{t}</text></g>)}</g>
    <g className="turn slower" style={{ transform: `rotate(${branchTurn}deg)` }}>{BRANCHES.map((b, i) => <g key={b}><line {...line(i * 30 - 15, 380, 430)} className="faint" /><text className={cx2(b === branch, 'big')} transform={`rotate(${i * 30}) translate(0 -405)`} dy="0.36em" fontSize="32">{b}</text></g>)}
      {Array.from({ length: 96 }, (_, i) => <line key={i} {...line(i * 3.75 - 15, 430, i % 8 ? 442 : 456)} />)}</g>
    <g className="needle"><line x1="0" y1="-484" x2="0" y2="-436" /><line x1="0" y1="-338" x2="0" y2="-24" className="meridian" /><path d="M0 -472 l-8 -18 h16 z" /></g>
  </svg>
}
const cx2 = (lit, base) => (lit ? `${base} lit` : base)
function line(deg, a, b) { const [x1, y1] = polar(deg, a); const [x2, y2] = polar(deg, b); return { x1, y1, x2, y2 } }
