// Start a separate Hermes desktop for testing: its own home, backend, fake model and invisible window.
// It never reads your real ~/.hermes. It stays up until <home>/stop appears.
//
//   node --experimental-strip-types dev/hermes.mts --src <hermes checkout, built> --home <empty or earlier folder> \
//     --python <a Python that can import Hermes> [--port 9477] [--size 1800x1130] [--remote <another folder>] [--film <model name>]
//
// With --remote the backend runs by itself with that folder as its home, and the app reaches it by address and token only,
// as if it were on another machine.
import { execFileSync, spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { createRequire } from 'node:module'

const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback }
const SRC = path.resolve(arg('src')!), root = path.resolve(arg('home')!), port = arg('port', '9477'), [W, H] = arg('size', '1800x1130')!.split('x').map(Number)
if (path.resolve(root) === path.resolve(process.env.HOME ?? '/')) throw new Error('--home must not be your own home folder')
const desk = path.join(SRC, 'apps/desktop')
const req = createRequire(fs.existsSync(path.join(desk, 'node_modules/@playwright/test')) ? path.join(desk, 'package.json') : path.join(SRC, 'package.json'))
const { _electron } = req('@playwright/test')
const { startMockServer } = await import(path.join(SRC, 'tests-js/scripts/mock-server.ts'))
const { writeMockProviderConfig, writeEnvFile } = await import(path.join(SRC, 'tests-js/scripts/mock-provider-config.ts'))

const far = arg('remote') ? path.resolve(arg('remote')!) : null, back = far ?? root   // where the backend lives
const home = path.join(root, '.hermes'), backHome = path.join(back, '.hermes'), userData = path.join(root, 'ud'), work = path.join(back, 'work')
for (const d of [home, backHome, userData, work]) fs.mkdirSync(d, { recursive: true })
fs.rmSync(path.join(root, 'stop'), { force: true })
fs.writeFileSync(path.join(userData, 'window-state.json'), JSON.stringify({ x: 0, y: 39, width: W, height: H, isMaximized: false }))
fs.writeFileSync(path.join(userData, 'zoom-state.json'), JSON.stringify({ zoomLevel: 0 }))

// What the fake model says. say.json in the test home, when present, adds { "pattern": "reply" } pairs without a restart.
// A reply can also be a list of steps, each { text, tools: [[name, arguments]], wait, pace } or plain words, for a turn that uses real tools.
const REPLY = `Two of the three are safe to merge. The third changes how refunds round, so I held it.

- \`checkout-copy\` is text only
- \`cart-badge\` has tests and they pass
- \`refund-rounding\` needs your eyes

| Branch | Tests | Verdict |
| --- | --- | --- |
| checkout-copy | 12 pass | merge |
| cart-badge | 31 pass | merge |
| refund-rounding | 2 fail | hold |

\`\`\`ts
export const round = (cents: number) => Math.round(cents / 5) * 5
\`\`\`

More in [the rounding notes](https://example.com).`
const SAYS: [RegExp, string][] = [
  [/paper maps/i, 'Found it. It\u2019s the one from the harbour museum, 42 minutes.'],
  [/edges/i, 'Saved. The part you want starts at 18:05, when she unfolds the chart.'],
  [/leeks/i, 'Leeks and butter beans. One pan, twenty minutes.'],
  [/seedlings/i, 'Nine of twelve. The basil sulked, the tomatoes are fine.'],
  [/plan for/i, '## The short version\n\nTake the early ferry back. **Rain moves in around four.**\n\n1. Low tide is at 11:20\n2. The causeway is open until two\n\n> Nights stay above ten.\n\nMore on [the harbour page](https://example.com).']
]
const saysFile = path.join(root, 'say.json')
const answer = (p: unknown) => {
  const t = typeof p === 'string' ? p : JSON.stringify(p)
  let extra: [string, string][] = []
  try { extra = Object.entries(JSON.parse(fs.readFileSync(saysFile, 'utf8'))) } catch { /* none */ }
  return extra.find(([r, a]) => typeof a === 'string' && new RegExp(r, 'i').test(t))?.[1] ?? SAYS.find(([r]) => r.test(t))?.[1] ?? REPLY
}
const mock = await startMockServer({ replyForPrompt: answer })

// A slow lane in front of the fake model: a message with SLOW waits before it answers, so the working state can be looked at.
// It also logs what the app really sent to the model.
type Step = string | { text?: string, tools?: [string, object][], wait?: number, pace?: number }
const script = (said: string): Step[] | undefined => { try { return Object.entries(JSON.parse(fs.readFileSync(saysFile, 'utf8'))).find(([k, v]) => Array.isArray(v) && new RegExp(k, 'i').test(said))?.[1] as Step[] } catch { return undefined } }
const play = async (r: http.ServerResponse, step: Step, n: number) => {
  const { text = '', tools = [], wait = 0, pace = 24 } = typeof step === 'string' ? { text: step } : step, id = `s${Date.now()}`
  const send = (delta: object, end: string | null = null) => r.write(`data: ${JSON.stringify({ id, object: 'chat.completion.chunk', created: 1, model: 'mock-model', choices: [{ index: 0, delta, finish_reason: end }] })}\n\n`)
  r.writeHead(200, { 'content-type': 'text/event-stream' }); send({ role: 'assistant', content: '' }); await new Promise((ok) => setTimeout(ok, wait))
  for (const w of text.split(/(?<= )/)) if (w) { send({ content: w }); await new Promise((ok) => setTimeout(ok, pace)) }
  if (tools.length) send({ tool_calls: tools.map(([name, args], index) => ({ index, id: `call_${n}_${index}_${id}`, type: 'function', function: { name, arguments: JSON.stringify(args) } })) })
  send({}, tools.length ? 'tool_calls' : 'stop'); r.end('data: [DONE]\n\n')
}
const lane = http.createServer((q, r) => {
  const parts: Buffer[] = []
  q.on('data', (c) => parts.push(c))
  q.on('end', () => {
    let body = Buffer.concat(parts), last = ''
    try {
      const j = JSON.parse(body.toString()), users = j.messages.filter((x: any) => x.role === 'user'), u = users.at(-1)
      last = typeof u?.content === 'string' ? u.content : JSON.stringify(u?.content ?? '')
      if (j.tools?.length) fs.writeFileSync(path.join(root, 'last-request.json'), JSON.stringify(j, null, 1))
      const steps = j.stream && j.tools?.length ? script(last) : undefined, done = j.messages.length - 1 - j.messages.lastIndexOf(u) ? j.messages.slice(j.messages.lastIndexOf(u)).filter((x: any) => x.role === 'assistant').length : 0
      if (steps) return void play(r, steps[Math.min(done, steps.length - 1)], done)
      if (/_TRIGGER|_401/.test(last)) { const at = j.messages.lastIndexOf(u); j.messages = j.messages.filter((x: any, i: number) => i >= at || (x.role !== 'tool' && !x.tool_calls)); body = Buffer.from(JSON.stringify(j)) }
    } catch { /* not a chat request */ }
    setTimeout(() => {
      const u = new URL(q.url!, mock.url)
      const up = http.request(u, { method: q.method, headers: { ...q.headers, host: u.host, 'content-length': String(body.length) } }, (a) => { r.writeHead(a.statusCode!, a.headers); a.pipe(r) })
      up.on('error', () => r.destroy()); up.end(body)
    }, last.includes('SLOW') ? 45000 : 0)
  })
})
await new Promise<void>((ok) => lane.listen(0, '127.0.0.1', () => ok()))
const laneUrl = `http://127.0.0.1:${(lane.address() as any).port}`

// First run: three bots with a shape and a color each, and a few files to open beside the chat
const profiles = path.join(backHome, 'profiles')
const BOTS = { scout: ['hexagon', 150], ledger: ['squircle', 60], wren: ['drop', 330] } as const
for (const [name, [shape, hue]] of Object.entries(BOTS)) if (!fs.existsSync(path.join(profiles, name))) {
  execFileSync(path.resolve(arg('python')!), ['-m', 'hermes_cli.main', 'profile', 'create', name], { cwd: SRC, env: { PATH: process.env.PATH!, HOME: back, HERMES_HOME: backHome, PYTHONDONTWRITEBYTECODE: '1' }, stdio: 'ignore' })
  fs.appendFileSync(path.join(profiles, name, 'profile.yaml'), `ui_meta:\n  hermes-bots:\n    shape: ${shape}\n    color: hsl(${hue} 68% 58%)\n    custom: true\n_ui_meta_revisions:\n  hermes-bots: 1\n`)
}
if (!fs.existsSync(path.join(work, 'notes.md'))) {
  fs.writeFileSync(path.join(work, 'notes.md'), '# Rounding\n\nRefunds round to the nearest five cents. **Two tests** still disagree.\n\n- `round.ts` holds the rule\n- Ask before changing the till\n\n> Cash only.\n')
  fs.writeFileSync(path.join(work, 'round.ts'), 'export const STEP = 5\n\n/** Cash rounding, half up. */\nexport const round = (cents: number) => Math.round(cents / STEP) * STEP\n')
}
// A handle for the test scripts: picks a theme or a mode the way a plugin would
fs.mkdirSync(path.join(home, 'desktop-plugins/test-handle'), { recursive: true })
fs.writeFileSync(path.join(home, 'desktop-plugins/test-handle/plugin.js'), `import { host, requestTheme } from '@hermes/plugin-sdk'
export default { id: 'test-handle', name: 'Test handle', register(ctx) { window.__test = { host, theme: requestTheme }; ctx.onDispose(() => { delete window.__test }) } }
`)
const homes = [backHome, ...(fs.existsSync(profiles) ? fs.readdirSync(profiles).map((p) => path.join(profiles, p)) : [])]
const extra = arg('config') ? '\n' + fs.readFileSync(arg('config')!, 'utf8') : ''
for (const h of homes) {
  writeMockProviderConfig(h, laneUrl)
  const f = path.join(h, 'config.yaml')
  let y = fs.readFileSync(f, 'utf8').replace(/\nterminal:\n(  .*\n)*/g, '\n')
  if (h.endsWith('ledger') || arg('film')) y = y.replace(/mode: '?off'?/, 'mode: manual')
  if (arg('film')) y = y.replace(/mock-model/g, arg('film')!)   // --film <model name>: a copy that looks lived in, for pictures
  fs.writeFileSync(f, `${y}\nterminal:\n  cwd: ${work}\n${extra}\n`)
  writeEnvFile(h, 'test-key', laneUrl)
}

const env: Record<string, string> = {
  PATH: process.env.PATH!, LANG: 'en_US.UTF-8', TMPDIR: process.env.TMPDIR ?? '/tmp', USER: process.env.USER ?? 'test', SHELL: '/bin/zsh',
  HOME: root, HERMES_HOME: home, HERMES_DESKTOP_USER_DATA_DIR: userData, HERMES_DESKTOP_IGNORE_EXISTING: '1', HERMES_DESKTOP_ISOLATED_BACKEND: '1',
  HERMES_DESKTOP_HERMES_ROOT: SRC, HERMES_DESKTOP_PYTHON: path.resolve(arg('python')!), HERMES_DESKTOP_APP_NAME: 'HermesSkinnerTest',
  HERMES_DESKTOP_SKIP_QUIT_CONFIRM: '1', HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION: '1', PYTHONDONTWRITEBYTECODE: '1'
}
let server: ReturnType<typeof spawn> | null = null
if (far) {
  const at = await new Promise<number>((ok) => { const l = http.createServer().listen(0, '127.0.0.1', () => { const p = (l.address() as any).port; l.close(() => ok(p)) }) }), token = crypto.randomBytes(24).toString('base64url')
  server = spawn(path.resolve(arg('python')!), ['-m', 'hermes_cli.main', 'serve', '--host', '127.0.0.1', '--port', String(at)], { cwd: work, stdio: 'ignore',
    env: { PATH: process.env.PATH!, LANG: 'en_US.UTF-8', PYTHONPATH: SRC, HOME: far, HERMES_HOME: backHome, HERMES_GATEWAY_LOCK_DIR: path.join(far, 'locks'), HERMES_DASHBOARD_SESSION_TOKEN: token, PYTHONDONTWRITEBYTECODE: '1' } })
  for (let i = 0; i < 200; i++) { if (await fetch(`http://127.0.0.1:${at}/api/status`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 300)) }
  Object.assign(env, { HERMES_DESKTOP_REMOTE_URL: `http://127.0.0.1:${at}`, HERMES_DESKTOP_REMOTE_TOKEN: token })
}
const app = await _electron.launch({ executablePath: createRequire(path.join(desk, 'package.json'))('electron'), args: [desk, '--disable-gpu', '--use-mock-keychain', `--remote-debugging-port=${port}`], env, cwd: desk })
await app.firstWindow()
const hide = () => app.evaluate(({ app, BrowserWindow }: any) => {
  app.dock?.hide()
  for (const w of BrowserWindow.getAllWindows()) { w.setOpacity(0); w.setIgnoreMouseEvents(true); w.webContents.setBackgroundThrottling(false) }
})
await hide()
console.log('UP', port, 'pid', app.process().pid)
const stop = path.join(root, 'stop')
while (!fs.existsSync(stop)) await new Promise((r) => setTimeout(r, 400))
await app.close().catch(() => {}); server?.kill()
// A gateway can outlive the window; it is ours only if its command names this source, or a home of ours
for (const h of new Set([home, backHome])) try {
  const d = JSON.parse(fs.readFileSync(path.join(h, 'gateway_state.json'), 'utf8'))
  if ([SRC, root, back].some((r) => String(d.argv?.[0] ?? '').includes(r))) process.kill(d.pid)
} catch { /* already gone */ }
lane.close(); await mock.close(); fs.rmSync(stop, { force: true }); console.log('DOWN'); process.exit(0)
