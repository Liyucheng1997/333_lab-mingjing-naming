import { useState } from 'react'
import { Plus } from 'lucide-react'
import { NeedProfile, Page, ReadingShell, Segmented } from '../components/ui.jsx'
import { MatchReport, reportText } from '../components/reports.jsx'
import { compareCharts } from '../lib/bazi.js'
import { matchSpec } from '../lib/prompts.js'
import { birthKey, useReading, useStore } from '../lib/store.jsx'
import { savePoster } from '../lib/poster.js'
import { startChat } from './ask.jsx'

export default function MatchPage() {
  const store = useStore(); const { profiles, profile, chart, charts, setActiveId, editProfile, setToast } = store
  const [otherId, setOther] = useState(null); const [relation, setRelation] = useState('恋人')
  const others = profiles.filter((p) => p.id !== profile?.id && charts.get(p.id))
  const other = others.find((p) => p.id === otherId) || others[0]
  const otherChart = other && charts.get(other.id)
  const pair = other ? birthKey(other) : ''
  const reading = useReading({ kind: 'match', slot: `${relation}|${pair}`, profile, recall: (r) => r.meta.relation === relation && r.meta.other === pair })
  if (!chart) return <Page title="合盘" lead="两张命盘放在一起，看怎样相处。"><NeedProfile what="合盘" /></Page>
  const add = () => { const back = profile.id; editProfile({ onSaved: (p) => { setActiveId(back); setOther(p.id) } }) }
  const score = otherChart && compareCharts(chart, otherChart)
  const names = [profile.name || '甲', other?.name || '乙']
  const start = () => { const s = matchSpec(chart, profile, otherChart, other, relation, score); return reading.run({ ...s, meta: { ...s.meta, other: pair, names } }) }
  return <Page title="合盘" lead="不劝分也不劝合，只讲清两个人各自要什么、会在哪里卡住。" actions={<Segmented label="关系" options={['恋人', '夫妻', '亲子', '朋友', '合作']} value={relation} onChange={setRelation} />}>
    <section className="pair rub"><Side p={profile} c={chart} /><div className="pair-mid">{score ? <><b className="num">{score.total}</b><small>合盘分</small></> : <small>还差一位</small>}</div>{other ? <Side p={other} c={otherChart} /> : <button type="button" className="pair-add" onClick={add}><Plus />添加对方的生辰</button>}</section>
    {other && <div className="row pair-pick">{others.map((p) => <button type="button" key={p.id} className={p.id === other.id ? 'chip on' : 'chip'} onClick={() => setOther(p.id)}>{p.name || '未具名'}</button>)}<button type="button" className="chip" onClick={add}><Plus size={14} />添加</button></div>}
    {score && <><section className="card score-rows">{score.rows.map((r) => <div key={r.label}><b>{r.label}</b><i><em style={{ width: `${(r.score / r.max) * 100}%` }} /></i><span className="num">{r.score}/{r.max}</span><small>{r.note}</small></div>)}</section>
      <ReadingShell reading={reading} startLabel="合看两盘" onStart={start} intro={<><h2>{names.join(' 与 ')}</h2><p>看各自在关系里的样子，五个维度逐一打分，合得来的地方、会卡住的地方和化解的办法都写出来。</p></>}
        onShare={() => savePoster({ title: `${names.join('与')}合盘`, verdict: reading.data.headline, pillars: [chart.pillars[2], otherChart.pillars[2]], note: `合盘分 ${score.total}` }).catch(() => setToast('图片没有生成，请重试'))}
        followUp={() => startChat(store, { context: `${names.join('与')}（${relation}）合盘\n${reportText('match', reading.data)}`, title: `聊聊${names.join('与')}` })}>{(data) => <MatchReport data={data} names={names} />}</ReadingShell></>}
  </Page>
}
const Side = ({ p, c }) => <div className="pair-side"><h2>{p.name || '未具名'}</h2><div className="mini-pillars">{c.pillars.map((x) => <b key={x.key} className={x.key === 'day' ? 'day' : ''}>{x.stem}<br />{x.branch}</b>)}</div><small>{c.dayStem}{c.dayElement}日主，属{c.zodiac}</small></div>
