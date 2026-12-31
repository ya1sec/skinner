// Keeps the little sheet from faces.js up to date while a skin is worn. Shared by the studio and by exported skins.
import { host, profileColor } from '@hermes/plugin-sdk'
import { frontSheet, looksFrom, useProfileHue } from './faces.js'

/** `worn()` gives the skins that may be picked as [{ on, recipe }]. Returns a function that paints again. */
export const followFront = (ctx, worn) => {
  useProfileHue(profileColor)
  const sheet = document.head.appendChild(Object.assign(document.createElement('style'), { id: `${ctx.source.replace(/\W+/g, '-')}-front` }))
  let looks = ctx.storage.get('looks', {})
  const paint = () => {
    const name = host.state.focusedSessionProfile.get() || 'default'
    const css = worn().map(({ on, recipe }) => frontSheet(on, recipe, name, looks)).join('\n')
    if (sheet.textContent !== css) sheet.textContent = css
  }
  // Shape, color and title live with the profile, so a remote gateway answers for its own bots
  const learn = async () => {
    try {
      const { profiles } = await host.request('profiles.list', { include_sessions: false })
      if (!Array.isArray(profiles)) return
      looks = looksFrom(profiles)
      ctx.storage.set('looks', looks)
      paint()
    } catch { /* no gateway yet: the last known looks stand */ }
  }
  paint()
  ctx.onDispose(host.state.focusedSessionProfile.subscribe(() => { paint(); void learn() }))
  ctx.onDispose(host.state.gateway.subscribe((state) => { if (state === 'open') void learn() }))
  // Saving the bot editor is a click in a dialog; look again once it has landed
  ctx.addEventListener(document, 'click', (e) => { if (e.target instanceof Element && e.target.closest(":is([data-slot='dialog-content'], [data-slot='sheet-content'], [data-page-surface]) button")) ctx.setTimeout(learn, 1200) })
  ctx.onDispose(() => sheet.remove())
  return paint
}
