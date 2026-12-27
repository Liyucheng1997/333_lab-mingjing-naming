// 只支持对话里会用到的几种格式，全部渲染成 React 节点，不注入 HTML
const inline = (text) => text.split(/(\*\*[^*]+\*\*)/g).map((s, i) => (s.startsWith('**') && s.endsWith('**') && s.length > 4 ? <strong key={i}>{s.slice(2, -2)}</strong> : s.replace(/\*\*/g, '')))
export function Markdown({ text = '' }) {
  const out = []; let list = null
  const close = () => { if (list) { const L = list.tag; out.push(<L key={out.length}>{list.items.map((t, i) => <li key={i}>{inline(t)}</li>)}</L>); list = null } }
  for (const raw of text.split('\n')) {
    const line = raw.trim(); let m
    if (!line || /^(-{3,}|\*{3,})$/.test(line)) { if (line) close(); continue }
    if ((m = /^#{1,6}\s+(.*)/.exec(line))) { close(); out.push(<h3 key={out.length}>{inline(m[1])}</h3>) } else if ((m = /^[-*•]\s+(.*)/.exec(line))) { if (list?.tag !== 'ul') { close(); list = { tag: 'ul', items: [] } } list.items.push(m[1]) } else if ((m = /^\d+[.、]\s*(.*)/.exec(line))) { if (list?.tag !== 'ol') { close(); list = { tag: 'ol', items: [] } } list.items.push(m[1]) } else if ((m = /^>\s?(.*)/.exec(line))) { close(); out.push(<blockquote key={out.length}>{inline(m[1])}</blockquote>) } else { close(); out.push(<p key={out.length}>{inline(line)}</p>) }
  }
  close()
  return <div className="md">{out}</div>
}
