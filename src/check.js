#!/usr/bin/env node
// Checks a Skinner recipe the way the app will read it. Built from src/ by build.mjs; edit there, not here.
//   node check.mjs recipe.json            what gets corrected, what is hard to read, what the rest works out to
//   node check.mjs recipe.json pictures   also light.png and dark.png: every state of Hermes, wearing it
// Pictures need Chrome and the Hermes desktop app's files on this machine; without them the words still print.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { normalize, palette, hardToRead } from './recipe.js'
import SHEET from './sheet.js?source'

const here = dirname(fileURLToPath(import.meta.url)), [file, dir] = process.argv.slice(2)
if (!file) { console.log('node check.mjs recipe.json [folder for pictures]'); process.exit(2) }
const written = readFileSync(file, 'utf8'), given = JSON.parse(/const RECIPE = (\{.*\})\n/.exec(written)?.[1] ?? written)
const { recipe, notes } = normalize(given), reads = hardToRead(recipe)
console.log(`${recipe.name}: ${recipe.feels ?? ''}`)
console.log(notes.length ? `\nCorrected, so say it differently:\n${notes.map((n) => `- ${n}`).join('\n')}` : '\nEvery field was understood.')
console.log(reads.length ? `\nHard to read:\n${reads.map((r) => `- ${r}`).join('\n')}` : '\nEverything reads: all text passes on every surface, light and dark.')
for (const mode of ['light', 'dark']) console.log(`\n${mode}: ${Object.entries(palette(recipe, mode)).filter(([, v]) => typeof v === 'string').map(([k, v]) => `${k} ${v}`).join('  ')}`)

if (dir) {
  const home = process.env.HERMES_HOME ?? join(homedir(), '.hermes')
  const dist = [process.env.HERMES_DESKTOP_DIST, join(home, 'hermes-agent/apps/desktop/dist'), join(homedir(), '.hermes/hermes-agent/apps/desktop/dist')].find((d) => d && existsSync(join(d, 'index.html')))
  const shoot = join(here, '../extract-taste/measure.mjs')
  if (!dist) console.log('\nNo pictures: the Hermes desktop app is not on this machine. Skinner shows them to the person instead.')
  else {
    const out = resolve(dir), base = (f) => /^(main|index)-/.test(f) ? 0 : 1
    const sheets = readdirSync(join(dist, 'assets')).filter((f) => f.endsWith('.css')).sort((a, b) => base(a) - base(b)).map((f) => join(dist, 'assets', f))
    const shell = sheets.some((f) => /\[data-shell=['"]?portal/.test(readFileSync(f, 'utf8'))) ? 'redesign' : 'classic'
    mkdirSync(out, { recursive: true })
    await Promise.all(['light', 'dark'].map((mode) => new Promise((done) => {
      const page = join(out, `${mode}.html`), job = JSON.stringify({ recipe, mode, shell, sheets: sheets.map((f) => pathToFileURL(f).href), scale: 0.36 }).replace(/</g, '\\u003c')
      writeFileSync(page, `<!doctype html><meta charset="utf-8"><title>${mode}</title><style>body{margin:0;padding:14px;width:1060px;display:grid;grid-template-columns:1fr 1fr;gap:14px;background:#8b8b8b;font:12px/18px system-ui}figure{margin:0;overflow:hidden}figcaption{height:22px;color:#fff}iframe{border:0;transform-origin:0 0}</style><body><script type="application/json" id="job">${job}</script><script type="module">${SHEET.replace(/<\/script/gi, '<\\/script')}</script>`)
      const camera = spawn(process.execPath, [shoot, 'shot', page, join(out, `${mode}.png`), '--w', '1088', '--full'], { timeout: 60000 }); let said = ''
      camera.stderr.on('data', (d) => { said += d }); camera.on('close', (code) => { console.log(code === 0 ? `\n${join(out, `${mode}.png`)}` : `\nNo picture of ${mode}: ${said.trim().split('\n').pop() || 'Chrome did not answer'}`); done() })
    })))
  }
}
