import { useState } from 'react'
import { NeedProfile, Page, ReadingShell, cx } from '../components/ui.jsx'
import { ReadingReport, TopicReport, reportText } from '../components/reports.jsx'
import { TOPICS, readingSpec, topicSpec } from '../lib/prompts.js'
import { useReading, useStore } from '../lib/store.jsx'
import { savePoster } from '../lib/poster.js'
import { startChat } from './ask.jsx'
import { SAMPLE } from '../lib/sample.js'

export default function ReadingPage() {
  const { profile, chart, records } = useStore()
  const [topic, setTopic] = useState('总论')
  if (!chart) return <Page title="命书" lead="一份只写给这张命盘的长文。"><NeedProfile what="写命书" /></Page>
  const done = new Set(records.filter((r) => r.kind === 'topic' && r.profileId === profile.id && !r.stale).map((r) => r.meta.topic))
  return <Page title="命书" lead={`${profile.name || '命主'}，${chart.pillars.map((p) => p.ganzhi).join(' ')}`}>
    <nav className="topics" aria-label="专题">{['总论', ...TOPICS.map(([t]) => t)].map((t) => <button type="button" key={t} aria-current={t === topic ? 'page' : undefined} className={cx(t === topic && 'on', done.has(t) && 'done')} onClick={() => setTopic(t)}>{t}</button>)}</nav>
    {topic === '总论' ? <Overall key={profile.id} /> : <Topic key={topic + profile.id} topic={topic} />}
  </Page>
}
const who = (profile, chart) => `${profile.name || '命主'}　${chart.pillars.map((p) => p.ganzhi).join(' ')}`

function Overall() {
  const store = useStore(); const { profile, chart, setToast } = store
  const [sample, setSample] = useState(false)
  const reading = useReading({ kind: 'reading', profile })
  if (sample) return <section className="reading-shell"><div className="sample-bar"><span>这是一份示例，命主为虚构，用来看看成稿的样子。</span><button type="button" className="btn btn-sm" onClick={() => setSample(false)}>返回</button></div><div className="report"><ReadingReport data={SAMPLE.data} who={SAMPLE.who} /></div></section>
  return <ReadingShell reading={reading} startLabel="写命书" onStart={() => reading.run(readingSpec(chart, profile))}
    sample={<button type="button" className="text-btn" onClick={() => setSample(true)}>先看一份示例</button>}
    intro={<><h2>先断一句，再说缘由</h2><p>一句断语和一首小诗开头，接着写性情、格局、长处与张力，再分事业、财运、感情、健康、学业、家庭六章，最后落到八步大运和近十年要紧的年份。每条判断都注明出自盘上哪里。</p></>}
    onShare={() => savePoster({ title: `${profile.name || ''}命书`, verdict: reading.data.verdict, verse: reading.data.verse, pillars: chart.pillars, note: chart.lunarDate }).catch(() => setToast('图片没有生成，请重试'))}
    followUp={() => startChat(store, { context: reportText('reading', reading.data), title: '聊聊我的命书' })}>
    {(data) => <ReadingReport data={data} who={who(profile, chart)} />}
  </ReadingShell>
}
function Topic({ topic }) {
  const store = useStore(); const { profile, chart, setToast } = store
  const reading = useReading({ kind: 'topic', slot: topic, profile, recall: (r) => r.meta.topic === topic })
  const about = TOPICS.find(([t]) => t === topic)[1]
  const chat = (question) => startChat(store, { context: `专题：${topic}\n${reportText('topic', reading.data)}`, title: `接着聊${topic}`, question })
  return <ReadingShell reading={reading} startLabel={`看${topic}`} onStart={() => reading.run(topicSpec(chart, profile, topic))}
    intro={<><h2>专论{topic}</h2><p>{about}。只谈这一件事，写到具体的时间和做法。</p></>}
    onShare={() => savePoster({ title: topic, verdict: reading.data.headline, pillars: chart.pillars, note: chart.lunarDate }).catch(() => setToast('图片没有生成，请重试'))} followUp={() => chat()}>
    {(data) => <TopicReport data={data} who={topic} onAsk={reading.busy ? null : chat} />}
  </ReadingShell>
}
