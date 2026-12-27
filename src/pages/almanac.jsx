import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Page, Segmented, Words, cx } from '../components/ui.jsx'
import { MATTERS, dayInfo, pickDays, ymd } from '../lib/almanac.js'
import { useStore } from '../lib/store.jsx'
import { startChat } from './ask.jsx'

export default function AlmanacPage() {
  const store = useStore(); const { chart, profile } = store
  const today = ymd(new Date()); const [date, setDate] = useState(today); const [matter, setMatter] = useState('嫁娶')
  const d = useMemo(() => dayInfo(date, chart), [date, chart])
  const picks = useMemo(() => pickDays(today, matter, chart), [today, matter, chart])
  const move = (n) => { const t = new Date(`${date}T12:00:00`); t.setDate(t.getDate() + n); setDate(ymd(t)) }
  const [y, m, day] = date.split('-').map(Number)
  return <Page title="黄历" lead="宜忌、吉时与方位，按你的命盘多看一层。" actions={<><input className="input" type="date" aria-label="选择日期" value={date} min="1901-01-01" max="2100-12-31" onChange={(e) => e.target.value && setDate(e.target.value)} />{date !== today && <button type="button" className="btn" onClick={() => setDate(today)}>回到今天</button>}</>}>
    <section className="leaf">
      <div className="leaf-date rub"><button type="button" className="icon-btn" onClick={() => move(-1)} aria-label="前一天"><ChevronLeft /></button><div><small>{y}年{m}月　星期{d.week}</small><b className="num">{day}</b><p>{d.lunarText}{d.term && `，${d.term}`}</p><small>{d.year}年 {d.month}月 {d.ganzhi}日</small>{d.festivals.length > 0 && <small>{d.festivals.slice(0, 2).join('，')}</small>}</div><button type="button" className="icon-btn" onClick={() => move(1)} aria-label="后一天"><ChevronRight /></button></div>
      <div className="leaf-body card"><dl className="yiji"><div><dt>宜</dt><dd><Words list={d.good} none="诸事不宜" /></dd></div><div><dt>忌</dt><dd><Words list={d.avoid} none="无" /></dd></div></dl>
        <dl className="facts"><div><dt>值神</dt><dd>{d.god}（{d.lucky ? '黄道' : '黑道'}）</dd></div><div><dt>建除</dt><dd>{d.officer}日</dd></div><div><dt>冲煞</dt><dd>冲{d.clash}煞{d.sha}</dd></div><div><dt>星宿</dt><dd>{d.xiu}宿</dd></div><div><dt>财神</dt><dd>{d.wealth}</dd></div><div><dt>喜神</dt><dd>{d.joy}</dd></div><div><dt>福神</dt><dd>{d.fortune}</dd></div><div><dt>下个节气</dt><dd>{d.nextTerm}</dd></div></dl></div>
    </section>
    {d.mine && <section className="card mine"><div><h2>对{profile.name || '你'}来说，是{d.mine.god}日</h2><p>{d.mine.tone}。{d.mine.hits.length > 0 && `与日柱${d.mine.hits.map((h) => h.text).join('、')}。`}{d.mine.clash ? '冲你的日支，重要的事可以错开。' : d.mine.yearClash ? '冲你的生肖，出门办事多留些余地。' : ''}</p></div><button type="button" className="btn" onClick={() => startChat(store, { context: `${date} 黄历：${d.year}年${d.month}月${d.ganzhi}日，宜${d.good.join('、')}，忌${d.avoid.join('、')}，对命主为${d.mine.god}日`, title: `${m}月${day}日怎么安排` })}>问问怎么安排</button></section>}
    <section className="card"><h2>十二时辰</h2><ol className="hours">{d.hours.map((h) => <li key={h.ganzhi} className={h.lucky ? 'lucky' : ''}><b>{h.ganzhi}</b><small className="num">{h.range}</small><span>{h.lucky ? '吉' : '平'}</span></li>)}</ol></section>
    <section className="card"><div className="split-head"><h2>择日</h2><Segmented label="事项" options={Object.keys(MATTERS)} value={matter} onChange={setMatter} /></div><p className="muted">从今天起半年内的黄道日，{chart ? '已避开冲你日支与生肖的日子。' : '填写生辰后会避开与你相冲的日子。'}</p>
      <ol className="picks">{picks.map((p) => { const [py, pm, pd] = p.date.split('-').map(Number); return <li key={p.date}><button type="button" className={cx(p.date === date && 'on')} onClick={() => { setDate(p.date); scrollTo({ top: 0, behavior: 'smooth' }) }}><b className="num">{py !== y ? `${py}.` : ''}{pm}.{pd}</b><span>周{p.week}，{p.lunarText}</span><small>{p.ganzhi}日，{p.god}，冲{p.clash}</small></button></li> })}</ol></section>
  </Page>
}
