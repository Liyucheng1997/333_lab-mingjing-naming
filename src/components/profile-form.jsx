import { useMemo, useState } from 'react'
import { Lunar, LunarYear, Solar } from 'lunar-typescript'
import { CITIES, isKnownCity } from '../lib/cities.js'
import { buildChart } from '../lib/bazi.js'
import { Modal, Segmented, Switch } from './ui.jsx'
import { useStore } from '../lib/store.jsx'

const pad = (n) => String(n).padStart(2, '0')
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const THIS_YEAR = new Date().getFullYear()
const CN_MONTH = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
const cnDay = (d) => `${d === 10 ? '初十' : d === 20 ? '二十' : d === 30 ? '三十' : ['初', '十', '廿'][Math.floor(d / 10)] + '一二三四五六七八九'[(d % 10) - 1]}`

export const blankProfile = { name: '', gender: '男', birthDate: '1995-06-15', birthTime: '09:30', city: '北京', trueSolar: true, lateZiNextDay: false, calendar: '公历' }

function toLunar(date) { const [y, m, d] = date.split('-').map(Number); const l = Solar.fromYmd(y, m, d).getLunar(); return { y: l.getYear(), m: l.getMonth(), d: l.getDay() } }
function DateFields({ calendar, value, onChange }) {
  const [y, m, d] = value.split('-').map(Number)
  const lunar = useMemo(() => toLunar(value), [value])
  const isLunar = calendar === '农历'
  const cur = isLunar ? lunar : { y, m, d }
  const months = isLunar ? LunarYear.fromYear(cur.y).getMonthsInYear().map((x) => [x.getMonth(), `${x.isLeap() ? '闰' : ''}${CN_MONTH[Math.abs(x.getMonth()) - 1]}月`, x.getDayCount()]) : range(1, 12).map((x) => [x, `${x}月`, new Date(cur.y, x, 0).getDate()])
  const set = (patch) => {
    const next = { ...cur, ...patch }
    const list = isLunar ? LunarYear.fromYear(next.y).getMonthsInYear().map((x) => [x.getMonth(), x.getDayCount()]) : range(1, 12).map((x) => [x, new Date(next.y, x, 0).getDate()])
    const hit = list.find(([n]) => n === next.m) || list.find(([n]) => n === Math.abs(next.m))
    next.m = hit[0]; next.d = Math.min(next.d, hit[1])
    onChange(isLunar ? Lunar.fromYmd(next.y, next.m, next.d).getSolar().toYmd() : `${next.y}-${pad(next.m)}-${pad(next.d)}`)
  }
  const days = months.find(([n]) => n === cur.m)?.[2] || 30
  return <div className="date-fields">
    <select className="input" aria-label="年" value={cur.y} onChange={(e) => set({ y: Number(e.target.value) })}>{range(1901, THIS_YEAR).reverse().map((x) => <option key={x} value={x}>{x}年</option>)}</select>
    <select className="input" aria-label="月" value={cur.m} onChange={(e) => set({ m: Number(e.target.value) })}>{months.map(([n, t]) => <option key={n} value={n}>{t}</option>)}</select>
    <select className="input" aria-label="日" value={cur.d} onChange={(e) => set({ d: Number(e.target.value) })}>{range(1, days).map((x) => <option key={x} value={x}>{isLunar ? cnDay(x) : `${x}日`}</option>)}</select>
  </div>
}

export function ProfileForm({ initial, onSave, onPreview, submitLabel = '排出命盘', compact }) {
  const [form, setForm] = useState(() => ({ ...blankProfile, ...initial }))
  const [error, setError] = useState('')
  const set = (patch) => setForm((f) => {
    const next = { ...f, ...patch }
    if (onPreview) { try { onPreview(buildChart(next)) } catch { /* 输入过程中的无效值不预览 */ } }
    return next
  })
  const unknown = !form.birthTime
  const submit = (e) => {
    e.preventDefault()
    if (!isKnownCity(form.city)) { setError(`还没有收录“${form.city}”，请选最近的地级市`); return }
    try { buildChart(form); onSave({ ...form, name: form.name.trim(), city: form.city.trim().replace(/市$/, '') }) } catch (err) { setError(err.message) }
  }
  return <form className="form" onSubmit={submit}>
    <div className="form-row">
      <label className="field"><span>称呼</span><input className="input" value={form.name} maxLength={12} placeholder="选填，如 小满" onChange={(e) => set({ name: e.target.value })} /></label>
      <div className="field fit"><span>性别</span><Segmented label="性别" options={['男', '女']} value={form.gender} onChange={(gender) => set({ gender })} /></div>
    </div>
    <div className="field"><span className="split">出生日期<Segmented label="历法" options={['公历', '农历']} value={form.calendar} onChange={(calendar) => set({ calendar })} /></span><DateFields calendar={form.calendar} value={form.birthDate} onChange={(birthDate) => set({ birthDate })} /></div>
    <div className="form-row">
      <div className="field"><span className="split">出生时间<label className="tick"><input type="checkbox" checked={unknown} onChange={(e) => set({ birthTime: e.target.checked ? '' : '12:00' })} />不清楚</label></span><input className="input" type="time" aria-label="出生时间" value={form.birthTime} disabled={unknown} onChange={(e) => e.target.value && set({ birthTime: e.target.value })} /></div>
      <label className="field"><span>出生地</span><input className="input" list="cities" value={form.city} placeholder="城市" onChange={(e) => { setError(''); set({ city: e.target.value }) }} /><datalist id="cities">{CITIES.map((c) => <option key={c.name} value={c.name} />)}</datalist></label>
    </div>
    {!compact && <div className="switches">
      <Switch label="按真太阳时排盘" note="依出生地经度校正，时辰交界处会有差别" checked={form.trueSolar} onChange={(trueSolar) => set({ trueSolar })} />
      <Switch label="23 点后算第二天" note="子时换日的另一种流派，默认不换" checked={form.lateZiNextDay} onChange={(lateZiNextDay) => set({ lateZiNextDay })} />
    </div>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="btn btn-primary btn-lg btn-block">{submitLabel}</button>
  </form>
}

export function ProfileModal() {
  const { editing, editProfile, saveProfile, removeProfile, setToast } = useStore()
  const [sure, setSure] = useState(false)
  if (!editing) return null
  const exists = Boolean(editing.id)
  const close = () => { setSure(false); editProfile(null) }
  return <Modal title={exists ? '修改生辰' : '新的命盘'} onClose={close}>
    <ProfileForm key={editing.id || 'new'} initial={editing} submitLabel={exists ? '保存' : '排出命盘'} onSave={(p) => { const saved = saveProfile(p); const after = editing.onSaved; close(); if (after) after(saved); else if (!exists) location.hash = '#/chart' }} />
    {exists && <button type="button" className="text-btn danger" onClick={() => { if (!sure) { setSure(true); return } removeProfile(editing.id); setToast('命盘已删除'); close() }}>{sure ? '再点一次，确认删除' : '删除这张命盘'}</button>}
  </Modal>
}
