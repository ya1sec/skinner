// Bots as pixel characters, sixteen squares wide, and the small sheet that tells a skin who is in front.
// Which character and color comes from the shape and color you give a bot in Hermes, so no bot is known here by name.

let profileHue = () => null
/** The app's own name-to-color rule, handed in so this file needs no SDK. */
export const useProfileHue = (fn) => { profileHue = fn }

const BODIES = {
  moth: '..##........##.. ...##......##... ....##....##.... ###...####...### #####.####.##### ################ 3####oo####oo#### .##############. ..####.##.####.. .####..##..####. .###...##...###.',
  mushroom: '.....######..... ...##########... ..############.. .##############. 2################ .##############. ...##########... 3...#oo####oo#... ...##########... ....########....',
  kettle: '.......##....... .....######..... ...##########... #.############.. ################ 2.##oo####oo###.# .##oo####oo####. 2..############.. ...##########...',
  crab: '###..........### #.##........##.# ###..........### .#...######...#. .##.########.##. ..############.. 3..##oo####oo##.. ..############.. .##.########.##. .#...#....#...#.',
  jelly: '....########.... ..############.. .##############. ################ 3####oo####oo#### ################ 2.##.##.##.##.##. ..#..#.##.#..#..',
  bell: '2......####...... ....########.... ...##########... 3...#oo####oo#... 2..############.. 2################ ......####......',
  duck: '......#####..... .....#######.... .....#oo#oo#.... .....#oo#oo##### .....#oo#oo###.. ......#####..... #....########... ###.##########.. ##############.. .#############.. ..###########... ....##..##......',
  cloud: '......####...... ....########.... ...#########.##. ..############## .############### 3####oo####oo#### ################ .##############.',
  fish: '......####...... ...########...## ..##########.### .############### 2.#oo##oo######## .#oo##oo####.### ..##########..## ...########..... .....###........',
  boat: '........#....... ........##...... ........###..... ........####.... ........#####... ........######.. ........#....... ################ ##oo######oo#### 2.#oo######oo###. ..############..',
  house: '.......##...##.. ......####..##.. .....######.##.. ....##########.. ...##########... ..############.. .##############. 3...##oo##oo##... ...##########... 2...####..####...',
  cactus: '.......##....... .....######..... ....########.... .##.########.... .##.########.##. 2.##.#oo##oo#.##. .####oo##oo#.##. ..#############. ....##########.. 4....########....',
  tulip: '....#..##..#.... 2....########.... 3....#oo##oo#.... .....######..... .......##....... ..##...##...##.. ..####.##.####.. ...##########... .....######..... .......##.......',
  sprig: '.......##....... ..##..####..##.. .####.####.####. .##############. ..############.. ...##########... ....########.... ..############.. 3..##oo####oo##.. 2...##########...'
}
const rowsOf = (name) => BODIES[name].split(' ').flatMap((r) => { const n = parseInt(r) || 1; return Array(n).fill(r.replace(/^\d+/, '')) })
const draw = (rows, on, u, top) => rows.map((row, y) => {
  let d = ''
  for (let x = 0; x < 16; x++) if (on(row[x]) && !(x && on(row[x - 1]))) {
    let n = 1
    while (x + n < 16 && on(row[x + n])) n++
    d += `M${x * u} ${y * u + top}h${n * u}v${u}h-${n * u}z`
  }
  return d
}).join('')
const BODY = (c) => c === '#' || c === 'o', EYES = (c) => c === 'o'

// The other cast: a signal of up to nine small squares. Twenty that stay apart at twelve pixels
const MARKS = {
  ring: '111101111', turn: '110011110', stair: '100110111', aitch: '101111101', cup: '111001111', kite: '010101010', cross: '010111010', gate: '111101101', hook: '111100110', fork: '101101010',
  bars: '111000111', steps: '001011110', arrow: '010111101', tee: '111010010', wave: '110010011', posts: '101101111', flag: '111110100', saltire: '101010101', slope: '100010001', block: '110110011'
}
/** One square of a mark, nine to a grid of 12: 3 wide, 1.5 apart, corners barely off. */
const square = (i, u = 1, x = 0, y = 0) => { const a = u * 3, r = u * 0.75, l = a - 2 * r; return `M${x + (i % 3) * 4.5 * u + r} ${y + Math.floor(i / 3) * 4.5 * u}h${l}a${r} ${r} 0 0 1 ${r} ${r}v${l}a${r} ${r} 0 0 1 -${r} ${r}h-${l}a${r} ${r} 0 0 1 -${r} -${r}v-${l}a${r} ${r} 0 0 1 ${r} -${r}z` }
const lit = (name) => [...MARKS[name]].flatMap((c, i) => c === '1' ? [i] : [])

// Hermes' eight bot shapes, each played by one character
const SHAPES = { circle: 'mushroom', blob: 'kettle', squircle: 'moth', pill: 'duck', triangle: 'bell', hexagon: 'crab', cloud: 'cloud', drop: 'jelly' }
// The ten blob silhouettes bring the rest of the cast; a blob left on Auto is cast by its name
const KINDS = { round: 'fish', organic: 'sprig', boxy: 'house', capsule: 'boat', nub: 'tulip', cloud: 'cloud', droplet: 'jelly', hexagon: 'crab', sun: 'cactus', triangle: 'bell' }
const TOYS = Object.keys(BODIES), SIGNS = Object.keys(MARKS).slice(1)   // the ring is kept for Hermes itself
// The same shapes and silhouettes as marks: each Hermes shape is one mark, always
const SIGN_OF = Object.fromEntries([...Object.values(SHAPES), ...Object.values(KINDS), ...TOYS].filter((v, i, all) => all.indexOf(v) === i).map((v, i) => [v, SIGNS[i]]))
const blob = (shape, name) => { const [, seed, kind] = String(shape ?? '').split(':'); return KINDS[kind] ?? TOYS[hash(seed || name) % TOYS.length] }

// ---------------------------------------------------------------- hues

// One per 30 degrees, in the order of Hermes' twelve swatches: body, then your bubble by day and by
// night. A bubble is its body, darkened only until white text reads 3:1 on it.
const HUES = [
  ['coral', '#f45249', '#f45249', '#f45249'], ['ember', '#f9770c', '#ec6f00', '#e56b00'], ['honey', '#efa800', '#c38800', '#bc8300'],
  ['lime', '#a1c500', '#819e00', '#7d9900'], ['green', '#26b55a', '#0daa50', '#00a44b'], ['mint', '#00c89d', '#00a783', '#00a17e'],
  ['lagoon', '#00bfc6', '#00a3a9', '#009ea4'], ['sky', '#00a1e1', '#009ddc', '#0098d5'], ['blue', '#3069f6', '#3069f6', '#3069f6'],
  ['violet', '#804df0', '#804df0', '#804df0'], ['orchid', '#c447df', '#c447df', '#c447df'], ['pink', '#eb3995', '#eb3995', '#eb3995']
]
// Marks are small, so their colors are cleaner and a little brighter
const LIGHTS = ['#f5462b', '#f28a2e', '#e8b000', '#8cba1f', '#3fbf75', '#13b3a0', '#12afc9', '#0190fe', '#3f6df6', '#a651f0', '#d04be0', '#ee3e9e']
const EMBER = HUES[1]
const isBlob = (shape) => /^blobatar(:|$)/.test(shape ?? '')
const PRIMARY = '#8b5cf6'   // what Hermes gives its main bot until you pick something
const near = (deg) => HUES[Math.round((((deg % 360) + 360) % 360) / 30) % 12]
const hueOf = (color) => {
  if (!color || color === PRIMARY) return EMBER
  const hsl = /^hsl\(\s*([\d.]+)/.exec(color)
  if (hsl) return near(+hsl[1])
  const hex = /^#([\da-f]{6})$/i.exec(color)
  if (!hex) return EMBER
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), span = max - Math.min(r, g, b)
  if (!span) return EMBER
  return near(60 * (max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span))
}

// ---------------------------------------------------------------- the front bot, as pictures for CSS

const hash = (text) => { let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h }
const OLD_SHAPES = ['circle', 'squircle', 'pill', 'triangle', 'hexagon', 'cloud', 'drop']
const nameHue = (name) => profileHue(name) ?? `hsl(${hash(name) % 360} 68% 58%)`
/** The same choice Hermes makes for a bot, read as character and hue. */
const lookOf = (name, meta, cast) => {
  if (name === 'default' && !meta?.custom) return { body: cast.main, hue: cast.own, image: meta?.image }
  const orb = /^orb:(\d{1,3})/.exec(meta?.shape ?? '')
  if (orb) return { body: cast.names[orb[1] % cast.names.length], hue: hueOf(meta.color || nameHue(name)), image: meta.image }
  const shape = meta?.shape || OLD_SHAPES[hash(name) % OLD_SHAPES.length]
  return { body: cast.of(SHAPES[shape] ?? blob(shape, name)), hue: hueOf(meta?.color || nameHue(name)), image: meta?.image }
}

// The redesign has pictures instead of faces, numbered 0 to 255 and tinted in eight colors. Each number is a character here, the same one every time.
const MASKS = { red: 0, orange: 1, yellow: 2, green: 4, cyan: 6, blue: 8, violet: 9, pink: 11 }
/** The number Hermes gives a bot until you choose a picture for it. */
const numberOf = (name) => {
  const key = name.trim().toLowerCase()
  if (key === 'default' || key === 'hermes') return 30
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return (h >>> 0) % 256
}
const GAZE = { idle: 'l 6s infinite', busy: 'r 3.2s step-end infinite' }
/** A character as an SVG picture that moves by itself. Without a color it is only its eyes, to lay over a masked ground. */
const picture = (body, color, mood) => {
  const rows = rowsOf(body), top = (16 - rows.length) / 2
  const css = mood && `.e{transform-box:fill-box;transform-origin:center;animation:b 4.4s step-end infinite}.g{animation:${GAZE[mood]}}` +
    `@keyframes b{0%,56%{transform:none}57%{transform:scaleY(.33)}60%,100%{transform:none}}` +
    `@keyframes l{0%,18%{transform:none}20%,42%{transform:translateX(-1px)}44%,70%{transform:translateX(1px)}72%,100%{transform:none}}` +
    `@keyframes r{0%{transform:translateX(-1px)}25%{transform:none}50%{transform:translateX(1px)}75%{transform:translate(1px,-1px)}}` +
    `@media(prefers-reduced-motion:reduce){.e,.g{animation:none}}`
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${css ? `<style>${css}</style>` : ''}` +
    (color ? `<path fill="${color}" d="${draw(rows, BODY, 1, top)}"/>` : '') + `<g class="g"><path class="e" fill="#fff" d="${draw(rows, EYES, 1, top)}"/></g></svg>`)}")`
}
/** Its outline alone, eyes filled in, for a mask. */
const cutout = (body) => { const rows = rowsOf(body); return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="${draw(rows, BODY, 1, (16 - rows.length) / 2)}"/></svg>`)}")` }

/** Hermes' own face markup, redrawn: its body path takes the character, its closed-eye path the eyes. */
const shape = (body) => { const U = 2.5, rows = rowsOf(body), top = Math.round((44 - rows.length * U) / U) * U / 2; return [draw(rows, BODY, U, top), draw(rows, EYES, U, top)] }

const svg = (box, inside) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${inside}</svg>`)}")`
/** A mark at rest shows its own squares; at work all nine take turns, starting at the corner. */
const sign = (body, color, mood) => !color ? 'none' : mood !== 'busy' ? svg('0 0 12 12', `<path fill="${color}" d="${lit(body).map((i) => square(i)).join('')}"/>`)
  : svg('0 0 12 12', `<style>path{animation:p 1.2s ease-in-out infinite}@keyframes p{50%{opacity:.18}}@media(prefers-reduced-motion:reduce){path{animation:none}}</style>` + Array.from({ length: 9 }, (_, i) => `<path fill="${color}" style="animation-delay:-${(1.2 - ((i % 3) + Math.floor(i / 3)) * 0.16).toFixed(2)}s" d="${square(i)}"/>`).join(''))

/** What a recipe's faces are made of: who there is, how to draw one, and its color out of the twelve. */
const CASTS = {
  toys: { names: TOYS, main: SHAPES.squircle, of: (toy) => toy, own: EMBER, light: (hue) => hue[1], picture, cutout, shape },
  marks: { names: SIGNS, main: 'ring', of: (toy) => SIGN_OF[toy], own: HUES[7], light: (hue) => LIGHTS[HUES.indexOf(hue)], picture: sign, cutout: (body) => sign(body, '#000'), shape: (body) => [lit(body).map((i) => square(i, 2.4, 5.6, 9.2)).join(''), ''] }
}
export const drawn = (recipe) => Boolean(CASTS[recipe.faces])
const wear = (cast, body) => `background: ${cast.picture(body)} center / contain no-repeat var(--hue, ${cast.light(cast.own)}); mask: ${cast.cutout(body)} center / contain no-repeat;`
const dress = (cast, body) => `--eyes: ${cast.picture(body)}; --cut: ${cast.cutout(body)};`

/** Static CSS for the characters; belongs in the theme. */
export const facesCSS = (recipe) => {
  const cast = CASTS[recipe.faces], { shape, light, of } = cast, toys = recipe.faces === 'toys'
  const face = (sel, body) => { const [b, e] = shape(body); return `${sel} [data-hb-body] { d: path("${b}"); } ${sel} [data-hb-shut] { d: path("${e}"); }` }
  return `
svg[data-hb-math] { height: auto; aspect-ratio: 40 / 44; overflow: visible; shape-rendering: crispEdges; transform: none !important; }
svg[data-hb-math] :is([data-hb-open], [data-hb-dot]) { display: none; }
svg[data-hb-math] [data-hb-shut] { fill: #fff; stroke: none; opacity: 1; transform-box: fill-box; transform-origin: center; }
/* Hermes' own face clock says when to blink, so a face at rest costs nothing extra */
svg[data-hb-math] [data-hb-open][opacity='0'] ~ [data-hb-shut] { scale: 1 .333; }
/* Only a face you point at looks around: an endless loop on the open bot would restyle the window on every frame */
${toys ? '' : '/* marks keep still */ @media not all {'}:is([data-roster-key]:hover, [data-slot='dialog-content'] :not(button) >) svg[data-hb-mood='idle'] [data-hb-shut] { animation: sk-look 7.6s step-end infinite; }${toys ? '' : '}'}
${face('svg[data-hb-math]', of('moth'))}
${Object.entries(SHAPES).map(([s, body]) => face(`svg[data-hb-shape='${s}']`, of(body))).join('\n')}
[data-hb-body][fill='${PRIMARY}'] { fill: ${light(cast.own)}; }
${HUES.map((h, i) => `[data-hb-body][fill='hsl(${i * 30} 68% 58%)'] { fill: ${light(h)}; }`).join('\n')}
${HUES.map((h, i) => `button[aria-label^='hsl(${i * 30} '] { background-color: ${light(h)} !important; color: ${light(h)} !important; }`).join('\n')}
/* The blob silhouettes, in the bot editor and in its large preview */
${Object.entries(KINDS).map(([kind, body]) => `:is(button[aria-label='${kind}'] svg, [data-slot='dialog-content']:has(button[class~='ring-1'][aria-label='${kind}']) svg:not(button svg))[data-bot-face]:not([data-hb-math]) { ${wear(cast, of(body)).replaceAll('; mask', ' !important; mask').replace(/;$/, ' !important;')} }`).join('\n')}
${toys ? `/* Thinking leans and looks up; working bounces and looks down */
/* Thinking is a held pose, eyes up: a bot can wait on you for hours, and any motion here restyles the window on every frame */
svg[data-hb-mood='work'] { animation: sk-bounce .48s ease-in-out infinite; }
svg[data-hb-mood='think'] [data-hb-shut] { translate: 2.5px -2.5px; } svg[data-hb-mood='work'] [data-hb-shut] { translate: 0 2.5px; animation: none; }
@keyframes sk-look { 0% { translate: 0; } 13% { translate: -2.5px 0; } 29% { translate: 2.5px 0; } 47% { translate: 2.5px -2.5px; } 65%, 100% { translate: 0; } }
@keyframes sk-bounce { 50% { scale: 1.02 .95; } }
[data-slot='bot_chat_empty'] svg[data-hb-math], [data-slot='dialog-content'] svg[data-hb-math]:not(button svg) { transform-origin: 50% 91% !important; animation: sk-stand 4.4s ease-in-out infinite; }
@keyframes sk-stand { 50% { scale: .986 1.022; } }` : ''}
/* The redesign's pictures */
[data-slot='agent-orb'][data-avatar-index] { overflow: visible; border-radius: 0; background: none; isolation: auto; } [data-slot='agent-orb'][data-avatar-index] > * { display: none; }
[data-slot='agent-orb'][data-avatar-index]::after { inset: 0; border-radius: 0; box-shadow: none; background: var(--eyes) center / contain no-repeat var(--hue); mask: var(--cut) center / contain no-repeat; }
${Object.entries(MASKS).map(([mask, i]) => `[data-slot='agent-orb'][data-mask='${mask}'] { --hue: ${light(HUES[i])}; }`).join('\n')}
${cast.names.map((body, i) => `[data-slot='agent-orb']:is(${Array.from({ length: 256 }, (_, n) => n).filter((n) => n % cast.names.length === i).map((n) => `[data-avatar-index='${n}']`).join(', ')}) { ${dress(cast, body)} }`).join('\n')}
/* A photo keeps its corners */
[data-roster-key] img { border-radius: 10px !important; }
`
}


/**
 * CSS cannot know which bot is speaking. This says so: its name, and when the recipe asks, its color and its face.
 * `on` is the selector for the skin; `looks` is each bot's shape, color and title as Hermes keeps them.
 */
export const frontSheet = (on, recipe, name, looks) => {
  const cast = CASTS[recipe.faces], meta = looks[name], { body, hue, image } = lookOf(name, meta, cast ?? CASTS.toys), q = JSON.stringify, of = (n, m) => lookOf(n, m, cast)
  const called = meta?.title || (name === 'default' ? 'Hermes' : name[0].toUpperCase() + name.slice(1))
  const faceOf = (l) => l.image ? 'none' : null, wearing = (l) => cast ? ` --sk-face: ${faceOf(l) ?? cast.picture(l.body, cast.light(l.hue))}; --sk-face-idle: ${faceOf(l) ?? cast.picture(l.body, cast.light(l.hue), 'idle')}; --sk-face-busy: ${faceOf(l) ?? cast.picture(l.body, cast.light(l.hue), 'busy')};` : ''
  const out = [`${on} { --sk-bot-name: ${q(called)};${recipe.colors.accent === 'bot' ? ` --sk-bot: ${hue[2]};` : ''}${wearing({ body, hue, image })} }`]
  if (recipe.colors.accent === 'bot') out.push(`${on}.dark { --sk-bot: ${hue[3]}; }`)
  out.push(`${on} [data-slot='composer-rich-input'][data-empty]::before { content: ${q('Message ' + called)}; }`)
  if (!cast) return out.join('\n')
  // The redesign can show two chats of two agents side by side, and writes a name the way you did
  out.push(`${on}[data-shell] { --sk-bot-name: ${q(meta?.title || (name === 'default' ? 'Hermes' : name))}; }`)
  for (const [n, m] of Object.entries({ default: undefined, ...looks })) out.push(`${on}[data-shell] [data-chat-surface]:has([data-slot='chat-agent-chip'] [data-avatar-index='${numberOf(n)}']) { --sk-bot-name: ${q(m?.title || (n === 'default' ? 'Hermes' : n))};${wearing(of(n, m))} }`)
  out.push(`${on} svg[data-bot-face]:not([data-hb-math]) > * { opacity: 0; }`)
  for (const [n, m] of Object.entries({ default: undefined, ...looks })) { const l = of(n, m); out.push(`${on} [data-slot='agent-orb'][data-avatar-index='${numberOf(n)}']:not(.portal-orb-grid *) { --hue: ${cast.light(l.hue)}; ${dress(cast, l.body)} }`) }
  for (const [n, m] of Object.entries(looks)) {
    const l = of(n, m), blobby = `${on} svg[data-bot-face=${q(n)}]:not([data-hb-math])`, at = `${on} svg[data-bot-face=${q(n)}][data-hb-math]`, own = nameHue(n), room = `${at}:not([data-slot='dialog-content'] *)`
    out.push(`${blobby} { --hue: ${cast.light(l.hue)}; ${wear(cast, isBlob(m.shape) ? l.body : cast.of(blob('', n)))} }`)
    const drawnAs = m.shape && !isBlob(m.shape) ? cast.shape(l.body) : null
    out.push(`${at} [data-hb-body][fill='${own}'] { fill: ${cast.light(hueOf(own))}; } ${room} [data-hb-body] { fill: ${cast.light(l.hue)};${drawnAs ? ` d: path("${drawnAs[0]}");` : ''} }${drawnAs ? ` ${room} [data-hb-shut] { d: path("${drawnAs[1]}"); }` : ''}`)
    if (n !== 'default') out.push(`${on} [data-slot='profile-rail'] button:is([aria-label=${q(n)}], [aria-label^=${q(n + ',')}]) { width: 24px; height: 24px; color: transparent !important; background: ${cast.picture(l.body, cast.light(l.hue), 'idle')} center / 20px no-repeat !important; }`)
  }
  return out.join('\n')
}

/** What Hermes keeps about each bot, reduced to what a face needs. Works over a remote gateway too. */
export const looksFrom = (profiles) => Object.fromEntries(profiles.map((p) => { const m = p.ui_meta?.['hermes-bots'] ?? {}; return [p.name, { shape: m.shape, color: m.color, custom: m.custom, title: m.title, image: Boolean(m.image) }] }))
