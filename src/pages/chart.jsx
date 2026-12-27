import { ArrowRight, Pencil } from 'lucide-react'
import { ElementRows, ElementWheel, El, LuckLine, Stele } from '../components/chart-parts.jsx'
import { SkyPlate } from '../components/sky.jsx'
import { NeedProfile, Page, go } from '../components/ui.jsx'
import { STAR_NOTES } from '../lib/bazi.js'
import { useStore } from '../lib/store.jsx'
import { plateOf } from './home.jsx'

export default function ChartPage() {
  const { profile, chart, editProfile } = useStore()
  if (!chart) return <Page title="命盘" lead="四柱、五行、大运，一次排清楚。"><NeedProfile what="排盘" /></Page>
  const t = chart.time; const v = chart.verdict
  const starNames = [...new Set(chart.pillars.flatMap((p) => p.stars))]
  return <Page wide title={profile.name || '命盘'} lead={`${profile.gender}，${chart.lunarDate}，属${chart.zodiac}，生于${profile.city}`} actions={<><button type="button" className="btn" onClick={() => editProfile(profile)}><Pencil size={15} />修改生辰</button><button type="button" className="btn btn-primary" onClick={() => go('reading')}>读命书<ArrowRight size={16} /></button></>}>
    <section className="stele-card rub"><div className="stele-wrap"><Stele chart={chart} /></div><div className="stele-sky"><SkyPlate {...plateOf(chart)} label="出生时刻的星盘" /></div></section>
    <p className="time-note">{t.wall}{t.dst && '（夏令时，已还原）'}{t.usedSolar && `，真太阳时 ${t.solar.slice(11)}（${t.shift >= 0 ? '早' : '晚'} ${Math.abs(t.shift)} 分）`}，{chart.term}后，{chart.xiu}宿值日{chart.mingGong && `，命宫${chart.mingGong}`}，胎元{chart.taiYuan}</p>

    <div className="grid-2">
      <section className="card"><h2>五行</h2><div className="elements"><ElementWheel chart={chart} /><ElementRows chart={chart} /></div></section>
      <section className="card"><h2>喜忌</h2><div className="verdict-line"><b>{v.level}</b><span>同党占 <span className="num">{v.support}%</span></span></div><i className="balance" aria-hidden="true"><em style={{ left: `${v.support}%` }} /></i><div className="balance-ends"><small>弱</small><small>中和</small><small>强</small></div>
        <dl className="uses"><div><dt>用神</dt><dd><El e={v.useful} /></dd></div><div><dt>喜神</dt><dd><El e={v.helpful} /></dd></div>{v.climate && <div><dt>调候</dt><dd><El e={v.climate} /></dd></div>}<div><dt>忌神</dt><dd><El e={v.avoid} /></dd></div></dl>
        <p>{v.special && `${v.special}。`}{v.reason}{v.climateNote}</p><small className="muted">程序按月令、藏干和远近加权得出的初判，命书里会再作推敲。</small></section>
    </div>
    <section className="card"><h2>大运</h2><p className="muted">{chart.luckStart.text}（{chart.luckStart.date}），{chart.luckStart.forward ? '顺行' : '逆行'}。竖条为这步运的平均顺逆，点开看流年。</p><LuckLine key={profile.id} chart={chart} /></section>
    <div className="grid-2">
      <section className="card"><h2>合冲刑害</h2>{chart.relations.length ? <ul className="relations">{chart.relations.map((r, i) => <li key={i}><span className={`rel rel-${r.type}`}>{r.type}</span>{r.text}<small>{r.where === '全局' ? '全局' : `${r.where[0]}柱与${r.where[1]}柱`}</small></li>)}</ul> : <p>四柱之间没有明显的合冲刑害，气势平顺。</p>}</section>
      <section className="card"><h2>神煞</h2>{starNames.length ? <dl className="star-notes">{starNames.map((s) => <div key={s}><dt>{s}</dt><dd>{STAR_NOTES[s]}</dd></div>)}</dl> : <p>没有常用神煞入命。</p>}</section>
    </div>
  </Page>
}
