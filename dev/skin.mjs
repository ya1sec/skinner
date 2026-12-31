// recipe.json -> a standalone skin, without opening the app.   node dev/skin.mjs recipe.json out/plugin.js [--exact fontUrl]
import fs from 'node:fs'
import path from 'node:path'
import { load } from '../build.mjs'
const [from, to, flag, url] = process.argv.slice(2)
const { normalize, audit, compile } = await load('engine.js', ['normalize', 'audit', 'compile'])
const { recipe, notes } = normalize(JSON.parse(fs.readFileSync(from, 'utf8')))
notes.forEach((n) => console.log('note:', n))
audit(recipe).filter((a) => a.ratio < a.want).forEach((a) => console.log(`contrast: ${a.what} (${a.mode}) ${a.ratio}, wants ${a.want}`))
const { skinFile } = await load('skin.js', ['skinFile'])
if (recipe.css) console.log('note: extra CSS is only added from inside the app, where a browser can check it')
fs.mkdirSync(path.dirname(path.resolve(to)), { recursive: true })
fs.writeFileSync(to, skinFile(recipe, { extra: '', ...(flag === '--exact' ? { fontUrl: url } : {}) }))
console.log(to, (fs.statSync(to).size / 1024).toFixed(0) + ' KB')
