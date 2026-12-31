// How far apart are two skins, photographed by tour.mjs?   node dev/diff.mjs <folder> <themeA> <themeB>
// Reads the PNGs itself, so nothing needs installing. Writes diff-*.png with the differing pixels in black.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
const read = (file) => {
  const f = fs.readFileSync(file), idat = []; let at = 8, w, h, ch
  while (at < f.length) { const n = f.readUInt32BE(at), t = f.toString('latin1', at + 4, at + 8), d = f.subarray(at + 8, at + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ch = { 2: 3, 6: 4 }[d[9]] } else if (t === 'IDAT') idat.push(d); at += n + 12 }
  const raw = zlib.inflateSync(Buffer.concat(idat)), row = w * ch, out = Buffer.alloc(row * h)
  for (let y = 0; y < h; y++) { const f = raw[y * (row + 1)], o = y * row; for (let x = 0; x < row; x++) {
    const a = x >= ch ? out[o + x - ch] : 0, b = y ? out[o + x - row] : 0, c = x >= ch && y ? out[o + x - row - ch] : 0, v = raw[y * (row + 1) + 1 + x]
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    out[o + x] = v + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f] } }
  return { w, h, ch, out }
}
const crc = (b) => { let c, r = ~0; for (const x of b) { c = (r ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; r = (r >>> 8) ^ c } return ~r >>> 0 }
const write = (file, w, h, gray) => { const part = (t, d) => { const n = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]) }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8
  const rows = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) gray.copy(rows, y * (w + 1) + 1, y * w, y * w + w); fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(rows)), part('IEND', Buffer.alloc(0))])) }
const [dir, A, B] = process.argv.slice(2)
for (const f of fs.readdirSync(dir).filter((f) => new RegExp(`^(?!diff).*-${A}-(light|dark)\\.png$`).test(f))) {
  const g = f.replace(`-${A}-`, `-${B}-`); if (!fs.existsSync(path.join(dir, g))) continue
  const a = read(path.join(dir, f)), b = read(path.join(dir, g)), gray = Buffer.alloc(a.w * a.h, 255); let n = 0, box = [a.w, a.h, 0, 0]
  if (a.w !== b.w || a.h !== b.h) { console.log(f, 'different sizes'); continue }
  for (let i = 0; i < a.w * a.h; i++) { let d = 0; for (let k = 0; k < 3; k++) d = Math.max(d, Math.abs(a.out[i * a.ch + k] - b.out[i * b.ch + k])); if (d > 10) { n++; gray[i] = 0; const x = i % a.w, y = (i / a.w) | 0; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] } }
  write(path.join(dir, `diff-${f.replace(`-${A}-`, '-')}`), a.w, a.h, gray)
  console.log(f.replace(`-${A}-`, ' ').replace('.png', '').padEnd(22), (100 * n / (a.w * a.h)).toFixed(3) + '% of pixels differ', n ? 'inside ' + box.join(',') : '')
}
