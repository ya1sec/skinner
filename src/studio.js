// The page: start from something you like, look at what came of it, say what is off, wear it.
import { createElement as h, Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useTheme } from '@hermes/plugin-sdk'
import { palette, hardToRead, stack } from './recipe.js'
import { readPicture, measure, firstDraft } from './look.js'
import { skinFile } from './skin.js'
import { Preview, shellNow } from './preview.js'
import { statesOf } from './frame.js'
import { Controls, Color } from './controls.js'
import { themeOf } from './shelf.js'
import { pickFor } from './agent.js'
import { ModelPicker, useFront } from './model.js'

const Icon = ({ d, s = 16 }) => h('svg', { width: s, height: s, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d }))
const I = { back: 'M9.5 3.5 5 8l4.5 4.5', next: 'M6.5 3.5 11 8l-4.5 4.5', plus: 'M8 3v10M3 8h10', up: 'M8 13V3.5M4 7.5l4-4 4 4', stop: 'M5 5h6v6H5z', close: 'M4 4l8 8M12 4l-8 8', sun: 'M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1M10.6 8a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0Z', moon: 'M13.2 9.4A5.4 5.4 0 0 1 6.6 2.8a5.4 5.4 0 1 0 6.6 6.6Z', more: 'M3.5 8h.01M8 8h.01M12.5 8h.01', check: 'M3.5 8.5 6.5 11.5 12.5 5' }
const host_ = (url) => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return '' } }

/** A skin in miniature: enough to tell one from another on the shelf. */
const Mini = ({ recipe, mode }) => {
  const p = palette(recipe, mode), s = recipe.shape, line = `${Math.min(1.5, s.line)}px solid color-mix(in srgb, ${p.ink} ${Math.round(s.edge * 100)}%, transparent)`, b = s.bubble / 3
  return h('div', { className: 'sk-mini', style: { background: p.ground, color: p.ink, border: line } }, h('div', { style: { background: p.panel, borderRight: line } }, [p.ink, p.soft, p.soft].map((c, i) => h('i', { key: i, style: { background: c, width: ['60%', '80%', '45%'][i], opacity: i ? 0.5 : 1 } }))),
    h('div', null, h('b', { style: { fontFamily: stack(recipe.type.title ?? recipe.type.sans), fontWeight: recipe.type.titleWeight } }, 'Aa'), h('i', { style: { alignSelf: 'flex-end', width: '46%', background: ['bubble', 'tint'].includes(recipe.chat.mine) ? p.mine : 'transparent', border: `1px solid ${p.mine}`, borderRadius: b } }), h('i', { style: { width: '66%', background: p.theirs, borderRadius: b } }), h('i', { style: { marginTop: 'auto', width: '100%', background: p.card, border: line, borderRadius: b } })))
}

const useDrop = (take) => {
  const [over, setOver] = useState(false)
  return [over, { onDragOver: (e) => { e.preventDefault(); e.stopPropagation(); setOver(true) }, onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) }, onDrop: (e) => { e.preventDefault(); e.stopPropagation(); setOver(false); take([...e.dataTransfer.files], e.dataTransfer.getData('text/uri-list') || '') } }]
}
/** Where words, pictures and links come in: the same box on the first page and beside a skin. */
const Ask = ({ placeholder, action, onSend, onSkin, busy, onStop, points = [], onUnpoint, tall, model }) => {
  const [text, setText] = useState(''), [refs, setRefs] = useState([]), file = useRef(null), area = useRef(null)
  const addFiles = async (files) => { for (const f of files) { if (/\.(js|json)$/.test(f.name)) { onSkin?.(await f.text()); continue } if (f.type.startsWith('image/')) try { const p = await readPicture(f, f.name); setRefs((r) => [...r, { id: Math.random().toString(36).slice(2), kind: 'image', title: f.name.replace(/\.\w+$/, ''), thumb: p.thumb, picture: p }].slice(0, 8)) } catch { /* not a picture after all */ } } }
  const addLinks = (s) => { const urls = s.match(/https:\/\/[^\s<>"']+/g) ?? []; if (urls.length) setRefs((r) => [...r, ...urls.filter((u) => !r.some((x) => x.url === u)).map((url) => ({ id: url, kind: 'link', url, title: host_(url) }))].slice(0, 8)); return s.replace(/https:\/\/[^\s<>"']+/g, '').trim() }
  const [over, drop] = useDrop((files, uri) => { void addFiles(files); if (!files.length && uri) addLinks(uri) })
  const send = () => { if (busy) return; const words = addLinks(text), links = (text.match(/https:\/\/[^\s<>"']+/g) ?? []).filter((u) => !refs.some((x) => x.url === u)).map((url) => ({ id: url, kind: 'link', url, title: host_(url) })); if (!words && !refs.length && !links.length) return area.current?.focus(); onSend(words, [...refs, ...links]); setText(''); setRefs([]) }
  return h('div', { className: `sk-ask${over ? ' sk-over' : ''}${tall ? ' sk-tall' : ''}`, ...drop, onPaste: (e) => { const files = [...e.clipboardData.files]; if (files.length) { e.preventDefault(); void addFiles(files) } else { const t = e.clipboardData.getData('text'); if (/^\s*https:\/\/\S+\s*$/.test(t)) { e.preventDefault(); addLinks(t) } } } },
    (refs.length > 0 || points.length > 0) && h('div', { className: 'sk-chips' }, points.map((p) => h('button', { key: p, className: 'sk-chip', onClick: () => onUnpoint(p), title: 'Take this off' }, p, h(Icon, { d: I.close, s: 10 }))), refs.map((r) => h('button', { key: r.id, className: r.thumb ? 'sk-chip sk-chip-pic' : 'sk-chip', title: `Take ${r.title} off`, onClick: () => setRefs((x) => x.filter((y) => y !== r)) }, r.thumb ? h('img', { src: r.thumb, alt: r.title }) : r.title, h(Icon, { d: I.close, s: 10 })))),
    h('textarea', { ref: area, value: text, rows: tall ? 3 : 2, placeholder, 'aria-label': placeholder, onChange: (e) => setText(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } } }),
    h('div', { className: 'sk-ask-row' }, h('div', null, h('button', { className: 'sk-quiet', 'aria-label': 'Add pictures', title: 'Add pictures', onClick: () => file.current.click() }, h(Icon, { d: I.plus, s: 14 }), tall && 'Pictures'), h(ModelPicker, model)), h('input', { ref: file, type: 'file', multiple: true, accept: 'image/*,.js,.json', hidden: true, onChange: (e) => { void addFiles([...e.target.files]); e.target.value = '' } }),
      busy ? h('button', { className: 'sk-main', onClick: onStop }, 'Stop') : h('button', { className: 'sk-main', onClick: send }, action)))
}

const Start = ({ shelf, state, begin, onSkin, mode }) => {
  // A pick is one agent's: another agent in front may not have that model
  const profile = useFront(), [picked, setPicked] = useState({}), pick = picked[profile]
  const skins = Object.values(state.skins).filter((s) => s.versions.length || s.found.length).sort((a, b) => b.made - a.made)
  return h('div', { className: 'sk-start' }, h('div', { className: 'sk-start-in' },
    h('h1', null, 'What should Hermes look like?'), h('p', null, 'Name something you like, paste a link, or drop in pictures.'),
    h(Ask, { tall: true, placeholder: 'A 1970s calculator. My grandmother\u2019s recipe cards. The cover of a chemistry book.', action: 'Start', onSend: (words, refs) => begin(words, refs, pick), onSkin, model: { pick, profile, onPick: (m) => setPicked({ [profile]: m ?? undefined }) } }),
    skins.length > 0 && h('div', { className: 'sk-shelf' }, h('h2', null, 'Your skins'), h('div', { className: 'sk-cards' }, skins.map((s) => { const r = shelf.recipeOf(s.id); return h('button', { key: s.id, className: 'sk-card', onClick: () => shelf.open(s.id) }, r ? h(Mini, { recipe: r, mode }) : h('div', { className: 'sk-mini sk-mini-none' }, s.found.slice(0, 4).map((f) => h('img', { key: f.image, src: f.image, alt: '', referrerPolicy: 'no-referrer' }))), h('span', null, r?.name ?? s.words, state.worn === s.id && h('em', null, 'on'))) })))))
}

/** References found for you: keep the ones that feel right. */
const Board = ({ skin, change, onUse, busy }) => {
  const kept = skin.found.filter((f) => f.kept)
  return h('div', { className: 'sk-board' }, h('div', { className: 'sk-board-head' }, h('span', null, kept.length ? `${kept.length} kept` : 'Keep the ones that feel right'), h('button', { className: 'sk-main', disabled: !kept.length || busy, onClick: () => onUse(kept) }, 'Make a skin from these')),
    h('div', { className: 'sk-pins' }, skin.found.map((f, i) => h('figure', { key: f.url + i, className: f.kept ? 'sk-pin sk-kept' : 'sk-pin' },
      h('button', { 'aria-pressed': Boolean(f.kept), 'aria-label': `Keep ${f.title}`, onClick: () => change({ found: skin.found.map((x) => x === f ? { ...x, kept: !x.kept } : x) }) }, h('img', { src: f.image, alt: f.title, loading: 'lazy', referrerPolicy: 'no-referrer', onError: (e) => { e.target.closest('figure').dataset.lost = '' } }), h('i', null, h(Icon, { d: I.check, s: 14 }))),
      h('figcaption', null, h('a', { href: f.url, target: '_blank', rel: 'noreferrer' }, f.title), f.why)))))
}

const Bench = ({ ctx, shelf, agent, state, skin, status, mode, setMode, wear }) => {
  const recipe = shelf.recipeOf(skin.id), shell = shellNow(), front = useFront(), [view, setView] = useState(recipe ? 'chat' : 'board'), [points, setPoints] = useState([]), { previewTheme } = useTheme(), trying = shelf.trying() === skin.id, [menu, setMenu] = useState(false)
  const theme = useMemo(() => recipe && shelf.theme(skin.id), [recipe]), reads = useMemo(() => recipe ? hardToRead(recipe) : [], [recipe])
  useEffect(() => { if (recipe && view === 'board' && !skin.found.length) setView('chat') }, [recipe])
  useEffect(() => { if (skin.versions.length) setView((v) => v === 'board' ? 'chat' : v) }, [skin.versions.length])
  useEffect(() => { if (skin.found.length && !skin.versions.length) setView('board') }, [skin.found.length])
  useEffect(() => { if (trying) previewTheme(themeOf(skin.id), mode) }, [trying, theme, mode]); useEffect(() => shelf.undress, [])
  // The specimen is set in the skin's own fonts, so the page needs them too
  const fonts = theme?.typography.fontUrl
  useEffect(() => { if (!fonts || document.querySelector(`link[href="${fonts}"]`)) return; const l = document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: fonts })); return () => l.remove() }, [fonts])
  const put = (patch, label) => shelf.push(skin.id, patch, label), hold = (patch) => shelf.hold(skin.id, patch), on = state.worn === skin.id
  const send = async (words, refs) => {
    const added = [...skin.refs, ...refs.map(({ picture, ...r }) => r)].slice(-12); if (refs.length) shelf.change(skin.id, { refs: added })
    const pictures = refs.filter((r) => r.picture).map((r) => r.picture)
    if (!recipe) return agent.ask(skin.id, 'find', { words, refs: added, more: skin.found.length > 0 })
    if (refs.length) return agent.ask(skin.id, 'make', { words: words || 'Bring these in too.', refs: added, measured: pictures.length ? measure(pictures) : null, draft: recipe }, pictures)
    agent.ask(skin.id, 'change', { words, points, recipe, reads }); setPoints([])
  }
  const save = (name, text, type) => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); setMenu(false) }
  const again = h('button', { className: 'sk-link', onClick: () => agent.again(skin.id) }, 'Try again')
  const last = skin.versions[skin.at], p = recipe && palette(recipe, mode)
  return h('div', { className: 'sk-bench' },
    h('aside', { className: 'sk-side' },
      h('header', null, h('button', { className: 'sk-icon', 'aria-label': 'All skins', onClick: () => shelf.open(null) }, h(Icon, { d: I.back })),
        recipe ? h('input', { className: 'sk-name', 'aria-label': 'Name', value: recipe.name, maxLength: 40, onChange: (e) => hold({ name: e.target.value }), onBlur: (e) => put({ name: e.target.value.trim() || 'Untitled' }, 'Renamed') }) : h('strong', { className: 'sk-name' }, skin.words || 'New skin'),
        h('div', { className: 'sk-menu-at' }, h('button', { className: 'sk-icon', 'aria-label': 'More', 'aria-expanded': menu, onClick: () => setMenu(!menu) }, h(Icon, { d: I.more })), menu && h(Fragment, null, h('div', { className: 'sk-away', onClick: () => setMenu(false) }), h('div', { className: 'sk-menu' },
          recipe && h('button', { onClick: () => save('plugin.js', skinFile(recipe, { extra: shelf.css(recipe) }), 'text/javascript') }, 'Save as a plugin'), recipe && h('button', { onClick: () => save(`${recipe.name}.json`, JSON.stringify(recipe, null, 2), 'application/json') }, 'Save the recipe'), recipe && h('button', { onClick: () => { shelf.create({ versions: [{ recipe: { ...recipe, name: `${recipe.name} copy`.slice(0, 40) }, note: 'Copied', by: 'you', when: Date.now() }], at: 0, refs: skin.refs, words: skin.words }); setMenu(false) } }, 'Make a copy'),
          skin.session && h('button', { onClick: () => agent.read(skin.id) }, 'Open the chat'), h('button', { className: 'sk-bad', onClick: () => shelf.remove(skin.id) }, 'Delete'))))),
      h('div', { className: 'sk-scroll' },
        recipe?.feels && h('p', { className: 'sk-feels' }, recipe.feels),
        (skin.refs.length > 0 || (recipe && skin.found.length > 0)) && h('section', null, h('h2', null, 'From', skin.found.length > 0 && h('button', { className: 'sk-link', onClick: () => setView(view === 'board' ? 'chat' : 'board') }, view === 'board' && recipe ? 'Back to the skin' : 'All references')),
          h('div', { className: 'sk-refs' }, skin.refs.map((r) => h('a', { key: r.id, href: r.url || undefined, target: '_blank', rel: 'noreferrer', title: r.title }, r.thumb || r.image ? h('img', { src: r.thumb ?? r.image, alt: r.title, referrerPolicy: 'no-referrer' }) : h('span', null, r.title))))),
        recipe && h('section', null, h('div', { className: 'sk-three' }, [['ground', 'Page'], ['ink', 'Text'], ['accent', 'Accent']].map(([name, label]) => h(Color, { key: name + mode, big: true, name, label, r: recipe, mode, put, hold }))),
          h('div', { className: 'sk-type', style: { background: p.ground, color: p.ink } }, h('span', { style: { fontFamily: stack(recipe.type.title ?? recipe.type.sans), fontWeight: recipe.type.titleWeight, textTransform: recipe.type.caps ? 'uppercase' : undefined } }, recipe.type.title ?? recipe.type.sans), h('small', { style: { fontFamily: stack(recipe.type.sans), color: p.soft } }, `${recipe.type.title ? `${recipe.type.sans}, ` : ''}${recipe.type.mono}`))),
        recipe && h(Controls, { r: recipe, mode, put, hold }),
        reads.length > 0 && h('p', { className: 'sk-warn' }, `Hard to read: ${reads[0]}${reads.length > 1 ? `, and ${reads.length - 1} more` : ''}.`)),
      h('footer', null,
        !recipe && !skin.found.length ? null : status.trouble ? h('p', { className: 'sk-said sk-bad' }, status.trouble, again) : status.busy ? h('p', { className: 'sk-said sk-busy' }, status.doing, status.asks && h('button', { className: 'sk-link', onClick: () => agent.read(skin.id) }, 'Answer it')) : (status.said || last?.by === 'agent') && h('p', { className: 'sk-said' }, status.said || last.note),
        h(Ask, { placeholder: recipe ? (points.length ? 'What should change about it?' : 'Say what is off, or click it in the preview') : 'More like this, less like that', action: 'Send', busy: status.busy, onStop: () => agent.stop(skin.id), points, onUnpoint: (x) => setPoints(points.filter((y) => y !== x)), onSend: send, model: { pick: pickFor(skin.model, skin.session?.profile ?? front), profile: skin.session?.profile ?? front, onPick: (m) => shelf.change(skin.id, { model: m ?? undefined }) } }),
        skin.versions.length > 1 && h('div', { className: 'sk-steps' }, h('button', { className: 'sk-icon', 'aria-label': 'Earlier version', disabled: skin.at === 0, onClick: () => shelf.step(skin.id, -1) }, h(Icon, { d: I.back, s: 14 })), h('span', { title: last?.note }, `Version ${skin.at + 1} of ${skin.versions.length}`), h('button', { className: 'sk-icon', 'aria-label': 'Later version', disabled: skin.at === skin.versions.length - 1, onClick: () => shelf.step(skin.id, 1) }, h(Icon, { d: I.next, s: 14 }))))),
    h('main', { className: 'sk-stage' },
      recipe && h('div', { className: 'sk-bar' }, h('div', { className: 'sk-tabs', role: 'tablist' }, statesOf(shell).map((s) => h('button', { key: s.key, role: 'tab', 'aria-selected': view === s.key, onClick: () => setView(s.key) }, s.label))),
        h('button', { className: 'sk-icon', 'aria-label': mode === 'dark' ? 'Show it light' : 'Show it dark', onClick: () => setMode(mode === 'dark' ? 'light' : 'dark') }, h(Icon, { d: mode === 'dark' ? I.sun : I.moon })),
        !on && h('button', { className: 'sk-soft', 'aria-pressed': trying, onClick: () => trying ? shelf.undress() : shelf.tryOn(skin.id) }, trying ? 'Take it off' : 'Try it on'),
        h('button', { className: on ? 'sk-soft' : 'sk-main', onClick: () => on ? shelf.back() : wear(skin.id) }, on ? 'Turn off' : 'Enable')),
      view === 'board' || !recipe ? (skin.found.length ? h(Board, { skin, busy: status.busy, change: (x) => shelf.change(skin.id, x), onUse: (kept) => { const refs = [...skin.refs, ...kept.map((k) => ({ id: k.url, kind: 'link', title: k.title, url: k.url, image: k.image, why: k.why }))].slice(-12); shelf.change(skin.id, { refs }); agent.ask(skin.id, 'make', { words: skin.words, refs }) } }) : h('div', { className: 'sk-wait' }, status.busy ? h('p', { className: 'sk-busy' }, status.doing, status.asks && h('button', { className: 'sk-link', onClick: () => agent.read(skin.id) }, 'Answer it')) : h('p', null, status.trouble || status.said || 'Nothing here yet.', status.trouble && again)))
        : h(Preview, { theme, recipe, mode, state: view, shell, points, onPoint: (name) => setPoints((x) => x.includes(name) ? x : [...x.slice(-2), name]) })))
}

export const Studio = ({ ctx, shelf, agent, statuses, wear }) => {
  const state = useSyncExternalStore(shelf.subscribe, shelf.get), all = useSyncExternalStore(statuses.subscribe, statuses.get), { resolvedMode } = useTheme(), [shown, setShown] = useState(null), mode = shown ?? resolvedMode
  // A skin's extra rules rest while this page is open, so none can cover it
  useEffect(() => { const root = document.documentElement; root.dataset.skinnerOpen = ''; return () => { delete root.dataset.skinnerOpen } }, [])
  const skin = state.open && state.skins[state.open], [, again] = useState(0); useEffect(() => shelf.subscribe(() => again((n) => n + 1)), [])
  const onSkin = (text) => { try { const m = /const RECIPE = (\{.*\})\n/.exec(text), r = JSON.parse(m ? m[1] : text); shelf.add(r, 'Opened from a file') } catch { statuses.note('That file is not a skin.') } }
  const begin = async (words, refs, model) => {
    const pictures = refs.filter((r) => r.picture).map((r) => r.picture), id = shelf.create({ words: words || refs.map((r) => r.title).join(', ').slice(0, 60), refs: refs.map(({ picture, ...r }) => r), model })
    if (!refs.length) return agent.ask(id, 'find', { words, refs: [] })
    const measured = pictures.length ? measure(pictures) : [], draft = firstDraft(measured, (words || refs[0].title || 'New skin').slice(0, 40))
    if (draft) shelf.push(id, draft, 'A first draft from the colors alone', 'you')
    agent.ask(id, 'make', { words, refs, measured, draft }, pictures)
  }
  return h('div', { className: 'skinner', 'data-mode': resolvedMode }, skin ? h(Bench, { key: skin.id, ctx, shelf, agent, state, skin, status: all[skin.id] ?? {}, mode, setMode: setShown, wear }) : h(Start, { shelf, state, begin, onSkin, mode: resolvedMode }))
}
