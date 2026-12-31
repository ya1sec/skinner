// Walks a running test copy through the states a skin has to hold up in, and photographs them.
//   node dev/tour.mjs --out shots/x [--theme a,b] [--mode light,dark] [--wide 1440x900] state ...
// With --save classic it keeps each state as markup in states/classic instead, for the studio's preview.
// Each state is set up once, then photographed in every theme and mode, so two skins can be laid over each other.
import fs from 'node:fs'
import { connect } from './lib.mjs'
import { save } from './capture.mjs'
const args = process.argv.slice(2), opt = { out: 'shots', theme: '', mode: 'light,dark', wide: '', save: '' }, want = []
while (args.length) { const a = args.shift(); if (a.startsWith('--')) opt[a.slice(2)] = args.shift(); else want.push(a) }
fs.mkdirSync(opt.out, { recursive: true })
const { b, page } = await connect(); page.setDefaultTimeout(5000)
const wait = (ms) => page.waitForTimeout(ms), errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)) }); page.on('pageerror', (e) => errors.push('thrown: ' + String(e).slice(0, 200)))
if (opt.wide) { const [width, height] = opt.wide.split('x').map(Number); await page.setViewportSize({ width, height }); await wait(500) }
export const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'))
const setMode = async (mode) => { if ((await isDark()) !== (mode === 'dark')) { await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('Shift+X'); await page.waitForFunction((d) => document.documentElement.classList.contains('dark') === d, mode === 'dark').catch(() => console.log('mode not set:', mode)) } }
const setTheme = async (name) => { const ok = await page.evaluate((n) => window.__test.theme(n), name); if (!ok) console.log('no such theme:', name); else await page.waitForFunction((n) => document.documentElement.dataset.hermesTheme === n, name).catch(() => console.log('theme not set:', name)) }
const bots = async () => { const t = page.locator('[data-tree-tab="hermes-bots:pane"]'); if (await t.count()) await t.first().click(); await wait(300) }
const bot = async (name) => { await bots(); await page.locator(`[data-roster-key$="::${name}"]`).click(); await wait(900) }
const sessions = async () => { await page.locator('[data-tree-tab="sessions"]').click(); await wait(300) }
const say = async (text) => { const ed = page.locator('[data-slot="composer-root"] [contenteditable="true"]:visible').first(); await ed.click(); await page.keyboard.type(text); await page.keyboard.press('Enter') }
const seen = (text, ms = 15000) => page.getByText(text).last().waitFor({ timeout: ms }).catch(() => console.log('missing:', text))
const esc = async (n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press('Escape'); await wait(150) } }
const nav = async (name) => { await sessions(); await page.locator('[data-sidebar="menu-button"]', { hasText: name }).first().click(); await wait(1500) }
const DO = {
  talk: async () => { await bot('wren'); for (const [q, a] of [['Can you find the talk about paper maps?', 'harbour museum'], ['Save the bit about edges.', 'unfolds the chart'], ['What is the plan for Saturday?', 'the harbour page']]) { await say(q); await seen(a); await wait(700) } },
  code: async () => { await bot('scout'); await say('Which branches can go out?'); await seen('the rounding notes'); await wait(700) },
  chat: () => bot('wren'), chat2: () => bot('scout'), top: async () => { await page.evaluate(() => { for (const v of document.querySelectorAll('[data-slot="aui_thread-viewport"]')) v.scrollTop = 0 }) },
  working: async () => { await bot('default'); await say('SLOW Did the seedlings make it?'); await wait(3500) },
  approval: async () => { await bot('ledger'); await say('E2E_APPROVAL_COMMAND_TRIGGER'); await page.locator('[data-slot="tool-approval-card"], [data-approval-stack]').first().waitFor({ timeout: 20000 }).catch(() => console.log('no approval')); await wait(900) },
  seeApproval: async () => { await bot('ledger') },
  question: async () => { await bot('wren'); await say('E2E_BATCH_CLARIFY_TRIGGER'); await page.locator('[data-slot="clarify-inline"]').last().waitFor({ timeout: 20000 }).catch(() => console.log('no question')); await wait(900) },
  error: async () => { await bot('scout'); await say('E2E_TOOL_THEN_PROVIDER_401'); await wait(6000) },
  empty: async () => { await nav('New session') }, sessions,
  model: async () => { await page.locator('[data-tour="model-pill"]:visible').first().click(); await wait(400) }, plus: async () => { await page.locator('button[aria-label="Add context"]:visible').first().click(); await wait(300) },
  ctx: async () => { await bots(); await page.locator('[data-roster-key$="::scout"]').click({ button: 'right' }); await wait(300) },
  palette: async () => { await page.keyboard.press('Meta+k'); await wait(500) },
  settings: async () => { await page.locator('button[aria-label="Open settings"]').click(); await wait(1300) }, appearance: async () => { await DO.settings(); await page.locator('[data-tour="overlay-nav"] button', { hasText: 'Appearance' }).first().click(); await wait(1000) },
  capabilities: () => nav('Capabilities'), messaging: () => nav('Messaging'), cron: () => nav('Scheduled jobs'),
  newbot: async () => { await bots(); await page.locator('button[aria-label="New bot or group chat"]').click(); await wait(500) },
  editbot: async () => { await DO.ctx(); await page.getByRole('menuitem', { name: /edit/i }).first().click(); await wait(1000) },
  file: async () => { await bot('wren'); if (!(await page.locator('[data-tree-tab^="preview-tile"]').count())) { const show = page.locator('button[aria-label="Show right sidebar"]'); if (await show.count()) { await show.first().click(); await wait(900) }; await page.getByText('notes.md', { exact: true }).first().dblclick(); await wait(1500) } },
  slash: async () => { const ed = page.locator('[data-slot="composer-root"] [contenteditable="true"]:visible').first(); await ed.click(); await page.keyboard.type('/'); await wait(700) },
  swap: async () => { await page.locator('button[aria-label="Swap sidebar sides"]').click(); await wait(600) },
  hush: async () => { await page.getByText('No thanks', { exact: true }).first().click().catch(() => {}) },
  esc: () => esc(2), now: async () => {}
}
// The redesign of 1.x is a different building, so the same states are reached by other doors
const go = async (label) => { const e = page.locator(`[data-slot='global-nav'] button[aria-label='${label}']`); if (await e.getAttribute('aria-current') !== 'page') await e.click(); if (label === 'Chats' && !(await page.locator("[data-slot='agent-heading']").first().isVisible().catch(() => false))) await e.click(); await wait(1200) }
const agent = async (name) => { await go('Chats'); await page.locator("[data-slot='agent-heading']", { hasText: name }).first().click(); await wait(1200) }
const fresh = async (name) => { await go('Chats'); await page.locator("[data-slot='agent-heading']", { hasText: name }).first().hover(); await page.locator(`button[aria-label='New chat with this agent: ${name}']`).first().click(); await wait(1200) }
const side = async (on) => { const t = page.locator("[data-slot='portal-side-panel-toggle']:visible").first(); if (/show/i.test(await t.getAttribute('aria-label')) === on) { await t.click(); await wait(1200) } }
if (await page.evaluate(() => document.documentElement.dataset.shell === 'portal')) Object.assign(DO, {
  talk: async () => { await agent('wren'); for (const [q, a] of [['Can you find the talk about paper maps?', 'harbour museum'], ['Which branches can go out?', 'the rounding notes'], ['What is the plan for Saturday?', 'the harbour page']]) { await say(q); await seen(a); await wait(900) } },
  code: async () => { await agent('scout'); await say('Which branches can go out?'); await seen('the rounding notes'); await wait(900) },
  chat: async () => { await agent('wren'); await side(false) }, chat2: async () => { await agent('scout'); await side(false) }, file: async () => { await agent('wren'); await side(true) },
  working: async () => { await agent('Hermes'); await say('SLOW Did the seedlings make it?'); await wait(3500) },
  approval: async () => { await agent('ledger'); await say('E2E_APPROVAL_COMMAND_TRIGGER'); await page.locator('[data-slot="tool-approval-card"], [data-approval-stack]').first().waitFor({ timeout: 20000 }).catch(() => console.log('no approval')); await wait(900) }, seeApproval: () => agent('ledger'),
  question: async () => { await fresh('wren'); await say('E2E_BATCH_CLARIFY_TRIGGER'); await page.locator('[data-slot="clarify-inline"]').last().waitFor({ timeout: 20000 }).catch(() => console.log('no question')); await wait(900) },
  error: async () => { await fresh('scout'); await say('E2E_TOOL_THEN_PROVIDER_401'); await wait(6000) }, empty: () => fresh('Hermes'),
  model: async () => { await page.locator("[data-slot='composer-surface'] button[aria-label^='Model']:visible").first().click(); await wait(400) }, plus: async () => { await page.locator("button[aria-label='Add files or links']:visible").first().click(); await wait(300) },
  ctx: async () => { await go('Chats'); await page.locator("[data-slot='agent-heading']", { hasText: 'scout' }).first().hover(); await page.locator("button[aria-label^='Agent actions: scout']").first().click(); await wait(400) },
  settings: async () => { await page.locator("[data-slot='global-nav'] button[aria-label='Settings'], button[aria-label='Settings']").first().click(); await wait(1500) },
  agents: () => go('Agents'), connections: () => go('Connections'), market: () => go('Hermes Market'), library: () => go('Library'), routines: () => go('Routines'), inbox: () => go('Inbox')
})
const themes = opt.theme.split(',').filter(Boolean), modes = opt.mode.split(',')
for (const name of want) {
  const quiet = name.startsWith('.'), key = quiet ? name.slice(1) : name   // .talk sets a state up without a photograph
  try { await DO[key]() } catch (e) { console.log('FAIL', key, String(e).slice(0, 200)) }
  if (!quiet && opt.save) await save(page, opt.save, key)
  else if (!quiet) for (const t of themes.length ? themes : ['']) for (const m of modes) { if (t) await setTheme(t); await setMode(m); await page.mouse.move(2, 400); await wait(450); await page.screenshot({ path: `${opt.out}/${[key, t, m].filter(Boolean).join('-')}.png`, scale: 'css' }) }
  if (/^(model|plus|ctx|palette|settings|appearance|newbot|editbot)$/.test(key)) await esc(2)
  if (key === 'slash') { await esc(1); await page.keyboard.press('Backspace') }
}
console.log('console errors:', errors.length ? [...new Set(errors)] : 'none')
await b.close()
