// D-79 · capturas de la maqueta «Tu parada más cercana» (file://). Uso: node docs/evidencia/d79/capturar.mjs
// Salida: docs/maquetas/integral/capturas/d79-<vista>-<w>x<h>.jpg  Todas con el reloj de la demo fijo (11:55) y congelado.
import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..', 'maquetas', 'integral');
const URL_APP = pathToFileURL(join(raiz, 'app.html')).href;
const VISTAS = ['cercana-sin', 'cercana', 'cercana-tablero', 'cercana-sin-dato'];
const TAREAS = [];
for (const v of VISTAS) for (const t of [[390, 844], [1280, 800]]) TAREAS.push([v, ...t, '']);
TAREAS.push(['cercana-tablero', 844, 390, ''], ['cercana-tablero-ruta', 844, 390, 'vista=cercana-tablero&ruta=U-001'],
  ['cercana', 320, 658, ''], ['cercana-tablero', 320, 658, ''],
  ['cercana-tablero-ruta', 390, 844, 'vista=cercana-tablero&ruta=U-001'],
  ['alt-abierto', 390, 844, 'vista=inicio&alt=abierto', 'darubic'], ['alt-sin-pill', 390, 844, 'vista=inicio&alt=sin-pill'],
  ['alt-hoja', 844, 390, 'vista=cercana-tablero&alt=hoja&ruta=U-001'], ['inicio-v08', 390, 844, 'vista=inicio']);
const b = await chromium.launch();
let n = 0;
for (const [nombre, w, h, qs, extra] of TAREAS) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  const q = qs || 'vista=' + nombre;
  await p.goto(URL_APP + '?' + q);
  await p.waitForFunction(() => document.body.dataset.listo === '1');
  if (extra === 'darubic') await p.evaluate(() => { window.SJDR_APP.cercana.darUbicacion({ persistir: false, animar: false }); });
  await p.waitForFunction(() => ![...document.querySelectorAll('.leaflet-tile')].some((t) => !t.classList.contains('leaflet-tile-loaded')), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(1800);
  await p.screenshot({ path: join(raiz, 'capturas', `d79-${nombre}-${w}x${h}.jpg`), type: 'jpeg', quality: 82, scale: 'css' });
  console.log(`${errores.length ? 'FALLA' : 'ok   '} d79-${nombre}-${w}x${h}.jpg${errores.length ? ' · ' + errores.join(' | ') : ''}`);
  n++; await ctx.close();
}
await b.close();
console.log(`${n} capturas`);
