import test from 'node:test'
import assert from 'node:assert/strict'
import { Solar } from 'lunar-typescript'
import { buildChart, lifeCurve, monthGanzhi, nayin, relationsBetween, tenGod, voidBranches, yearDetail, yearGanzhi, compareCharts, STEMS, BRANCHES } from '../src/lib/bazi.js'
import { hexagram, readCast, hexagramNumber, tossCoins } from '../src/lib/hexagram.js'
import { parsePartial } from '../src/lib/partial-json.js'

const base = { birthDate: '1995-08-18', birthTime: '09:30', gender: '男', city: '北京', trueSolar: false }
const gz = (c) => c.pillars.map((p) => p.ganzhi).join(' ')

test('四柱与权威历法库一致（钟表时间，多日期抽样）', () => {
  for (let i = 0; i < 300; i++) {
    const t = new Date(Date.UTC(1950 + (i * 7) % 75, (i * 5) % 12, 1 + (i * 11) % 28))
    const hour = (i * 3) % 23
    // 夏令时年份另测
    if (t.getUTCFullYear() >= 1986 && t.getUTCFullYear() <= 1991) continue
    const birthDate = t.toISOString().slice(0, 10)
    const c = buildChart({ ...base, birthDate, birthTime: `${String(hour).padStart(2, '0')}:20` })
    const e = Solar.fromYmdHms(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), hour, 20, 0).getLunar().getEightChar()
    assert.equal(gz(c), e.toString(), birthDate)
    assert.equal(c.pillars[0].nayin, e.getYearNaYin())
    assert.deepEqual(c.pillars.map((p) => p.stage), [e.getYearDiShi(), e.getMonthDiShi(), e.getDayDiShi(), e.getTimeDiShi()])
    assert.equal(c.pillars[1].god, e.getMonthShiShenGan())
    assert.equal(c.voids.join(''), e.getDayXunKong())
    assert.deepEqual(c.pillars[3].hidden.map((x) => x.god), e.getTimeShiShenZhi())
  }
})

test('真太阳时：乌鲁木齐比北京时间晚两小时有余', () => {
  const c = buildChart({ ...base, city: '乌鲁木齐', trueSolar: true })
  assert.ok(c.time.shift < -125 && c.time.shift > -140, String(c.time.shift))
  assert.equal(c.pillars[3].branch, '辰')
})

test('1986–1991 年夏令时会还原为标准时', () => {
  const c = buildChart({ ...base, birthDate: '1988-07-10', birthTime: '09:30' })
  assert.equal(c.time.dst, true)
  assert.equal(buildChart({ ...base, birthDate: '1988-12-10' }).time.dst, false)
})

test('海外出生：年月柱按同一时刻的节气换算', () => {
  // 2024 立春在北京时间 2 月 4 日 16:27，即纽约 2 月 4 日 03:27
  const before = buildChart({ ...base, birthDate: '2024-02-04', birthTime: '02:30', city: '纽约' })
  const after = buildChart({ ...base, birthDate: '2024-02-04', birthTime: '04:30', city: '纽约' })
  assert.equal(before.pillars[0].ganzhi, '癸卯')
  assert.equal(after.pillars[0].ganzhi, '甲辰')
})

test('子时换日规则可切换', () => {
  const late = { ...base, birthTime: '23:30' }
  assert.notEqual(buildChart(late).pillars[2].ganzhi, buildChart({ ...late, lateZiNextDay: true }).pillars[2].ganzhi)
})

test('时辰不详只排三柱，日期错误会报错', () => {
  assert.equal(buildChart({ ...base, birthTime: '' }).pillars.length, 3)
  assert.throws(() => buildChart({ ...base, birthDate: '1995-02-30' }), /不存在/)
  assert.throws(() => buildChart({ ...base, birthDate: '' }))
})

test('十神、空亡、纳音、合冲', () => {
  assert.equal(tenGod('甲', '庚'), '七杀'); assert.equal(tenGod('甲', '辛'), '正官'); assert.equal(tenGod('辛', '乙'), '偏财')
  assert.deepEqual(voidBranches('甲子'), ['戌', '亥']); assert.equal(nayin('甲子'), '海中金')
  const r = relationsBetween({ stem: '甲', branch: '子' }, { stem: '己', branch: '丑' }).map((x) => x.text)
  assert.deepEqual(r, ['甲己合土', '子丑六合'])
})

test('流年流月干支与历法库一致', () => {
  for (const year of [1984, 2000, 2024, 2026, 2027]) {
    assert.equal(yearGanzhi(year), Solar.fromYmd(year, 6, 15).getLunar().getYearInGanZhi())
    for (let i = 0; i < 11; i++) assert.equal(monthGanzhi(year, i), Solar.fromYmd(year, i + 2, 20).getLunar().getMonthInGanZhi(), `${year}-${i}`)
  }
})

test('五行占比合计 100，喜忌不冲突', () => {
  for (let i = 0; i < 200; i++) {
    const c = buildChart({ ...base, birthDate: `${1960 + i % 60}-${String(1 + i % 12).padStart(2, '0')}-${String(1 + (i * 7) % 28).padStart(2, '0')}`, birthTime: `${String(i % 24).padStart(2, '0')}:10` })
    assert.ok(Math.abs(Object.values(c.power).reduce((a, b) => a + b) - 100) < 0.6)
    const v = c.verdict
    assert.notEqual(v.useful, v.helpful); assert.notEqual(v.useful, v.avoid); assert.notEqual(v.helpful, v.avoid, gz(c))
  }
})

test('人生曲线：K 线数据自洽', () => {
  const c = buildChart(base); const k = lifeCurve(c, 90)
  assert.equal(k.length, 90); assert.equal(k[0].year, 1995)
  k.forEach((p, i) => {
    assert.ok(p.high >= Math.max(p.open, p.close) && p.low <= Math.min(p.open, p.close))
    if (i) assert.equal(p.open, k[i - 1].close)
  })
  assert.equal(yearDetail(c, 2027).score, k.find((p) => p.year === 2027).close)
  assert.equal(yearDetail(c, 2027).months.length, 12)
})

test('合盘分数对称且在范围内', () => {
  const a = buildChart(base); const b = buildChart({ ...base, birthDate: '1997-03-02', gender: '女' })
  assert.equal(compareCharts(a, b).total, compareCharts(b, a).total)
  assert.ok(compareCharts(a, b).total <= 98)
})

test('六十四卦名称齐全、序号唯一', () => {
  const seen = new Set()
  for (let n = 0; n < 64; n++) { const h = hexagram([0, 1, 2, 3, 4, 5].map((i) => (n >> i) & 1)); assert.ok(h.number > 0, h.full); seen.add(h.number) }
  assert.equal(seen.size, 64)
  assert.equal(hexagram([1, 1, 1, 0, 0, 0]).full, '地天泰'); assert.equal(hexagram([0, 0, 0, 1, 1, 1]).full, '天地否')
  assert.equal(hexagram([1, 0, 0, 0, 1, 0]).full, '水雷屯'); assert.equal(hexagram([1, 1, 1, 1, 1, 1]).full, '乾为天')
  assert.equal(hexagramNumber('未济'), 64); assert.equal(hexagramNumber('屯'), 3)
})

test('变爻与变卦', () => {
  const r = readCast([9, 7, 7, 8, 8, 6])
  assert.equal(r.primary.name, '泰'); assert.deepEqual(r.movingNames, ['初九', '上六']); assert.equal(r.changed.name, '蛊')
  assert.ok([6, 7, 8, 9].includes(tossCoins().value))
})

test('流式 JSON 可以边收边解析', () => {
  const full = { a: '他说"好"\n', list: [{ x: 1 }, { x: 22 }], ok: true, n: null }
  const text = JSON.stringify(full)
  for (let i = 0; i <= text.length; i++) assert.doesNotThrow(() => parsePartial(text.slice(0, i)))
  assert.deepEqual(parsePartial(text), full)
  assert.deepEqual(parsePartial('{"a":"你好","list":[{"x":1},{"y":"半'), { a: '你好', list: [{ x: 1 }, { y: '半' }] })
  assert.deepEqual(parsePartial('{"a":"\\u4f'), { a: '' })
})

test('干支表完整', () => { assert.equal(STEMS.length, 10); assert.equal(BRANCHES.length, 12) })
