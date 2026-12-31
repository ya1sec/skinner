// Joins src/ into the one file Hermes loads. Hermes reads a plugin uncompiled and lets it import only the SDK and
// React, so the parts are laid end to end: local imports are dropped, stylesheets and states become strings.
//   node build.mjs          writes desktop/plugin.js, and skills/skinner/check.mjs and recipe.md for the agent
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), 'src')
const tidy = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s+|\s+$/gm, '').replace(/\n{2,}/g, '\n')

/** Every local file reached from `entry`, in the order they must run. */
export const bundle = (entry) => {
  const seen = new Set(), parts = [], outside = new Map()
  const visit = (file) => {
    if (seen.has(file)) return
    seen.add(file)
    let text = fs.readFileSync(file, 'utf8')
    // imports sit at the top; the same words further down belong to a skin being written out
    let top = 0
    for (const line of text.split('\n')) { if (!/^(import .*|#!.*|\/\/.*|\s*)$/.test(line)) break; top += line.length + 1 }
    const rest = text.slice(top)
    text = text.slice(0, top).replace(/^import\s+(?:(\w+)|\{([^}]*)\})\s+from\s+'([^']+)'\n/gm, (_, whole, names, from) => {
      if (!from.startsWith('.')) { const s = outside.get(from) ?? new Set(); names.split(',').map((x) => x.trim()).filter(Boolean).forEach((x) => s.add(x)); outside.set(from, s); return '' }
      if (from.endsWith('?source')) { parts.push(`const ${whole} = ${JSON.stringify(bundle(from.replace(/^\.\/|\?source$/g, '')))}\n`); return '' }
      const at = path.join(path.dirname(file), from)
      if (whole) { if (!seen.has(at)) { seen.add(at); const raw = fs.readFileSync(at, 'utf8'); parts.push(`const ${whole} = ${at.endsWith('.json') ? raw.trim() : JSON.stringify(at.endsWith('.css') ? tidy(raw) : raw.trim())}\n`) } } else visit(at)
      return ''
    }) + rest
    parts.push(`\n// ======== ${path.basename(file)}\n${text.replace(/^export (?=const|function|async|class|let)/gm, '')}`)
  }
  visit(path.join(SRC, entry))
  // Everything ends up in one scope, so a name may be declared once
  const names = new Map()
  for (const part of parts) for (const [, name] of part.matchAll(/^(?:const|let|class|(?:async )?function) (\w+)/gm)) names.set(name, (names.get(name) ?? 0) + 1)
  const twice = [...names].filter(([, k]) => k > 1).map(([name]) => name)
  if (twice.length) throw new Error(`declared in two files: ${twice.join(', ')}`)
  const head = [...outside].map(([from, names]) => `import { ${[...names].join(', ')} } from '${from}'\n`).join('')
  return head + parts.join('')
}
/** The parts that need neither Hermes nor a page, for tests: import them from memory. */
export const load = async (entry, names) => import('data:text/javascript;base64,' + Buffer.from(bundle(entry) + `\nexport { ${names.join(', ')} }`).toString('base64'))

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = path.join(SRC, '../desktop/plugin.js'), version = /^version: (.+)$/m.exec(fs.readFileSync(path.join(SRC, '../plugin.yaml'), 'utf8'))[1]
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, `// Skinner ${version}: skin your own Hermes. Built from src/ by build.mjs; edit there, not here.\n// MIT, (c) 2026 ya1sec. Holds sample screens from hermes-agent (MIT, (c) 2025 Nous Research) and icons from Lucide (ISC),\n// Pixelarticons and Tabler (MIT). NOTICE.md in the repository has the details.\n${bundle('plugin.js')}`)
  const check = path.join(SRC, '../skills/skinner/check.mjs'), [bang, ...lines] = fs.readFileSync(path.join(SRC, 'check.js'), 'utf8').split('\n'), about = lines.slice(0, lines.findIndex((l) => !l.startsWith('//')))
  fs.mkdirSync(path.dirname(check), { recursive: true }); fs.writeFileSync(check, [bang, ...about, bundle('check.js').replace(bang, '')].join('\n'))
  fs.writeFileSync(path.join(SRC, '../skills/skinner/recipe.md'), `# The recipe\n\n${fs.readFileSync(path.join(SRC, 'reference.md'), 'utf8').trim()}\n`)
  console.log('desktop/plugin.js', (fs.statSync(out).size / 1024).toFixed(0) + ' KB')
}
