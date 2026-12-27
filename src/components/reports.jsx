// 各类报告的排版。数据可能还在流入，所有字段都按“可能缺失”处理。
import { useState } from 'react'
import { Basis, Meter, Tone, cx } from './ui.jsx'
import { GUIDES } from './art.jsx'
import { PHYSIO } from '../lib/prompts.js'
import { MonthBars } from './kline.jsx'

const arr = (v) => (Array.isArray(v) ? v.filter(Boolean) : [])
const Verdict = ({ children, verse, kicker }) => <div className="verdict rub"><div><p className="verdict-kicker">{kicker}</p><h2>{children}</h2></div>{arr(verse).length > 0 && <div className="verse" lang="zh">{arr(verse).map((v, i) => <span key={i}>{String(v).replace(/[，。、,.]/g, '')}</span>)}</div>}</div>
const Points = ({ items }) => <div className="points">{arr(items).map((s, i) => <article key={i}><h4>{s.title}</h4><p>{s.detail}</p><Basis>{s.basis}</Basis></article>)}</div>
const Timeline = ({ items, label }) => <ol className="timeline">{arr(items).map((t, i) => <li key={i}><b className="num">{label(t)}</b><Tone tone={t.tone} /><p>{t.note}</p></li>)}</ol>
const Bullets = ({ items }) => <ul className="bullets">{arr(items).map((t, i) => <li key={i}>{t}</li>)}</ul>

export function ReadingReport({ data, who }) {
  const [tab, setTab] = useState(0)
  const chapters = arr(data.chapters); const c = chapters[Math.min(tab, chapters.length - 1)]
  return <>
    <Verdict kicker={who} verse={data.verse}>{data.verdict}</Verdict>
    <div className="prose-cols"><section><h3>性情</h3><p className="lede">{data.portrait}</p></section>{data.pattern && <section><h3>{data.pattern.name || '格局'}</h3><p>{data.pattern.explain}</p></section>}</div>
    {arr(data.strengths).length > 0 && <section><h3>长处</h3><Points items={data.strengths} /></section>}
    {arr(data.tensions).length > 0 && <section><h3>张力</h3><Points items={data.tensions} /></section>}
    {c && <section><h3>六章</h3><div className="chapters card"><div className="chapter-tabs" role="tablist">{chapters.map((x, i) => <button type="button" role="tab" aria-selected={x === c} key={i} className={x === c ? 'on' : ''} onClick={() => setTab(i)}><span>{x.key}</span><i><em style={{ width: `${Number(x.score) || 0}%` }} /></i><b className="num">{x.score ?? '–'}</b></button>)}</div>
      <div className="chapter-body" role="tabpanel"><h4>{c.headline}</h4><p>{c.body}</p>{c.advice && <p className="advice">{c.advice}</p>}<Basis>{c.basis}</Basis></div></div></section>}
    {arr(data.luck).length > 0 && <section><h3>大运</h3><ol className="luck-notes">{arr(data.luck).map((l, i) => <li key={i}><b>{l.ganzhi}</b><div><h4>{l.theme}</h4><p>{l.note}</p></div></li>)}</ol></section>}
    {arr(data.years).length > 0 && <section><h3>要紧的年份</h3><Timeline items={data.years} label={(t) => t.year} /></section>}
    {data.daily && <section><h3>日常</h3><dl className="daily">{[['颜色', data.daily.colors], ['方位', data.daily.directions], ['习惯', data.daily.habits], ['同伴', data.daily.companions]].map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>}
  </>
}
export function TopicReport({ data, onAsk, who }) {
  return <>
    <Verdict kicker={who}>{data.headline}</Verdict>
    <div className="topic-top"><p className="lede">{data.summary}</p><Meter label="顺畅程度" value={data.score} /></div>
    <Points items={data.points} />
    {arr(data.timeline).length > 0 && <section><h3>时间</h3><Timeline items={data.timeline} label={(t) => t.period} /></section>}
    {arr(data.actions).length > 0 && <section><h3>可以做的事</h3><Bullets items={data.actions} /></section>}
    {onAsk && arr(data.questions).length > 0 && <div className="chips">{arr(data.questions).map((q, i) => <button type="button" className="chip" key={i} onClick={() => onAsk(q)}>{q}</button>)}</div>}
  </>
}
export function YearReport({ data, months }) {
  return <>
    <Verdict kicker={data.keyword}>{data.headline}</Verdict>
    <p className="lede">{data.overview}</p>
    <div className="meters">{arr(data.aspects).map((a, i) => <Meter key={i} label={a.name} value={a.score} note={a.note} />)}</div>
    {months && <section><h3>十二个月</h3><MonthBars months={months} notes={arr(data.months)} /></section>}
    <div className="two"><section><h3>宜</h3><Bullets items={data.good} /></section><section><h3>忌</h3><Bullets items={data.avoid} /></section></div>
    <Basis>{data.basis}</Basis>
  </>
}
export function CurveReport({ data, onPick }) {
  const spot = (items) => <ol className="timeline">{arr(items).map((t, i) => <li key={i}><button type="button" className="link num" onClick={() => onPick?.(t.year)}>{t.year}</button><p>{t.note}</p></li>)}</ol>
  return <>
    <h2 className="quote">{data.headline}</h2>
    <ol className="phases">{arr(data.phases).map((p, i) => <li key={i} style={{ flexGrow: Math.max(1, (p.to || 0) - (p.from || 0)) }}><small className="num">{p.from}–{p.to}</small><h4>{p.title}</h4><p>{p.note}</p></li>)}</ol>
    <div className="two"><section><h3>高处</h3>{spot(data.peaks)}</section><section><h3>低处</h3>{spot(data.valleys)}</section></div>
    {data.advice && <p className="lede">{data.advice}</p>}
  </>
}
export function MatchReport({ data, names }) {
  return <>
    <Verdict kicker={names.join(' 与 ')}>{data.headline}</Verdict>
    <p className="lede">{data.overview}</p>
    {data.dynamic && <div className="two">{['a', 'b'].map((k, i) => <section key={k}><h3>{names[i]}</h3><p>{data.dynamic[k]}</p></section>)}</div>}
    <div className="meters">{arr(data.dimensions).map((d, i) => <Meter key={i} label={d.name} value={d.score} note={d.note} />)}</div>
    <div className="two"><section><h3>合得来</h3><Bullets items={data.harmony} /></section><section><h3>会卡住</h3><ul className="bullets">{arr(data.friction).map((f, i) => <li key={i}><b>{f.point}</b><br />{f.remedy}</li>)}</ul></section></div>
    <div className="two"><section><h3>往后三年</h3><p>{data.timing}</p></section><section><h3>一句实话</h3><p>{data.advice}</p></section></div>
  </>
}

const smooth = (pts) => pts.reduce((d, p, i) => { if (!i) return `M${p.x} ${p.y}`; const q = pts[i - 1]; const a = pts[i - 2] || q; const b = pts[i + 1] || p; return `${d}C${q.x + (p.x - a.x) / 6} ${q.y + (p.y - a.y) / 6} ${p.x - (b.x - q.x) / 6} ${p.y - (b.y - q.y) / 6} ${p.x} ${p.y}` }, '')
const validPoints = (m, w, h) => arr(m.points).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y)).map((p) => ({ x: Math.max(0, Math.min(w, p.x)), y: Math.max(0, Math.min(h, p.y)) }))
export function PhotoMarks({ photo, marks, active, onActive }) {
  const { width: w, height: h, url } = photo; const u = Math.max(w, h) / 1000
  return <div className="photo" style={{ aspectRatio: `${w}/${h}`, '--ratio': w / h }}><img src={url} alt="待看的照片" /><svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">{arr(marks).map((m, i) => { const pts = validPoints(m, w, h); if (!pts.length) return null; const on = active === i; const tag = pts[Math.floor(pts.length / 2)]
    return <g key={i} className={cx('mark', on && 'on', active !== null && !on && 'dim')} onPointerEnter={() => onActive(i)} onClick={() => onActive(i)}>{pts.length > 1 && <><path d={smooth(pts)} className="halo" strokeWidth={11 * u} /><path d={smooth(pts)} className="trace" strokeWidth={4.5 * u} /></>}<circle cx={tag.x} cy={tag.y} r={19 * u} strokeWidth={3 * u} /><text x={tag.x} y={tag.y} dy="0.36em" fontSize={22 * u}>{i + 1}</text></g> })}</svg></div>
}
export function PhysioReport({ data, mode, photo }) {
  const [active, setActive] = useState(null)
  const marks = arr(data.marks); const Guide = GUIDES[mode]
  if (data.usable === false) return <div className="error-note"><div><b>这张照片看不准</b><small>{data.issue || PHYSIO[mode]?.hint}</small></div></div>
  return <>
    <div className="physio-main"><div className="rub physio-photo">{photo ? <PhotoMarks photo={photo} marks={marks} active={active} onActive={setActive} /> : <><Guide /><p>照片没有保存，这里只留下文字解读</p></>}</div>
      <div><div className="physio-type">{data.type?.name && <span className="chip static">{data.type.name}</span>}<h2 className="quote">{data.headline}</h2><p>{data.type?.explain}</p><p className="lede">{data.overview}</p></div></div></div>
    {marks.length > 0 && <ol className="mark-list">{marks.map((m, i) => <li key={i} className={active === i ? 'on' : ''} onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)}><span className="idx num">{i + 1}</span><div><h4>{m.name}</h4><p>{m.reading}</p><small>{m.observed}</small></div></li>)}</ol>}
    <Points items={arr(data.aspects).map((a) => ({ title: a.name, detail: a.detail }))} />
    {data.cross && <section><h3>与命盘对看</h3><p>{data.cross}</p></section>}
    {arr(data.advice).length > 0 && <section><h3>可以做的事</h3><Bullets items={data.advice} /></section>}
  </>
}
export function OracleReport({ data }) {
  return <>
    <Verdict kicker={data.tendency}>{data.headline}</Verdict>
    <p className="lede">{data.image}</p>
    <ol className="timeline">{arr(data.lines).map((l, i) => <li key={i}><b>{l.line}</b><p>{l.note}</p></li>)}</ol>
    <div className="two"><section><h3>会往哪里变</h3><p>{data.turn}</p></section><section><h3>时间</h3><p>{data.timing}</p></section></div>
    <section><h3>可以做的事</h3><Bullets items={data.advice} /></section>
  </>
}
export function NameCards({ names, surname, active, onPick }) {
  return <div className="names">{arr(names).map((n, i) => <button type="button" key={i} aria-pressed={active === i} className={active === i ? 'on' : ''} onClick={() => onPick?.(i)}><span className="name-cn">{surname}{n.given}</span><span className="name-py">{n.pinyin}</span><span className="name-en">{n.english}</span><p>{n.meaning}</p>{n.source && <small className="source">{n.source}</small>}{n.sound && <small>{n.sound}</small>}{n.caution && <small className="caution">{n.caution}</small>}<span className="name-foot">{arr(n.elements).join('')}<b className="num">{n.score}</b></span></button>)}</div>
}
export function reportText(kind, data) { return JSON.stringify(data, (k, v) => (k === 'points' && Array.isArray(v) && v[0]?.x !== undefined ? undefined : v)) }
