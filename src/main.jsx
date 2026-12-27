import { Component, StrictMode, Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronDown, History, Menu, Plus, Settings, UserRound } from 'lucide-react'
import '@fontsource-variable/noto-serif-sc/index.css'
import './styles/base.css'
import './styles/app.css'
import { StoreProvider, useBusyCount, useStore } from './lib/store.jsx'
import { installGrain } from './lib/grain.js'
import { cx, go } from './components/ui.jsx'
import { ProfileModal } from './components/profile-form.jsx'
import { SettingsModal } from './components/settings.jsx'
import Home from './pages/home.jsx'
import ChartPage from './pages/chart.jsx'
import ReadingPage from './pages/reading.jsx'
import FortunePage from './pages/fortune.jsx'
import MatchPage from './pages/match.jsx'
import PhysioPage from './pages/physio.jsx'
import AskPage from './pages/ask.jsx'
import OraclePage from './pages/oracle.jsx'
import AlmanacPage from './pages/almanac.jsx'
import RecordsPage from './pages/records.jsx'

// 签名书体较多，只在起名页加载
const NamingPage = lazy(() => import('./pages/naming.jsx'))

const ROUTES = { chart: ['命盘', ChartPage], reading: ['命书', ReadingPage], fortune: ['运势', FortunePage], match: ['合盘', MatchPage], physio: ['观相', PhysioPage], ask: ['问命', AskPage], oracle: ['起卦', OraclePage], naming: ['起名', NamingPage], almanac: ['黄历', AlmanacPage] }
const NAV = Object.entries(ROUTES).map(([k, [t]]) => [k, t])
const parse = () => { const [path, q = ''] = location.hash.replace(/^#\/?/, '').split('?'); return { path, query: new URLSearchParams(q) } }

function App() {
  const [route, setRoute] = useState(parse)
  const { toast } = useStore()
  useEffect(() => { const on = () => { setRoute((old) => { const next = parse(); if (old.path !== next.path) scrollTo(0, 0); return next }) }; addEventListener('hashchange', on); return () => removeEventListener('hashchange', on) }, [])
  const Current = route.path === 'records' ? RecordsPage : ROUTES[route.path]?.[1] || Home
  const title = route.path === 'records' ? '记录' : ROUTES[route.path]?.[0]
  useEffect(() => { document.title = title ? `${title} · 明境` : '明境 · AI 八字与观相' }, [title])
  return <>
    <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.scrollIntoView() }}>跳到正文</a>
    <TopBar path={route.path} home={Current === Home} />
    <Boundary key={route.path}><Suspense fallback={<main className="page" />}><Current query={route.query} /></Suspense></Boundary>
    {route.path !== 'ask' && <footer className="site-foot"><p>明境用传统命理与相法做自我观察，内容供参考，不替代医疗、法律、投资与心理专业意见。</p></footer>}
    <TabBar path={route.path} />
    <ProfileModal /><SettingsModal />
    <div className="toast" role="status" data-show={Boolean(toast)}>{toast}</div>
  </>
}

function useMenu() {
  const [open, setOpen] = useState(false); const ref = useRef(null)
  useEffect(() => { if (!open) return undefined; const off = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false) }; addEventListener('pointerdown', off); addEventListener('keydown', off); return () => { removeEventListener('pointerdown', off); removeEventListener('keydown', off) } }, [open])
  return { open, setOpen, ref }
}
function TopBar({ path, home }) {
  const { profiles, profile, charts, setActiveId, editProfile, openSettings, connected } = useStore()
  const menu = useMenu(); const busy = useBusyCount()
  return <header className={cx('topbar', home && 'on-ink')}><a className="brand" href="#/" aria-label="明境首页"><Mark /><b>明境</b></a>
    <nav aria-label="主导航">{NAV.map(([k, t]) => <a key={k} href={`#/${k}`} aria-current={path === k ? 'page' : undefined}>{t}</a>)}</nav>
    <div className="top-tools"><div className="menu-wrap" ref={menu.ref}><button type="button" className="who" aria-expanded={menu.open} onClick={() => (profile ? menu.setOpen(!menu.open) : editProfile({}))}><UserRound size={15} />{profile ? profile.name || '未具名' : '填写生辰'}{profile && <ChevronDown size={14} />}</button>
      {menu.open && <div className="menu">{profiles.map((p) => <button type="button" key={p.id} className={p.id === profile.id ? 'on' : ''} onClick={() => { setActiveId(p.id); menu.setOpen(false) }}><b>{p.name || '未具名'}</b><small>{charts.get(p.id)?.pillars.map((x) => x.ganzhi).join(' ')}</small></button>)}<hr /><button type="button" onClick={() => { menu.setOpen(false); editProfile(profile) }}>修改当前生辰</button><button type="button" onClick={() => { menu.setOpen(false); editProfile({}) }}><Plus size={14} />添加一个人</button></div>}</div>
      <a className={cx('icon-btn', busy > 0 && 'busy')} href="#/records" aria-label={busy ? `记录，${busy} 项推演中` : '记录'} title="记录"><History size={18} /></a>
      <button type="button" className={cx('icon-btn', !connected && 'attention')} aria-label={connected ? '设置' : '设置，尚未连接 Claude'} title="设置" onClick={() => openSettings(true)}><Settings size={18} /></button></div></header>
}
function TabBar({ path }) {
  const menu = useMenu(); const main = ['chart', 'reading', 'physio', 'ask']
  return <nav className="tabbar" aria-label="底部导航" ref={menu.ref}>{main.map((k) => <a key={k} href={`#/${k}`} aria-current={path === k ? 'page' : undefined} onClick={() => menu.setOpen(false)}><i>{ROUTES[k][0][1]}</i>{ROUTES[k][0]}</a>)}<button type="button" aria-expanded={menu.open} onClick={() => menu.setOpen(!menu.open)}><i><Menu size={17} /></i>更多</button>
    {menu.open && <div className="menu up">{[...NAV.filter(([k]) => !main.includes(k)), ['records', '记录']].map(([k, t]) => <button type="button" key={k} onClick={() => { menu.setOpen(false); go(k) }}>{t}</button>)}</div>}</nav>
}
const Mark = () => <svg viewBox="-16 -16 32 32" width="26" height="26" aria-hidden="true"><circle r="14.5" /><circle r="9.5" />{Array.from({ length: 12 }, (_, i) => <line key={i} y1="-14.5" y2="-9.5" transform={`rotate(${i * 30})`} />)}<circle r="2.4" className="dot" /></svg>

class Boundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() { return this.state.error ? <main className="page"><div className="error-note"><div><b>这一页没能显示出来</b><small>{String(this.state.error.message)}</small></div><button type="button" className="btn btn-primary btn-sm" onClick={() => location.reload()}>刷新</button></div></main> : this.props.children }
}

installGrain()
createRoot(document.getElementById('root')).render(<StrictMode><StoreProvider><App /></StoreProvider></StrictMode>)
