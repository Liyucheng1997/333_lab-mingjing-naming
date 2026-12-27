import { Solar } from 'lunar-typescript'
import { isClash, relationsBetween, tenGod } from './bazi.js'

export function dayInfo(date, chart) {
  const [y, m, d] = date.split('-').map(Number)
  const lunar = Solar.fromYmdHms(y, m, d, 12, 0, 0).getLunar()
  const gz = lunar.getDayInGanZhi()
  const term = lunar.getJieQi()
  const info = {
    date, ganzhi: gz, year: lunar.getYearInGanZhiExact(), month: lunar.getMonthInGanZhiExact(), zodiac: lunar.getYearShengXiaoExact(),
    lunarText: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`, week: '日一二三四五六'[new Date(y, m - 1, d).getDay()],
    term, nextTerm: `${lunar.getNextJieQi(true).getName()} ${lunar.getNextJieQi(true).getSolar().toYmd().slice(5).replace('-', '月')}日`,
    good: lunar.getDayYi().filter((x) => x !== '无'), avoid: lunar.getDayJi().filter((x) => x !== '无'),
    officer: lunar.getZhiXing(), god: lunar.getDayTianShen(), lucky: lunar.getDayTianShenLuck() === '吉',
    clash: lunar.getDayChongShengXiao(), sha: lunar.getDaySha(), xiu: lunar.getXiu(), xiuLuck: lunar.getXiuLuck(),
    wealth: lunar.getDayPositionCaiDesc(), joy: lunar.getDayPositionXiDesc(), fortune: lunar.getDayPositionFuDesc(),
    festivals: [...lunar.getFestivals(), ...lunar.getSolar().getFestivals()],
    hours: lunar.getTimes().slice(0, 12).map((t) => ({ ganzhi: t.getGanZhi(), range: `${t.getMinHm()}–${t.getMaxHm()}`, lucky: t.getTianShenLuck() === '吉', clash: t.getChongShengXiao() })),
  }
  if (chart) info.mine = personal(gz, chart)
  return info
}

const TONE = {
  比肩: '宜与同辈协作，少争先后', 劫财: '人情往来多，花销留个数', 食神: '心情松快，适合创作与小聚', 伤官: '点子多、话也多，出口前缓一缓', 正财: '适合处理账目与日常实务', 偏财: '有机动的机会，见好就收',
  正官: '宜按规矩办事，见上级、递材料', 七杀: '事情来得急，先挑最要紧的做', 正印: '适合学习、休整、请教长辈', 偏印: '适合独处钻研，别想太多',
}
export function personal(gz, chart) {
  const day = chart.pillars[2]; const god = tenGod(chart.dayStem, gz[0])
  const hits = relationsBetween({ stem: gz[0], branch: gz[1] }, day)
  return { god, tone: TONE[god], hits, clash: isClash(gz[1], day.branch), yearClash: isClash(gz[1], chart.pillars[0].branch) }
}

export const MATTERS = { 嫁娶: ['嫁娶'], 搬家: ['入宅', '移徙'], 开业: ['开市'], 签约: ['立券', '交易'], 出行: ['出行'], 动土装修: ['动土', '修造'], 安床: ['安床'], 求医: ['求医', '治病'], 理发: ['理发'] }
export function pickDays(from, matter, chart, limit = 12) {
  const keys = MATTERS[matter]; const out = []
  const start = new Date(`${from}T12:00:00`)
  for (let i = 0; i < 180 && out.length < limit; i++) {
    const t = new Date(start); t.setDate(start.getDate() + i)
    const date = ymd(t); const info = dayInfo(date, chart)
    if (!info.lucky || !keys.some((k) => info.good.includes(k)) || keys.some((k) => info.avoid.includes(k))) continue
    if (info.mine && (info.mine.clash || info.mine.yearClash)) continue
    out.push(info)
  }
  return out
}
export const ymd = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
