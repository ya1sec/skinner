// A state of Hermes in a frame: real markup kept from the app, the app's own stylesheets, and the skin on top.
import { themeVars } from './vars.js'
import { frontSheet } from './faces.js'
import STATES from './states.json'

const PLAYERS = { wren: { shape: 'drop', color: 'hsl(330 68% 58%)', custom: true }, ledger: { shape: 'squircle', color: 'hsl(60 68% 58%)', custom: true }, scout: { shape: 'hexagon', color: 'hsl(150 68% 58%)', custom: true }, default: {} }
// In the redesign: the pictures and colors these agents had when the states were photographed
const PICTURED = { wren: { shape: 'orb:63', color: PLAYERS.wren.color }, ledger: { shape: 'orb:140', color: PLAYERS.ledger.color }, scout: { shape: 'orb:5', color: PLAYERS.scout.color } }
const FRONT = { chat: 'wren', question: 'wren', file: 'wren', ctx: 'wren', approval: 'ledger', chat2: 'scout', error: 'scout' }
export const statesOf = (shell) => STATES.shells[shell]
export const hasShell = (shell) => Boolean(STATES.shells[shell])
const unpack = (list) => list.split(' ').map((i) => STATES.table[parseInt(i, 36)]).join('')

/** One state as a whole page, not yet dressed. Heights Hermes measured with a script are let go: another skin has other heights.
 * `sheets` are the addresses of the app's own stylesheets. */
export const framePage = (page, sheets) => {
  const root = Object.entries(page.root).map(([k, v]) => ` ${k}="${v}"`).join('')
  return `<!doctype html><html lang="en" dir="ltr"${root} style="${Object.entries(page.vars ?? {}).map(([k, v]) => `${k}:${v}`).join(';')}"><head><meta charset="utf-8">${sheets.map((s) => `<link rel="stylesheet" href="${s.replace(/"/g, '&quot;')}">`).join('')}<style id="skin"></style><style id="front"></style><style>html,body{overflow:hidden!important}[data-sk-at]{outline:2px solid #2f7df6!important;outline-offset:2px!important}*{cursor:default!important}[data-slot=aui_sticky-prompt-edge]{display:none!important}[data-slot=card-stack]{min-height:0!important}[data-slot=card-stack-front]{position:relative!important;top:0!important}</style></head>${unpack(page.html)}</html>`
}
/** Puts a compiled theme on a frame, the way Hermes puts one on itself. */
export const dressFrame = (doc, { theme, recipe, mode, shell, state }) => {
  const root = doc?.documentElement, css = doc?.getElementById('skin'), url = theme.typography.fontUrl
  if (!css) return
  // Everything changes at once: without this, parts with a transition of their own stay in the old colors for a moment
  const still = doc.head.appendChild(Object.assign(doc.createElement('style'), { textContent: ':root :not(#_#_),:root :not(#_#_)::before,:root :not(#_#_)::after{transition:none!important}' }))
  root.classList.toggle('dark', mode === 'dark'); root.dataset.hermesTheme = theme.name; root.dataset.hermesMode = mode; root.toggleAttribute('data-custom-skin', root.dataset.shell === 'portal')
  for (const [k, v] of Object.entries(themeVars(theme, mode))) root.style.setProperty(k, v)
  if (css.textContent !== theme.customCSS) css.textContent = theme.customCSS
  // the captured page carries no pictures, so Hermes' own wing is borrowed from the app around it; without one the badge stays plain
  const wing = document.querySelector('.portal-nav-wing-glyph')?.style.maskImage
  for (const e of doc.querySelectorAll('.portal-nav-wing-glyph')) wing ? e.style.maskImage = wing : e.style.visibility = 'hidden'
  doc.getElementById('front').textContent = frontSheet(':root', recipe, FRONT[state] ?? 'default', shell === 'redesign' ? PICTURED : PLAYERS)
  if (url && !doc.querySelector(`link[href="${url}"]`)) doc.head.prepend(Object.assign(doc.createElement('link'), { rel: 'stylesheet', href: url }))
  doc.body?.getBoundingClientRect(); still.remove()
}
/** Everything is scrolled to where it was; a chat stays at its end, as in the app, also when a font arrives and it grows.
 * Returns what stops the watching: left on a page that is gone, it keeps Chrome busy on every frame. */
export const settleFrame = (doc) => {
  for (const e of doc.querySelectorAll('[data-top]')) e.scrollTop = Number(e.dataset.top)
  const watching = [...doc.querySelectorAll('[data-slot=aui_thread-viewport]')].map((e) => { const o = new ResizeObserver(() => { e.scrollTop = e.scrollHeight }); o.observe(e.firstElementChild ?? e); return o })
  return () => watching.forEach((o) => o.disconnect())
}
