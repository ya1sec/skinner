// Changing a skin by hand. Every control reads and writes one field of the recipe; dragging shows, letting go saves.
import { createElement as h, useState } from 'react'
import { CHOICES, RANGES, palette } from './recipe.js'

const FONTS = ['system', 'system-serif', 'system-mono', 'system-rounded', 'Albert Sans', 'Archivo', 'Archivo Narrow', 'Atkinson Hyperlegible', 'Barlow Condensed', 'Bodoni Moda', 'Chivo Mono', 'Cormorant Garamond', 'Courier Prime', 'DM Mono', 'DM Sans', 'EB Garamond', 'Fira Code', 'Fragment Mono', 'Fraunces', 'Geist', 'Geist Mono', 'Gloock', 'Hanken Grotesk', 'IBM Plex Mono', 'IBM Plex Sans', 'IBM Plex Serif', 'Inconsolata', 'Instrument Sans', 'Instrument Serif', 'Inter', 'JetBrains Mono', 'Jost', 'Karla', 'Libre Baskerville', 'Libre Caslon Text', 'Libre Franklin', 'Literata', 'Manrope', 'Newsreader', 'Old Standard TT', 'Oswald', 'Outfit', 'Overpass', 'Playfair Display', 'Public Sans', 'Red Hat Mono', 'Rubik', 'Saira Condensed', 'Schibsted Grotesk', 'Share Tech Mono', 'Source Code Pro', 'Source Serif 4', 'Space Grotesk', 'Space Mono', 'Spectral', 'Syne', 'Unbounded', 'VT323', 'Work Sans', 'Young Serif']
const WORDS = { ink: 'Ink', accent: 'Accent', filled: 'Filled', outlined: 'Outlined', round: 'Rounded', hermes: 'Hermes\u2019 own', toys: 'Pixel toys', none: 'None', fixed: 'One color', bot: 'Each bot\u2019s own', fill: 'Shaded', bar: 'Bar', invert: 'Inverted', rule: 'Side rule', marks: 'Small signs', paper: 'Paper sheet', line: 'Thin lines' }
const word = (v) => WORDS[v] ?? v[0].toUpperCase() + v.slice(1)
const read = (o, path) => path.split('.').reduce((x, k) => x?.[k], o)
const nest = (path, v) => path.split('.').reduceRight((x, k) => ({ [k]: x }), v)

const Row = ({ label, children }) => h('label', { className: 'sk-row' }, h('span', null, label), children)
const Choice = ({ label, path, r, put }) => h(Row, { label }, h('select', { value: read(r, path), onChange: (e) => put(nest(path, e.target.value), label) }, CHOICES[path].map((v) => h('option', { key: v, value: v }, word(v)))))
const Slide = ({ label, path, r, put, hold, step = 1, show = (v) => v }) => {
  const [min, max] = RANGES[path], v = read(r, path)
  return h(Row, { label }, h('input', { type: 'range', min, max, step, value: v, style: { '--at': `${(v - min) / (max - min) * 100}%` }, onChange: (e) => hold(nest(path, Number(e.target.value))), onPointerUp: (e) => put(nest(path, Number(e.target.value)), label), onKeyUp: (e) => put(nest(path, Number(e.target.value)), label) }), h('output', null, show(v)))
}
const Font = ({ label, path, r, put, empty }) => {
  const [text, setText] = useState(null), v = read(r, path) ?? ''
  const done = () => { if (text !== null && text.trim() !== v) put(nest(path, text.trim() || null), label); setText(null) }
  return h(Row, { label }, h('input', { type: 'text', list: 'sk-fonts', spellCheck: false, placeholder: empty, value: text ?? v, onFocus: (e) => { setText(''); e.target.placeholder = v || empty }, onChange: (e) => { setText(e.target.value); if (FONTS.includes(e.target.value)) put(nest(path, e.target.value), label) }, onBlur: done, onKeyDown: (e) => { if (e.key === 'Enter') e.target.blur() } }))
}
export const Color = ({ label, name, r, mode, put, hold, big }) => {
  const own = r.colors[mode][name], v = palette(r, mode)[name], path = `colors.${mode}.${name}`
  return h('label', { className: big ? 'sk-color sk-color-big' : 'sk-color', title: own ? label : `${label}, worked out from the others` },
    h('input', { type: 'color', value: v, 'aria-label': label, onInput: (e) => hold(nest(path, e.target.value)), onBlur: (e) => { if (e.target.value !== v || own) put(nest(path, e.target.value), label) }, onChange: () => {} }), h('i', { style: { background: v } }), h('span', null, label), !big && h('b', null, own ? v : 'auto'))
}
const Group = ({ title, open, children }) => h('details', { className: 'sk-group', open }, h('summary', null, title), children)

export const Controls = ({ r, mode, put, hold }) => {
  const on = { r, put, hold }, color = { r, mode, put, hold }
  return h('div', { className: 'sk-controls' },
    h('datalist', { id: 'sk-fonts' }, FONTS.map((f) => h('option', { key: f, value: f }))),
    h(Group, { title: `Color, ${mode}` },
      [['panel', 'Sidebar'], ['lift', 'Menus'], ['mine', 'Your message'], ['theirs', 'Replies'], ['asked', 'Approvals'], ['link', 'Links'], ['good', 'Good'], ['warn', 'Waiting'], ['bad', 'Wrong']].map(([name, label]) => h(Color, { key: name, name, label, ...color })),
      h(Choice, { label: 'Accent', path: 'colors.accent', ...on })),
    h(Group, { title: 'Type' }, h(Font, { label: 'Text', path: 'type.sans', ...on }), h(Font, { label: 'Titles', path: 'type.title', empty: 'same as text', ...on }), h(Font, { label: 'Code', path: 'type.mono', ...on }),
      h(Slide, { label: 'Size', path: 'type.size', step: 0.5, ...on }), h(Slide, { label: 'Chat size', path: 'type.reading', step: 0.5, ...on }), h(Slide, { label: 'Weight', path: 'type.weight', step: 25, ...on }), h(Slide, { label: 'Title size', path: 'type.titleSize', ...on }), h(Slide, { label: 'Title weight', path: 'type.titleWeight', step: 100, ...on }),
      h(Row, { label: 'Capital labels' }, h('input', { type: 'checkbox', checked: r.type.caps, onChange: (e) => put({ type: { caps: e.target.checked } }, 'Capital labels') }))),
    h(Group, { title: 'Shape' }, h(Slide, { label: 'Corners', path: 'shape.radius', ...on }), h(Slide, { label: 'Bubbles', path: 'shape.bubble', ...on }), h(Slide, { label: 'Lines', path: 'shape.edge', step: 0.01, show: (v) => `${Math.round(v * 100)}%`, ...on }), h(Slide, { label: 'Line width', path: 'shape.line', step: 0.5, ...on }), h(Slide, { label: 'Room', path: 'space', step: 0.05, show: (v) => `${Math.round(v * 100)}%`, ...on }),
      h(Choice, { label: 'Buttons', path: 'shape.buttons', ...on }), h(Choice, { label: 'Controls', path: 'shape.controls', ...on }), h(Choice, { label: 'Main button', path: 'shape.primary', ...on }), h(Choice, { label: 'Selected row', path: 'shape.active', ...on }), h(Choice, { label: 'Name on top', path: 'shape.title', ...on }), h(Choice, { label: 'Depth', path: 'shape.depth', ...on }),
      h(Row, { label: 'Floating panels' }, h('input', { type: 'checkbox', checked: r.shape.sheets, onChange: (e) => put({ shape: { sheets: e.target.checked } }, 'Floating panels') }))),
    h(Group, { title: 'Chat and bots' }, h(Choice, { label: 'Your messages', path: 'chat.mine', ...on }), h(Choice, { label: 'Replies', path: 'chat.theirs', ...on }), h(Choice, { label: 'Background', path: 'paper', ...on }), h(Choice, { label: 'Bot faces', path: 'faces', ...on }), h(Choice, { label: 'Icons', path: 'icons', ...on }), h(Choice, { label: 'Motion', path: 'motion', ...on })))
}
