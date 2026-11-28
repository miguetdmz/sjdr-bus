// D-80 · SEGUNDA CONFIRMACIÓN · guion R2-18: capturas de la matriz del equipo (docs/evidencia/v09/telefonos/*.jpg), versión anterior en git
// (d6f93a0) contra la de ahora (HEAD). Cuenta píxeles distintos (umbral 24 por canal, porque JPEG mete ruido) y dónde caen (cajas por zonas).
//   node docs/evidencia/v09-fable/R2-18-capturas-equipo.mjs [commitAntes]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { jpegjs, PNG } = require('playwright-core/lib/utilsBundle');
const aqui = dirname(fileURLToPath(import.meta.url)); const raiz = join(aqui, '../../..');
const ANTES = process.argv[2] || 'd6f93a0';
const git = (a, o = {}) => execFileSync('git', a, { cwd: raiz, maxBuffer: 1 << 28, ...o });
const lista = git(['diff', '--name-only', `${ANTES}..HEAD`, '--', 'docs/evidencia/v09/telefonos']).toString().trim().split('\n').filter((f) => /\.jpg$/.test(f));
const todas = git(['ls-files', 'docs/evidencia/v09/telefonos']).toString().trim().split('\n').filter((f) => /\.jpg$/.test(f));
const U = 24; const res = [];
for (const f of lista) {
  let a; try { a = jpegjs.decode(git(['show', `${ANTES}:${f}`]), { useTArray: true }); } catch { res.push({ f, nueva: true }); continue; }
  const b = jpegjs.decode(readFileSync(join(raiz, f)), { useTArray: true });
  if (a.width !== b.width || a.height !== b.height) { res.push({ f, tam: `${a.width}×${a.height} → ${b.width}×${b.height}` }); continue; }
  let n = 0; const mapa = new Uint8Array(a.width * a.height);
  for (let i = 0, k = 0; i < mapa.length; i++, k += 4) if (Math.abs(a.data[k] - b.data[k]) > U || Math.abs(a.data[k + 1] - b.data[k + 1]) > U || Math.abs(a.data[k + 2] - b.data[k + 2]) > U) { mapa[i] = 1; n++; }
  // zonas: se agrupan por celdas de 24 px y se juntan las vecinas
  const C = 24, cw = Math.ceil(a.width / C), ch = Math.ceil(a.height / C), cel = new Uint16Array(cw * ch);
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (mapa[y * a.width + x]) cel[Math.floor(y / C) * cw + Math.floor(x / C)]++;
  const visto = new Uint8Array(cw * ch), zonas = [];
  for (let i = 0; i < cel.length; i++) if (cel[i] && !visto[i]) { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, px = 0; const pila = [i]; visto[i] = 1; while (pila.length) { const j = pila.pop(); const cx = j % cw, cy = (j - cx) / cw; px += cel[j]; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue; const q = ny * cw + nx; if (cel[q] && !visto[q]) { visto[q] = 1; pila.push(q); } } } zonas.push({ caja: `x ${x0 * C}..${(x1 + 1) * C}, y ${y0 * C}..${(y1 + 1) * C}`, px }); }
  zonas.sort((p, q) => q.px - p.px);
  res.push({ f, n, w: a.width, h: a.height, zonas, a, b });
}
res.sort((p, q) => (q.n || 0) - (p.n || 0));
console.log(`capturas .jpg en la matriz: ${todas.length}; cambiadas entre ${ANTES} y HEAD: ${lista.length}; con píxeles distintos (umbral ${U}): ${res.filter((r) => r.n > 0).length}; nuevas o de otro tamaño: ${res.filter((r) => r.nueva || r.tam).length}`);
for (const r of res.slice(0, +(process.env.TODAS ? 999 : 12))) console.log(`${r.f.replace('docs/evidencia/v09/telefonos/', '')}: ${r.nueva ? 'NUEVA' : r.tam ? r.tam : `${r.n} px en ${r.w}×${r.h} · zonas: ${r.zonas.slice(0, 5).map((z) => `[${z.caja}: ${z.px}]`).join(' ')}`}`);
// las 3 mayores: antes | ahora | diferencia, lado a lado, para verlas a ojo
const dir = join(aqui, 'capturas'); mkdirSync(dir, { recursive: true });
res.filter((r) => r.n).slice(0, 3).forEach((r, i) => {
  const out = new PNG({ width: r.w * 3 + 16, height: r.h }); out.data.fill(255);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const k = (y * r.w + x) * 4; for (const [img, off] of [[r.a, 0], [r.b, r.w + 8]]) { const o = (y * out.width + x + off) * 4; out.data[o] = img.data[k]; out.data[o + 1] = img.data[k + 1]; out.data[o + 2] = img.data[k + 2]; out.data[o + 3] = 255; } const o = (y * out.width + x + 2 * r.w + 16) * 4; const d = Math.abs(r.a.data[k] - r.b.data[k]) > U || Math.abs(r.a.data[k + 1] - r.b.data[k + 1]) > U || Math.abs(r.a.data[k + 2] - r.b.data[k + 2]) > U; const g = Math.round((r.b.data[k] + r.b.data[k + 1] + r.b.data[k + 2]) / 3 * 0.35 + 165); out.data[o] = d ? 220 : g; out.data[o + 1] = d ? 0 : g; out.data[o + 2] = d ? 0 : g; out.data[o + 3] = 255; }
  const nombre = `R2-equipo-${i + 1}-${r.f.replace('docs/evidencia/v09/telefonos/', '').replace(/[\/]/g, '_').replace('.jpg', '')}.png`;
  writeFileSync(join(dir, nombre), PNG.sync.write(out)); console.log(`  → capturas/${nombre} (antes | ahora | diferencia en rojo)`);
});
