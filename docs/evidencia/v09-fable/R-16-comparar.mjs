// D-80 · RE-AUDITORÍA · guion R-16: compara capturas de la primera auditoría (commit c75ebc7) con las de ahora (7869a8d), píxel por píxel.
//   node docs/evidencia/v09-fable/R-16-comparar.mjs antes.png ahora.png [antes2 ahora2 ...]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const { PNG } = require('playwright-core/lib/utilsBundle');
const a = process.argv.slice(2);
for (let i = 0; i + 1 < a.length; i += 2) {
  const A = readFileSync(a[i]), B = readFileSync(a[i + 1]);
  const h = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12);
  const pa = PNG.sync.read(A), pb = PNG.sync.read(B);
  if (pa.width !== pb.width || pa.height !== pb.height) { console.log(`${a[i]} ↔ ${a[i + 1]}: TAMAÑOS DISTINTOS ${pa.width}×${pa.height} / ${pb.width}×${pb.height}`); continue; }
  let dif = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < pa.height; y++) for (let x = 0; x < pa.width; x++) { const k = (y * pa.width + x) * 4; if (pa.data[k] !== pb.data[k] || pa.data[k + 1] !== pb.data[k + 1] || pa.data[k + 2] !== pb.data[k + 2]) { dif++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
  console.log(`${a[i].split('/').pop()} (${h(A)}) ↔ ${a[i + 1].split('/').pop()} (${h(B)}): ${pa.width}×${pa.height}, píxeles distintos ${dif}${dif ? ` en la caja x ${x0}..${x1}, y ${y0}..${y1}` : ''}`);
}
