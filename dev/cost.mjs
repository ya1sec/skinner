// What a skin costs, against stock. The same typing, pointing and scrolling, themes taking turns so drift evens out; medians.
//   node dev/cost.mjs portal,skinner-xxxx [rounds]      the first theme is what the others are compared with
import { connect } from './lib.mjs'
const { b, page } = await connect(), themes = process.argv[2].split(','), rounds = Number(process.argv[3] ?? 4), wait = (ms) => page.waitForTimeout(ms), cdp = await page.context().newCDPSession(page)
await cdp.send('Performance.enable'); page.setDefaultTimeout(5000)
const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value])), median = (a) => a.sort((x, y) => x - y)[a.length >> 1]
const rows = await page.evaluate(() => [...document.querySelectorAll("[data-roster-key], [data-slot='agent-heading'], .portal-session-row, [data-slot='global-nav'] button")].filter((e) => e.offsetWidth).slice(0, 10).map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }))
const all = {}
for (let n = 0; n < rounds; n++) for (const t of n % 2 ? [...themes].reverse() : themes) {
  await page.evaluate((t) => window.__test.theme(t), t); await wait(700)
  const a = await metrics(); await page.locator('[data-slot="composer-root"] [contenteditable="true"]:visible').first().click(); await page.keyboard.type('the quick brown fox jumps over it', { delay: 8 }); const typed = await metrics()
  for (const [x, y] of rows) { await page.mouse.move(x, y, { steps: 2 }); await wait(16) } const pointed = await metrics()
  const frames = await page.evaluate(async () => { const v = [...document.querySelectorAll("[data-slot='aui_thread-viewport']")].find((e) => e.offsetWidth), at = []; let last = performance.now(); for (let i = 0; i < 60; i++) { v.scrollTop = i % 30 < 15 ? v.scrollTop - 40 : v.scrollTop + 40; await new Promise(requestAnimationFrame); const now = performance.now(); at.push(now - last); last = now } return at.sort((x, y) => x - y) })
  const z = await metrics(), ms = (p, q, k) => (q[k] - p[k]) * 1000
  for (let i = 0; i < 33; i++) await page.keyboard.press('Backspace')
  const r = { typing: ms(a, typed, 'TaskDuration'), pointing: ms(typed, pointed, 'TaskDuration'), scrolling: ms(pointed, z, 'TaskDuration'), style: ms(a, z, 'RecalcStyleDuration'), layout: ms(a, z, 'LayoutDuration'), frame95: frames[56] }
  for (const [k, v] of Object.entries(r)) ((all[t] ??= {})[k] ??= []).push(v)
}
const base = Object.fromEntries(Object.entries(all[themes[0]]).map(([k, v]) => [k, median([...v])]))
for (const t of themes) console.log(t.padEnd(18), Object.entries(all[t]).map(([k, v]) => { const m = median([...v]); return `${k} ${m.toFixed(1)}${t === themes[0] ? '' : ` (${m - base[k] >= 0 ? '+' : ''}${(m - base[k]).toFixed(1)})`}` }).join('  '), 'ms')
await b.close()
