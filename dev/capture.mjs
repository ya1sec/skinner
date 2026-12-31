// Photographs, but as markup: saves what Hermes has on screen as a small page the studio can dress.
// tour.mjs calls this:  node dev/tour.mjs --save classic chat working approval ...
import fs from 'node:fs'
import path from 'node:path'
import { connect } from './lib.mjs'
export const snapshot = (page) => page.evaluate(async () => {
  const KEEP = /^(id|class|style|role|type|disabled|placeholder|contenteditable|d|viewBox|fill|stroke.*|cx|cy|r|rx|ry|x|y|x1|x2|y1|y2|points|width|height|transform|opacity|clip-rule|fill-rule|src|colspan|open|href|dir|aria-(label|selected|current|expanded|pressed|checked|haspopup|hidden|disabled|busy)|data-(?!radix|react|testid|collection|focus-|floating).*)$/
  const out = [], VOID = /^(br|hr|img|input|path|circle|rect|line|polyline|polygon|ellipse)$/, esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), attr = (s) => esc(s).replace(/"/g, '&quot;')
  // Small pictures are kept inside the page; an address on this machine would mean nothing elsewhere
  const kept = new Map(), draw = async (src, w, h, crop) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, ...(crop?.(im) ?? [0, 0, im.naturalWidth, im.naturalHeight]), 0, 0, w, h); return c.toDataURL('image/webp', 0.82) }
  for (const e of document.querySelectorAll('.portal-agent-orb-art, img:not([src^="data:"])')) if (e.offsetWidth) try {
    if (e.tagName === 'IMG') { if (e.offsetWidth <= 64) kept.set(e, await draw(e.src, e.offsetWidth * 2, e.offsetHeight * 2)); continue }
    const cs = getComputedStyle(e), [x, y] = cs.backgroundPosition.split(' ').map((v) => Math.round(parseFloat(v) / 100 * 15)); kept.set(e, await draw(cs.backgroundImage.slice(5, -2), 96, 96, (im) => [x * im.naturalWidth / 16, y * im.naturalHeight / 16, im.naturalWidth / 16, im.naturalHeight / 16]))
  } catch { /* left out of the preview */ }
  const own = (e, a) => a.name === 'style' && kept.has(e) ? `background: url(${kept.get(e)}) 0 0 / 100% 100%` : a.name === 'src' && kept.has(e) ? kept.get(e) : a.value.replace(/url\((&quot;|["'])?file:[^)]*\)/g, 'none').replace(/file:\/\/\/[^"'\s\\]*\//g, 'file:///').replace(/\blocal-[0-9a-f]{64}\b/g, 'local')
  const walk = (e) => {
    if (e.nodeType === 3) return out.push(esc(e.data)); if (e.nodeType !== 1) return
    const tag = e.tagName.toLowerCase(); if (/^(script|style|link|iframe|webview|canvas|video|noscript|template)$/.test(tag)) return
    const cs = getComputedStyle(e); if (cs.display === 'none' || e.matches('.portal-rail-plugins > *, .portal-rail-divider:has(+ .portal-rail-plugins), .portal-sidebar-empty, .portal-usage-offer')) return   // plugins, this one among them, and passing notices
    const attrs = [...e.attributes].filter((a) => KEEP.test(a.name) && !(a.name === 'href') && !(a.name === 'src' && !a.value.startsWith('data:') && !kept.has(e))).filter((a) => a.name !== 'id' || a.value === 'root').map((a) => a.value === '' ? ` ${a.name}` : ` ${a.name}="${attr(own(e, a))}"`).join('')
    out.push(`<${tag}${attrs}${e.scrollTop ? ` data-top="${Math.round(e.scrollTop)}"` : ''}${tag === 'input' && e.value ? ` value="${attr(e.value)}"` : ''}>`); if (VOID.test(tag)) return /^(br|hr|img|input)$/.test(tag) ? 0 : out.push(`</${tag}>`)
    for (const c of e.childNodes) walk(c); out.push(`</${tag}>`)
  }
  walk(document.body)
  const root = document.documentElement
  return { html: out.join(''), root: Object.fromEntries([...root.attributes].filter((a) => a.name.startsWith('data-') && !/theme|mode/.test(a.name)).map((a) => [a.name, a.value])), size: [innerWidth, innerHeight],
    vars: Object.fromEntries([...root.style].filter((k) => /^--(portal|window|titlebar|chat|glass)-/.test(k)).map((k) => [k, root.style.getPropertyValue(k)])) }
})
// The test's trigger words read badly in a preview; these are what a person would have typed
const SAY = [[/E2E_APPROVAL_COMMAND_TRIGGER/g, 'Clear out the old build.'], [/rm -rf \/tmp\/hermes-e2e-approval-probe/g, 'mv ./build/old ./trash'], [/No chats yet/g, '2 chats'], [/https:\/\/example\.com/g, 'harbour.example'], [/E2E_BATCH_CLARIFY_TRIGGER/g, 'Book the ferry for Saturday.'], [/E2E_TOOL_THEN_PROVIDER_401/g, 'Check the harbour page again.'], [/SLOW Did/g, 'Did'], [/Mock Model/g, 'Model'], [/v\d+\.\d+\.\d+( \(update\))?/g, 'Hermes']]
export const save = async (page, shell, state) => {
  const s = await snapshot(page), to = path.resolve(import.meta.dirname, '../states', shell)
  for (const [from, words] of SAY) s.html = s.html.replace(from, words)
  fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(path.join(to, `${state}.json`), JSON.stringify(s)); console.log('kept', state, (s.html.length / 1024).toFixed(0) + ' KB')
}
