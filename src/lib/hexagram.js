// 六爻起卦：三枚铜钱，字二背三，自下而上六次
export const TRIGRAMS = {
  '111': { name: '乾', image: '天', element: '金' }, '110': { name: '兑', image: '泽', element: '金' }, '101': { name: '离', image: '火', element: '火' }, '100': { name: '震', image: '雷', element: '木' },
  '011': { name: '巽', image: '风', element: '木' }, '010': { name: '坎', image: '水', element: '水' }, '001': { name: '艮', image: '山', element: '土' }, '000': { name: '坤', image: '地', element: '土' },
}
const ORDER = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤']
// 行 = 上卦，列 = 下卦
const NAMES = [
  '乾 履 同人 无妄 姤 讼 遁 否',
  '夬 兑 革 随 大过 困 咸 萃',
  '大有 睽 离 噬嗑 鼎 未济 旅 晋',
  '大壮 归妹 丰 震 恒 解 小过 豫',
  '小畜 中孚 家人 益 巽 涣 渐 观',
  '需 节 既济 屯 井 坎 蹇 比',
  '大畜 损 贲 颐 蛊 蒙 艮 剥',
  '泰 临 明夷 复 升 师 谦 坤',
].map((r) => r.split(' '))
const KING_WEN = '乾坤屯蒙需讼师比小畜履泰否同人大有谦豫随蛊临观噬嗑贲剥复无妄大畜颐大过坎离咸恒遁大壮晋明夷家人睽蹇解损益夬姤萃升困井革鼎震艮渐归妹丰旅巽兑涣节中孚小过既济未济'
const TWO = ['小畜', '同人', '大有', '噬嗑', '无妄', '大畜', '大过', '大壮', '明夷', '家人', '归妹', '中孚', '小过', '既济', '未济']
const SEQUENCE = (() => {
  const out = []; let i = 0
  while (i < KING_WEN.length) { const two = KING_WEN.slice(i, i + 2); if (TWO.includes(two)) { out.push(two); i += 2 } else { out.push(KING_WEN[i]); i += 1 } }
  return out
})()

export const hexagramNumber = (name) => SEQUENCE.indexOf(name) + 1

export function hexagram(bits) {
  const lower = TRIGRAMS[bits.slice(0, 3).join('')]; const upper = TRIGRAMS[bits.slice(3).join('')]
  const name = NAMES[ORDER.indexOf(upper.name)][ORDER.indexOf(lower.name)]
  const full = upper === lower ? `${name}为${upper.image}` : `${upper.image}${lower.image}${name}`
  return { name, full, upper, lower, bits, number: hexagramNumber(name) }
}

// 6 老阴 7 少阳 8 少阴 9 老阳
export const LINE_KIND = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' }
export function tossCoins(random = secureBit) {
  const coins = [0, 0, 0].map(() => (random() ? 3 : 2))
  return { coins, value: coins.reduce((a, b) => a + b, 0) }
}
function secureBit() { return crypto.getRandomValues(new Uint8Array(1))[0] & 1 }

const LINE_NAMES = ['初', '二', '三', '四', '五', '上']
export function lineName(i, value) {
  const n = value % 2 ? '九' : '六'
  return i === 0 || i === 5 ? LINE_NAMES[i] + n : n + LINE_NAMES[i]
}
export function readCast(values) {
  const bits = values.map((v) => v % 2)
  const changed = values.map((v) => (v === 9 ? 0 : v === 6 ? 1 : v % 2))
  const moving = values.map((v, i) => (v === 6 || v === 9 ? i : -1)).filter((i) => i >= 0)
  const mutual = [bits[1], bits[2], bits[3], bits[2], bits[3], bits[4]]
  return { primary: hexagram(bits), changed: moving.length ? hexagram(changed) : null, mutual: hexagram(mutual), moving, movingNames: moving.map((i) => lineName(i, values[i])) }
}
