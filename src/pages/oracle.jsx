import { useState } from 'react'
import { Page, ReadingShell, cx } from '../components/ui.jsx'
import { OracleReport, reportText } from '../components/reports.jsx'
import { LINE_KIND, lineName, readCast, tossCoins } from '../lib/hexagram.js'
import { oracleSpec } from '../lib/prompts.js'
import { useReading, useStore } from '../lib/store.jsx'
import { savePoster } from '../lib/poster.js'
import { startChat } from './ask.jsx'

const IDEAS = ['这份工作该不该接？', '现在适合和对方谈清楚吗？', '这次合作能不能成？', '要不要搬去另一个城市？']
let kept = { question: '', values: [] } // 切换页面不丢卦

export default function OraclePage() {
  const store = useStore(); const { profile, chart, setToast } = store
  const [question, setQuestion] = useState(kept.question); const [values, setValues] = useState(kept.values)
  const [coins, setCoins] = useState(null); const [spinning, setSpinning] = useState(false)
  const reading = useReading({ kind: 'oracle', slot: 'live', profile, recall: () => false })
  const done = values.length === 6; const cast = done ? { ...readCast(values), values } : null
  const save = (q, v) => { kept = { question: q, values: v }; setQuestion(q); setValues(v) }
  const toss = () => {
    if (spinning || done || !question.trim()) return
    setSpinning(true)
    const result = tossCoins(); const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 60 : 760
    setTimeout(() => { setCoins(result.coins); setSpinning(false); save(question, [...values, result.value]) }, wait)
  }
  const again = () => { reading.reset(); setCoins(null); save('', []) }
  return <Page title="起卦" lead="一事一占。想清楚要问什么，再掷铜钱。">
    <section className="oracle">
      <div className="rub oracle-board">
        <div className="hex-stack" aria-label="已得各爻">{[5, 4, 3, 2, 1, 0].map((i) => { const v = values[i]; return <div key={i} className={cx('yao', v === undefined && 'empty', (v === 6 || v === 9) && 'moving')}><span className="yao-name">{v ? lineName(i, v) : ''}</span><i className={v % 2 ? 'yang' : 'yin'}><b /><b /></i><span className="yao-kind">{v ? LINE_KIND[v] : ''}</span></div> })}</div>
        {cast && <div className="hex-names"><h2>{cast.primary.full}</h2><p>第{cast.primary.number}卦{cast.changed ? `，变${cast.changed.full}` : '，六爻安静'}</p><small>互卦{cast.mutual.full}{cast.movingNames.length > 0 && `，动在${cast.movingNames.join('、')}`}</small></div>}
      </div>
      <div className="oracle-side">
        <label className="field"><span>所问何事</span><textarea className="input" rows={3} maxLength={120} value={question} disabled={values.length > 0} placeholder="一次只问一件事，写得越具体越好" onChange={(e) => save(e.target.value, values)} /></label>
        {!question && <div className="chips">{IDEAS.map((q) => <button type="button" className="chip" key={q} onClick={() => save(q, values)}>{q}</button>)}</div>}
        <div className={cx('coins', spinning && 'spin')} aria-hidden="true">{[0, 1, 2].map((i) => <span key={i} className={coins ? (coins[i] === 3 ? 'back' : 'face') : 'back'}><i /><b>乾</b><b>隆</b><b>通</b><b>宝</b></span>)}</div>
        {!done ? <button type="button" className="btn btn-primary btn-lg btn-block" disabled={!question.trim() || spinning} onClick={toss}>{values.length ? `掷第 ${values.length + 1} 次` : '掷铜钱'}</button> : <button type="button" className="btn btn-block" onClick={again}>另占一事</button>}
        <small className="muted" role="status">{done ? '六爻已成。' : values.length ? `已得 ${values.length} 爻，自下而上。` : '字为二，背为三，三枚相加定一爻，共掷六次。'}</small>
      </div>
    </section>
    {done && <ReadingShell reading={reading} startLabel="解这一卦" onStart={() => reading.run(oracleSpec(cast, question.trim(), chart, profile))} intro={<><h2>{question}</h2><p>先直接回答，再讲卦象、动爻和事情会往哪里变，最后给出时间上的提示与三条建议。</p></>}
      onShare={() => savePoster({ title: cast.primary.full, verdict: reading.data.headline, note: `${cast.primary.full}${cast.changed ? `之${cast.changed.full}` : ''}　${reading.data.tendency}` }).catch(() => setToast('图片没有生成，请重试'))}
      followUp={() => startChat(store, { context: `问：${question}\n得${cast.primary.full}${cast.changed ? `之${cast.changed.full}` : ''}\n${reportText('oracle', reading.data)}`, title: `聊聊${cast.primary.full}` })}>{(data) => <OracleReport data={data} />}</ReadingShell>}
  </Page>
}
