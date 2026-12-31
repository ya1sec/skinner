// Your skins: what is saved, which version of each is current, which one is worn, and the way back.
import { host, requestTheme, THEMES_AREA } from '@hermes/plugin-sdk'
import { normalize, cleanCSS } from './recipe.js'
import { compile } from './engine.js'
import { fill } from './hooks.js'
import { followFront } from './front.js'

const KEEP = 40
const merge = (a, b) => { if (!b || typeof b !== 'object' || Array.isArray(b)) return b; const out = { ...(a && typeof a === 'object' && !Array.isArray(a) ? a : {}) }; for (const [k, v] of Object.entries(b)) out[k] = v === null ? undefined : merge(out[k], v); return out }
const OURS = 'skinner-'
export const themeOf = (id) => OURS + id
/** The skin a theme name belongs to, or null when the theme is not one of ours. */
export const skinIn = (name) => name?.startsWith(OURS) ? name.slice(OURS.length) : null

export const makeShelf = (ctx) => {
  let state = { skins: {}, open: null, worn: null, before: {}, dressed: [], ...ctx.storage.get('shelf', {}) }, held = null; if (typeof state.before !== 'object') state.before = {}   // held: a change being dragged, not yet a version
  const ears = new Set(), themes = new Map(), extra = new Map(); let hermes = {}, trying = null   // trying: a skin that is only shown, not put on
  const tell = () => ears.forEach((f) => f())
  const save = () => { try { ctx.storage.set('shelf', state) } catch { host.notify?.({ kind: 'error', message: 'Skinner ran out of room to save. Delete a skin you no longer want.' }) } }
  const set = (patch) => { state = { ...state, ...patch }; save(); tell() }
  const skin = (id) => state.skins[id]
  // The theme Hermes has saved. The page itself carries whatever is painted, also a skin that is only being tried on
  const now = () => hermes.themeName ?? document.documentElement.dataset.hermesTheme, isOurs = (name) => skinIn(name) !== null, front = () => host.state.profile.get() || 'default'
  const remember = (who = front()) => { if (now() && !isOurs(now())) set({ before: { ...state.before, [who]: now() } }) }
  const restore = (who = front()) => { for (const name of [state.before[who], state.before.default, document.documentElement.dataset.shell === 'portal' && 'portal', 'nous']) if (name && requestTheme(name)) return }
  const undress = () => { if (!trying) return; trying = null; hermes.clearThemePreview?.(); tell() }
  const recipeOf = (id) => { if (held?.id === id) return held.recipe; const s = skin(id); return s?.versions[s.at]?.recipe ?? null }
  /** Extra CSS is filtered once per text, and always here, whatever a file or an agent said about it. */
  const css = (recipe) => { if (!recipe.css) return ''; if (!extra.has(recipe.css)) { if (extra.size > 60) extra.clear(); extra.set(recipe.css, cleanCSS(fill(recipe.css))) } return extra.get(recipe.css).css }
  const theme = (id) => { const r = recipeOf(id); return r && compile(r, { name: themeOf(id), extra: css(r) }) }

  // Every saved skin is a real Hermes theme, so it is also in Settings > Appearance, and repaints when it changes
  const offer = (id) => {
    themes.get(id)?.(); themes.delete(id)
    const data = theme(id)
    if (data) themes.set(id, ctx.register({ id: `theme-${id}`, area: THEMES_AREA, data }))
  }
  const dress = followFront(ctx, () => Object.keys(state.skins).filter((id) => recipeOf(id)).map((id) => ({ on: `:root[data-hermes-theme='${themeOf(id)}']`, recipe: recipeOf(id) })))
  const repaint = (id) => { offer(id); dress() }
  Object.keys(state.skins).forEach(offer); dress()

  const change = (id, patch) => set({ skins: { ...state.skins, [id]: { ...skin(id), ...patch } } })
  const api = {
    get: () => state, subscribe: (f) => (ears.add(f), () => ears.delete(f)), skin, recipeOf, css, theme, change,
    open: (id) => set({ open: id }),
    /** The keeper hands over what Hermes says about its theme. */
    hears: (theme) => { hermes = theme },
    trying: () => trying, tryOn: (id) => { trying = id; tell() }, undress,
    create: (fields = {}) => {
      const id = Date.now().toString(36).slice(-6) + Math.random().toString(36).slice(2, 4)
      set({ skins: { ...state.skins, [id]: { id, made: Date.now(), versions: [], at: -1, refs: [], found: [], ...fields } }, open: id })
      return id
    },
    /** A skin that comes from outside, in one step: what cannot be read as one leaves nothing behind. */
    add: (recipe, note, by) => { const { name } = normalize(recipe).recipe, id = api.create({ words: name }); api.push(id, recipe, note, by); return id },
    /** A new version from a whole recipe or only the parts that change. Later versions are dropped, as with undo. */
    push: (id, patch, note = '', by = 'you') => {
      const s = skin(id), now = s.versions[s.at]?.recipe, { recipe, notes } = normalize(merge(now, patch))
      if (now && JSON.stringify(now) === JSON.stringify(recipe)) { held = null; tell(); return { recipe, notes, same: true } }
      const versions = [...s.versions.slice(0, s.at + 1), { recipe, note: String(note).slice(0, 400), by, when: Date.now() }].slice(-KEEP)
      held = null
      change(id, { versions, at: versions.length - 1 }); repaint(id)
      return { recipe, notes }
    },
    /** While a slider moves: shown everywhere, saved only when it is let go. */
    hold: (id, patch) => { held = { id, recipe: normalize(merge(skin(id).versions[skin(id).at].recipe, patch)).recipe }; tell(); if (state.worn === id || document.documentElement.dataset.hermesTheme === themeOf(id)) repaint(id) },
    step: (id, by) => { const s = skin(id), at = Math.min(s.versions.length - 1, Math.max(0, s.at + by)); if (at !== s.at) { change(id, { at }); repaint(id) } },
    remove: (id) => { if (state.worn === id) api.back(); themes.get(id)?.(); themes.delete(id); const { [id]: _, ...skins } = state.skins; set({ skins, open: state.open === id ? null : state.open }); dress() },
    /** Put a skin on for good, remembering what each agent wore. */
    wear: (id) => { undress(); remember(); offer(id); if (!requestTheme(themeOf(id))) return false; set({ worn: id, dressed: [front()] }); return true },
    /** Back to what Hermes looked like before Skinner. */
    back: () => { undress(); if (isOurs(now())) restore(); set({ worn: null, dressed: [] }) },
    /** Another agent came to the front: it wears what the app wears. */
    follow: (who) => {
      const name = now()
      if (!state.worn) return isOurs(name) && restore(who)
      if (name !== themeOf(state.worn)) { remember(who); if (!requestTheme(themeOf(state.worn))) return set({ worn: null, dressed: [] }) }
      if (!state.dressed.includes(who)) set({ dressed: [...state.dressed, who] })
    },
    /** At the start: this agent was given the skin that is on, and wears something else now, so someone changed it meanwhile. */
    chosenSince: (who, name) => !isOurs(name) && state.dressed.includes(who),
    /** Someone may pick another theme in Settings; then nothing of ours is worn. */
    noticed: (name) => { const own = skinIn(name), id = own && state.skins[own] ? own : null; if (state.worn !== id) set({ worn: id, dressed: id ? [front()] : [] }) }
  }
  return api
}
