import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { KLine, MonthBars } from '../components/kline.jsx'
import { NeedProfile, Page, ReadingShell, Segmented } from '../components/ui.jsx'
import { CurveReport, YearReport, reportText } from '../components/reports.jsx'
import { lifeCurve, yearDetail } from '../lib/bazi.js'
import { curveSpec, yearSpec } from '../lib/prompts.js'
import { useReading, useStore } from '../lib/store.jsx'
import { savePoster } from '../lib/poster.js'
import { startChat } from './ask.jsx'

export default function FortunePage({ query }) {
  const { profile, chart } = useStore()
  if (!chart) return <Page title="运势" lead="把一生画成一条线，看清起伏的节奏。"><NeedProfile what="推运势" /></Page>
  return <Fortune key={profile.id + (query.get('year') || '')} start={Number(query.get('year'))} />
}
function Fortune({ start }) {
  const store = useStore(); const { profile, chart, setToast } = store
  const curve = useMemo(() => lifeCurve(chart, 90), [chart])
  const first = curve[0].year; const last = curve.at(-1).year; const now = new Date().getFullYear()
  const [year, setYear] = useState(() => Math.max(first, Math.min(last, start || now)))
  const [span, setSpan] = useState(() => (innerWidth < 600 ? '三十年' : '一生'))
  const detail = useMemo(() => yearDetail(chart, year), [chart, year])
  const whole = useReading({ kind: 'curve', profile })
  const annual = useReading({ kind: 'year', slot: String(year), profile, recall: (r) => r.meta.year === year })
  const pick = (y) => { if (y >= first && y <= last) setYear(y) }
  return <Page wide title="运势" lead="分数表示这一年与你喜用神相合的程度，是节奏的顺逆，不是成败。" actions={<Segmented label="范围" options={['一生', '三十年', '十年']} value={span} onChange={setSpan} />}>
    <section className="card kline-card"><KLine curve={curve} luck={chart.luck} year={year} onPick={pick} span={span} /></section>
    <section className="year-panel"><header><button type="button" className="icon-btn" onClick={() => pick(year - 1)} aria-label="上一年"><ChevronLeft /></button><h2><span className="num">{year}</span> {detail.ganzhi}年</h2><button type="button" className="icon-btn" onClick={() => pick(year + 1)} aria-label="下一年"><ChevronRight /></button>
      <p>天干{detail.god}，{detail.luck.ganzhi ? `行${detail.luck.ganzhi}大运` : '未起运'}，{detail.score} 分{detail.sameYear ? '，本命年' : ''}{detail.clashYear ? '，冲太岁' : ''}{detail.hits.length ? `。${detail.hits.slice(0, 4).map((h) => `${h.text}（${h.where}）`).join('，')}` : ''}</p></header>
      {!annual.data && <div className="card"><MonthBars months={detail.months} /></div>}
      <ReadingShell reading={annual} startLabel={`看 ${year} 年`} onStart={() => annual.run(yearSpec(chart, profile, year))} intro={<><h2>细看这一年</h2><p>五个方面各有判断，十二个月逐月写明，另附宜忌。</p></>}
        onShare={() => savePoster({ title: `${year}流年`, verdict: annual.data.headline, pillars: chart.pillars, note: `${year} ${detail.ganzhi}年　${annual.data.keyword}` }).catch(() => setToast('图片没有生成，请重试'))}
        followUp={() => startChat(store, { context: `${year}年流年\n${reportText('year', annual.data)}`, title: `聊聊 ${year} 年` })}>{(data) => <YearReport data={data} months={detail.months} />}</ReadingShell></section>
    <section><h2 className="section-title">整条曲线怎么读</h2><ReadingShell reading={whole} startLabel="讲解曲线" onStart={() => whole.run(curveSpec(chart, profile))} intro={<><h2>把起伏讲明白</h2><p>分阶段说清每一段在经历什么，点出三个高处和三个低处，以及怎样过。</p></>} followUp={() => startChat(store, { context: `人生曲线\n${reportText('curve', whole.data)}`, title: '聊聊人生曲线' })}>{(data) => <CurveReport data={data} onPick={(y) => { pick(y); document.querySelector('.kline-card')?.scrollIntoView({ block: 'center' }) }} />}</ReadingShell></section>
  </Page>
}
