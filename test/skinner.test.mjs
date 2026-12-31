// node --test test/
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { bundle, load } from '../build.mjs'
const root = path.resolve(import.meta.dirname, '..'), at = (...p) => path.join(root, ...p), read = (p) => JSON.parse(fs.readFileSync(at(p), 'utf8'))
const { normalize, palette, hardToRead, contrast } = await load('recipe.js', ['normalize', 'palette', 'hardToRead', 'contrast'])
const { compile, frontSheet } = await load('engine.js', ['compile']).then(async (e) => ({ ...e, ...(await load('faces.js', ['frontSheet'])) }))
const examples = fs.readdirSync(at('examples')).filter((f) => f.endsWith('.json'))

test('the examples are understood whole, and everything in them can be read', () => {
  for (const f of examples) { const { recipe, notes } = normalize(read(`examples/${f}`)); assert.deepEqual(notes, [], f); assert.deepEqual(hardToRead(recipe), [], f) }
})
test('the plugin for Pi Roam reads recipes with the same code, and has the same Semaphore', () => {
  for (const [here, there] of [['src/recipe.js', 'pi-roam/engine/recipe.js'], ['examples/semaphore.json', 'pi-roam/skins/semaphore.json']]) assert.ok(fs.readFileSync(at(here)).equals(fs.readFileSync(at(there))), there)
})
test('there is no package.json at the top, where Hermes would offer to install Node packages', () => assert.ok(!fs.existsSync(at('package.json'))))
test('a recipe that has been through once comes out the same again', () => {
  for (const f of [...examples.map((f) => `examples/${f}`), 'test/fixtures/characters.json']) { const once = normalize(read(f)).recipe; assert.deepEqual(normalize(structuredClone(once)).recipe, once, f) }
})
test('nothing to build from is refused in words; nonsense beside two colors still gives a whole recipe', () => {
  for (const none of [{}, null, [], { colors: 'red' }]) assert.throws(() => normalize(none), /A recipe/)
  for (const bad of [{ colors: { light: { ground: '#fff', ink: '#111', accent: 'url(https://x)', panel: '</style>' } }, css: '@import "https://x"; </style>', type: { sans: "a'; } * {" }, shape: { radius: 9999 } }]) {
    const { recipe } = normalize(bad), css = JSON.stringify(compile(recipe, { name: 'skinner-test', extra: '' }))
    assert.ok(palette(recipe, 'light').ground.startsWith('#')); assert.ok(!/<\/style|https:\/\/x|@import/i.test(css))
  }
})
test('a skin that cannot be read says so', () => {
  const gray = read('examples/semaphore.json'); Object.assign(gray.colors.light, { ground: '#888888', ink: '#8c8c8c' })
  assert.ok(hardToRead(normalize(gray).recipe).length + normalize(gray).notes.length > 0)
})
test('the only address a skin loads from is the font service', () => {
  for (const f of examples) { const t = JSON.stringify(compile(normalize(read(`examples/${f}`)).recipe, { name: 'skinner-test', extra: '' })); for (const [u] of t.matchAll(/https?:\/\/[^\s"'\\)]+/g)) assert.match(u, /^https:\/\/fonts\.bunny\.net\/|^http:\/\/www\.w3\.org\//) }
})
test('a name or extra CSS cannot end the comment or the line it is written into', async () => {
  const { skinFile } = await load('skin.js', ['skinFile']), ends = '\u2028\u2029\u0085\r\n', bad = { ...read('examples/semaphore.json'), name: `Nice${ends}globalThis.RAN = 1 //`, css: `.a { color:${ends} red }` }
  const { recipe } = normalize(bad), file = skinFile(recipe, { extra: '' })
  assert.match(file.split(/[\n\r\u2028\u2029]/)[0], /^\/\/ Nice +globalThis\.RAN = 1 \/\/: a skin for Hermes/)
  assert.deepEqual(JSON.parse(/const RECIPE = (\{.*\})\n/.exec(file)[1]), recipe)
})
test('extra CSS cannot ask for an address, however it is spelled', async () => {
  const { asksOut } = await load('recipe.js', ['asksOut']), out = 'http://x.test/a', svg = 'data:image/svg+xml,<svg xmlns=\\"http://www.w3.org/2000/svg\\"/>'
  for (const v of [`url(${out})`, `URL( "${out}" )`, `u\\72l(${out})`, `image-se\\74("${out}" 1x)`, `image-set("${out}" 1x)`, `url("data:image/png,a"), url(${out})`, `"url(data:image/png," url(${out})`, `'url("data:image/png,' url(${out}) '")'`, `/*"*/ url(${out}) /*"*/`, `url(data:image/png,a'b) url(${out}) '`, `url("data:text/html,a")`, `url(//x.test/a)`]) assert.ok(asksOut(v), v)
  for (const v of ['red', '1px solid rgb(0 0 0 / .1)', '"it\\"s"', `url("${svg}") center / 8px`, `url('data:image/png;base64,AA==')`, 'url(data:image/gif;base64,AA==)', 'curl 2s /* a note */ infinite']) assert.ok(!asksOut(v), v)
})
test('extra CSS is off while a command waits to be allowed', () => {
  const { customCSS } = compile(normalize(read('examples/semaphore.json')).recipe, { extra: '.mine { color: red; }' })
  assert.match(customCSS.slice(customCSS.lastIndexOf('@scope'), customCSS.indexOf('.mine {')), /^@scope \(:root:not\(\[data-skinner-open\], :has\(\[data-slot='tool-approval-card'\].*\) to \(\.skinner, \[data-slot\^='tool-approval'\]/)
})
test('whatever colors a recipe brings, what an approval card says can be read', () => {
  let seed = 7; const next = () => (seed = seed * 16807 % 2147483647) / 2147483647, any = () => '#' + Array.from({ length: 3 }, () => Math.floor(next() * 256).toString(16).padStart(2, '0')).join('')
  for (let i = 0; i < 400; i++) {
    const colors = {}; for (const mode of ['light', 'dark']) { colors[mode] = { ground: any(), ink: any() }; for (const k of ['accent', 'panel', 'card', 'lift', 'mine', 'theirs', 'asked', 'inset', 'field', 'knob', 'toggle']) if (next() < 0.6) colors[mode][k] = next() < 0.3 ? colors[mode].ink : any() }
    const { recipe } = normalize({ colors, shape: { primary: next() < 0.5 ? 'accent' : 'ink', depth: next() < 0.5 ? 'paper' : 'none' } }), css = compile(recipe, { name: 'skinner-test' }).customCSS
    for (const mode of ['light', 'dark']) {
      const p = palette(recipe, mode), flipped = p.onAsked !== p.ink, at = css.indexOf(mode === 'dark' ? '.dark :is([data-slot=\'clarify-inline\'], [data-slot=\'tool-approval-stack\'])' : ':root:not(.dark) :is([data-slot=\'clarify-inline\'], [data-slot=\'tool-approval-stack\'])'), own = at < 0 ? '' : css.slice(at, css.indexOf('}', at)), value = (k, usual) => new RegExp(`--sk-${k}: (#[0-9a-f]{6})`).exec(own)?.[1] ?? usual, ink = value('ink', p.ink)
      assert.equal(Boolean(value('ink')), flipped)
      for (const [k, usual] of [['card', p.card], ['lift', p.lift], ['inset', p.inset], ['field', p.field]]) assert.ok(contrast(ink, value(k, usual)) >= 4.5, `${mode} ${k}: ${ink} on ${value(k, usual)}`)
      assert.ok(contrast(ink, p.asked) >= 4.5); assert.ok(contrast(p.onToggle, p.toggle) >= 3)
    }
  }
})
test('a font without letters in it is not taken', () => {
  const type = (sans) => normalize({ colors: { light: { ground: '#fff', ink: '#111' } }, type: { sans } }).recipe.type.sans
  for (const f of ['Adobe Blank', 'Redacted Script', 'Libre Barcode 39', 'Flow Circular', 'Material Icons', 'Wingdings']) assert.equal(type(f), 'system', f)
  for (const f of ['Inter', 'IBM Plex Sans', 'Flowers', 'Overflow Sans']) assert.equal(type(f), f)
})
test('extra CSS cannot be written for the window itself', async () => {
  const { lands } = await load('recipe.js', ['lands']), node = (tag, id, parentElement) => ({ parentElement, children: [], matches: (s) => s === tag || s === `#${id}` || (tag === 'html' && s === '.dark') })
  const html = node('html'), body = node('body', '', html), root = node('div', 'root', body), card = node('div', 'menu', body); html.children = [body]; body.children = [root, card]
  const hits = (s) => [html, body, root].some((e) => lands(s, e))
  for (const s of ['&', ':scope', ':root', ':is(:scope)', ':is(body)', ':where(.a, html > body)', 'body > div', 'div', '* > *', '.dark *', '.dark', 'body:has(.a)', ':not(.a)', 'body::before', '#menu ~ div', '.a, body', 'html:hover > body']) assert.ok(hits(s), s)
  for (const s of ['.a', 'body .a', '.a div', '.a > *', ':is(.a, [data-x="b, body"]):hover', '.dark .a:not(.b)', '::selection', '::-webkit-scrollbar-thumb', '.a + div', '[title="]:root"]', '.a::before']) assert.ok(!hits(s), s)
})
test('the agent: a dark skin from any chat is offered, and Stop holds before the message is sent', async () => {
  const asked = [], found = [], said = []; let hear, letGo
  globalThis.sdk = { host: { state: { focusedSessionProfile: { get: () => 'default' } }, request: async (what) => { asked.push(what); if (what === 'image.attach_bytes') await new Promise((ok) => { letGo = ok }); return { session_id: 's1' } } } }
  const code = bundle('agent.js').replace(/^import \{([^}]*)\} from '@hermes\/plugin-sdk'$/m, 'const {$1} = globalThis.sdk') + '\nexport { makeAgent }', { makeAgent } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  const agent = makeAgent({ onEvent: (_, f) => { hear = f } }, { skin: () => ({ words: 'a' }), recipeOf: () => null, get: () => ({ skins: {} }), change() {} }, { status: (_, s) => said.push(s), found: (r) => found.push(r.name), answer() {} })
  for (const colors of [{ dark: { ground: '#000', ink: '#fff' } }, { light: { ground: '#fff', ink: '#000' } }, {}]) hear({ type: 'message.complete', session_id: 'other', payload: { text: '```skinner\n' + JSON.stringify({ name: Object.keys(colors)[0] ?? 'none', colors }) + '\n```' } })
  assert.deepEqual(found, ['dark', 'light'])
  const sending = agent.ask('one', 'find', { words: 'a', refs: [] }, [{ data: '', name: 'a.png' }]); while (!letGo) await new Promise((ok) => setTimeout(ok, 1))
  await agent.stop('one'); letGo(); await sending
  assert.ok(!asked.includes('prompt.submit')); assert.equal(said.at(-1).busy, false)
})
test('a picked model goes to its own chat only: new, changed, left alone, refused for its price, and back to the usual one', async () => {
  let asked = [], sure = true, away = false, runs = 'usual', lives = 'here'; const skins = { a: { id: 'a', words: 'a', model: { model: 'small', provider: 'p' } }, b: { id: 'b', words: 'b' }, c: { id: 'c', words: 'c' } }, said = []
  globalThis.sdk = { surfaceModelSwitchConfirm: async (o) => sure && !(await o.requestConfirmed())?.confirm_required, host: { state: { focusedSessionProfile: { get: () => 'gull' }, focusedSessionOwner: { get: () => ({ profile: 'gull', connectionId: lives }) }, connectionId: { get: () => 'here' } }, request: async (what, p) => {
    if (away) throw new Error('Hermes gateway unavailable')
    asked.push([what, p]); if (what === 'config.set' && p.key === 'model') { if (p.value.startsWith('dear') && !p.confirm_expensive_model) return { confirm_required: true }; if (p.value.startsWith('gone')) throw Object.assign(new Error('model_resolution_failed'), { code: 5001, data: { detail: 'It was retired.' } }); runs = p.value.split(' ')[0] }
    if (what === 'session.create') runs = p.model ?? 'usual'
    return { 'model.options': { model: 'usual', provider: 'q' }, 'config.get': { value: 'medium' }, 'session.create': { session_id: 'live', stored_session_id: `kept-${p.title}` }, 'session.resume': { session_id: 'live', info: { model: runs } } }[what] ?? {}
  } } }
  const code = bundle('agent.js').replace(/^import \{([^}]*)\} from '@hermes\/plugin-sdk'$/m, 'const {$1} = globalThis.sdk') + '\nexport { makeAgent } // picks', { makeAgent } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  const agent = makeAgent({ onEvent() {} }, { skin: (id) => skins[id], recipeOf: () => null, get: () => ({ skins }), change: (id, patch) => { skins[id] = { ...skins[id], ...patch } } }, { status: (_, x) => said.push(x), found() {}, answer() {} })
  const send = async (id, model) => { if (model !== undefined) skins[id].model = model ?? undefined; asked = []; await agent.ask(id, 'find', { words: 'x', refs: [] }); return asked.filter(([w]) => w === 'session.create' || w === 'config.set').map(([w, p]) => w === 'session.create' ? p : [p.key, p.value, p.session_id]) }
  assert.deepEqual(await send('b'), [{ title: 'Skinner: b', profile: 'gull' }])
  assert.deepEqual(await send('a'), [{ title: 'Skinner: a', profile: 'gull', model: 'small', provider: 'p' }])
  assert.deepEqual(await send('a'), [])
  assert.deepEqual(await send('a', { model: 'big', provider: 'p', effort: 'high' }), [['model', 'big --provider p --session', 'live'], ['reasoning', 'high', 'live']])
  assert.deepEqual(await send('a', { model: 'big', provider: 'p' }), [['model', 'big --provider p --session', 'live'], ['reasoning', 'medium', 'live']])   // a level that is taken off goes back to the usual one
  assert.deepEqual(await send('a', { model: 'big', provider: 'p', agent: 'gull' }), [])
  runs = 'other'; assert.equal((await send('a'))[0][1], 'big --provider p --session')   // the chat was given another one, or forgot
  away = true; assert.deepEqual(await send('a'), []); assert.match(said.at(-1).trouble, /could not be reached/); away = false   // not connected yet: no second chat
  sure = false; await send('a', { model: 'dear', provider: 'p' }); assert.equal(skins.a.model.model, 'big'); assert.equal(runs, 'big'); assert.ok(asked.some(([w]) => w === 'prompt.submit'))
  sure = true; await send('a', { model: 'dear', provider: 'p' }); assert.equal(runs, 'dear')
  await send('a', { model: 'gone', provider: 'p' }); assert.equal(said.at(-1).trouble, 'gone cannot be used here. It was retired.'); assert.ok(!asked.some(([w]) => w === 'prompt.submit'))
  assert.deepEqual(await send('a', null), [['model', 'usual --provider q --session', 'live'], ['reasoning', 'medium', 'live']]); assert.deepEqual(await send('a'), [])
  lives = 'there'; assert.deepEqual(await send('c', { model: 'small', provider: 'p', agent: 'gull' }), [{ title: 'Skinner: c', profile: 'default' }])   // the agent in front is on another machine, and a pick made for it stays behind
})
test('a picture chosen in the redesign decides the character', () => {
  const recipe = normalize(read('test/fixtures/characters.json')).recipe, sheet = (shape) => frontSheet(':root', recipe, 'wren', { wren: { shape, color: 'hsl(210 68% 58%)', custom: true } })
  assert.notEqual(sheet('orb:12'), sheet('orb:13')); assert.equal(sheet('orb:12'), sheet('orb:12:inv'))
})
test('the thirteen skills we did not fork are ibelick\'s, byte for byte', () => {
  for (const [f, sum] of Object.entries(read('test/ibelick.json'))) assert.equal(crypto.createHash('sha256').update(fs.readFileSync(at('skills', f))).digest('hex'), sum, f)
})
test('what is committed is what src/ builds, and nothing of the machine it was made on is in it', () => {
  const built = fs.readFileSync(at('desktop/plugin.js'), 'utf8'); assert.ok(built.endsWith(bundle('plugin.js')), 'run node build.mjs')
  for (const f of ['desktop/plugin.js', 'src/states.json', ...['classic', 'redesign'].flatMap((d) => fs.readdirSync(at('states', d)).map((n) => `states/${d}/${n}`))]) assert.ok(!/file:\/\/\/(?!notes\.md)|\/Users\/|\/private\/|\/home\/\w|local-[0-9a-f]{64}/.test(fs.readFileSync(at(f), 'utf8')), f)
})
test('a skin that is put on is known to be on, and one taken off by hand is known to be off', async () => {
  const root = { dataset: { hermesTheme: 'nous' } }, sheet = () => ({ remove() {} }), saved = {}
  globalThis.document = { documentElement: root, head: { appendChild: (e) => e }, createElement: sheet }
  globalThis.sdk = { THEMES_AREA: 'themes', profileColor: () => null, requestTheme: (n) => { root.dataset.hermesTheme = n; return true }, host: { request: async () => ({}), state: { profile: { get: () => 'default' }, focusedSessionProfile: { get: () => 'default', subscribe: () => () => {} }, gateway: { subscribe: () => () => {} } } } }
  const code = bundle('shelf.js').replace(/^import \{([^}]*)\} from '@hermes\/plugin-sdk'$/m, 'const {$1} = globalThis.sdk') + '\nexport { makeShelf, themeOf }'
  const { makeShelf, themeOf } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  const shelf = makeShelf({ source: 'test', register: () => () => {}, onDispose() {}, addEventListener() {}, setTimeout() {}, storage: { get: (k, d) => saved[k] ?? d, set: (k, v) => { saved[k] = v } } })
  const id = shelf.create(); shelf.push(id, read('examples/semaphore.json')); assert.ok(shelf.wear(id))
  shelf.noticed(themeOf(id)); assert.equal(shelf.get().worn, id); assert.equal(root.dataset.hermesTheme, themeOf(id))
  shelf.noticed('nous'); assert.equal(shelf.get().worn, null)
  shelf.wear(id); shelf.back(); assert.equal(root.dataset.hermesTheme, 'nous'); assert.equal(shelf.get().worn, null)
  // put on with one agent in front, then Hermes opens on another that wore a skin some other time: it gets this one too
  let who = 'scout'; globalThis.sdk.host.state.profile.get = () => who; shelf.wear(id); shelf.back(); who = 'ledger'; shelf.wear(id); root.dataset.hermesTheme = 'nous'
  assert.equal(shelf.chosenSince('scout', 'nous'), false); shelf.follow('scout'); assert.equal(root.dataset.hermesTheme, themeOf(id)); assert.equal(shelf.get().worn, id)
  // now it has it, so a different look there later is somebody's choice
  assert.equal(shelf.chosenSince('scout', 'nous'), true)
})
test('trying a skin on does not make Skinner forget what you wore', async () => {
  // Hermes in miniature: `saved` is the theme it keeps, the attribute is the one it paints, and a preview only changes the second
  let w; const paint = () => { w.root.dataset.hermesTheme = w.preview ?? w.saved; w.shelf?.hears?.({ themeName: w.saved, clearThemePreview: () => { w.preview = null; paint() } }) }
  globalThis.sdk = { THEMES_AREA: 'themes', profileColor: () => null, requestTheme: (n) => { w.saved = n; w.preview = null; paint(); return true }, host: { request: async () => ({}), state: { profile: { get: () => 'default' }, focusedSessionProfile: { get: () => 'default', subscribe: () => () => {} }, gateway: { subscribe: () => () => {} } } } }
  const code = bundle('shelf.js').replace(/^import \{([^}]*)\} from '@hermes\/plugin-sdk'$/m, 'const {$1} = globalThis.sdk') + '\nexport { makeShelf, themeOf } // tried on', { makeShelf, themeOf } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  const tried = () => {
    w = { saved: 'mine', root: { dataset: { hermesTheme: 'mine', shell: 'portal' } } }; const kept = {}
    globalThis.document = { documentElement: w.root, head: { appendChild: (e) => e }, createElement: () => ({ remove() {} }) }
    w.shelf = makeShelf({ source: 'test', register: () => () => {}, onDispose() {}, addEventListener() {}, setTimeout() {}, storage: { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = v } } })
    w.id = w.shelf.create(); w.shelf.push(w.id, read('examples/semaphore.json')); w.shelf.tryOn?.(w.id); w.preview = themeOf(w.id); paint()
  }
  tried(); w.shelf.back(); assert.equal(w.saved, 'mine'); assert.equal(w.root.dataset.hermesTheme, 'mine'); assert.equal(w.shelf.trying(), null)
  tried(); w.shelf.wear(w.id); assert.equal(w.saved, themeOf(w.id)); w.shelf.back(); assert.equal(w.saved, 'mine')
  tried(); w.shelf.follow('scout'); assert.equal(w.saved, 'mine')
})
test('a preview page that is gone is not watched any more', async () => {
  const { settleFrame } = await load('frame.js', ['settleFrame']), watched = new Set(), before = globalThis.ResizeObserver
  globalThis.ResizeObserver = class { observe() { watched.add(this) } disconnect() { watched.delete(this) } }
  try { const stop = settleFrame({ querySelectorAll: (s) => s === '[data-top]' ? [] : [{}, {}] }); assert.equal(watched.size, 2); stop(); assert.equal(watched.size, 0) } finally { globalThis.ResizeObserver = before }
})
