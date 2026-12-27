// 本机数据：档案、记录、设置。全部留在浏览器里，没有服务器。
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { buildChart } from './bazi.js'
import { replayable } from './model.js'

// SDK 体积较大，第一次推演时才加载
const consult = async (options) => (await import('./claude.js')).consult(options)

const PREFIX = 'mingjing:'
const read = (key, fallback, area = localStorage) => { try { const v = JSON.parse(area.getItem(PREFIX + key)); return v ?? fallback } catch { return fallback } }
function write(key, value, area = localStorage) {
  try { value === undefined ? area.removeItem(PREFIX + key) : area.setItem(PREFIX + key, JSON.stringify(value)); return true } catch { return false }
}
export const uid = () => crypto.randomUUID().slice(0, 8)

const DEFAULTS = { baseURL: '', effort: 'medium', remember: true, theme: 'auto' }
const Store = createContext(null)
export const useStore = () => useContext(Store)

export function StoreProvider({ children }) {
  const [profiles, setProfiles] = useState(() => read('profiles', []))
  const [activeId, setActiveId] = useState(() => read('active', null))
  const [records, setRecords] = useState(() => read('records', []))
  const [chats, setChats] = useState(() => read('chats', []))
  const [usage, setUsage] = useState(() => read('usage', { calls: 0, input: 0, output: 0, cost: 0 }))
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULTS, ...read('settings', {}) }))
  const [apiKey, setApiKey] = useState(() => read('key', '', sessionStorage) || read('key', ''))
  const [settingsOpen, openSettings] = useState(false)
  const [editing, editProfile] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => { write('profiles', profiles) }, [profiles])
  useEffect(() => { write('active', activeId) }, [activeId])
  useEffect(() => { if (!write('records', records)) write('records', records.slice(0, 20)) }, [records])
  useEffect(() => { if (!write('chats', chats)) write('chats', chats.slice(0, 5)) }, [chats])
  useEffect(() => { write('usage', usage) }, [usage])
  useEffect(() => { write('settings', prefs) }, [prefs])
  useEffect(() => {
    write('key', prefs.remember && apiKey ? apiKey : undefined)
    write('key', !prefs.remember && apiKey ? apiKey : undefined, sessionStorage)
  }, [apiKey, prefs.remember])
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.theme = prefs.theme === 'auto' ? (media.matches ? 'dark' : 'light') : prefs.theme }
    apply(); media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [prefs.theme])
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 3200); return () => clearTimeout(t) }, [toast])

  const charts = useMemo(() => {
    const map = new Map()
    profiles.forEach((p) => { try { map.set(p.id, buildChart(p)) } catch { /* 旧档案数据损坏时跳过 */ } })
    return map
  }, [profiles])
  const profile = profiles.find((p) => p.id === activeId) || profiles[0] || null
  const chart = profile ? charts.get(profile.id) || null : null

  const saveProfile = useCallback((p) => {
    const next = { ...p, id: p.id || uid() }
    setProfiles((all) => (all.some((x) => x.id === next.id) ? all.map((x) => (x.id === next.id ? next : x)) : [...all, next]))
    // 生辰改了，旧报告不再对应
    setRecords((all) => all.map((r) => (r.profileId === next.id && r.birth !== birthKey(next) ? { ...r, stale: true } : r)))
    setActiveId(next.id)
    return next
  }, [])
  const removeProfile = useCallback((id) => { setProfiles((all) => all.filter((p) => p.id !== id)); setActiveId((cur) => (cur === id ? null : cur)) }, [])
  const addRecord = useCallback((r) => { const next = { id: uid(), at: Date.now(), ...r }; setRecords((all) => [next, ...all].slice(0, 80)); return next }, [])
  const removeRecord = useCallback((id) => setRecords((all) => all.filter((r) => r.id !== id)), [])
  const countUsage = useCallback((u) => setUsage((t) => ({ calls: t.calls + 1, input: t.input + (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), output: t.output + (u.output_tokens || 0), cost: t.cost + (u.cost || 0) })), [])
  const clearAll = useCallback(() => { setProfiles([]); setActiveId(null); setRecords([]); setChats([]); setApiKey(''); setUsage({ calls: 0, input: 0, output: 0, cost: 0 }) }, [])

  const settings = useMemo(() => ({ ...prefs, apiKey }), [prefs, apiKey])
  const value = { profiles, profile, chart, charts, setActiveId, saveProfile, removeProfile, records, addRecord, removeRecord, chats, setChats, usage, countUsage, settings, setPrefs, setApiKey, connected: Boolean(apiKey), settingsOpen, openSettings, editing, editProfile, toast, setToast, clearAll }
  return <Store.Provider value={value}>{children}</Store.Provider>
}

export const birthKey = (p) => (p ? [p.birthDate, p.birthTime, p.gender, p.city, p.trueSolar, p.lateZiNextDay].join('|') : '')

/* 推演在后台进行：切换页面不会中断，写完自动存进记录。 */
const runs = new Map()
const listeners = new Set()
const IDLE = { status: 'idle' }
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
const setRun = (id, state) => { state ? runs.set(id, state) : runs.delete(id); listeners.forEach((fn) => fn()) }
export const useBusyCount = () => useSyncExternalStore(subscribe, () => [...runs.values()].filter((r) => r.status === 'thinking' || r.status === 'writing').length)

/** slot 区分同一档案下的不同主题（专题名、年份……），saved 决定带出哪条旧记录。 */
export function useReading({ kind, slot = '', profile, recall = () => true }) {
  const { records, addRecord, countUsage, settings, openSettings, setToast } = useStore()
  const birth = birthKey(profile)
  const id = [kind, slot, profile?.id, birth].join('|')
  const live = useSyncExternalStore(subscribe, () => runs.get(id) || IDLE)
  const saved = records.find((r) => r.kind === kind && !r.stale && r.profileId === (profile?.id || null) && r.birth === birth && recall(r))

  const run = async (spec) => {
    if (!settings.apiKey) { openSettings(true); return null }
    runs.get(id)?.control?.abort()
    const control = new AbortController()
    const mine = () => runs.get(id)?.control === control
    const update = (patch) => { if (mine()) setRun(id, { ...runs.get(id), ...patch }) }
    const page = location.hash
    setRun(id, { status: 'thinking', title: '', startedAt: Date.now(), control, meta: spec.meta || {} })
    try {
      const { data, usage } = await consult({
        settings, system: spec.system, messages: spec.messages, schema: spec.schema, signal: control.signal,
        onTitle: (title) => update({ title }),
        onPartial: (partial) => update({ status: 'writing', data: partial }),
      })
      countUsage(usage)
      if (!mine()) return null
      if (data.usable !== false) addRecord({ kind: spec.kind, title: spec.title, data, meta: spec.meta || {}, profileId: profile?.id || null, profileName: profile?.name || '', birth, cost: usage.cost })
      update({ status: 'done', data, cost: usage.cost })
      if (location.hash !== page) setToast(`${spec.title}已写好`)
      return data
    } catch (error) {
      if (mine()) setRun(id, error.kind === 'abort' ? null : { status: 'error', error })
      return null
    }
  }
  const reset = () => { runs.get(id)?.control?.abort(); setRun(id, null) }
  const busy = live.status === 'thinking' || live.status === 'writing'
  const data = live.data ?? (busy ? undefined : saved?.data)
  return { status: live.status, title: live.title, error: live.error, startedAt: live.startedAt, busy, data, meta: live.data ? live.meta : saved?.meta || {}, record: saved, run, stop: reset, reset }
}

/** 问命对话：历史只追加不改写，system 在开场时固定，跨天继续也不变。 */
export function useChat(conversation) {
  const { settings, openSettings, setChats, countUsage } = useStore()
  const id = `chat|${conversation?.id}`
  const live = useSyncExternalStore(subscribe, () => runs.get(id) || IDLE)
  const busy = live.status === 'thinking' || live.status === 'writing'

  const reply = async (conv) => {
    if (!settings.apiKey) { openSettings(true); return }
    const key = `chat|${conv.id}`
    if (['thinking', 'writing'].includes(runs.get(key)?.status)) return
    const control = new AbortController()
    const update = (patch) => { if (runs.get(key)?.control === control) setRun(key, { ...runs.get(key), ...patch }) }
    setRun(key, { status: 'thinking', title: '', startedAt: Date.now(), control })
    try {
      const { content, usage } = await consult({
        settings, system: conv.system, maxTokens: 24000, signal: control.signal,
        messages: conv.messages.map(({ role, content: c }) => ({ role, content: typeof c === 'string' ? c : replayable(c) })),
        onTitle: (title) => update({ title }), onText: (text) => update({ status: 'writing', text }),
      })
      countUsage(usage)
      setChats((all) => all.map((c) => (c.id === conv.id ? { ...c, at: Date.now(), messages: [...c.messages, { role: 'assistant', content }] } : c)))
      setRun(key, null)
    } catch (error) { setRun(key, error.kind === 'abort' ? null : { status: 'error', error }) }
  }
  const send = (conv, text) => {
    const next = { ...conv, at: Date.now(), title: conv.title || text.slice(0, 24), messages: [...conv.messages, { role: 'user', content: text }] }
    setChats((all) => [next, ...all.filter((c) => c.id !== conv.id)].slice(0, 30))
    reply(next)
  }
  return { ...live, busy, send, retry: () => reply(conversation), stop: () => live.control?.abort() }
}
