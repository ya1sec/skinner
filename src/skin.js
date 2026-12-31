// A finished skin as a plugin of its own: one file that works without Skinner.
import { compile, themeName } from './engine.js'
import { cleanCSS } from './recipe.js'
import { fill } from './hooks.js'
import frontSource from './front.js?source'

export const skinFile = (recipe, options = {}) => {
  const theme = compile(recipe, { ...options, extra: options.extra ?? (recipe.css ? cleanCSS(fill(recipe.css)).css : '') }), id = options.id ?? themeName(recipe).replace(/^skinner-/, '')
  return `// ${recipe.name}: a skin for Hermes desktop, made with Skinner.
// Put this file at ~/.hermes/desktop-plugins/${id}/plugin.js, turn it on in Settings > Plugins, then pick it in Settings > Appearance.${recipe.icons === 'line' ? '\n// Line icons: Lucide, ISC, (c) Lucide Contributors; parts from Feather, MIT, (c) Cole Bemis. lucide.dev/license' : ''}
import { THEMES_AREA } from '@hermes/plugin-sdk'
${frontSource}
/** The recipe this was made from. Drop this file on Skinner to go on editing it. */
const RECIPE = ${JSON.stringify(recipe)}
const THEME = ${JSON.stringify({ ...theme, name: id }, null, 1)}

export default {
  id: ${JSON.stringify(id)},
  name: ${JSON.stringify(recipe.name)},
  register(ctx) {
    ctx.register({ id: 'theme', area: THEMES_AREA, data: THEME })
    followFront(ctx, () => [{ on: ":root[data-hermes-theme='${id}']", recipe: RECIPE }])
  }
}
`
}
