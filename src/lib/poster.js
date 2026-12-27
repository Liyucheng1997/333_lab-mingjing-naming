// 把结论画成一张可分享的竖版图片，全程在本机完成
import { canvasBlob, saveBlob } from './image.js'
import { MANSIONS } from './sky.js'

const SERIF = '"Noto Serif SC Variable","Songti SC",serif'
export async function savePoster({ title, verdict, verse = [], pillars = [], note = '' }) {
  const W = 1080; const H = 1520
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H })
  const c = canvas.getContext('2d')
  await document.fonts.load(`900 90px ${SERIF}`, verdict + verse.join('') + title + note + '明境' + pillars.map((p) => p.ganzhi).join('') + MANSIONS.map((m) => m[0]).join(''))
  c.fillStyle = '#121418'; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; c.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6) }
  c.save(); c.translate(W / 2, 560); c.strokeStyle = 'rgba(236,239,242,.22)'; c.fillStyle = 'rgba(236,239,242,.42)'; c.textAlign = 'center'; c.textBaseline = 'middle'
  for (const r of [470, 416]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke() }
  let at = 0
  MANSIONS.forEach(([name, w]) => { const span = (w / 365) * Math.PI * 2; c.save(); c.rotate(at); c.beginPath(); c.moveTo(0, -416); c.lineTo(0, -470); c.stroke(); c.restore(); c.save(); c.rotate(at + span / 2); c.font = `${w < 4 ? 16 : 26}px ${SERIF}`; c.fillText(name, 0, -442); c.restore(); at += span })
  c.restore()
  c.fillStyle = '#eef0f2'; c.textAlign = 'center'; c.textBaseline = 'middle'
  const lines = verse.map((v) => v.replace(/[，。、,.\s]/g, ''))
  if (lines.length) {
    c.font = `600 52px ${SERIF}`
    lines.forEach((l, i) => [...l].forEach((ch, j) => c.fillText(ch, W / 2 + (lines.length - 1) * 58 - i * 116, 560 + (j - (l.length - 1) / 2) * 70)))
  } else {
    c.font = `700 66px ${SERIF}`; wrap(verdict, 9).forEach((l, i, a) => c.fillText(l, W / 2, 560 + (i - (a.length - 1) / 2) * 96))
  }
  c.font = `700 ${lines.length ? 50 : 34}px ${SERIF}`
  const below = lines.length ? wrap(verdict, 18) : [title]
  below.forEach((l, i) => c.fillText(l, W / 2, 1120 + i * 70))
  c.strokeStyle = 'rgba(236,239,242,.25)'; c.beginPath(); c.moveTo(110, 1255); c.lineTo(W - 110, 1255); c.stroke()
  c.font = `900 50px ${SERIF}`; c.textAlign = 'left'
  pillars.forEach((p, i) => c.fillText(p.ganzhi, 110 + i * 130, 1325))
  c.font = `500 26px ${SERIF}`; c.fillStyle = 'rgba(238,240,242,.6)'; c.fillText(note, 110, 1420)
  c.textAlign = 'right'; c.fillStyle = '#eef0f2'; c.font = `900 40px ${SERIF}`; c.fillText('明境', W - 110, 1420)
  saveBlob(await canvasBlob(canvas), `明境-${title.replace(/[\\/:*?"<>|\s]/g, '')}.png`)
}
const wrap = (text, n) => { const chars = [...text]; const out = []; while (chars.length) out.push(chars.splice(0, n).join('')); if (out.length > 1 && out.at(-1).length === 1) { out[out.length - 2] += out.pop() } return out }
