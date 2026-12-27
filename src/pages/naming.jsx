import '@fontsource/zhi-mang-xing/400.css'
import '@fontsource/ma-shan-zheng/400.css'
import '@fontsource/liu-jian-mao-cao/400.css'
import '@fontsource/long-cang/400.css'
import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { NeedProfile, Page, ReadingShell, Segmented } from '../components/ui.jsx'
import { NameCards, reportText } from '../components/reports.jsx'
import { El } from '../components/chart-parts.jsx'
import { namingSpec } from '../lib/prompts.js'
import { offlineNames } from '../lib/naming.js'
import { useReading, useStore } from '../lib/store.jsx'
import { canvasBlob, saveBlob } from '../lib/image.js'
import { startChat } from './ask.jsx'

export default function NamingPage() {
  const { profile, chart } = useStore()
  if (!chart) return <Page title="起名" lead="按命盘喜用取名，再写成一枚签名。"><NeedProfile what="按八字取名" /></Page>
  return <Naming key={profile.id} />
}
function Naming() {
  const store = useStore(); const { profile, chart, setToast, connected } = store
  const [want, setWant] = useState({ surname: '', length: '两字', style: '清雅，有书卷气', generation: '', avoid: '' })
  const [offline, setOffline] = useState(null); const [active, setActive] = useState(0)
  const reading = useReading({ kind: 'naming', profile })
  const set = (k) => (e) => setWant({ ...want, [k]: e.target.value })
  const valid = /^[\u3400-\u9fff]{1,2}$/.test(want.surname.trim())
  const check = () => { if (!valid) setToast('请先填写一到两个汉字的姓氏'); return valid }
  const start = () => { if (!check()) return; setOffline(null); setActive(0); reading.run(namingSpec(chart, profile, { ...want, surname: want.surname.trim() })) }
  const useOffline = () => { if (!check()) return; reading.reset(); setActive(0); setOffline({ surname: want.surname.trim(), names: offlineNames(want.surname.trim(), chart.verdict.useful, chart.verdict.helpful) }) }
  const surname = offline ? offline.surname : reading.meta?.surname || ''
  const names = offline ? offline.names : reading.data?.names || []
  const chosen = names[Math.min(active, names.length - 1)]
  return <Page title="起名" lead={`为${profile.name || '当前命盘'}取名。换一个人，请在右上角切换命盘。`}>
    <section className="card naming-form"><div className="form-row three"><label className="field"><span>姓氏</span><input className="input" value={want.surname} maxLength={2} placeholder="如 林" onChange={set('surname')} /></label><div className="field"><span>名的字数</span><Segmented label="名的字数" options={['单字', '两字', '都可以']} value={want.length} onChange={(length) => setWant({ ...want, length })} /></div><label className="field"><span>期望气质</span><input className="input" value={want.style} maxLength={40} onChange={set('style')} /></label></div>
      <div className="form-row three"><label className="field"><span>辈分字</span><input className="input" value={want.generation} maxLength={1} placeholder="选填" onChange={set('generation')} /></label><label className="field"><span>避开的字</span><input className="input" value={want.avoid} maxLength={20} placeholder="长辈名讳等，选填" onChange={set('avoid')} /></label><div className="field"><span>命局所喜</span><p className="wants"><El e={chart.verdict.useful} /><El e={chart.verdict.helpful} /></p></div></div>
      <div className="row"><button type="button" className="btn btn-primary btn-lg" disabled={reading.busy} onClick={start}>取八个名字</button><button type="button" className="btn btn-lg" onClick={useOffline}>{connected ? '看看词库' : '先用离线词库'}</button></div></section>
    {offline ? <section className="report"><p className="lede">离线词库按喜用五行挑了八个，没有逐字推敲。接上 Claude 可得到为这张命盘专门取的名字。</p><NameCards names={names} surname={surname} active={active} onPick={setActive} /></section>
      : (reading.data || reading.busy || reading.status === 'error') && <ReadingShell reading={reading} onStart={start} followUp={() => startChat(store, { context: `${surname}姓取名\n${reportText('naming', reading.data)}`, title: '接着挑名字' })}>{(data) => <><p className="lede">{data.approach}</p><NameCards names={data.names} surname={surname} active={active} onPick={setActive} /></>}</ReadingShell>}
    {chosen && !reading.busy && <Signature cn={surname + (chosen.given || '')} en={chosen.english || ''} />}
  </Page>
}

const HANDS = [['行草', 'Zhi Mang Xing'], ['楷意', 'Ma Shan Zheng'], ['狂草', 'Liu Jian Mao Cao'], ['手札', 'Long Cang'], ['宋刻', 'Noto Serif SC Variable']]
const INKS = { 墨: '#15171a', 朱: '#b8351f', 青: '#1a5fb0' }
function Signature({ cn, en }) {
  const ref = useRef(null); const [hand, setHand] = useState('行草'); const [ink, setInk] = useState('墨'); const [seal, setSeal] = useState('有印'); const [paper, setPaper] = useState('白底')
  useEffect(() => {
    let live = true
    const family = HANDS.find(([n]) => n === hand)[1]
    const font = (px) => `${hand === '宋刻' ? 700 : 400} ${px}px "${family}"`
    Promise.all([document.fonts.load(font(260), cn), document.fonts.load(font(90), en), document.fonts.load('900 60px "Noto Serif SC Variable"', cn)]).catch(() => {}).then(() => {
      if (!live || !ref.current) return
      const c = ref.current.getContext('2d'); const W = 1600; const H = 760
      c.clearRect(0, 0, W, H); if (paper === '白底') { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H) }
      c.fillStyle = INKS[ink]; c.textBaseline = 'middle'; c.textAlign = 'center'
      let size = 340; c.font = font(size); const wide = c.measureText(cn).width; if (wide > 1100) { size *= 1100 / wide; c.font = font(size) }
      const x = seal === '有印' ? W / 2 - 60 : W / 2
      c.fillText(cn, x, 320); const right = x + c.measureText(cn).width / 2
      c.font = font(104); c.fillText(en, x, 590)
      if (seal === '有印') {
        const s = 112; const sx = Math.min(W - s - 60, right + 44); const sy = 400
        c.fillStyle = '#b8351f'; c.fillRect(sx, sy, s, s); c.globalCompositeOperation = paper === '白底' ? 'source-over' : 'destination-out'; c.fillStyle = '#fff'; c.font = `900 ${cn.length > 2 ? 44 : 50}px "Noto Serif SC Variable"`
        const chars = [...cn].slice(0, 4); if (chars.length === 3) chars.push('印')
        const cols = chars.length === 2 ? [[0.5, 0.29], [0.5, 0.71]] : [[0.71, 0.29], [0.71, 0.71], [0.29, 0.29], [0.29, 0.71]]
        chars.forEach((ch, i) => c.fillText(ch, sx + s * cols[i][0], sy + s * cols[i][1])); c.globalCompositeOperation = 'source-over'
      }
    })
    return () => { live = false }
  }, [cn, en, hand, ink, seal, paper])
  const save = async () => saveBlob(await canvasBlob(ref.current), `${cn}-${hand}.png`)
  return <section className="signature"><h2 className="section-title">写成签名</h2><div className="card"><div className={paper === '透明' ? 'sign-paper clear' : 'sign-paper'}><canvas ref={ref} width="1600" height="760" role="img" aria-label={`${cn} ${en} ${hand}签名`} /></div><div className="sign-tools"><Segmented label="书体" options={HANDS.map(([n]) => n)} value={hand} onChange={setHand} /><Segmented label="墨色" options={Object.keys(INKS)} value={ink} onChange={setInk} /><Segmented label="印章" options={['有印', '无印']} value={seal} onChange={setSeal} /><Segmented label="底色" options={['白底', '透明']} value={paper} onChange={setPaper} /><button type="button" className="btn btn-primary" onClick={save}><Download size={16} />下载 PNG</button></div></div></section>
}
