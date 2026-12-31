// After Hermes changes: which names in our stylesheets does its source no longer contain?
//   node dev/hooks.mjs <hermes checkout> [an older checkout]     names missing from every checkout given are listed
// A name that is gone from one version and present in the other is expected: Skinner dresses both layouts.
import fs from 'node:fs'
import path from 'node:path'
const src = path.resolve(import.meta.dirname, '../src'), ours = ['hooks.js', ...fs.readdirSync(src).filter((f) => f.endsWith('.css') && f !== 'studio.css')]
const read = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules') read(p, out) } else if (/\.(tsx?|css)$/.test(e.name) && !/\.test\./.test(e.name)) out.push(fs.readFileSync(p, 'utf8')) } return out }
const checkouts = process.argv.slice(2).map((d) => ({ name: path.basename(d), text: [path.join(d, 'apps/desktop/src'), path.join(d, 'plugins')].filter(fs.existsSync).flatMap((x) => read(x)).join('\n') }))
if (!checkouts.length) { console.log('node dev/hooks.mjs <hermes checkout> [an older checkout]'); process.exit(2) }
const names = new Map(), add = (name, file) => names.has(name) || names.set(name, file)
for (const f of ours) {
  const css = fs.readFileSync(path.join(src, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  for (const [, v] of css.matchAll(/\[(?:data-slot|data-tour|data-tree-tab|class)[~^$*]?=['"]([^'"]+)['"]/g)) add(v, f)
  for (const [, v] of css.matchAll(/\[(data-[\w-]+)/g)) add(v, f)
  for (const [, v] of css.matchAll(/\.([a-z][\w-]{5,})(?=[\s:.,>+~{[)])/g)) add(v, f)
  for (const [, v] of css.matchAll(/(--(?:portal|theme|ui|dt|composer)-[\w-]+)\s*:/g)) add(v, f)
}
// data-foo-bar may be written dataset.fooBar, and a class or slot may be put together from parts
const has = (text, name) => text.includes(name) || (name.startsWith('data-') && text.includes('dataset.' + name.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())))
let gone = 0
for (const [name, file] of names) { const missing = checkouts.filter((c) => !has(c.text, name)); if (missing.length === checkouts.length) { gone++; console.log(`${file.padEnd(22)} ${name}`) } }
console.log(`${names.size} names; ${gone} found in no checkout given${checkouts.map((c) => `; ${[...names.keys()].filter((n) => !has(c.text, n)).length} missing from ${c.name}`).join('')}`)
