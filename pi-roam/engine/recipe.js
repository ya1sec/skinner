// A recipe is a skin as data. It arrives from people, agents and files, so nothing in it is trusted:
// every field is checked, colors are hex only, fonts are names only, and extra CSS is parsed and filtered.

// ---------------------------------------------------------------- color

const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
export const hex = (v) => {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(v ?? '').trim())
  if (!m) return null
  return '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase()
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c) => '#' + c.map((n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')).join('')
const lin = (n) => (n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
const gam = (n) => 255 * (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055)
export const luminance = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
/** What a browser paints for color-mix(in srgb, b t%, a). */
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return toHex(x.map((n, i) => n + (y[i] - n) * t)) }

export const oklch = (h) => {
  const [r, g, b] = rgb(h).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360]
}
const fromOklch = (L, C, H) => {
  const put = (c) => {
    const a = c * Math.cos(H * Math.PI / 180), b = c * Math.sin(H * Math.PI / 180)
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
  }
  let lo = 0, hi = C, out = put(C)
  const fits = (c) => c.every((n) => n >= -1e-4 && n <= 1.0001)
  if (!fits(out)) { for (let i = 0; i < 14; i++) { const c = (lo + hi) / 2; fits(put(c)) ? lo = c : hi = c } out = put(lo) }
  return toHex(out.map((n) => gam(clamp(n, 0, 1))))
}
/** Move only the lightness of a color until it reads on every ground given. */
export const readable = (color, grounds, want = 4.5) => {
  const ok = (c) => grounds.every((g) => contrast(c, g) >= want)
  if (ok(color)) return color
  const [L, C, H] = oklch(color), up = luminance(grounds[0]) < 0.18
  for (let i = 1; i <= 60; i++) { const l = L + (up ? i : -i) / 60; if (l < 0 || l > 1) break; const c = fromOklch(l, C, H); if (ok(c)) return c }
  return up ? '#ffffff' : '#000000'
}
/** Black, white or the skin's own ink and ground, whichever reads best on a fill. */
const on = (fill, ink, ground) => {
  for (const c of [ground, ink]) if (contrast(c, fill) >= 4.5) return c
  return contrast('#ffffff', fill) >= 3 && luminance(fill) < 0.4 ? '#ffffff' : ['#ffffff', '#111111'].sort((a, b) => contrast(b, fill) - contrast(a, fill))[0]
}
/** The same color with its lightness turned over, for a recipe that only has one mode. */
const flip = (h, dark) => { const [L, C, H] = oklch(h); return fromOklch(dark ? clamp(1.08 - L, 0.12, 0.96) : clamp(1.13 - L, 0.19, 0.94), Math.min(C, 0.05), H) }

// ---------------------------------------------------------------- the shape of a recipe

export const CHOICES = {
  'shape.buttons': ['pill', 'round', 'square'],
  'shape.controls': ['filled', 'outlined'],
  'shape.primary': ['ink', 'accent'],
  'shape.active': ['fill', 'bar', 'invert'],
  'shape.title': ['pill', 'bar', 'plain'],
  'shape.depth': ['none', 'soft', 'hard', 'glow', 'raised', 'paper'],
  'chat.mine': ['bubble', 'tint', 'outline', 'rule', 'plain'],
  'chat.theirs': ['bubble', 'card', 'plain'],
  'motion': ['still', 'quiet', 'springy'],
  'faces': ['hermes', 'toys', 'marks', 'none'],
  'icons': ['hermes', 'line'],
  'paper': ['plain', 'dots', 'grid', 'lines', 'grain', 'wash'],
  'colors.accent': ['fixed', 'bot']
}
export const RANGES = {
  'type.size': [12, 17, 14], 'type.reading': [12, 20, 0], 'type.weight': [300, 500, 425], 'type.strong': [500, 800, 600], 'type.tracking': [-0.03, 0.06, 0.01], 'type.titleSize': [18, 64, 28], 'type.titleWeight': [200, 900, 400],
  'shape.radius': [0, 24, 14], 'shape.bubble': [0, 24, 18], 'shape.edge': [0, 1, 0.11], 'shape.line': [0, 3, 1], 'space': [0.8, 1.3, 1]
}
/** The colors of one mode. ground, ink and accent are needed; the rest follow from them unless given. */
export const COLORS = ['ground', 'ink', 'accent', 'panel', 'card', 'lift', 'mine', 'onMine', 'theirs', 'asked', 'inset', 'field', 'knob', 'soft', 'link', 'toggle', 'focus', 'good', 'warn', 'bad']

const get = (o, path) => path.split('.').reduce((x, k) => x?.[k], o)
const put = (o, path, v) => { const ks = path.split('.'), last = ks.pop(); ks.reduce((x, k) => (x[k] ??= {}), o)[last] = v }
// Control characters go, and so do the two line separators: JavaScript ends a comment at them, and a name is written into one
const text = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, max) : ''
export const slug = (v) => text(v, 60).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'skin'
const SYSTEM = { system: 'system-ui, sans-serif', 'system-serif': 'ui-serif, Georgia, serif', 'system-mono': 'ui-monospace, Menlo, monospace', 'system-rounded': 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif' }
// Families that draw nothing, bars, scribbles or pictures instead of letters
const WORDLESS = /blank|redacted|barcode|^flow[ -]|linefont|wavefont|emoji|symbol|icons|dings|dingbat|ornament|last ?resort/i
const font = (v) => { const f = text(v, 40); return /^[A-Za-z0-9][A-Za-z0-9 -]*$/.test(f) && !WORDLESS.test(f) ? f : '' }

/**
 * Anything in, a complete recipe out, plus notes on what was dropped or repaired.
 * Throws only when there is nothing to build from.
 */
export const normalize = (input) => {
  const notes = [], src = typeof input === 'string' ? JSON.parse(input) : input
  if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('A recipe is one JSON object.')
  const out = { skinner: 1, name: text(src.name, 40) || 'Untitled', feels: text(src.feels, 160) }
  const rules = (Array.isArray(src.rules) ? src.rules : []).map((r) => text(r, 160)).filter(Boolean).slice(0, 8)
  if (rules.length) out.rules = rules
  const from = (Array.isArray(src.from) ? src.from : []).map((f) => ({ title: text(f?.title, 90), url: /^https:\/\/[^\s"'<>]+$/.test(f?.url ?? '') ? f.url.slice(0, 400) : '' })).filter((f) => f.title || f.url).slice(0, 12)
  if (from.length) out.from = from

  // colors
  const given = src.colors ?? {}, read = (mode) => {
    const c = {}
    for (const k of COLORS) if (given[mode]?.[k] != null) { const h = hex(given[mode][k]); h ? c[k] = h : notes.push(`colors.${mode}.${k} is not a hex color and was left out`) }
    const q = Number(given[mode]?.quiet); if (q) c.quiet = clamp(q, 0.4, 1)
    return c.ground && c.ink ? c : null
  }
  let light = read('light'), dark = read('dark')
  if (!light && !dark) throw new Error('A recipe needs colors.light or colors.dark, each with ground and ink.')
  const turned = (c, toDark) => ({ ground: flip(c.ground, !toDark), ink: flip(c.ink, !toDark), ...(c.accent && { accent: c.accent }) })
  if (!light) { light = turned(dark, false); notes.push('colors.light was made from colors.dark') }
  if (!dark) { dark = turned(light, true); notes.push('colors.dark was made from colors.light') }
  if (luminance(light.ground) < luminance(light.ink)) { [light.ground, light.ink] = [light.ink, light.ground]; notes.push('colors.light had a dark ground; ground and ink were swapped') }
  if (luminance(dark.ground) > luminance(dark.ink)) { [dark.ground, dark.ink] = [dark.ink, dark.ground]; notes.push('colors.dark had a light ground; ground and ink were swapped') }
  for (const [mode, c] of [['light', light], ['dark', dark]]) {
    if (contrast(c.ink, c.ground) < 7) { const was = c.ink; c.ink = readable(c.ink, [c.ground], 7); notes.push(`colors.${mode}.ink moved from ${was} to ${c.ink} so text reads`) }
    c.accent ??= c.ink
    // Text lies on all of these, also in an approval card, so one it cannot be read on is not taken
    for (const k of ['panel', 'card', 'lift', 'theirs', 'inset', 'field', 'knob']) if (c[k] && contrast(c.ink, c[k]) < 4.5) { delete c[k]; notes.push(`colors.${mode}.${k} was left out: the text cannot be read on it`) }
  }
  out.colors = { accent: 'fixed', light, dark }

  // type
  const t = src.type ?? {}
  out.type = { sans: font(t.sans) || 'system', mono: font(t.mono) || 'system-mono' }
  if (font(t.title)) out.type.title = font(t.title)
  if (t.caps === true) out.type.caps = true
  for (const k of ['sans', 'mono', 'title']) if (t[k] && !font(t[k])) notes.push(`type.${k} is not a plain name of a font with letters in it, and was left out`)

  out.shape = {}; out.chat = {}
  for (const [path, [a, b, d]] of Object.entries(RANGES)) {
    const v = get(src, path), n = Number(v)
    if (v != null && !Number.isFinite(n)) notes.push(`${path} is not a number`)
    const c = v != null && Number.isFinite(n) ? clamp(n, a, b) : d
    if (v != null && c !== n && Number.isFinite(n)) notes.push(`${path} was ${n}, kept to ${c}`)
    put(out, path, c)
  }
  for (const [path, list] of Object.entries(CHOICES)) {
    const v = get(src, path)
    if (v != null && !list.includes(v)) notes.push(`${path} must be one of ${list.join(', ')}`)
    put(out, path, list.includes(v) ? v : list[0] === 'still' ? 'quiet' : list[0])
  }
  if (!Number.isFinite(Number(t.reading)) || !t.reading) out.type.reading = out.type.size   // chat text is as large as the rest unless told
  out.shape.sheets = get(src, 'shape.sheets') !== false
  if (typeof src.css === 'string' && src.css.trim()) out.css = src.css.replace(/[\u2028\u2029]/g, ' ').slice(0, 20000)
  return { recipe: out, notes }
}

const CODE = { light: ['#cf222e', '#953800', '#0550ae', '#8250df', '#116329', '#1f2328'], dark: ['#f47067', '#f69d50', '#6cb6ff', '#dcbdfb', '#8ddb8c', '#d1d7e0'] }
const scaled = (hex, k) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('')
/** Every color of one mode, given or derived. */
export const palette = (recipe, mode) => {
  const c = recipe.colors[mode], dark = mode === 'dark', { ground: G, ink: K } = c, d = {}
  const step = (t) => mix(G, K, t), up = luminance(G) < luminance(K) ? step(0.06) : mix(G, '#ffffff', luminance(G) > 0.9 ? 1 : 0.6)
  d.ground = G; d.ink = K; d.accent = c.accent
  d.panel = c.panel ?? (dark ? mix(G, '#000000', 0.2) : step(0.028))
  d.card = c.card ?? (dark ? step(0.03) : up)
  d.lift = c.lift ?? (dark ? step(0.06) : up)
  d.theirs = c.theirs ?? step(0.06)
  d.asked = c.asked ?? step(dark ? 0.06 : 0.045)
  d.inset = c.inset ?? (dark ? step(0.015) : up)
  d.field = c.field ?? (dark ? step(0.08) : d.card)
  d.knob = c.knob ?? (dark ? step(0.21) : d.lift)
  // On a page of middling brightness a derived shade can be one the ink is lost on; there the page's own color serves
  for (const k of ['panel', 'card', 'lift', 'theirs', 'inset', 'field', 'knob']) if (contrast(K, d[k]) < 4.5) d[k] = G
  d.mine = c.mine ?? c.accent
  d.onAccent = on(c.accent, K, G)
  // A bot's own color is only known while it is in front; faces.js picks shades that carry these two
  d.onMine = recipe.colors.accent === 'bot' ? (dark ? K : '#ffffff') : c.onMine && contrast(c.onMine, d.mine) >= 3 ? c.onMine : on(d.mine, K, G)
  const grounds = [G, d.theirs, d.panel, d.card]
  d.link = readable(c.link ?? c.accent, grounds)
  d.toggle = c.toggle ?? (contrast(c.accent, G) >= 3 ? c.accent : readable(c.accent, [G], 3))
  d.onToggle = on(d.toggle, K, G)
  d.focus = c.focus ?? readable(c.accent, [G], 3)
  d.good = readable(c.good ?? '#1f8a53', grounds); d.warn = readable(c.warn ?? '#c27b0a', grounds); d.bad = readable(c.bad ?? '#d23a3f', grounds)
  d.warnOn = readable(d.warn, [mix(d.panel, d.warn, 0.14)])   // the badge at the bottom puts it on a tint of itself
  // Hermes brings its own colors for code; on a tinted ground they are all darkened or lightened by one factor until each reads
  const code = [d.inset, G, d.theirs]; d.code = 1
  for (let k = 1; k > 0.3 && k < 3; k *= dark ? 1.04 : 0.96) if (CODE[mode].every((t) => code.every((g) => contrast(scaled(t, k), g) >= 4.5))) { d.code = +k.toFixed(2); break } else d.code = dark ? 1 : 0.45
  // Quiet text is ink at a strength; unless told otherwise, the lightest strength that still reads at 4.5:1
  const reads = (from, want) => { for (let s = from; s < 1; s += 0.01) if ([G, d.panel, d.theirs, d.inset, d.field, d.lift].every((g) => contrast(mix(g, K, s), g) >= want)) return +s.toFixed(2); return 1 }
  const q = c.quiet
  d.q3 = q ?? reads(0.5, 4.6); d.q2 = Math.min(1, Math.max(q ? q + 0.12 : 0, q ? 0 : reads(0.62, 5.6))); d.q4 = q ? q - 0.11 : reads(0.4, 3.2)
  d.soft = c.soft ?? mix(G, K, d.q2)
  // A strongly colored approval card carries its own ink, and its quiet text is as strong as that color needs
  d.onAsked = contrast(K, d.asked) >= 5.5 ? K : [on(d.asked, K, G), '#ffffff', '#111111'].find((c) => contrast(c, d.asked) >= 4.5) ?? '#000000'
  const well = mix(d.asked, d.onAsked, 0.1); d.askedWell = contrast(d.onAsked, well) >= 4.5 ? well : d.asked
  const carries = (q, want) => { for (let s = q; s < 1; s += 0.01) if (contrast(mix(d.asked, d.onAsked, s), d.asked) >= Math.min(want, 0.93 * contrast(mix(G, K, q), G))) return +s.toFixed(2); return 1 }
  d.a2 = carries(d.q2, 5.6); d.a3 = carries(d.q3, 4.6); d.a4 = carries(d.q4, 3.2)
  return d
}

/** What a person needs to be able to read, measured. */
export const audit = (recipe) => {
  const out = []
  for (const mode of ['light', 'dark']) {
    const p = palette(recipe, mode), add = (what, a, b, want) => out.push({ mode, what, ratio: +contrast(a, b).toFixed(2), want })
    add('text on the page', p.ink, p.ground, 7); add('text in the sidebar', p.ink, p.panel, 7); add('text in a reply', p.ink, p.theirs, 7)
    add('quiet text on the page', mix(p.ground, p.ink, p.q3), p.ground, 4.5); add('quiet text in the sidebar', mix(p.panel, p.ink, p.q3), p.panel, 4.5)
    if (recipe.chat.mine === 'bubble' && recipe.colors.accent !== 'bot') add('your message', p.onMine, p.mine, 4.5)
    add('text on an approval', p.onAsked, p.asked, 5.5); add('the main button', recipe.shape.primary === 'accent' ? p.onToggle : p.ground, recipe.shape.primary === 'accent' ? p.toggle : p.ink, 3); add('links in a reply', p.link, p.theirs, 4.5); add('error text', p.bad, p.ground, 4.5); add('switch and focus ring', p.toggle, p.ground, 3)
  }
  return out
}
/** The ones that fail, in words. */
export const hardToRead = (recipe) => audit(recipe).filter((a) => a.ratio < a.want).map((a) => `${a.what}, ${a.mode}, ${a.ratio}:1 where ${a.want} is wanted`)

// ---------------------------------------------------------------- fonts

const fams = (r) => [r.type.sans, r.type.title, r.type.mono].filter((f, i, a) => f && !SYSTEM[f] && a.indexOf(f) === i)
export const stack = (f, kind) => SYSTEM[f] ?? `"${f}", ${kind === 'mono' ? SYSTEM['system-mono'] : SYSTEM.system}`
/** The one address a skin may load from. It is built from names, never taken from a recipe. */
export const fontUrl = (r) => { const f = fams(r); return f.length ? `https://fonts.bunny.net/css?${'family=' + f.map((n) => `${n.toLowerCase().replace(/ +/g, '-')}:300,400,500,600,700,800,400i`).join('|')}&display=swap` : undefined }

// ---------------------------------------------------------------- extra CSS

const BAD_VALUE = /url\(|image-set|image\(|src\(|element\(|expression|javascript:|paint\(/i
// Comments, addresses and strings are taken whole, left to right as a browser does, so none can hide in another
const PIECES = /\/\*[^]*?(?:\*\/|$)|\burl\(\s*("(?:[^"\\\n]|\\[^])*"|'(?:[^'\\\n]|\\[^])*'|[^"'()\\\s]*)\s*\)|"(?:[^"\\\n]|\\[^])*"|'(?:[^'\\\n]|\\[^])*'/gi
const FINE_URL = /^["']?data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/i
/** Does a value ask for something from elsewhere? A backslash outside a string can spell any word, url( among them, so it counts. */
export const asksOut = (v) => { const bare = v.replace(PIECES, (all, address) => address === undefined ? ' ' : FINE_URL.test(address) ? ' ' : all); return BAD_VALUE.test(bare) || bare.includes('\\') }
const WORDY = /^(list-style(-type)?|quotes|text-overflow|text-emphasis(-style)?|hyphenate-character)$/

/** A selector in pieces: for each one in a list, its steps from left to right, as { by: how it follows the one before, all: its simple selectors }. */
const steps = (sel) => {
  const list = [[{ by: '', all: [] }]], shut = (i) => { let deep = 0, quote = ''; for (; i < sel.length; i++) { const c = sel[i]; if (c === '\\') i++; else if (quote) { if (c === quote) quote = '' } else if (c === '"' || c === "'") quote = c; else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c) && !--deep) return i + 1 } return i }
  for (let i = 0; i < sel.length;) {
    const c = sel[i], last = list.at(-1); let j = i + 1
    if (c === ',') { list.push([{ by: '', all: [] }]); i++; continue }
    const gap = /^\s*[>+~]?\s*/.exec(sel.slice(i))[0]
    if (gap) { i += gap.length; const by = gap.trim() || ' '; if (i < sel.length && sel[i] !== ',') last.at(-1).all.length ? last.push({ by, all: [] }) : last[0].by = by; continue }
    if (c === '[') j = shut(i)
    else if (c !== '*' && c !== '&') { if (c === ':' && sel[j] === ':') j++; while (j < sel.length && !/[\s>+~,.#[:&*(]/.test(sel[j])) j += sel[j] === '\\' ? 2 : 1; if (sel[j] === '(') j = shut(j) }
    last.at(-1).all.push(sel.slice(i, j)); i = j
  }
  return list
}
/** Could a selector ever pick this element? Whatever can change, such as :hover, :not() and :has(), counts as so. */
export const lands = (sel, el) => {
  const one = (s, e) => {
    if (s === '*' || s === '&') return true
    if (s[0] !== ':') try { return e.matches(s) } catch { return true }
    if (/^::?(selection|placeholder|marker|file-selector-button|-webkit-scrollbar|-webkit-resizer|-webkit-search|-webkit-calendar)/i.test(s)) return false
    if (/^:(is|where)\(/i.test(s)) return lands(s.slice(s.indexOf('(') + 1, -1), e)
    return s.toLowerCase() !== ':root' || !e.parentElement
  }
  const fits = (path, i, e) => {
    if (!e || !path[i].all.every((s) => one(s, e))) return false
    if (!i) return true
    if (path[i].by === '>') return fits(path, i - 1, e.parentElement)
    if (path[i].by === ' ') { for (let p = e.parentElement; p; p = p.parentElement) if (fits(path, i - 1, p)) return true; return false }
    return [...(e.parentElement?.children ?? [])].some((x) => x !== e && fits(path, i - 1, x))
  }
  return steps(sel).some((path) => fits(path, path.length - 1, el))
}
/**
 * Extra CSS is parsed by the browser and rebuilt from what is allowed: style, media, supports, container and
 * keyframes rules. No imports, no fonts, no addresses, no words put on screen. engine.js keeps it off the studio and off approvals.
 */
export const cleanCSS = (css) => {
  const dropped = [], sheet = new CSSStyleSheet()
  try { sheet.replaceSync(String(css).replace(/@import[^;]*;?/gi, () => { dropped.push('@import'); return '' })) } catch { return { css: '', dropped: ['CSS that does not parse'] } }
  // A movement gets a name of its own, or it could replace one of Hermes' with the same name
  const moves = new Set(), gather = (rules) => { for (const r of rules) r instanceof CSSKeyframesRule ? moves.add(r.name) : r.cssRules && gather(r.cssRules) }, own = (n) => 'sk-x-' + n.replace(/[^\w-]/g, ''); gather(sheet.cssRules)
  // The browser's own reading of each declaration. It leaves custom properties as they were written, so those are read here
  const split = (t) => { const out = []; let depth = 0, quote = '', from = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (quote) { if (c === '\\') i++; else if (c === quote) quote = '' } else if (c === '"' || c === "'") quote = c; else if (c === '(') depth++; else if (c === ')') depth--; else if (c === ';' && !depth) { out.push(t.slice(from, i)); from = i + 1 } } return [...out, t.slice(from)].map((d) => d.trim()).filter(Boolean) }
  const props = (style) => split(style.cssText.replace(PIECES, (all) => all.startsWith('/*') ? ' ' : all)).map((d) => {
    const p = d.slice(0, d.indexOf(':')).trim(); let v = d.slice(d.indexOf(':') + 1).trim()
    if (asksOut(v)) { dropped.push(`${p}: an address`); return '' }
    if (WORDY.test(p) && !/^[\w\s-]+(!important)?$/.test(v)) { dropped.push(`${p}: words`); return '' }
    if (p === 'content' && !/^(none|normal|""|'')( !important)?$/.test(v)) { dropped.push('content: words'); return '' }
    if (/^animation(-name)?$/.test(p)) v = v.replace(/[\w-]+/g, (w) => moves.has(w) ? own(w) : w)
    return p === 'behavior' || p === '-moz-binding' ? '' : `${p}: ${v};`
  }).join(' ')
  // The fence starts at <body>, so a rule for light or dark, which is written on the element above it, has to say where that is
  const fromBody = (sel) => sel.replace(/(^|, )((?:html|:root)?(?:\.dark|:not\(\.dark\))) (?=[^\s>+~])/g, '$1$2 :scope ')
  // A rule that lands on the window itself is how a skin hides the app, and never how it dresses it
  const page = globalThis.document?.getElementById('root') ?? document.implementation.createHTMLDocument('').body.appendChild(Object.assign(document.createElement('div'), { id: 'root' }))
  const window_ = [page.firstElementChild, page, page.parentElement, page.parentElement?.parentElement].filter(Boolean), whole = (sel) => window_.some((el) => lands(sel, el))
  const walk = (rules, parent) => [...rules].map((r) => {
    const sel = r instanceof CSSStyleRule ? !parent ? r.selectorText : r.selectorText.includes('&') ? r.selectorText.replaceAll('&', `:is(${parent})`) : `:is(${parent}) ${r.selectorText}` : parent
    if (r instanceof CSSStyleRule && whole(sel)) { dropped.push('a rule for the whole window'); return '' }
    if (r instanceof CSSStyleRule) { const b = props(r.style), kids = r.cssRules?.length ? walk(r.cssRules, sel) : ''; return b || kids ? `${parent ? r.selectorText : fromBody(r.selectorText)} { ${b} ${kids} }` : '' }
    if (r instanceof CSSKeyframesRule) return `@keyframes ${own(r.name)} { ${[...r.cssRules].map((k) => `${k.keyText} { ${props(k.style)} }`).join(' ')} }`
    if (r instanceof CSSMediaRule) return `@media ${r.media.mediaText} { ${walk(r.cssRules, parent)} }`
    if (r instanceof CSSSupportsRule) return `@supports ${r.conditionText} { ${walk(r.cssRules, parent)} }`
    if (globalThis.CSSContainerRule && r instanceof CSSContainerRule) return `@container ${r.conditionText} { ${walk(r.cssRules, parent)} }`
    dropped.push(`@${r.constructor.name.replace(/^CSS|Rule$/g, '').toLowerCase()}`); return ''
  }).filter(Boolean).join('\n')
  return { css: walk(sheet.cssRules), dropped: [...new Set(dropped)] }
}
