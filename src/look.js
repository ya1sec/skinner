// Reads the colors out of a picture, here on this machine, so there is a first draft before the agent has answered.
import { oklch, luminance, contrast, hex } from './recipe.js'

const hexOf = (r, g, b) => '#' + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')
/** File, blob or address -> { bitmap, thumb, data, name }. The picture is redrawn, so nothing hidden in the file travels on. */
export const readPicture = async (blob, name = 'reference') => {
  const bitmap = await createImageBitmap(blob), draw = (max, type, q) => { const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(bitmap.width * k)), height: Math.max(1, Math.round(bitmap.height * k)) }); c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height); return c.toDataURL(type, q) }
  const px = Object.assign(document.createElement('canvas'), { width: 72, height: 72 }), g = px.getContext('2d', { willReadFrequently: true }); g.drawImage(bitmap, 0, 0, 72, 72)
  const pixels = [...g.getImageData(0, 0, 72, 72).data], thumb = draw(320, 'image/webp', 0.8), data = draw(1400, 'image/jpeg', 0.86).split(',')[1]
  bitmap.close()
  return { thumb, data, name: `${name.replace(/\.\w+$/, '').replace(/[^\w-]+/g, '-').slice(0, 40) || 'reference'}.jpg`, pixels }
}
/** The colors that matter, by area. Nearby ones are joined in a space that matches the eye. */
export const measure = (pictures, want = 8) => {
  const pts = []
  for (const { pixels } of pictures) for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 200) { const h = hexOf(pixels[i], pixels[i + 1], pixels[i + 2]), [L, C, H] = oklch(h); pts.push([L, C * Math.cos(H * Math.PI / 180), C * Math.sin(H * Math.PI / 180), pixels[i], pixels[i + 1], pixels[i + 2]]) }
  if (!pts.length) return []
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + 4 * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)   // hue counts for more than lightness
  let seeds = [pts[pts.length >> 1]]
  while (seeds.length < want + 4) { let best = null, far = -1; for (let i = 0; i < pts.length; i += 7) { const d = Math.min(...seeds.map((s) => d2(s, pts[i]))); if (d > far) { far = d; best = pts[i] } } if (far < 0.0009) break; seeds.push(best) }
  let groups = []
  for (let round = 0; round < 8; round++) { groups = seeds.map(() => []); for (const p of pts) { let at = 0, near = Infinity; seeds.forEach((s, i) => { const d = d2(s, p); if (d < near) { near = d; at = i } }); groups[at].push(p) } seeds = groups.map((g, i) => g.length ? [0, 1, 2].map((k) => g.reduce((a, p) => a + p[k], 0) / g.length) : seeds[i]) }
  return groups.map((g, i) => { if (!g.length) return null; const near = [...g].sort((a, b) => d2(a, seeds[i]) - d2(b, seeds[i])).slice(0, Math.max(1, g.length >> 2)), avg = [3, 4, 5].map((k) => near.reduce((a, p) => a + p[k], 0) / near.length); return { hex: hexOf(...avg), share: g.length / pts.length } }).filter((g) => g && g.share > 0.004).sort((a, b) => b.share - a.share).slice(0, want)
}
/** A first recipe from colors alone: the biggest calm area is the page, the farthest from it is the ink, the liveliest is the accent. */
export const firstDraft = (colors, name) => {
  if (!colors.length) return null
  const with_ = colors.map((c) => ({ ...c, lch: oklch(c.hex) })), calm = (c) => c.share * (c.lch[1] < 0.09 ? 1 : 0.25) * (Math.abs(c.lch[0] - 0.55) + 0.25)
  const ground = [...with_].sort((a, b) => calm(b) - calm(a))[0], rest = with_.filter((c) => c !== ground), ink = [...rest].sort((a, b) => contrast(b.hex, ground.hex) - contrast(a.hex, ground.hex))[0]
  const lively = [...rest.filter((c) => c !== ink || rest.length < 2)].sort((a, b) => b.lch[1] * Math.sqrt(b.share + 0.01) - a.lch[1] * Math.sqrt(a.share + 0.01))[0] ?? ink ?? ground
  const mode = luminance(ground.hex) > 0.22 ? 'light' : 'dark', inkHex = ink && contrast(ink.hex, ground.hex) >= 7 ? ink.hex : mode === 'light' ? '#1a1a1a' : '#f1f1ef'
  return { name, colors: { accent: 'fixed', [mode]: { ground: hex(ground.hex), ink: inkHex, accent: hex(lively.hex) } } }
}
