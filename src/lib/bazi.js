// 四柱排盘引擎：全部在本机计算，不依赖网络。
import { Solar } from 'lunar-typescript'
import { cityByName } from './cities.js'

export const STEMS = [...'甲乙丙丁戊己庚辛壬癸']
export const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥']
export const ELEMENTS = ['木', '火', '土', '金', '水']
export const STEM_ELEMENT = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' }
export const BRANCH_ELEMENT = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' }
export const ZODIAC = Object.fromEntries(BRANCHES.map((b, i) => [b, [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'][i]]))
const HIDDEN = { 子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊', 午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲' }
const HIDDEN_WEIGHT = { 1: [1], 2: [0.7, 0.3], 3: [0.6, 0.25, 0.15] }

const NAYIN = ['海中金', '炉中火', '大林木', '路旁土', '剑锋金', '山头火', '涧下水', '城头土', '白蜡金', '杨柳木', '泉中水', '屋上土', '霹雳火', '松柏木', '长流水', '沙中金', '山下火', '平地木', '壁上土', '金箔金', '覆灯火', '天河水', '大驿土', '钗钏金', '桑柘木', '大溪水', '沙中土', '天上火', '石榴木', '大海水']
const STAGES = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养']
const STAGE_START = { 甲: '亥', 乙: '午', 丙: '寅', 丁: '酉', 戊: '寅', 己: '酉', 庚: '巳', 辛: '子', 壬: '申', 癸: '卯' }

export const generates = (e) => ELEMENTS[(ELEMENTS.indexOf(e) + 1) % 5] // 我生
export const controls = (e) => ELEMENTS[(ELEMENTS.indexOf(e) + 2) % 5] // 我克
export const controlledBy = (e) => ELEMENTS[(ELEMENTS.indexOf(e) + 3) % 5] // 克我
export const generatedBy = (e) => ELEMENTS[(ELEMENTS.indexOf(e) + 4) % 5] // 生我

const isYang = (stem) => STEMS.indexOf(stem) % 2 === 0

export function tenGod(dayStem, stem) {
  const me = STEM_ELEMENT[dayStem]
  const it = STEM_ELEMENT[stem]
  const same = isYang(dayStem) === isYang(stem)
  if (it === me) return same ? '比肩' : '劫财'
  if (it === generates(me)) return same ? '食神' : '伤官'
  if (it === controls(me)) return same ? '偏财' : '正财'
  if (it === controlledBy(me)) return same ? '七杀' : '正官'
  return same ? '偏印' : '正印'
}

export const ganzhiIndex = (gz) => {
  const s = STEMS.indexOf(gz[0]); const b = BRANCHES.indexOf(gz[1])
  for (let i = s; i < 60; i += 10) if (i % 12 === b) return i
  return -1
}
export const ganzhiAt = (i) => { const n = ((i % 60) + 60) % 60; return STEMS[n % 10] + BRANCHES[n % 12] }
export const nayin = (gz) => NAYIN[Math.floor(ganzhiIndex(gz) / 2)]
export function voidBranches(gz) {
  const start = Math.floor(ganzhiIndex(gz) / 10) * 10
  return [BRANCHES[(start + 10) % 12], BRANCHES[(start + 11) % 12]]
}
function stage(stem, branch) {
  const from = BRANCHES.indexOf(STAGE_START[stem]); const to = BRANCHES.indexOf(branch)
  return STAGES[((isYang(stem) ? to - from : from - to) + 12) % 12]
}

/* ───────── 时间：时区、夏令时、真太阳时 ───────── */

function zoneOffset(utcMs, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(new Date(utcMs)).map((p) => [p.type, Number(p.value)]))
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - utcMs) / 60000)
}

// 当地钟表时间 → UTC 毫秒
export function wallToUtc({ y, m, d, h, min }, timeZone) {
  const naive = Date.UTC(y, m - 1, d, h, min)
  let utc = naive - zoneOffset(naive, timeZone) * 60000
  utc = naive - zoneOffset(utc, timeZone) * 60000
  return utc
}

// 均时差（分钟）
export function equationOfTime(utcMs) {
  const start = Date.UTC(new Date(utcMs).getUTCFullYear(), 0, 1)
  const b = (2 * Math.PI * ((utcMs - start) / 86400000 - 80)) / 365
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
}

const solarFromShifted = (ms) => {
  const t = new Date(ms)
  return Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes(), 0)
}
const pad = (n) => String(n).padStart(2, '0')
const clock = (ms) => { const t = new Date(ms); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())} ${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}` }

/* ───────── 五行力量与喜用 ───────── */

const SEASON = { 寅: '木', 卯: '木', 巳: '火', 午: '火', 申: '金', 酉: '金', 亥: '水', 子: '水', 辰: '土', 戌: '土', 丑: '土', 未: '土' }
function seasonFactor(element, monthBranch) {
  const ruling = SEASON[monthBranch]
  if (element === ruling) return 1.45 // 旺
  if (element === generates(ruling)) return 1.2 // 相
  if (element === generatedBy(ruling)) return 0.95 // 休
  if (element === controlledBy(ruling)) return 0.8 // 囚
  return 0.65 // 死
}
export function seasonState(element, monthBranch) {
  return { 1.45: '旺', 1.2: '相', 0.95: '休', 0.8: '囚', 0.65: '死' }[seasonFactor(element, monthBranch)]
}

function measure(pillars) {
  const raw = Object.fromEntries(ELEMENTS.map((e) => [e, 0]))
  const monthBranch = pillars[1].branch
  pillars.forEach((p) => {
    raw[STEM_ELEMENT[p.stem]] += p.key === 'day' ? 1 : 0.9
    const hidden = [...HIDDEN[p.branch]]
    const base = p.key === 'month' ? 2.4 : p.key === 'day' ? 1.3 : 1.05
    hidden.forEach((s, i) => { raw[STEM_ELEMENT[s]] += base * HIDDEN_WEIGHT[hidden.length][i] })
  })
  const weighted = ELEMENTS.map((e) => raw[e] * seasonFactor(e, monthBranch))
  const total = weighted.reduce((a, b) => a + b, 0)
  return Object.fromEntries(ELEMENTS.map((e, i) => [e, Math.round((weighted[i] / total) * 1000) / 10]))
}

function judge(dayStem, monthBranch, power) {
  const me = STEM_ELEMENT[dayStem]
  const resource = generatedBy(me); const output = generates(me); const wealth = controls(me); const officer = controlledBy(me)
  const support = Math.round((power[me] + power[resource]) * 10) / 10
  const level = support >= 60 ? '身强' : support >= 52 ? '偏强' : support > 44 ? '中和' : support > 34 ? '偏弱' : '身弱'
  const special = support >= 84 ? '一气专旺之象，可参从强论' : support <= 14 ? '日主孤弱，可参从势论' : ''

  let useful; let helpful; let reason
  if (special && support >= 84) {
    useful = me; helpful = resource; reason = `全局之气聚于${me}，顺其势而用。`
  } else if (special) {
    useful = [output, wealth, officer].sort((a, b) => power[b] - power[a])[0]
    helpful = generatedBy(useful) === me ? controls(me) : generatedBy(useful); reason = `日主无根，顺从当旺之${useful}。`
  } else if (support >= 48) {
    // 身强：印重取财，比劫重取官杀，否则食伤泄秀
    if (power[resource] > power[me]) { useful = wealth; helpful = output; reason = `印星偏重，取${wealth}（财星）制印，${output}（食伤）流通。` } else if (power[me] > 38 && power[officer] < 18) { useful = officer; helpful = wealth; reason = `比劫偏重，取${officer}（官杀）约束，${wealth}（财星）相助。` } else { useful = output; helpful = wealth; reason = `日主有力，取${output}（食伤）泄秀，${wealth}（财星）承接。` }
  } else {
    // 身弱：官杀重取印化杀，财重取比劫，食伤重取印
    const heavy = [output, wealth, officer].sort((a, b) => power[b] - power[a])[0]
    if (heavy === wealth) { useful = me; helpful = resource; reason = `财星偏重而身弱，取${me}（比劫）帮身，${resource}（印星）生扶。` } else { useful = resource; helpful = me; reason = `${heavy === officer ? '官杀' : '食伤'}偏重而身弱，取${resource}（印星）生扶，${me}（比劫）为助。` }
  }
  // 调候：冬生喜火，夏生喜水
  const cold = '亥子丑'.includes(monthBranch); const hot = '巳午未'.includes(monthBranch)
  const climate = cold && power.火 < 15 ? '火' : hot && power.水 < 15 ? '水' : ''
  const fav = Object.fromEntries(ELEMENTS.map((e) => [e, 0]))
  fav[useful] = 1; fav[helpful] = 0.65
  const rest = ELEMENTS.filter((e) => e !== useful && e !== helpful)
  const avoid = controlledBy(useful)
  rest.forEach((e) => { fav[e] = e === avoid ? -0.9 : -0.35 })
  if (climate && fav[climate] < 0.5) fav[climate] = Math.max(fav[climate] + 0.6, 0.2)
  return {
    support, level, special, useful, helpful, avoid, climate, reason, fav,
    climateNote: climate ? `生于${cold ? '冬' : '夏'}月，命局偏${cold ? '寒' : '燥'}，兼取${climate}调候。` : '',
  }
}

/* ───────── 神煞 ───────── */

const TRINE = (b) => ['申子辰', '寅午戌', '巳酉丑', '亥卯未'].findIndex((g) => g.includes(b))
const at = (map) => (key) => map[key] || ''
const NOBLE = at({ 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 壬: '卯巳', 癸: '卯巳', 辛: '寅午' })
const STEM_STARS = {
  天乙贵人: NOBLE,
  文昌贵人: at({ 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' }),
  太极贵人: at({ 甲: '子午', 乙: '子午', 丙: '卯酉', 丁: '卯酉', 戊: '辰戌丑未', 己: '辰戌丑未', 庚: '寅亥', 辛: '寅亥', 壬: '巳申', 癸: '巳申' }),
  禄神: at({ 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' }),
  羊刃: at({ 甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子' }),
  金舆: at({ 甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' }),
}
const TRINE_STARS = { 桃花: '酉卯午子', 驿马: '寅申亥巳', 华盖: '辰戌丑未', 将星: '子午酉卯' }
const HEAVEN_VIRTUE = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' }
const MONTH_VIRTUE = ['壬', '丙', '庚', '甲'] // 对应 TRINE 次序
const LONELY = { 亥: '寅戌', 子: '寅戌', 丑: '寅戌', 寅: '巳丑', 卯: '巳丑', 辰: '巳丑', 巳: '申辰', 午: '申辰', 未: '申辰', 申: '亥未', 酉: '亥未', 戌: '亥未' }

export const STAR_NOTES = {
  天乙贵人: '遇事易得人助', 文昌贵人: '利读书、文字与表达', 太极贵人: '喜钻研，悟性好', 禄神: '自立，衣食有着', 羊刃: '刚决果断，宜有约束', 金舆: '利出行与生活品质',
  桃花: '人缘与审美', 驿马: '走动、迁移、变化', 华盖: '好静，近艺术与思辨', 将星: '有主见，能担事', 天德: '遇难有缓', 月德: '待人宽和', 红鸾: '姻缘喜庆', 天喜: '添喜之象', 孤辰: '偏好独处', 寡宿: '内心自守', 魁罡: '个性鲜明，能断', 空亡: '该柱之力打折',
}

function stars(pillars, voids) {
  const day = pillars.find((p) => p.key === 'day'); const year = pillars[0]; const month = pillars[1]
  const y = BRANCHES.indexOf(year.branch)
  return pillars.map((p) => {
    const found = new Set()
    for (const [name, fn] of Object.entries(STEM_STARS)) if (fn(day.stem).includes(p.branch)) found.add(name)
    if (NOBLE(year.stem).includes(p.branch)) found.add('天乙贵人')
    for (const base of [year, day]) {
      if (base === p) continue
      for (const [name, map] of Object.entries(TRINE_STARS)) if (map[TRINE(base.branch)] === p.branch) found.add(name)
    }
    const hv = HEAVEN_VIRTUE[month.branch]
    if (p.stem === hv || p.branch === hv) found.add('天德')
    if (p.stem === MONTH_VIRTUE[TRINE(month.branch)]) found.add('月德')
    if (p !== year) {
      const luan = (3 - y + 12) % 12
      if (p.branch === BRANCHES[luan]) found.add('红鸾')
      if (p.branch === BRANCHES[(luan + 6) % 12]) found.add('天喜')
      if (p.branch === LONELY[year.branch][0]) found.add('孤辰')
      if (p.branch === LONELY[year.branch][1]) found.add('寡宿')
    }
    if (p.key === 'day' && ['庚辰', '庚戌', '壬辰', '戊戌'].includes(p.stem + p.branch)) found.add('魁罡')
    if (p.key !== 'day' && voids.includes(p.branch)) found.add('空亡')
    return [...found]
  })
}

/* ───────── 干支关系 ───────── */

const table = (entries) => { const m = {}; entries.forEach(([p, v]) => { m[p] = v; m[p[1] + p[0]] = v }); return m }
const STEM_COMBINE = table([['甲己', '土'], ['乙庚', '金'], ['丙辛', '水'], ['丁壬', '木'], ['戊癸', '火']])
const STEM_CLASH = table([['甲庚', 1], ['乙辛', 1], ['丙壬', 1], ['丁癸', 1]])
const SIX_COMBINE = table([['子丑', '土'], ['寅亥', '木'], ['卯戌', '火'], ['辰酉', '金'], ['巳申', '水'], ['午未', '土']])
const HARM = table([['子未', 1], ['丑午', 1], ['寅巳', 1], ['卯辰', 1], ['申亥', 1], ['酉戌', 1]])
const PUNISH = table([['子卯', '无礼之刑'], ['寅巳', '恃势之刑'], ['巳申', '恃势之刑'], ['寅申', '恃势之刑'], ['丑戌', '无恩之刑'], ['戌未', '无恩之刑'], ['丑未', '无恩之刑']])
export const isClash = (a, b) => Math.abs(BRANCHES.indexOf(a) - BRANCHES.indexOf(b)) === 6

export function relationsBetween(a, b) {
  const out = []
  if (STEM_COMBINE[a.stem + b.stem]) out.push({ type: '合', text: `${a.stem}${b.stem}合${STEM_COMBINE[a.stem + b.stem]}` })
  if (STEM_CLASH[a.stem + b.stem]) out.push({ type: '冲', text: `${a.stem}${b.stem}相冲` })
  const k = a.branch + b.branch
  if (SIX_COMBINE[k]) out.push({ type: '合', text: `${k}六合` })
  if (isClash(a.branch, b.branch)) out.push({ type: '冲', text: `${k}相冲` })
  if (HARM[k]) out.push({ type: '害', text: `${k}相害` })
  if (PUNISH[k]) out.push({ type: '刑', text: `${k}${PUNISH[k]}` })
  if (a.branch === b.branch && '辰午酉亥'.includes(a.branch)) out.push({ type: '刑', text: `${k}自刑` })
  return out
}

function relations(pillars) {
  const out = []
  for (let i = 0; i < pillars.length; i++) {
    for (let j = i + 1; j < pillars.length; j++) {
      relationsBetween(pillars[i], pillars[j]).forEach((r) => out.push({ ...r, from: i, to: j, where: `${pillars[i].label[0]}${pillars[j].label[0]}` }))
    }
  }
  const have = new Set(pillars.map((p) => p.branch))
  for (const [g, e] of [['申子辰', '水'], ['寅午戌', '火'], ['巳酉丑', '金'], ['亥卯未', '木']]) if ([...g].every((b) => have.has(b))) out.push({ type: '合', text: `${g}三合${e}局`, where: '全局' })
  for (const [g, e] of [['亥子丑', '水'], ['寅卯辰', '木'], ['巳午未', '火'], ['申酉戌', '金']]) if ([...g].every((b) => have.has(b))) out.push({ type: '合', text: `${g}三会${e}方`, where: '全局' })
  return out
}

/* ───────── 主入口 ───────── */

export function buildChart(profile) {
  const { birthDate, birthTime, gender = '男', city = '北京', trueSolar = true, lateZiNextDay = false } = profile
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate || '')) throw new Error('请填写完整的出生日期')
  const [y, m, d] = birthDate.split('-').map(Number)
  if (y < 1900 || y > 2100) throw new Error('出生年份需在 1900 至 2100 年之间')
  const probe = new Date(Date.UTC(y, m - 1, d))
  if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) throw new Error('这一天在公历中不存在，请检查日期')
  const hourKnown = /^\d{2}:\d{2}$/.test(birthTime || '')
  const [h, min] = hourKnown ? birthTime.split(':').map(Number) : [12, 0]
  const place = cityByName(city)

  const utc = wallToUtc({ y, m, d, h, min }, place.tz)
  const offset = Math.round((Date.UTC(y, m - 1, d, h, min) - utc) / 60000)
  // 节气以北京时间交接，年、月柱按同一绝对时刻换算；日、时柱按出生地太阳时
  const beijing = utc + 480 * 60000
  const eot = equationOfTime(utc)
  const useSolar = trueSolar && hourKnown
  const local = useSolar ? utc + (place.lng * 4 + eot) * 60000 : utc + offset * 60000

  const lunarBj = solarFromShifted(beijing).getLunar()
  const lunarLocal = solarFromShifted(local).getLunar()
  const ecBj = lunarBj.getEightChar()
  const ecLocal = lunarLocal.getEightChar()
  ecLocal.setSect(lateZiNextDay ? 1 : 2)

  const names = [['year', '年柱', ecBj.getYear()], ['month', '月柱', ecBj.getMonth()], ['day', '日柱', ecLocal.getDay()]]
  if (hourKnown) names.push(['time', '时柱', ecLocal.getTime()])
  const dayStem = names[2][2][0]
  const voids = voidBranches(names[2][2])
  const pillars = names.map(([key, label, gz]) => ({
    key, label, ganzhi: gz, stem: gz[0], branch: gz[1],
    god: key === 'day' ? '日主' : tenGod(dayStem, gz[0]),
    hidden: [...HIDDEN[gz[1]]].map((s) => ({ stem: s, element: STEM_ELEMENT[s], god: tenGod(dayStem, s) })),
    nayin: nayin(gz), stage: stage(dayStem, gz[1]),
  }))
  stars(pillars, voids).forEach((s, i) => { pillars[i].stars = s })

  const power = measure(pillars)
  const verdict = judge(dayStem, pillars[1].branch, power)
  const counts = Object.fromEntries(ELEMENTS.map((e) => [e, 0]))
  pillars.forEach((p) => { counts[STEM_ELEMENT[p.stem]] += 1; counts[BRANCH_ELEMENT[p.branch]] += 1 })

  const yun = ecBj.getYun(gender === '男' ? 1 : 0, 2)
  const luck = yun.getDaYun(10).map((dy) => ({
    index: dy.getIndex(), ganzhi: dy.getGanZhi(), startAge: dy.getStartAge(), endAge: dy.getEndAge(), startYear: dy.getStartYear(), endYear: dy.getEndYear(),
    god: dy.getGanZhi() ? tenGod(dayStem, dy.getGanZhi()[0]) : '未起运',
    branchGod: dy.getGanZhi() ? tenGod(dayStem, HIDDEN[dy.getGanZhi()[1]][0]) : '',
  }))
  const start = yun.getStartSolar()

  const prev = lunarBj.getPrevJieQi(true)
  return {
    pillars, dayStem, dayElement: STEM_ELEMENT[dayStem], hourKnown, counts, power, verdict, voids,
    relations: relations(pillars), luck,
    luckStart: { text: `出生后${[[yun.getStartYear(), '年'], [yun.getStartMonth(), '个月'], [yun.getStartDay(), '天']].filter(([n], i) => n && i < 2).map(([n, u]) => n + u).join('') || `${yun.getStartDay()}天`}起运`, date: start.toYmd(), forward: yun.isForward() },
    zodiac: ZODIAC[pillars[0].branch], lunarDate: `${lunarLocal.getYearInGanZhi()}年${lunarLocal.getMonthInChinese()}月${lunarLocal.getDayInChinese()}`,
    term: prev.getName(), xiu: lunarLocal.getXiu(), animal: lunarLocal.getAnimal(),
    mingGong: hourKnown ? ecLocal.getMingGong() : '', taiYuan: ecBj.getTaiYuan(),
    birthYear: y, birthAgeYear: lunarBj.getYear(),
    time: { utc, wall: `${birthDate} ${hourKnown ? birthTime : '时辰不详'}`, solar: clock(local), usedSolar: useSolar, shift: Math.round((local - (utc + offset * 60000)) / 60000), dst: place.tz === 'Asia/Shanghai' && offset === 540, place },
  }
}

/* ───────── 流年、流月、运势曲线 ───────── */

export const yearGanzhi = (year) => ganzhiAt(year - 1984)
// 某年寅月起十二个月的干支（五虎遁）
export function monthGanzhi(year, i) {
  const yearStem = STEMS.indexOf(yearGanzhi(year)[0])
  const first = ((yearStem % 5) * 2 + 2) % 10
  return STEMS[(first + i) % 10] + BRANCHES[(2 + i) % 12]
}
export const MONTH_TERMS = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒']

export const luckAt = (chart, year) => chart.luck.find((l) => year >= l.startYear && year <= l.endYear) || chart.luck.at(-1)

function pull(chart, gz, stemWeight, branchWeight) {
  const { fav } = chart.verdict
  const hidden = [...HIDDEN[gz[1]]]
  const branch = hidden.reduce((sum, s, i) => sum + fav[STEM_ELEMENT[s]] * HIDDEN_WEIGHT[hidden.length][i], 0)
  return fav[STEM_ELEMENT[gz[0]]] * stemWeight + branch * branchWeight
}
function interplay(chart, gz) {
  const day = chart.pillars[2]; const year = chart.pillars[0]; const b = gz[1]
  let s = 0
  if (isClash(b, day.branch)) s -= 5
  if (isClash(b, year.branch)) s -= 3
  if (SIX_COMBINE[b + day.branch]) s += 3
  if (NOBLE(chart.dayStem).includes(b)) s += 4
  if (gz === day.ganzhi) s -= 2
  return s
}

// 每年一根 K 线：开盘=上年收盘，收盘=大运与流年对喜用的加权，高低=十二流月波动
export function lifeCurve(chart, span = 90) {
  const out = []; let previous = 50
  const first = chart.pillars[0].ganzhi === yearGanzhi(chart.birthYear) ? chart.birthYear : chart.birthYear - 1
  for (let age = 1; age <= span; age++) {
    const year = first + age - 1
    const luck = luckAt(chart, year)
    const gz = yearGanzhi(year)
    const base = 52 + (luck.ganzhi ? pull(chart, luck.ganzhi, 9, 14) : 0)
    const close = clamp(base + pull(chart, gz, 9, 11) + interplay(chart, gz))
    const months = monthScores(chart, year, close)
    out.push({ year, age, ganzhi: gz, luck: luck.ganzhi, open: previous, close, high: Math.max(...months.map((x) => x.score), previous, close), low: Math.min(...months.map((x) => x.score), previous, close) })
    previous = close
  }
  return out
}
const clamp = (n) => Math.round(Math.max(6, Math.min(96, n)))

export function monthScores(chart, year, yearScore) {
  return MONTH_TERMS.map((term, i) => {
    const gz = monthGanzhi(year, i)
    return { index: i, term, ganzhi: gz, score: clamp(yearScore + pull(chart, gz, 5, 7) + interplay(chart, gz) * 0.6), god: tenGod(chart.dayStem, gz[0]) }
  })
}

export function yearDetail(chart, year) {
  const gz = yearGanzhi(year)
  const luck = luckAt(chart, year)
  const target = { stem: gz[0], branch: gz[1] }
  const hits = chart.pillars.flatMap((p) => relationsBetween(target, p).map((r) => ({ ...r, where: p.label })))
  const point = lifeCurve(chart, Math.max(1, year - chart.birthYear + 2)).find((p) => p.year === year)
  const close = point?.close ?? 50
  return { year, ganzhi: gz, god: tenGod(chart.dayStem, gz[0]), luck, hits, score: close, months: monthScores(chart, year, close), clashYear: isClash(gz[1], chart.pillars[0].branch), sameYear: gz[1] === chart.pillars[0].branch }
}

/* ───────── 合盘 ───────── */

export function compareCharts(a, b) {
  const rows = []
  const add = (label, score, max, note) => rows.push({ label, score, max, note })
  const da = a.pillars[2]; const db = b.pillars[2]
  const stem = relationsBetween({ stem: da.stem, branch: '子' }, { stem: db.stem, branch: '寅' }).filter((r) => r.text.startsWith(da.stem))
  const ea = a.dayElement; const eb = b.dayElement
  add('日干相处', stem.some((r) => r.type === '合') ? 25 : ea === generates(eb) || eb === generates(ea) ? 21 : ea === eb ? 17 : stem.some((r) => r.type === '冲') ? 9 : 13, 25,
    stem[0]?.text || (ea === eb ? `同为${ea}，相似而易较劲` : ea === generates(eb) ? `${eb}生${ea}，对方滋养你` : eb === generates(ea) ? `${ea}生${eb}，你滋养对方` : `${ea}${eb}相克，需要磨合`))
  const branchScore = (x, y) => SIX_COMBINE[x + y] ? 1 : TRINE(x) === TRINE(y) && x !== y ? 0.9 : isClash(x, y) ? 0.25 : HARM[x + y] || PUNISH[x + y] ? 0.42 : x === y ? 0.7 : 0.62
  const say = (x, y) => SIX_COMBINE[x + y] ? `${x}${y}六合` : TRINE(x) === TRINE(y) && x !== y ? `${x}${y}同在三合` : isClash(x, y) ? `${x}${y}相冲` : HARM[x + y] ? `${x}${y}相害` : PUNISH[x + y] ? `${x}${y}相刑` : x === y ? `同为${x}` : `${x}${y}无冲无合`
  add('日支亲密', Math.round(25 * branchScore(da.branch, db.branch)), 25, say(da.branch, db.branch))
  add('生肖年缘', Math.round(15 * branchScore(a.pillars[0].branch, b.pillars[0].branch)), 15, `${a.zodiac}与${b.zodiac}，${say(a.pillars[0].branch, b.pillars[0].branch)}`)
  const gives = (from, to) => Math.max(0, Math.min(1, 0.45 + ((from.power[to.verdict.useful] - 20) + (from.power[to.verdict.helpful] - 20) * 0.6) / 40))
  const ga = gives(b, a); const gb = gives(a, b)
  add('五行互补', Math.round(35 * (ga + gb) / 2), 35, `你喜${a.verdict.useful}，对方${a.verdict.useful}占 ${b.power[a.verdict.useful]}%；对方喜${b.verdict.useful}，你占 ${a.power[b.verdict.useful]}%`)
  const total = Math.round(40 + rows.reduce((s, r) => s + r.score, 0) * 0.6)
  return { total: Math.min(98, total), rows }
}
