import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { SkyPlate } from '../components/sky.jsx'
import { ProfileForm } from '../components/profile-form.jsx'
import { ArtBook, ArtCurve, ArtHexagram, ArtMatch, ArtTalk, Face, Glyph, Palm } from '../components/art.jsx'
import { buildChart } from '../lib/bazi.js'
import { siderealTime } from '../lib/sky.js'
import { dayInfo, ymd } from '../lib/almanac.js'
import { useStore } from '../lib/store.jsx'
import { Words, go } from '../components/ui.jsx'

export function plateOf(chart) {
  return { sidereal: siderealTime(chart.time.utc, chart.time.place.lng), term: chart.term, branch: chart.hourKnown ? chart.pillars[3].branch : null, mansion: chart.xiu }
}
const nowProfile = () => { const t = new Date(); const p = (n) => String(n).padStart(2, '0'); return { birthDate: ymd(t), birthTime: `${p(t.getHours())}:${p(t.getMinutes())}`, gender: '男', city: '北京', trueSolar: false } }

export default function Home() {
  const { profile, chart, saveProfile, connected, openSettings } = useStore()
  const [clock, setClock] = useState(() => buildChart(nowProfile()))
  const [preview, setPreview] = useState(null)
  useEffect(() => { const t = setInterval(() => setClock(buildChart(nowProfile())), 30000); return () => clearInterval(t) }, [])
  const shown = chart || preview || clock
  const today = useMemo(() => dayInfo(ymd(new Date()), chart), [chart])
  return <main id="main" className="home">
    <section className="hero rub">
      <div className="hero-text">
        {chart ? <>
          <h1>{profile.name || '命主'}，<br />{chart.dayStem}{chart.dayElement}日主</h1>
          <p>{chart.verdict.level}，用{chart.verdict.useful}喜{chart.verdict.helpful}。盘中是你出生那一刻的北天星图。</p>
          <div className="row"><button type="button" className="btn btn-light btn-lg" onClick={() => go('reading')}>读命书<ArrowRight size={17} /></button><button type="button" className="btn btn-ghost btn-lg" onClick={() => go('chart')}>看命盘</button></div>
          <div className="hero-day"><b>今天 {today.lunarText}，{today.ganzhi}日</b><span>对你是{today.mine.god}日。{today.mine.tone}。</span></div>
        </> : <>
          <h1>你出生那一刻，<br />天上是这样的</h1>
          <p>填好生辰，星盘会转到那个时辰，再由 Claude 替你读懂它。</p>
          <div className="hero-form"><ProfileForm compact onPreview={setPreview} onSave={(p) => { saveProfile(p); go('chart') }} /></div>
        </>}
      </div>
      <div className="hero-sky"><SkyPlate {...plateOf(shown)} label={chart ? '出生时刻的星盘' : '此刻的星盘'} />
        <div className="hero-pillars" aria-label="四柱">{shown.pillars.map((p) => <span key={p.key}><b>{p.stem}<br />{p.branch}</b><small>{p.label[0]}</small></span>)}</div></div>
    </section>

    <section className="arts">
      <h2>看什么</h2>
      <div className="arts-grid">
        <Tile to="reading" className="t-book" title="命书" text="性情、格局、六章与十年要年，事业财运姻缘等九个专题逐个深谈" art={<ArtBook />} />
        <Tile to="fortune" className="t-wide" title="运势" text="一生九十年画成一条 K 线，点开任意一年看十二个月" art={<ArtCurve />} />
        <Tile to="physio" className="t-physio" title="观相" text="面相、手相、体相、字相、居相。拍一张照，所见之处直接标在照片上" art={<><Face /><Palm /><Glyph char="相" /></>} />
        <Tile to="match" className="t-match" title="合盘" text="两张命盘放在一起，讲清怎样相处" art={<ArtMatch />} />
        <Tile to="ask" title="问命" text="像和先生对坐，带着命盘随便问" art={<ArtTalk />} />
        <Tile to="oracle" title="起卦" text="三枚铜钱掷六次，一事一占" art={<ArtHexagram />} />
        <Tile to="naming" title="起名" text="按喜用取名，附英文名、典故与签名" art={<Glyph char="名" />} />
      </div>
    </section>

    <section className="today"><button type="button" className="today-main" onClick={() => go('almanac')}><span className="today-date num">{new Date().getDate()}</span><span><b>{today.year}年 {today.month}月 {today.ganzhi}日</b><small>{today.lunarText}，{today.officer}日，冲{today.clash}</small></span></button>
      <dl><div><dt>宜</dt><dd><Words list={today.good.slice(0, 7)} none="诸事不宜" /></dd></div><div><dt>忌</dt><dd><Words list={today.avoid.slice(0, 7)} none="无" /></dd></div></dl></section>

    {!connected && <section className="connect card"><div><h2>接上 Claude，才有解读</h2><p>排盘、黄历、曲线和卦象都在本机算好，不用联网。解读由 {`Claude Opus 5.6`} 完成，用你自己的 API 密钥从浏览器直接调用，密钥只存在这台设备上。</p></div><button type="button" className="btn btn-primary btn-lg" onClick={() => openSettings(true)}>填写密钥</button></section>}
  </main>
}
function Tile({ to, title, text, art, className = '' }) {
  return <a className={`tile ${className}`} href={`#/${to}`}><div className="tile-art">{art}</div><div><h3>{title}</h3><p>{text}</p></div></a>
}
