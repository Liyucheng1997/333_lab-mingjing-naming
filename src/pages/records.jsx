import { useState } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { Page, ReportActions, go } from '../components/ui.jsx'
import { CurveReport, MatchReport, NameCards, OracleReport, PhysioReport, ReadingReport, TopicReport, YearReport } from '../components/reports.jsx'
import { useStore } from '../lib/store.jsx'

const KIND = { reading: '命书', topic: '专题', year: '流年', curve: '曲线', match: '合盘', physio: '观相', oracle: '起卦', naming: '起名' }
function Show({ r }) {
  const d = r.data
  if (r.kind === 'reading') return <ReadingReport data={d} who={r.profileName} />
  if (r.kind === 'topic') return <TopicReport data={d} who={r.title} />
  if (r.kind === 'year') return <YearReport data={d} />
  if (r.kind === 'curve') return <CurveReport data={d} />
  if (r.kind === 'match') return <MatchReport data={d} names={r.meta.names || ['甲', '乙']} />
  if (r.kind === 'physio') return <PhysioReport data={d} mode={r.meta.mode} />
  if (r.kind === 'oracle') return <><p className="lede">问：{r.meta.question}</p><OracleReport data={d} /></>
  if (r.kind === 'naming') return <><p className="lede">{d.approach}</p><NameCards names={d.names} surname={r.meta.surname} /></>
  return null
}
export default function RecordsPage() {
  const { records, removeRecord } = useStore(); const [id, setId] = useState(null)
  const r = records.find((x) => x.id === id)
  if (r) return <Page title={r.title} lead={`${r.profileName || '未关联命盘'}，${new Date(r.at).toLocaleString('zh-CN', { dateStyle: 'long', timeStyle: 'short' })}${r.stale ? '，生辰后来改过' : ''}`} actions={<button type="button" className="btn" onClick={() => setId(null)}><ArrowLeft size={16} />全部记录</button>}><div className="report"><Show r={r} /></div><ReportActions cost={r.cost} /></Page>
  return <Page title="记录" lead="写过的报告都在这里，只存在这台设备上，最多留八十份。">
    {records.length ? <ul className="records">{records.map((x) => <li key={x.id}><button type="button" onClick={() => { setId(x.id); scrollTo(0, 0) }}><span className="kind">{KIND[x.kind]}</span><span><b>{x.title}</b><small>{x.data.headline || x.data.verdict || x.data.approach}</small></span><time>{x.profileName && `${x.profileName}，`}{new Date(x.at).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</time></button><button type="button" className="icon-btn" aria-label={`删除${x.title}`} onClick={() => removeRecord(x.id)}><Trash2 size={15} /></button></li>)}</ul>
      : <div className="start card"><div className="start-text"><h2>还没有记录</h2><p>命书、流年、合盘、观相、起卦和起名写好后都会自动收进来。</p></div><div className="start-side"><button type="button" className="btn btn-primary btn-lg" onClick={() => go('reading')}>去写命书</button></div></div>}
  </Page>
}
