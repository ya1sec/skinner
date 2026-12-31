// The engine: a recipe in, a Hermes theme out. It knows where everything is and which states exist; the recipe
// only says how it should look. Values first, then the two stylesheets, then the few choices that change a shape.
import { palette, fontUrl, stack, slug } from './recipe.js'
import { fill } from './hooks.js'
import { facesCSS, drawn } from './faces.js'
import classicCSS from './classic.css'
import controlsCSS from './classic-controls.css'
import pagesCSS from './classic-pages.css'
import redesignCSS from './redesign.css'
import toysCSS from './toys.css'
import marksCSS from './marks.css'
import paperCSS from './paper.css'
import ICONS from './icons.json'

const n = (v, d = 4) => String(+v.toFixed(d))
const SIZES = [9, 11, 12, 13, 14, 15, 17, 20, 28], LINES = [14, 16, 18, 20, 22, 24, 26, 28, 34], CORNERS = [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 16, 18, 22, 24]
const none = '0 0 transparent'   // never `none`: inside a list of shadows it drops the whole declaration

/** Five heights: a name pill, a menu, a dialog, a resting card, the line under a card. */
const shadows = (depth, dark, ink, accent) => ({
  none: { float: none, pop: none, high: none, rest: none, under: none },
  soft: dark
    ? { float: '0 4px 12px -2px rgb(0 0 0 / .4)', pop: '0 12px 28px -8px rgb(0 0 0 / .6)', high: '0 16px 40px -8px rgb(0 0 0 / .6)', rest: none, under: '0 1px 2px rgb(0 0 0 / .4)' }
    : { float: `0 4px 12px -1px ${ink(0.08)}, 0 2px 4px -2px ${ink(0.06)}`, pop: `0 10px 20px -3px ${ink(0.1)}, 0 4px 6px -4px ${ink(0.1)}`, high: `0 20px 32px -5px ${ink(0.1)}, 0 8px 12px -6px ${ink(0.1)}`, rest: '0 2px 8px -1px rgb(0 0 0 / .05), 0 1px 2px rgb(0 0 0 / .03)', under: `0 1px 1px -1px ${ink(0.1)}, 0 1px 2px ${ink(0.05)}` },
  hard: { float: `3px 3px 0 ${ink(dark ? 0.35 : 1)}`, pop: `5px 5px 0 ${ink(dark ? 0.3 : 1)}`, high: `8px 8px 0 ${ink(dark ? 0.25 : 1)}`, rest: `3px 3px 0 ${ink(dark ? 0.25 : 0.9)}`, under: none },
  glow: { float: `0 0 18px -4px ${accent(0.35)}`, pop: `0 0 32px -6px ${accent(0.4)}`, high: `0 0 60px -10px ${accent(0.4)}`, rest: `0 0 22px -8px ${accent(0.35)}`, under: none },
  // A sheet of paper: half a pixel of edge, a pixel of contact, two of blur. Every card, button and field wears the same one
  paper: dark
    ? { float: '0 1px 2px rgb(0 0 0 / .4)', pop: '0 8px 24px -4px rgb(0 0 0 / .5), 0 2px 6px -2px rgb(0 0 0 / .4)', high: '0 24px 48px -12px rgb(0 0 0 / .6), 0 4px 12px -4px rgb(0 0 0 / .4)', rest: '0 1px 2px rgb(0 0 0 / .4)', under: '0 1px 2px rgb(0 0 0 / .3)' }
    : { float: `0 1px 1px -1px ${ink(0.1)}, 0 1px 2px ${ink(0.05)}`, pop: `0 8px 24px -6px ${ink(0.12)}, 0 2px 6px -2px ${ink(0.08)}`, high: `0 24px 48px -12px ${ink(0.18)}, 0 4px 12px -4px ${ink(0.08)}`, rest: `0 1px 1px -1px ${ink(0.1)}, 0 1px 2px ${ink(0.05)}`, under: `0 1px 1px -1px ${ink(0.1)}, 0 1px 2px ${ink(0.05)}` },
  raised: { float: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.12 : 0.7}), 0 2px 0 ${dark ? 'rgb(0 0 0 / .6)' : ink(0.22)}, 0 4px 8px rgb(0 0 0 / ${dark ? 0.4 : 0.12})`, pop: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.1 : 0.7}), 0 2px 0 ${dark ? 'rgb(0 0 0 / .6)' : ink(0.22)}, 0 12px 28px -6px rgb(0 0 0 / ${dark ? 0.6 : 0.25})`, high: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.1 : 0.7}), 0 18px 44px -8px rgb(0 0 0 / ${dark ? 0.65 : 0.3})`, rest: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.08 : 0.6}), 0 1px 0 ${dark ? 'rgb(0 0 0 / .5)' : ink(0.16)}, 0 2px 6px rgb(0 0 0 / ${dark ? 0.3 : 0.08})`, under: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.05 : 0.5}), 0 1px 0 ${dark ? 'rgb(0 0 0 / .45)' : ink(0.14)}` }
})[depth]

/** The send button: the agent's color where agents have one, else whatever the main button is. */
const go = (r, on = '') => r.colors.accent === 'bot' || r.shape.primary === 'accent' ? `var(--sk-${on}bot)` : on ? 'var(--sk-ground)' : 'var(--sk-ink)'
const modeValues = (r, mode) => {
  const p = palette(r, mode), dark = mode === 'dark', [R, G, B] = [1, 3, 5].map((i) => parseInt(p.ink.slice(i, i + 2), 16)), ink = (a) => `rgb(${R} ${G} ${B} / ${a})`
  const s = shadows(r.shape.depth, dark, ink, (a) => `color-mix(in srgb, var(--sk-bot) ${a * 100}%, transparent)`)
  return `
  --sk-ground: ${p.ground}; --sk-panel: ${p.panel}; --sk-card: ${p.card}; --sk-lift: ${p.lift}; --sk-said: ${p.theirs}; --sk-asked: ${p.asked}; --sk-inset: ${p.inset}; --sk-field: ${p.field}; --sk-knob: ${p.knob};
  --sk-ink: ${p.ink}; --sk-q2: ${n(p.q2 * 100)}%; --sk-q3: ${n(p.q3 * 100)}%; --sk-q4: ${n(p.q4 * 100)}%; --sk-edge: ${r.shape.edge >= 1 ? p.ink : ink(n(r.shape.edge))};
  --sk-bot: ${p.accent}; --sk-on-bot: ${r.colors.accent === 'bot' ? p.onMine : p.onAccent}; --sk-mine: ${r.colors.accent === 'bot' ? 'var(--sk-bot)' : p.mine}; --sk-on-mine: ${p.onMine}; --sk-go: ${go(r)}; --sk-on-go: ${go(r, 'on-')}; --sk-hov: ${dark ? '.05' : '-.05'}; --sk-blue: ${p.toggle}; --sk-on-blue: ${p.onToggle}; --sk-focus: ${p.focus};
  --sk-you: ${dark ? p.knob : p.ink}; --sk-on-you: ${dark ? p.ink : p.ground}; --sk-dim: rgb(0 0 0 / ${dark ? '.7' : '.5'});
  --sk-amber: ${p.warn}; --sk-amber-dot: ${p.warn}; --sk-float: ${s.float}; --sk-pop: ${s.pop}; --sk-high: ${s.high}; --sk-rest: ${s.rest}; --sk-under: ${s.under};
  --sk-code: ${p.code === 1 ? 'none' : `brightness(${p.code})`}; --sk-warn-on: ${p.warnOn}; --sk-ok: ${p.good}; --sk-warn: ${p.warn}; --sk-bad: ${p.bad}; --ui-link: ${p.link}; --ui-red: ${p.bad}; --ui-green: ${p.good}; --ui-yellow: ${p.warn}; --ui-orange: ${p.warn}; --ui-blue: ${p.toggle}; --ui-success: ${p.good} !important;`
}

/** Approvals and questions, where their color needs a stronger ink than the page does. */
const ASKED = `:is([data-slot='clarify-inline'], [data-slot='tool-approval-stack'])`
const askedValues = (r) => ['light', 'dark'].map((mode) => {
  const p = palette(r, mode), flip = p.onAsked !== p.ink, on = mode === 'dark' ? `.dark ${ASKED}` : `:root:not(.dark) ${ASKED}`
  if (!flip && p.a2 === p.q2 && p.a3 === p.q3 && p.a4 === p.q4) return ''
  const at = (s) => `color-mix(in srgb, var(--sk-ink) ${n(s * 100)}%, transparent)`
  return `${on} { ${flip ? `--sk-ink: ${p.onAsked}; --sk-blue: ${p.onAsked}; --sk-on-blue: ${p.asked}; --sk-ground: ${p.asked}; --sk-card: ${p.asked}; ${['inset', 'lift', 'field', 'knob'].map((k) => `--sk-${k}: ${p.askedWell};`).join(' ')} --ui-text-primary: ${p.onAsked}; color: ${p.onAsked}; ` : ''}--sk-i45: ${at(p.a4)}; --sk-i56: ${at(p.a3)}; --sk-i68: ${at(p.a2)}; --ui-text-secondary: var(--sk-i68); --ui-text-tertiary: var(--sk-i56); --ui-text-quaternary: var(--sk-i45); }`
}).join('\n')

const values = (r, exact) => {
  const { type: t, shape: s } = r, k = t.size / 14, w = (v) => exact ? v : Math.round(v / 100) * 100
  const pill = { pill: '999px', round: `${n(Math.min(10, Math.max(4, s.radius * 0.6)))}px`, square: '0px' }[s.buttons], springy = r.motion === 'springy'
  const px = (list, name, f) => list.map((v) => `--sk-${name}${v}: ${n(f(v), 2)}px;`).join(' ')
  return `
:root {${modeValues(r, 'light')}
}
:root.dark {${modeValues(r, 'dark')}
}
:root {
  --sk-sans: ${stack(t.sans)}; --sk-mono: ${stack(t.mono, 'mono')}; --sk-title: ${stack(t.title ?? t.sans)};
  ${px(SIZES, 'f', (v) => v <= 12 ? v * Math.max(1, k) : v * k)} --sk-read: ${n(t.reading)}px; ${px(LINES, 'l', (v) => Math.round(v * k))}
  --sk-w4: ${w(t.weight)}; --sk-w5: ${w((w(t.weight) + t.strong) / 2 >= 500 ? Math.min(600, Math.max(500, (t.weight + t.strong) / 2 - 12.5)) : 500)}; --sk-w6: ${w(t.strong)}; --sk-track: ${n(t.tracking)}em;
  --sk-ts: ${n(t.titleSize)}px; --sk-tw: ${w(t.titleWeight)}; --sk-ttrack: ${t.title ? '-.01em' : '-.02em'}; --sk-hw: ${t.title ? w(Math.max(400, t.titleWeight)) : w(t.strong)};
  ${px(CORNERS, 'r', (v) => v * s.radius / 14)} --sk-k: ${pill}; --sk-b: ${n(s.bubble)}px; --sk-tail: ${n(s.bubble / 3)}px;
  --sk-line: ${n(s.edge ? s.line : 0)}px; --sk-ring: ${s.depth === 'paper' ? '0 0 0 1px var(--sk-focus), 0 0 0 4px color-mix(in srgb, var(--sk-focus) 20%, transparent)' : '0 0 0 2px var(--sk-focus)'}; --sk-s: ${n(r.space)};
  --sk-m: ${r.motion === 'still' ? 0 : 1}; --sk-ease: cubic-bezier(.22, 1, .36, 1); --sk-spring: ${springy ? 'cubic-bezier(.3, 1.5, .5, 1)' : 'var(--sk-ease)'}; --sk-press: ${springy ? 0.96 : 0.98}; --sk-sheen: ${s.depth === 'soft' ? 'linear-gradient(rgb(255 255 255 / .06), transparent)' : 'linear-gradient(transparent, transparent)'};
  /* One ink at a handful of strengths makes every gray */
  --sk-i4: color-mix(in srgb, var(--sk-ink) 4%, transparent); --sk-i6: color-mix(in srgb, var(--sk-ink) 6%, transparent); --sk-i8: color-mix(in srgb, var(--sk-ink) 8%, transparent);
  --sk-i12: color-mix(in srgb, var(--sk-ink) 12%, transparent); --sk-i45: color-mix(in srgb, var(--sk-ink) var(--sk-q4), transparent); --sk-i56: color-mix(in srgb, var(--sk-ink) var(--sk-q3), transparent); --sk-i68: color-mix(in srgb, var(--sk-ink) var(--sk-q2), transparent);
  --ui-text-primary: var(--sk-ink); --ui-text-secondary: var(--sk-i68); --ui-text-tertiary: var(--sk-i56); --ui-text-quaternary: var(--sk-i45);
  --ui-bg-primary: var(--sk-i12); --ui-bg-secondary: var(--sk-i8); --ui-bg-tertiary: var(--sk-i6); --ui-bg-quaternary: var(--sk-i6); --ui-bg-quinary: var(--sk-i4);
  --ui-row-hover-background: var(--sk-i6); --ui-row-active-background: var(--sk-i8); --ui-control-hover-background: var(--sk-i6); --ui-control-active-background: var(--sk-i8); --chrome-action-hover: var(--sk-i6);
  --ui-stroke-primary: var(--sk-i12); --ui-stroke-secondary: var(--sk-i8); --ui-stroke-tertiary: var(--sk-i6); --ui-stroke-quaternary: var(--sk-i6); --sidebar-edge-border: transparent;
  /* Hermes reuses your bubble's color for tables and whole windows; those are cards here, and only the bubble is yours */
  --ui-chat-bubble-background: var(--sk-card) !important; --dt-user-bubble: color-mix(in srgb, var(--sk-mine) var(--user-bubble-keep, 100%), transparent) !important;
  --ui-bg-chrome: var(--sk-ground); --ui-bg-sidebar: var(--sk-panel); --ui-bg-editor: var(--sk-asked); --ui-bg-elevated: var(--sk-lift); --ui-bg-input: var(--sk-i6);
  --ui-widget-surface-background: var(--sk-asked); --ui-inline-code-background: var(--sk-i4); --ui-inline-code-foreground: var(--sk-i68);
  --ui-sidebar-surface-background: var(--sk-panel); --ui-chat-surface-background: var(--sk-ground); --ui-terminal-surface-background: var(--sk-card) !important;
  --conversation-text-base-size: ${n(0.8523 * t.reading / 14)}rem; --conversation-base-line-height: ${n(1.25 * t.reading / 14)}rem; --conversation-turn-gap: ${n(0.75 * r.space)}rem; --composer-width: 45rem; --radius-scalar: 1;
}
/* Solid surfaces: nothing of the desktop behind the window shows through */
:root[data-hermes-glass] { --ui-sidebar-surface-background: var(--sk-panel); --ui-chat-surface-background: var(--sk-ground); --ui-editor-surface-background: var(--sk-asked); }
:root[data-hermes-glass] body { background: var(--sk-ground) !important; }
body { font-weight: var(--sk-w4); letter-spacing: var(--sk-track); -webkit-font-smoothing: antialiased; }
img[src*='filler-bg0'] { display: none; }
::selection { background: color-mix(in srgb, var(--sk-bot) 28%, transparent); }
/* Hermes thins its quiet words once more; below a point they can't be read */
:where(p, span, div, dt, dd, li, label, time):is([class^='text-muted-foreground/'], [class*=' text-muted-foreground/'], [class^='text-(--ui-text-quaternary)'], [class*=' text-(--ui-text-quaternary)']):not(:has(> svg)) { color: var(--sk-i56); }
.dither { display: none !important; }
[class~='uppercase'] { text-transform: ${t.caps ? 'uppercase' : 'none'} !important; letter-spacing: ${t.caps ? '.08em' : 'var(--sk-track)'} !important; font-family: var(--sk-sans) !important; }
:is(p, h3, h4, div, span, button, label)[class~='uppercase']:not([data-slot='badge'], [data-slot='profile-rail'] *, [data-slot='pane-tab'] *) { font-size: ${t.caps ? 'var(--sk-f11)' : 'var(--sk-f12)'} !important; font-weight: var(--sk-w5); line-height: var(--sk-l16); color: var(--sk-i56) !important; }
`
}

// ---------------------------------------------------------------- choices that change a shape

const LABELS = `:is([data-slot='sidebar'] [data-sidebar='group'] button[aria-expanded] span, [data-slot='dropdown-menu-label'], [data-slot='select-label'], [data-slot='context-menu-label'], [data-slot='command-group'] > div:first-child)`
const BUTTONS = `:is(button[data-variant='secondary'], button[data-variant='outline'])`
const PAPER = {
  plain: '', wash: 'radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, var(--sk-bot) 9%, transparent), transparent 70%)',
  dots: 'radial-gradient(circle at 1px 1px, var(--sk-i12) 1px, transparent 1.4px) 0 0 / 18px 18px', grid: 'linear-gradient(var(--sk-i6) 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, var(--sk-i6) 1px, transparent 1px) 0 0 / 24px 24px',
  lines: 'linear-gradient(transparent 23px, var(--sk-i6) 23px) 0 0 / 100% 24px',
  grain: `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .22 0"/></filter><rect width="180" height="180" filter="url(#n)"/></svg>')}")`
}
const shapes = (r) => {
  const { shape: s, chat: c } = r, out = [], add = (css) => out.push(css)
  // Hermes' own round buttons and chips follow the buttons
  const CHIP = `button[class*='rounded-full']:not([role='switch'], [role='radio'], [data-slot='avatar'], [aria-label^='hsl('])`
  if (s.buttons !== 'pill') add(`${CHIP} { border-radius: var(--sk-k) !important; }`)
  if (s.primary === 'accent') add(`button[data-variant='default'] { background: var(--sk-blue); color: var(--sk-on-blue); } button[data-variant='default']:hover { background: color-mix(in srgb, var(--sk-blue) 88%, var(--sk-ink)); } :is(button, a)[class~='text-primary'] { color: var(--ui-link); }`)
  if (s.controls === 'outlined') add(`${BUTTONS}, $FIELD, $AREA $ROW $FIELD { background: transparent !important; box-shadow: inset 0 0 0 max(1px, var(--sk-line)) var(--sk-edge) !important; } ${BUTTONS}:hover, $FIELD:hover { background: var(--sk-i6) !important; }
$SIDE [data-zone-tabstrip] > [role='tablist'], div[class*='inline-grid']:has(> button[aria-pressed]) { background: transparent; box-shadow: inset 0 0 0 max(1px, var(--sk-line)) var(--sk-edge); }
$SIDE [data-slot='pane-tab'][data-active='true'], div[class*='inline-grid'] > button[aria-pressed='true'] { background: var(--sk-ink) !important; color: var(--sk-ground) !important; } $SIDE [data-slot='pane-tab'][data-active='true'] :is(div, span) { color: inherit; }
div:has(~ [data-slot='bots-roster']) div:has(> input), [data-slot='sidebar'] div:has(> input[aria-label='Search sessions']) { background: transparent !important; box-shadow: inset 0 0 0 max(1px, var(--sk-line)) var(--sk-edge) !important; }
${CHIP}[class*='border-(--ui-stroke'][class*='px-3']:not(:has(kbd)):not([class*='bg-(--ui-bg-tertiary)']) { background: transparent; box-shadow: inset 0 0 0 max(1px, var(--sk-line)) var(--sk-edge); }
$SEG { background: transparent; } div:has(> button[class*='text-[0.625rem]'][aria-pressed]) { background: transparent; box-shadow: inset 0 0 0 max(1px, var(--sk-line)) var(--sk-edge); }`)
  const ACTIVE = `:is([data-roster-key][data-active='true'], [data-roster-key][aria-current], [data-roster-key][class*='row-active'], [data-tour='overlay-nav'] button[aria-current='page'], $PAGE aside button[class~='row-hover'][aria-current])`
  if (s.active === 'bar') add(`${ACTIVE} { border-radius: 0 !important; background: transparent !important; box-shadow: inset 3px 0 0 var(--sk-bot) !important; }`)
  if (s.active === 'invert') add(`${ACTIVE} { background: var(--sk-ink) !important; color: var(--sk-ground) !important; --ui-text-primary: var(--sk-ground); } ${ACTIVE} :is(span, div, svg):not(:has(svg), svg[data-bot-face]) { color: inherit !important; }`)
  if (s.title !== 'pill') add(`$TITLE, .dark $TITLE { border-radius: 0; background: transparent !important; box-shadow: none !important; } $TITLE[data-active='true'], .dark $TITLE[data-active='true'] { background: transparent !important; box-shadow: none !important; }`)
  if (s.title === 'bar') add(`$MAIN > [data-panel-header] { height: 46px !important; background: var(--sk-ground) !important; box-shadow: 0 var(--sk-line) var(--sk-edge); } $MAIN [data-zone-tabstrip] { height: 46px; padding-top: 0; }
$MAIN [data-zone-tabstrip] > [role='tablist'] { height: 46px; margin-top: 0; padding: 0; gap: 0; } $TITLE { height: 46px; } $TITLE[data-active='true'] { box-shadow: inset 0 -2px var(--sk-bot) !important; } $MAIN [data-zone-tabstrip] [role='tablist'] button[aria-label='New session tab'] { margin-top: 9px; }`)
  if (!s.sheets) add(`$TOOL > [data-zone-body] > div:not([style*='hidden']) { margin: 0; border-radius: 0; box-shadow: inset var(--sk-line) 0 var(--sk-edge), inset 0 var(--sk-line) var(--sk-edge); } [data-pane-host] { border-radius: 0; }`)
  if (s.depth === 'raised') add(`:is([data-slot='button'], button[data-variant]):is([data-variant='default'], [data-variant='secondary'], [data-variant='outline'], [data-variant='destructive']) { box-shadow: var(--sk-rest) !important; } button[data-variant]:active { translate: 0 1px; } ${BUTTONS} { background: var(--sk-lift); }`)
  if (s.depth === 'paper') add(`${BUTTONS}, $FIELD, $AREA $ROW $FIELD { background: var(--sk-lift) !important; box-shadow: 0 0 0 max(.5px, var(--sk-line)) var(--sk-edge), var(--sk-rest) !important; } ${BUTTONS}:hover { background: linear-gradient(var(--sk-i4), var(--sk-i4)), var(--sk-lift) !important; } $FIELD:focus-visible, $FIELD:focus-within { box-shadow: 0 0 0 1.5px var(--sk-focus) !important; }`)
  if (s.depth === 'hard') add(`:is([data-slot='button'], button[data-variant]):is([data-variant='default'], [data-variant='secondary'], [data-variant='outline'], [data-variant='destructive']):not([data-size^='icon']) { box-shadow: 0 0 0 var(--sk-line) var(--sk-edge) !important; }`)

  const PAD = 'calc(7px * var(--sk-s)) 14px'
  if (c.mine === 'tint') add(`$MINE { background: color-mix(in srgb, var(--sk-mine) 16%, var(--sk-ground)); color: var(--sk-ink); }`)
  if (c.mine === 'outline') add(`$MINE { background: transparent; color: var(--sk-ink); box-shadow: inset 0 0 0 max(1px, var(--sk-line)) var(--sk-bot); }`)
  if (c.mine === 'plain') add(`$MINE { padding-inline: 0; background: transparent; color: var(--ui-link); font-weight: var(--sk-w5); }`)
  if (c.mine === 'rule') add(`[data-slot='aui_user-message-root'] { align-items: flex-start; } $MINE { max-width: min(100%, 40rem); margin-left: 0; margin-right: auto; padding: 2px 0 2px 16px; border-radius: 0; background: transparent; color: var(--sk-ink); font-weight: var(--sk-w6); box-shadow: inset 3px 0 0 var(--sk-bot); }
$MINE + div[class*='absolute'] { right: auto; left: calc(anchor(right, 0px) + 6px); }`)
  const reply = `:is($THEIRS, $THEIRS:has(> :nth-child(2), > div > :nth-child(2)))`
  if (c.theirs !== 'bubble') add(`$THEIRS { --sk-inset: var(--sk-said); }`)
  if (c.theirs === 'plain') add(`${reply} { max-width: ${s.depth === 'paper' ? "100%" : "min(100%, 40rem)"}; padding: calc(4px * var(--sk-s)) 0; border-radius: 0; background: transparent; } [data-room-message] > div:last-child > [data-selectable-text], [data-room-typing] > div:last-child { background: transparent; padding-inline: 0; }`)
  if (c.theirs === 'card') add(`$THEIRS { border-radius: var(--sk-r14); background: var(--sk-card); box-shadow: 0 0 0 var(--sk-line) var(--sk-edge), var(--sk-rest); }`)
  if (r.type.caps) add(`${LABELS} { text-transform: uppercase !important; letter-spacing: .08em !important; font-size: var(--sk-f11) !important; }`)
  if (r.type.title) add(`:is([data-slot='dialog-title'], .aui-error-card-title, [data-catalog-card] .catalog-card-title) { font-family: var(--sk-title); }`)
  if (PAPER[r.paper]) add(`[data-chat-surface] { background: ${PAPER[r.paper]}, var(--sk-ground) !important; }
/* A flat fade over a pattern would show as a patch, so there the words themselves fade out */
$MAIN:has([data-chat-surface]) > [data-panel-header] { background: none !important; } [class*='group/composer-dock']::before { content: none !important; }
[data-chat-surface]:not([data-chat-landing='true']) [data-slot='aui_thread-viewport'] { --sk-hid: var(--composer-surface-measured-height, 48px); mask-image: linear-gradient(transparent var(--sk-top, 38px), #000 var(--sk-top-end, 72px), #000 calc(100% - var(--sk-hid) - 10px), transparent calc(100% - var(--sk-hid) + 8px)); }`)
  if (r.faces === 'none') add(`svg[data-bot-face] { display: none !important; } [data-roster-key] > div:first-child:has(> svg[data-bot-face]) { display: none; } [data-roster-key] { padding-left: 14px !important; } [data-slot='agent-orb'], [data-slot='chat-agent-chip-avatar'] { display: none !important; }`)
  if (!drawn(r)) add(`$WORK::before { content: ''; flex: none; width: 6px; height: 14px; background: var(--sk-bot); animation: sk-wait 1.1s step-end infinite; } @keyframes sk-wait { 50% { opacity: .2; } }`)
  return out.join('\n')
}

/** The redesign's own rules are more specific than the classic ones, so there the controls and the chosen shapes are said again, louder. */
const REDESIGN = `:root[data-shell='portal'][data-custom-skin]`
/** The same choices, on parts only the redesign has. */
const reshapes = (r) => {
  const { shape: s } = r, out = []
  const NAV = `[data-slot='global-nav'] button:is([aria-current], [data-active='true'])`
  if (s.active === 'bar') out.push(`--portal-sidebar-row-selected: transparent; --portal-sidebar-row-selected-shadow: inset 3px 0 0 var(--sk-bot); --portal-rail-fill-selected: transparent; ${NAV}:not(#_) { border-radius: 0; background: transparent; box-shadow: inset 3px 0 0 var(--sk-bot); }`)
  if (s.active === 'invert') out.push(`--portal-sidebar-row-selected: var(--sk-ink); .portal-session-row[aria-current='page']:not(#_) { color: var(--sk-ground); } .portal-session-row[aria-current='page']:not(#_) * { color: inherit; } ${NAV}:not(#_) { background: var(--sk-ink); color: var(--sk-ground); } ${NAV}:not(#_) * { color: inherit; }`)
  if (PAPER[r.paper]) out.push(`[data-slot='aui_sticky-prompt-edge']:not(#_) { background: ${PAPER[r.paper]}, var(--sk-ground); }`)
  return out.join('\n')
}

/** Hermes' redesign draws every icon as filled pixels. The same names, drawn as one thin line that keeps its weight at any size. */
const iconsCSS = () => `
svg[data-pixel-icon] > path:first-child { fill: none; stroke: currentColor; stroke-width: var(--sk-stroke, 1.3px); stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
svg[data-pixel-icon] > path:first-child ~ path { display: none; }
${Object.entries(ICONS).map(([name, d]) => `svg[data-pixel-icon='${name}'] > path:first-child { d: path("${d.replace('!', '')}");${d[0] === '!' ? ' fill: currentColor;' : ''} }`).join('\n')}
`

const STILL = `
@media (prefers-reduced-motion: reduce) {
  svg[data-bot-face], svg[data-bot-face] *, :has(> svg[data-bot-face]), [data-slot^='aui_']::before, [data-slot^='aui_']::after, [data-roster-key] span, [data-overlay-surface] section > div > * { animation: none !important; }
  $WORK::after { color: var(--sk-i56) !important; background: none !important; }
  button:active, [data-roster-key]:active { scale: none !important; translate: none !important; }
}
`
const MOTIONLESS = `*, *::before, *::after { transition-duration: 0s !important; } [data-overlay-surface] section > div > *, $WORK::before, $WORK::after, [data-roster-key] span, .glyph-spinner { animation: none !important; } $WORK::after { color: var(--sk-i56) !important; background: none !important; } button:active, [data-roster-key]:active { scale: none !important; }`

/** What you are asked to allow is set in the computer's own fonts and at full strength: a skin's font may have no letters in it. */
const PLAIN = `
[data-slot='tool-approval-card'] :is([data-slot='tool-approval-target'], [data-slot='tool-approval-effect'], [data-slot='tool-approval-risk'], [data-slot='tool-approval-why'], [data-slot='tool-approval-diff']):not(#_) { font-family: ${stack('system')} !important; }
:is([data-slot='tool-approval-card'], [data-slot='dialog-content']) :is(pre, code, [class~='font-mono']):not(#_) { font-family: ${stack('system-mono')} !important; }
[data-slot='tool-approval-card'] :is(pre, [class~='text-primary']):not(#_) { color: var(--sk-ink) !important; }
`

/**
 * Extra CSS never reaches the studio, the bar that takes you back, or the card where you allow or refuse a command. While
 * such a card is on screen it is off altogether: a rule for something around the card could hide it, or lay a picture over
 * the command. It starts at <body>, and the bar sits beside that, so no rule can reach it.
 */
const fence = (css) => `@scope (:root:not([data-skinner-open], :has([data-slot='tool-approval-card'], [data-slot='tool-approval-actions'])) > body) to (.skinner, [data-slot^='tool-approval'], [data-approval-stack]) {\n${css}\n}`

/** What Hermes' own palette slots get, so anything the stylesheets miss is still in the family. */
const slots = (r, mode) => {
  const p = palette(r, mode), fillOf = p.theirs, line = `color-mix(in srgb, ${p.ink} 8%, ${p.ground})`
  return {
    background: p.ground, foreground: p.ink, card: p.lift, cardForeground: p.ink, popover: p.lift, popoverForeground: p.ink, muted: fillOf, mutedForeground: p.soft,
    primary: r.shape.primary === 'accent' ? p.toggle : p.ink, primaryForeground: r.shape.primary === 'accent' ? p.onToggle : p.ground, secondary: fillOf, secondaryForeground: p.ink, accent: fillOf, accentForeground: p.ink,
    border: line, input: line, ring: p.focus, midground: p.ink, midgroundForeground: p.ground, composerRing: 'transparent',
    destructive: p.bad, destructiveForeground: mode === 'dark' ? p.ground : '#ffffff', sidebarBackground: p.panel, sidebarBorder: 'transparent', userBubble: p.mine, userBubbleBorder: 'transparent'
  }
}

export const themeName = (recipe) => `skinner-${slug(recipe.name)}`

/**
 * recipe -> DesktopTheme. `extra` is CSS that has already been through cleanCSS.
 * `fontUrl` is for tests only: it loads a variable font so a skin can be compared with one made by hand.
 */
export const compile = (recipe, { name = themeName(recipe), extra = '', fontUrl: exactFont } = {}) => {
  const chosen = shapes(recipe), faces = drawn(recipe) ? facesCSS(recipe) : ''
  const css = [values(recipe, Boolean(exactFont)), classicCSS, controlsCSS, pagesCSS, { toys: toysCSS, marks: marksCSS }[recipe.faces] ?? '', askedValues(recipe), chosen, faces, recipe.icons === 'line' ? iconsCSS() : '', redesignCSS, `${REDESIGN} {${controlsCSS}\n${chosen}\n${reshapes(recipe)}\n${recipe.shape.depth === 'paper' ? paperCSS : ''}}`, STILL, recipe.motion === 'still' ? MOTIONLESS : '', PLAIN]
  return {
    name, label: recipe.name, description: recipe.feels || 'Made with Skinner', colors: slots(recipe, 'light'), darkColors: slots(recipe, 'dark'),
    typography: { fontSans: stack(recipe.type.sans), fontMono: stack(recipe.type.mono, 'mono'), fontUrl: exactFont ?? fontUrl(recipe) },
    customCSS: fill(css.join('\n')) + (extra ? '\n' + fence(extra) : '')
  }
}
