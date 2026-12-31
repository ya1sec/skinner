// After a skin is put on: "Keep this look?" for twenty seconds, then it goes back by itself. It sits in the browser's
// top layer inside a shadow root, so no skin can hide, move or recolor it.
export const offerWayBack = (ctx, shelf) => {
  let node = null, timer = null
  const done = () => { timer?.(); timer = null; node?.remove(); node = null }
  ctx.onDispose(done); ctx.onDispose(shelf.subscribe(() => { if (!shelf.get().worn) done() }))   // turned off some other way
  return {
    ask: (name) => {
      done()
      let left = 20
      node = document.documentElement.appendChild(document.createElement('div'))
      node.setAttribute('popover', 'manual')
      node.setAttribute('style', 'all:initial!important;position:fixed!important;inset:auto auto 28px 50%!important;translate:-50% 0!important;margin:0!important;border:0!important;padding:0!important;background:none!important;overflow:visible!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important')
      const root = node.attachShadow({ mode: 'closed' })
      root.innerHTML = `<style>div{display:flex;align-items:center;gap:6px;padding:6px 6px 6px 16px;border-radius:12px;background:#1b1b1b;color:#fff;font:13px/18px system-ui,sans-serif;box-shadow:0 0 0 1px rgb(255 255 255/.16),0 12px 32px rgb(0 0 0/.35)}span{margin-right:10px}button{all:unset;padding:6px 12px;border-radius:7px;cursor:pointer;color:#fff}button:hover{background:rgb(255 255 255/.12)}button:focus-visible{outline:2px solid #fff}.k{background:#fff;color:#111}.k:hover{background:#e6e6e6}</style><div role="alertdialog" aria-label="Keep this look?"><span></span><button class="b">Go back</button><button class="k">Keep it</button></div>`
      const words = root.querySelector('span'), say = () => { words.textContent = `Keep ${name}? Going back in ${left} s` }
      say(); try { node.showPopover() } catch { /* already shown */ }
      const back = () => { done(); shelf.back() }
      root.querySelector('.k').onclick = done; root.querySelector('.b').onclick = back
      timer = ctx.setInterval(() => { left -= 1; if (left <= 0) back(); else say() }, 1000)
    },
    done
  }
}
