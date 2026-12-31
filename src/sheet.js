// Every state of Hermes on one page, in one skin, for an agent to look at. Runs in the browser check.mjs opens.
import { normalize, cleanCSS } from './recipe.js'
import { fill } from './hooks.js'
import { compile } from './engine.js'
import { statesOf, framePage, dressFrame, settleFrame } from './frame.js'

const { recipe: given, mode, shell, sheets, scale } = JSON.parse(document.getElementById('job').textContent)
const { recipe } = normalize(given), theme = compile(recipe, { name: 'skinner-check', extra: recipe.css ? cleanCSS(fill(recipe.css)).css : '' })
for (const page of statesOf(shell)) {
  const [w, h] = page.size, fig = document.body.appendChild(document.createElement('figure')), f = document.createElement('iframe')
  fig.style.cssText = `width:${w * scale}px;height:${h * scale + 22}px`
  fig.appendChild(document.createElement('figcaption')).textContent = page.label
  f.setAttribute('sandbox', 'allow-same-origin'); f.style.cssText = `width:${w}px;height:${h}px;transform:scale(${scale})`
  f.onload = () => { dressFrame(f.contentDocument, { theme, recipe, mode, shell, state: page.key }); settleFrame(f.contentDocument) }
  f.srcdoc = framePage(page, sheets); fig.appendChild(f)
}
