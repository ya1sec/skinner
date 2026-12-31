// states/<shell>/*.json -> src/states.json: all states share one table of tags and words.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'), TABS = JSON.parse(fs.readFileSync(path.join(root, 'states/tabs.json'), 'utf8'))
const count = new Map(), pages = {}
for (const [shell, tabs] of Object.entries(TABS)) for (const [key] of tabs) pages[`${shell}/${key}`] = JSON.parse(fs.readFileSync(path.join(root, 'states', shell, `${key}.json`), 'utf8'))
const tidy = (html) => html
  .replace(/ (data-(?:message-id|session-id|session-lineage-root|timeline-id|turn-[\w-]+|index|known-size|hermes-id|tooltip[\w-]*)|contenteditable|aria-(?:busy|disabled))(?:="[^"]*")?/g, '')
  .replace(/ style="([^"]*)"/g, (all, v) => { const kept = v.split(';').filter((d) => d.trim() && !/^\s*(--radix|--reka|pointer-events|animation|will-change|transition|user-select)/.test(d)).join(';'); return kept ? ` style="${kept}"` : '' })
// Tags and pieces of text repeat a great deal between states, so each is kept once and a state is a list of numbers
const parts = (html) => tidy(html).match(/<(?:"[^"]*"|[^">])*>|[^<]+/g)
for (const p of Object.values(pages)) { p.parts = parts(p.html); for (const t of p.parts) count.set(t, (count.get(t) ?? 0) + 1) }
const table = [...count].sort((a, b) => b[1] - a[1]).map(([v]) => v), at = new Map(table.map((v, i) => [v, i.toString(36)]))
const out = { table, shells: {} }
for (const [shell, tabs] of Object.entries(TABS)) out.shells[shell] = tabs.map(([key, label]) => { const p = pages[`${shell}/${key}`]; return { key, label, root: p.root, size: p.size, vars: p.vars, html: p.parts.map((t) => at.get(t)).join(' ') } })
fs.writeFileSync(path.join(root, 'src/states.json'), JSON.stringify(out)); console.log('src/states.json', (fs.statSync(path.join(root, 'src/states.json')).size / 1024).toFixed(0) + ' KB', table.length, 'pieces')
