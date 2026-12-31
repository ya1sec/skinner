// Line icons for skins that ask for them: every pixel icon of Hermes' redesign, matched with a drawing from Lucide (ISC).
//   node dev/icons.mjs <hermes checkout>     writes src/icons.json, and names the icons that have no match yet
import fs from 'node:fs'
import path from 'node:path'
const app = path.join(process.argv[2], 'apps/desktop'), lucide = path.join(app, 'node_modules/lucide-react/dist/esm/icons')
const names = [...fs.readFileSync(path.join(app, 'src/lib/pixel-icon-registry.ts'), 'utf8').matchAll(/^\s+'?([a-z0-9-]+)'?:\s*Px/gm)].map((m) => m[1])
// Where the two sets call the same thing by another name. Compare the drawings, not the words
const SAME = {
  algorithm: 'waypoints', 'app-windows': 'app-window', 'arrow-bar-down': 'arrow-down-to-line', 'arrow-bar-left': 'panel-left', 'arrow-bar-right': 'panel-right', 'arrow-bar-up': 'arrow-up-to-line', 'arrow-right-box': 'square-arrow-right', 'arrow-up-box': 'square-arrow-up',
  'arrows-horizontal': 'move-horizontal', article: 'newspaper', attachment: 'paperclip', bulletlist: 'list', cancel: 'ban', 'check-double': 'check-check', 'checkbox-on': 'square-check', 'circle-info': 'info', 'circle-question': 'circle-question-mark', 'circle-square': 'circle-stop', close: 'x', 'cloud-server': 'server',
  collapse: 'chevrons-down-up', 'colors-swatch': 'palette', comment: 'message-circle', 'comment-text': 'message-circle-more', 'date-time': 'calendar-clock', debug: 'bug-play', fire: 'flame', gear: 'settings', 'grid-2x2-2': 'layout-grid', headphone: 'headphones', 'icon-category': 'layout-grid', invert: 'contrast', 'letter-a-circle': 'a-large-small', 'list-box': 'list-todo',
  login: 'log-in', message: 'message-square', 'message-plus': 'message-square-plus', 'message-text': 'message-square-text', 'minus-box': 'square-minus', modem: 'router', note: 'sticky-note', 'plus-box': 'square-plus', refresh: 'refresh-cw', robot: 'bot', script: 'scroll-text', 'section-copy': 'square-dashed', section: 'square-dashed', scale: 'maximize-2', 'settings-cog': 'settings', 'sidebar-right': 'panel-right',
  'sort-horizontal': 'arrow-left-right', 'square-alert': 'circle-alert', 'square-cursor': 'square-mouse-pointer', stop: 'square-dot', 'text-colums': 'columns-2', tools: 'wrench', 'warning-diamond': 'triangle-alert', 'window-frame': 'app-window', 'bookmark-filled': 'bookmark', 'star-filled': 'star', 'zap-filled': 'zap', 'stop-solid': 'square'
}
// One path each, so CSS can hand it to the first <path> of Hermes' own drawing
const line = { path: (a) => a.d[0] === 'm' ? 'M0 0' + a.d : a.d, line: (a) => `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`, polyline: (a) => `M${a.points}`, polygon: (a) => `M${a.points}z`,
  circle: ({ cx, cy, r }) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0`, ellipse: ({ cx, cy, rx, ry }) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 -${2 * rx} 0`,
  rect: ({ x = 0, y = 0, width, height, rx, ry }) => { const [X, Y, w, h] = [x, y, width, height].map(Number), r = Number(rx ?? ry ?? 0); return r ? `M${X + r} ${Y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z` : `M${X} ${Y}h${w}v${h}h-${w}z` } }
const OWN = { 'stop-solid': '!M8.5 6h7a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-7a2.5 2.5 0 0 1-2.5-2.5v-7a2.5 2.5 0 0 1 2.5-2.5z' }
const FILLED = new Set(['bookmark-filled', 'star-filled', 'zap-filled', 'stop-solid']), out = {}, none = []
for (const name of names) {
  if (OWN[name]) { out[name] = OWN[name]; continue }
  const file = path.join(lucide, `${SAME[name] ?? name}.js`); if (!fs.existsSync(file)) { none.push(name); continue }
  let text = fs.readFileSync(file, 'utf8'); const from = /export \{[^}]*default[^}]*\} from '\.\/(.+?)\.js'/.exec(text); if (from) text = fs.readFileSync(path.join(lucide, `${from[1]}.js`), 'utf8')
  const node = eval(/const __iconNode = (\[[\s\S]*?\]);\s*\nconst /.exec(text)[1])
  out[name] = (FILLED.has(name) ? '!' : '') + node.map(([tag, a]) => line[tag](Object.fromEntries(Object.entries(a).map(([k, v]) => [k, /^-?[\d.]+$/.test(v) ? Number(v) : v])))).join('')
}
fs.writeFileSync(path.resolve(import.meta.dirname, '../src/icons.json'), JSON.stringify(out))
console.log(Object.keys(out).length, 'icons', JSON.stringify(out).length, 'bytes', none.length ? `no match: ${none.join(' ')}` : '')
