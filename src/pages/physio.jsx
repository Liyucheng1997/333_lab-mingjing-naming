import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, X } from 'lucide-react'
import { Modal, Page, ReadingShell, Segmented, Switch } from '../components/ui.jsx'
import { GUIDES } from '../components/art.jsx'
import { PhysioReport, reportText } from '../components/reports.jsx'
import { PHYSIO, physioSpec } from '../lib/prompts.js'
import { preparePhoto } from '../lib/image.js'
import { useReading, useStore } from '../lib/store.jsx'
import { savePoster } from '../lib/poster.js'
import { startChat } from './ask.jsx'

// 照片只留在内存里：切换页面还在，关掉网页就没了，也不写入记录
const photos = new Map()

export default function PhysioPage({ query }) {
  const wanted = query.get('mode')
  const [mode, setMode] = useState(PHYSIO[wanted] ? wanted : '面相')
  return <Page wide title="观相" lead="传统相法看的是形与神。照片只在推演时发给 Claude，本机不保存。" actions={<Segmented label="看什么" options={Object.keys(PHYSIO)} value={mode} onChange={setMode} />}><Studio key={mode} mode={mode} /></Page>
}
function Studio({ mode }) {
  const store = useStore(); const { profile, chart, setToast } = store
  const [photo, setPhotoState] = useState(photos.get(mode) || null)
  const [camera, setCamera] = useState(false); const [pad, setPad] = useState(false); const [drag, setDrag] = useState(false)
  const [question, setQuestion] = useState(''); const [hand, setHand] = useState('左手'); const [useChart, setUseChart] = useState(Boolean(chart) && ['面相', '手相', '体相'].includes(mode))
  const input = useRef(null)
  const info = PHYSIO[mode]; const Guide = GUIDES[mode]
  const reading = useReading({ kind: 'physio', slot: mode, profile, recall: () => false })
  const setPhoto = (p) => { reading.reset(); p ? photos.set(mode, p) : photos.delete(mode); setPhotoState(p) }
  const take = async (blob) => { if (!blob) return; try { setPhoto(await preparePhoto(blob)); setCamera(false); setPad(false) } catch (e) { setToast(e.message) } }
  useEffect(() => { const paste = (e) => { const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/')); if (f) take(f) }; addEventListener('paste', paste); return () => removeEventListener('paste', paste) })
  const linked = useChart && chart
  const start = () => reading.run(physioSpec({ mode, image: photo, chart: linked ? chart : null, profile, question: question.trim(), hand: mode === '手相' ? hand : '' }))
  const showReport = photo && (reading.busy || reading.data)
  return <>
    {!showReport && <div className="studio">
      <div className={`rub stage ${drag ? 'drag' : ''} ${photo ? 'has-photo' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]) }}>
        {photo ? <><img src={photo.url} alt="待看的照片" /><button type="button" className="icon-btn stage-clear" aria-label="换一张" onClick={() => setPhoto(null)}><X size={18} /></button></> : <><Guide /><p>{info.hint}</p><div className="row">{mode === '字相' && <button type="button" className="btn btn-light" onClick={() => setPad(true)}>写一个字</button>}<button type="button" className={mode === '字相' ? 'btn btn-ghost' : 'btn btn-light'} onClick={() => input.current.click()}><ImagePlus size={16} />选择照片</button><button type="button" className="btn btn-ghost" onClick={() => setCamera(true)}><Camera size={16} />拍照</button></div></>}
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files[0]); e.target.value = '' }} />
      </div>
      <div className="studio-side">
        <h2>看{mode}</h2><p>{BLURB[mode]}</p>
        {mode === '手相' && <div className="field"><span>哪只手</span><Segmented label="哪只手" options={['左手', '右手']} value={hand} onChange={setHand} /></div>}
        <label className="field"><span>想问什么</span><input className="input" value={question} maxLength={80} placeholder={mode === '字相' ? '例如：这次面试怎么样' : '选填'} onChange={(e) => setQuestion(e.target.value)} /></label>
        {chart && <Switch label="与命盘互相印证" note={`参照${profile.name || '当前命盘'}的八字，照片应为本人`} checked={useChart} onChange={setUseChart} />}
        {reading.status === 'error' && <div className="error-note" role="alert"><div><b>{reading.error.message}</b>{reading.error.detail && <small>{reading.error.detail}</small>}</div></div>}
        <button type="button" className="btn btn-primary btn-lg btn-block" disabled={!photo} onClick={start}>{photo ? `开始看${mode}` : `先准备${info.upload}`}</button>
        <small className="muted">请使用本人的照片，或先征得对方同意。相法不能用来判断健康、品行或能力。</small>
      </div></div>}
    {showReport && <ReadingShell reading={reading} onStart={start}
      onShare={reading.data?.usable === false ? null : () => savePoster({ title: mode, verdict: reading.data.headline, pillars: linked ? chart.pillars : [], note: `${mode}　${reading.data.type?.name || ''}` }).catch(() => setToast('图片没有生成，请重试'))}
      followUp={reading.data?.usable === false ? null : () => startChat(store, { context: `${mode}\n${reportText('physio', reading.data)}`, title: `聊聊${mode}` })}>
      {(data) => <PhysioReport data={data} mode={mode} photo={photo} />}</ReadingShell>}
    {showReport && !reading.busy && <button type="button" className="text-btn" onClick={() => setPhoto(null)}>换一张照片重新看</button>}
    {camera && <CameraModal mode={mode} onShot={take} onClose={() => setCamera(false)} />}
    {pad && <PadModal onDone={take} onClose={() => setPad(false)} />}
  </>
}
const BLURB = {
  面相: '定五行面形，量三停比例，再看眉眼鼻口耳与十二宫。看到的部位会逐个标在照片上。', 手相: '先看手形，再描出生命线、智慧线、感情线和事业线，兼看掌丘。掌纹会直接描在照片上。',
  体相: '看骨架比例、肩背、重心与站姿，归到木火土金水五种形体。只谈体态气质，不评胖瘦美丑。', 字相: '心里想着要问的事，写一个字。从结构、笔势与拆字来看眼下的心境和去向。', 居相: '拍客厅、卧室或工位，看明堂、动线、采光与靠山。建议都是挪一挪、收一收就能做到的。',
}

function CameraModal({ mode, onShot, onClose }) {
  const video = useRef(null); const [facing, setFacing] = useState(mode === '面相' ? 'user' : 'environment'); const [error, setError] = useState(''); const [ready, setReady] = useState(false)
  const Guide = ['面相', '手相', '体相'].includes(mode) ? GUIDES[mode] : () => null // 其余参考图会挡住画面
  useEffect(() => {
    let stream; let gone = false
    setReady(false); setError('')
    if (!navigator.mediaDevices?.getUserMedia) { setError('这个浏览器不支持直接拍照，请改用选择照片'); return undefined }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } } }).then((s) => { if (gone) { s.getTracks().forEach((t) => t.stop()); return } stream = s; video.current.srcObject = s; setReady(true) }).catch(() => setError('没有打开相机，请检查权限，或改用选择照片'))
    return () => { gone = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [facing])
  const shoot = () => { const v = video.current; const c = Object.assign(document.createElement('canvas'), { width: v.videoWidth, height: v.videoHeight }); c.getContext('2d').drawImage(v, 0, 0); c.toBlob(onShot, 'image/jpeg', 0.94) }
  return <Modal title={`拍${mode}`} onClose={onClose} wide><div className="camera rub"><video ref={video} autoPlay playsInline muted className={facing === 'user' ? 'mirror' : ''} />{!error && <Guide />}{error && <p>{error}</p>}</div><div className="row center"><button type="button" className="btn" onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>切换镜头</button><button type="button" className="btn btn-primary" disabled={!ready} onClick={shoot}>拍下</button></div></Modal>
}
function PadModal({ onDone, onClose }) {
  const canvas = useRef(null); const last = useRef(null); const [drawn, setDrawn] = useState(false)
  const clear = () => { const c = canvas.current; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); setDrawn(false) }
  useEffect(clear, [])
  const pos = (e) => { const b = canvas.current.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * 720, y: ((e.clientY - b.top) / b.height) * 720, t: e.timeStamp } }
  const move = (e) => {
    if (!last.current) return
    const x = canvas.current.getContext('2d'); const a = last.current
    for (const ev of e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent]) {
      const p = pos(ev); const from = last.current; const speed = Math.hypot(p.x - from.x, p.y - from.y) / Math.max(1, p.t - from.t)
      const w = (from.w ?? 16) * 0.75 + Math.max(6, 24 - speed * 7) * 0.25
      x.strokeStyle = '#15171a'; x.lineCap = 'round'; x.lineWidth = w; x.beginPath(); x.moveTo(from.x, from.y); x.lineTo(p.x, p.y); x.stroke(); last.current = { ...p, w }
    }
    if (a) setDrawn(true)
  }
  return <Modal title="写一个字" onClose={onClose}><p>心里想着要问的事，写第一个浮上来的字。</p><div className="pad"><canvas ref={canvas} width="720" height="720" aria-label="手写区" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = pos(e) }} onPointerMove={move} onPointerUp={() => { last.current = null }} onPointerCancel={() => { last.current = null }} /></div><div className="row center"><button type="button" className="btn" onClick={clear}>重写</button><button type="button" className="btn btn-primary" disabled={!drawn} onClick={() => canvas.current.toBlob(onDone, 'image/png')}>写好了</button></div></Modal>
}
