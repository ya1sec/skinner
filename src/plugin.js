import { createElement as h } from 'react'
import { host, KEYBINDS_AREA, PALETTE_AREA, ROUTES_AREA, SIDEBAR_NAV_AREA, TITLEBAR_AREAS } from '@hermes/plugin-sdk'
import { makeShelf } from './shelf.js'
import { makeAgent } from './agent.js'
import { Studio } from './studio.js'
import { makeKeeper } from './keeper.js'
import { offerWayBack } from './wayback.js'
import studioCSS from './studio.css'

/** What is going on with each skin right now; nothing here needs to survive a restart. */
const makeStatuses = () => {
  let all = {}; const ears = new Set()
  return { get: () => all, subscribe: (f) => (ears.add(f), () => ears.delete(f)), set: (id, patch) => { all = { ...all, [id]: { ...all[id], ...patch } }; ears.forEach((f) => f()) }, note: (message) => host.notify({ kind: 'error', message }) }
}

export default {
  id: 'skinner',
  name: 'Skinner',
  register(ctx) {
    const style = document.head.appendChild(Object.assign(document.createElement('style'), { id: 'skinner-studio', textContent: studioCSS })); ctx.onDispose(() => style.remove())
    const shelf = makeShelf(ctx), statuses = makeStatuses()
    const agent = makeAgent(ctx, shelf, {
      status: statuses.set,
      found: (recipe) => host.notify({ kind: 'info', message: `${String(recipe.name).slice(0, 40)} is a skin for this app.`, action: { label: 'Open in Skinner', onClick: () => { try { shelf.add(recipe, 'From a chat', 'agent'); host.navigate('/skinner') } catch { host.notify({ kind: 'error', message: 'That could not be read as a skin.' }) } } } }),
      answer: (id, { recipe, refs, words }) => {
        if (!shelf.skin(id)) return
        if (refs) { const found = refs.filter((r) => /^https:\/\//.test(r?.image ?? '') && /^https:\/\//.test(r?.url ?? '')).map((r) => ({ title: String(r.title ?? '').slice(0, 90), url: r.url, image: r.image, why: String(r.why ?? '').slice(0, 160) })), had = shelf.skin(id).found; if (!found.length) throw new Error('none of the references had a page and a picture with https addresses'); shelf.change(id, { found: [...had.filter((f) => f.kept), ...found.filter((f) => !had.some((x) => x.kept && x.url === f.url))] }) }
        if (recipe) shelf.push(id, recipe, words, 'agent')
      }
    })
    const back = offerWayBack(ctx, shelf), wear = (id) => { if (shelf.wear(id)) back.ask(shelf.recipeOf(id).name); else host.notify({ kind: 'error', message: 'Hermes did not accept that skin.' }) }
    ctx.registerMany([
      { id: 'page', area: ROUTES_AREA, data: { path: '/skinner' }, render: () => h(Studio, { ctx, shelf, agent, statuses, wear }) },
      { id: 'keeper', area: TITLEBAR_AREAS.right, render: ((Keeper) => () => h(Keeper))(makeKeeper(shelf)) },
      { id: 'nav', area: SIDEBAR_NAV_AREA, data: { path: '/skinner', label: 'Skinner', codicon: 'symbol-color' } },
      { id: 'open', area: PALETTE_AREA, data: { id: 'skinner.open', label: 'Skinner: skin this app', keywords: ['skin', 'theme', 'look', 'appearance'], run: () => host.navigate('/skinner') } },
      { id: 'back', area: PALETTE_AREA, data: { id: 'skinner.back', label: 'Skinner: go back to the look from before', keywords: ['skin', 'theme', 'reset', 'undo'], run: shelf.back } },
      { id: 'back-key', area: KEYBINDS_AREA, data: { id: 'skinner.back', label: 'Go back to the look from before', category: 'Skinner', defaults: ['mod+alt+shift+l'], run: shelf.back } }
    ])
  }
}
