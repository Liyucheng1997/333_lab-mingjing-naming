import { useState } from 'react'
import { ExternalLink, Eye, EyeOff } from 'lucide-react'
import { Modal, Segmented, Switch } from './ui.jsx'
import { useStore } from '../lib/store.jsx'
import { MODEL_LABEL } from '../lib/model.js'

export function SettingsModal() {
  const { settingsOpen, openSettings, settings, setPrefs, setApiKey, usage, clearAll, setToast } = useStore()
  return settingsOpen ? <Panel {...{ close: () => openSettings(false), settings, setPrefs, setApiKey, usage, clearAll, setToast }} /> : null
}
function Panel({ close, settings, setPrefs, setApiKey, usage, clearAll, setToast }) {
  const [key, setKey] = useState(settings.apiKey); const [url, setUrl] = useState(settings.baseURL); const [show, setShow] = useState(false); const [advanced, setAdvanced] = useState(Boolean(settings.baseURL)); const [state, setState] = useState(null); const [sure, setSure] = useState(false)
  const pref = (patch) => setPrefs((p) => ({ ...p, ...patch }))
  const save = async (e) => {
    e.preventDefault()
    const apiKey = key.trim(); const baseURL = url.trim().replace(/\/+$/, '')
    if (baseURL && !/^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(baseURL)) { setState({ error: '接口地址需要以 https:// 开头' }); return }
    if (!apiKey) { setApiKey(''); pref({ baseURL }); setState(null); setToast('已断开 Claude'); return }
    setState({ busy: true })
    try { const { verify } = await import('../lib/claude.js'); const name = await verify({ apiKey, baseURL }); setApiKey(apiKey); pref({ baseURL }); setToast(`已连接 ${name}`); close() } catch (error) {
      setState({ error: `${error.message}${error.detail ? `（${error.detail}）` : ''}`, keep: !['auth'].includes(error.kind) })
    }
  }
  return <Modal title="设置" onClose={close}>
    <form className="form" onSubmit={save}>
      <div className="field"><span>Claude API 密钥</span><div className="key-input"><input className="input" type={show ? 'text' : 'password'} value={key} autoComplete="off" spellCheck={false} placeholder="sk-ant-…" aria-label="Claude API 密钥" onChange={(e) => { setKey(e.target.value); setState(null) }} /><button type="button" className="icon-btn" aria-label={show ? '隐藏密钥' : '显示密钥'} onClick={() => setShow(!show)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
        <small>密钥只存在这台设备的浏览器里，由浏览器直接发给 Claude。建议单独建一个密钥，设好额度上限和有效期，别在公用电脑上记住它。<a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">去 Console 创建<ExternalLink size={12} /></a></small></div>
      <Switch label="在这台设备上记住密钥" note="关掉后，关闭标签页就会忘记" checked={settings.remember} onChange={(remember) => pref({ remember })} />
      {advanced ? <label className="field"><span>接口地址</span><input className="input" type="url" value={url} placeholder="默认 https://api.anthropic.com" onChange={(e) => { setUrl(e.target.value); setState(null) }} /><small>走自己的转发服务时才填。密钥会发给这个地址，只填你信得过的。</small></label> : <button type="button" className="text-btn left" onClick={() => setAdvanced(true)}>使用自己的接口地址</button>}
      {state?.error && <p className="form-error" role="alert">{state.error}{state.keep && <button type="button" className="link" onClick={() => { setApiKey(key.trim()); pref({ baseURL: url.trim().replace(/\/+$/, '') }); close() }}>仍然保存</button>}</p>}
      <button className="btn btn-primary btn-lg btn-block" disabled={state?.busy}>{state?.busy ? '正在验证…' : key.trim() ? '验证并保存' : settings.apiKey ? '断开连接' : '保存'}</button>
    </form>
    <div className="form settings-more">
      <div className="field"><span className="split">推演深度<Segmented label="推演深度" options={[['low', '快'], ['medium', '标准'], ['high', '深']]} value={settings.effort} onChange={(effort) => pref({ effort })} /></span><small>{MODEL_LABEL}。越深想得越久，费用也越高。</small></div>
      <div className="field"><span className="split">外观<Segmented label="外观" options={[['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']]} value={settings.theme} onChange={(theme) => pref({ theme })} /></span></div>
      <div className="field"><span>用量</span><small className="num">共 {usage.calls} 次，输入 {(usage.input / 1000).toFixed(1)}k、输出 {(usage.output / 1000).toFixed(1)}k token，约 ${usage.cost.toFixed(2)}（按公开价估算，以账单为准）</small></div>
      <button type="button" className="text-btn left danger" onClick={() => { if (!sure) { setSure(true); return } clearAll(); setToast('本机数据已清空'); close() }}>{sure ? '再点一次，清空档案、记录、对话和密钥' : '清空本机数据'}</button>
    </div>
  </Modal>
}
