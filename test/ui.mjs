// 端到端检查：无头 Chrome + 模拟的 Claude 流式接口。先 npm run build，再 npm run test:ui
// 设 SHOTS=目录 可输出截图；ONLY=名称 只跑一组
import assert from 'node:assert/strict'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { startMock } from './mock-claude.mjs'

const SHOTS = process.env.SHOTS; const ONLY = process.env.ONLY
const site = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
const base = `http://127.0.0.1:${site.httpServer.address().port}/`
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
const A = { id: 'a1', name: '小满', gender: '女', birthDate: '1995-08-18', birthTime: '09:30', city: '杭州', trueSolar: true, lateZiNextDay: false, calendar: '公历' }
const B = { ...A, id: 'b1', name: '阿川', gender: '男', birthDate: '1993-02-11', birthTime: '22:10', city: '成都' }

async function open({ profiles = [A, B], key = true, width = 1440, height = 900, theme = 'light', mock }) {
  const context = await browser.newContext({ viewport: { width, height }, locale: 'zh-CN', acceptDownloads: true, permissions: ['camera'] })
  const page = await context.newPage(); const problems = []
  page.on('pageerror', (e) => problems.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/401|Failed to load resource/.test(m.text())) problems.push(m.text()) })
  await page.addInitScript(([p, k, url, t]) => {
    if (localStorage.getItem('mingjing:seeded')) return
    localStorage.setItem('mingjing:seeded', '1'); localStorage.setItem('mingjing:profiles', JSON.stringify(p)); localStorage.setItem('mingjing:active', JSON.stringify(p[0]?.id ?? null))
    localStorage.setItem('mingjing:settings', JSON.stringify({ baseURL: url, theme: t })); if (k) localStorage.setItem('mingjing:key', JSON.stringify('test-key'))
  }, [profiles, key, mock.url, theme])
  const go = async (hash) => { await page.goto(`${base}#/${hash}`); await page.locator('#main').first().waitFor() }
  const shot = async (name, full = true) => { if (!SHOTS) return; await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: full }) }
  const fits = async (where) => { const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 1, `${where} 横向溢出 ${over}px`) }
  const finish = async (label) => { try { await page.locator('.report-foot').first().waitFor({ timeout: 15000 }) } catch (e) { await shot(`失败-${label}`); throw new Error(`${label}：${problems.join('；')} ${(await page.locator('.reading-shell').first().innerText()).slice(0, 300)}`) } assert.deepEqual(problems, [], label) }
  return { page, context, go, shot, fits, finish, problems }
}

const groups = {
  async first(mock) {
    const t = await open({ profiles: [], key: false, mock }); const { page } = t
    await t.go(''); await t.shot('home-new')
    await page.getByLabel('称呼').fill('林夏'); await page.getByRole('radio', { name: '农历' }).click()
    assert.equal(await page.getByLabel('月', { exact: true }).locator('option').first().textContent(), '正月')
    await page.getByRole('radio', { name: '公历' }).click()
    await page.getByLabel('年', { exact: true }).selectOption('1995'); await page.getByLabel('月', { exact: true }).selectOption('8'); await page.getByLabel('日', { exact: true }).selectOption('18')
    await page.getByLabel('出生地').fill('火星'); await page.getByRole('button', { name: '排出命盘' }).click(); await page.getByText('还没有收录').waitFor()
    await page.getByLabel('出生地').fill('杭州'); await page.getByRole('button', { name: '排出命盘' }).click()
    await page.locator('.stele').waitFor(); const text = await page.locator('.stele').innerText()
    for (const g of ['乙', '甲', '辛', '癸', '七杀', '日主'].filter((x) => x !== '七杀')) assert.ok(text.includes(g), g)
    await t.go('reading'); await page.getByRole('button', { name: '写命书' }).click(); await page.locator('dialog').getByText('Claude API 密钥').waitFor()
    await t.shot('settings', false)
    mock.state.mode = 'auth'; await page.getByLabel('Claude API 密钥').fill('bad'); await page.getByRole('button', { name: '验证并保存' }).click(); await page.getByText('密钥无效').waitFor()
    mock.state.mode = 'ok'; await page.getByLabel('Claude API 密钥').fill('good'); await page.getByRole('button', { name: '验证并保存' }).click(); await page.locator('dialog').waitFor({ state: 'detached' })
    await page.getByRole('button', { name: '先看一份示例' }).click(); await t.shot('sample'); assert.deepEqual(t.problems, [])
    await t.context.close()
  },
  async pages(mock) {
    for (const [name, opt] of [['d', {}], ['k', { theme: 'dark' }], ['m', { width: 390, height: 844 }]]) {
      const t = await open({ mock, ...opt })
      for (const p of ['', 'chart', 'reading', 'fortune', 'match', 'physio', 'ask', 'oracle', 'naming', 'almanac', 'records']) { await t.go(p); await t.page.waitForTimeout(120); await t.fits(`${name}/${p}`); await t.shot(`${name}-${p || 'home'}`) }
      assert.deepEqual(t.problems, [], name); await t.context.close()
    }
  },
  async readings(mock) {
    const t = await open({ mock }); const { page } = t; mock.requests.length = 0
    await t.go('reading'); await page.getByRole('button', { name: '写命书' }).click(); await page.locator('.is-writing').waitFor(); await t.shot('writing', false); await t.finish('命书'); await t.shot('reading-done')
    const { body, headers } = mock.requests[0]
    assert.equal(body.model, 'claude-opus-5-6'); assert.equal(headers.authorization, 'Bearer test-key'); assert.equal(body.thinking.type, 'adaptive'); assert.ok(body.stream); assert.equal(body.temperature, undefined)
    assert.match(body.messages[0].content, /乙亥.*甲申.*辛巳.*癸巳/s)
    const download = page.waitForEvent('download'); await page.getByRole('button', { name: '存成图片' }).click(); const file = await download; if (SHOTS) await file.saveAs(path.join(SHOTS, 'poster.png'))
    // 离开页面推演不中断
    await page.getByRole('button', { name: '事业' }).first().click(); await page.getByRole('button', { name: '看事业' }).click(); await page.locator('.progress').waitFor(); await t.go('chart')
    await page.getByText('事业已写好').waitFor({ timeout: 15000 }); await t.go('reading'); await page.locator('.topics').getByText('事业').click(); await t.finish('专题'); await t.shot('topic-done')
    await t.go('fortune?year=2027'); await page.getByRole('button', { name: '看 2027 年' }).click(); await t.finish('流年'); await page.getByRole('button', { name: '讲解曲线' }).click(); await page.locator('.phases').waitFor(); await page.locator('.report-foot').nth(1).waitFor(); await t.shot('fortune-done')
    await t.go('match'); await page.getByRole('button', { name: '合看两盘' }).click(); await t.finish('合盘'); await t.shot('match-done')
    await t.go('naming'); await page.getByLabel('姓氏').fill('林'); await page.getByRole('button', { name: '取八个名字' }).click(); await t.finish('起名'); assert.equal(await page.locator('.names button').count(), 8); await page.waitForTimeout(500); await t.shot('naming-done')
    await t.go('records'); assert.equal(await page.locator('.records li').count(), 6); await page.locator('.records li button').first().click(); await page.locator('.names').waitFor(); await t.shot('record')
    await page.reload(); await page.locator('.records li').first().waitFor(); assert.equal(await page.locator('.records li').count(), 6)
    assert.deepEqual(t.problems, []); await t.context.close()
  },
  async physio(mock) {
    const t = await open({ mock }); const { page } = t
    const photo = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 2400; c.height = 3200; const x = c.getContext('2d'); x.fillStyle = '#c9a58c'; x.fillRect(0, 0, 2400, 3200); x.fillStyle = '#7a5a48'; x.beginPath(); x.ellipse(1200, 1500, 760, 1050, 0, 0, 7); x.fill(); return c.toDataURL('image/jpeg').split(',')[1] })
    await t.go('physio?mode=手相'); mock.requests.length = 0
    await page.locator('input[type=file]').setInputFiles({ name: 'p.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(photo, 'base64') }); await page.locator('.stage.has-photo').waitFor(); await t.shot('physio-ready')
    await page.getByRole('button', { name: '开始看手相' }).click(); await t.finish('手相'); await t.shot('physio-done')
    const img = mock.requests[0].body.messages[0].content[0]; assert.equal(img.type, 'image'); assert.equal(img.source.media_type, 'image/jpeg')
    const size = await page.evaluate(async (d) => { const b = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${d}`)).blob()); return [b.width, b.height] }, img.source.data)
    assert.ok(Math.max(...size) <= 1568, String(size)); assert.ok(mock.requests[0].body.messages[0].content[1].text.includes(`宽 ${size[0]} 像素、高 ${size[1]} 像素`))
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('base64')), false, '照片不得写入本机存储')
    await t.go('physio?mode=字相'); await page.reload(); await page.getByRole('button', { name: '写一个字' }).click(); const box = await page.locator('.pad canvas').boundingBox()
    await page.mouse.move(box.x + 80, box.y + 160); await page.mouse.down(); await page.mouse.move(box.x + 300, box.y + 150, { steps: 12 }); await page.mouse.up(); await page.mouse.move(box.x + 190, box.y + 60); await page.mouse.down(); await page.mouse.move(box.x + 190, box.y + 330, { steps: 12 }); await page.mouse.up(); await t.shot('pad', false)
    await page.getByRole('button', { name: '写好了' }).click(); await page.locator('.stage.has-photo').waitFor(); await page.getByRole('button', { name: '换一张' }).click()
    await page.getByRole('button', { name: '拍照' }).click(); await page.locator('dialog').getByRole('button', { name: '拍下' }).waitFor(); await page.waitForTimeout(700); await t.shot('camera', false); await page.getByRole('button', { name: '拍下' }).click(); await page.locator('.stage.has-photo').waitFor()
    assert.deepEqual(t.problems, []); await t.context.close()
  },
  async talk(mock) {
    const t = await open({ mock }); const { page } = t
    await t.go('oracle'); await page.getByLabel('所问何事').fill('这份工作该不该接？'); for (let i = 0; i < 6; i++) { await page.locator('.oracle-side .btn-primary').click(); await page.locator('.yao:not(.empty)').nth(i).waitFor() }
    await page.getByRole('button', { name: '解这一卦' }).click(); await t.finish('起卦'); await t.shot('oracle-done')
    mock.requests.length = 0; await page.getByRole('button', { name: '就此追问' }).click(); await page.getByLabel('输入问题').fill('那什么时候给答复好？'); await page.keyboard.press('Enter'); await page.locator('.sage .icon-btn').waitFor()
    await page.getByLabel('输入问题').fill('如果拖一周呢？'); await page.keyboard.press('Enter'); await page.locator('.sage .icon-btn').nth(1).waitFor(); await t.shot('ask-done')
    const [one, two] = mock.requests.map((r) => r.body); assert.equal(one.system, two.system); assert.deepEqual(two.messages.slice(0, 1), one.messages); assert.equal(two.messages.length, 3); assert.equal(two.messages[1].content[0].type, 'thinking'); assert.equal(two.messages[1].content[0].signature, 'sig')
    // 出错路径
    for (const [mode, words] of [['refusal', '换个问法'], ['schema', '格式不完整']]) { mock.state.mode = mode; await t.go('fortune'); await page.locator('.start .btn-primary').first().click(); await page.locator('.error-note').getByText(words).waitFor(); mock.state.mode = 'ok'; await page.locator('.error-note').getByRole('button', { name: '重试' }).click(); await page.locator('.report-foot').waitFor(); await page.evaluate(() => localStorage.setItem('mingjing:records', '[]')); await page.reload() }
    assert.deepEqual(t.problems, []); await t.context.close()
  },
}

let failed = 0
await Promise.all(Object.entries(groups).filter(([n]) => !ONLY || ONLY.split(',').includes(n)).map(async ([name, run]) => {
  const mock = await startMock(); const started = Date.now()
  try { await run(mock); console.log(`✔ ${name} ${((Date.now() - started) / 1000).toFixed(1)}s`) } catch (e) { failed++; console.log(`✖ ${name}\n${e.stack?.split('\n').slice(0, 14).join('\n')}`) } finally { mock.close() }
}))
await browser.close(); await site.close(); process.exit(failed ? 1 : 0)
