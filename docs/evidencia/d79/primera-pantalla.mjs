// D-79 · lección 14: con la bienvenida cerrada y sin ubicación, ?alt=sin-pill debe verse idéntica a la app de antes de D-79
// (app.html del commit e0e5076) y la versión por defecto solo suma la pill. Uso: node docs/evidencia/d79/primera-pantalla.mjs <copia-del-app.html-anterior>
import { chromium } from 'playwright';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const nuevo = pathToFileURL(join(aqui, '..', '..', 'maquetas', 'integral', 'app.html')).href;
const viejo = pathToFileURL(resolve(process.argv[2])).href;
const b = await chromium.launch();
async function foto(url, w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(url); await p.waitForFunction(() => document.body.dataset.listo === '1');
  await p.waitForFunction(() => ![...document.querySelectorAll('.leaflet-tile')].some((t) => !t.classList.contains('leaflet-tile-loaded')), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const img = await p.screenshot(); await ctx.close(); return img;
}
let falla = 0;
for (const [w, h] of [[390, 844], [1280, 800], [844, 390]]) {
  const A = await foto(viejo + '?vista=inicio', w, h);
  const B = await foto(nuevo + '?vista=inicio&alt=sin-pill', w, h);
  const C = await foto(nuevo + '?vista=inicio', w, h);
  const ig = A.equals(B);
  if (!ig) falla++;
  console.log(`${ig ? 'PASA ' : 'FALLA'} ${w}x${h}: ?alt=sin-pill idéntica a la de antes (bytes iguales: ${ig})`);
  console.log(`${C.equals(A) ? 'nota ' : 'nota '} ${w}x${h}: la versión por defecto ${C.equals(A) ? 'es igual (sin pill)' : 'difiere (la pill «Activa tu ubicación»)'}`);
}
await b.close();
process.exit(falla ? 1 : 0);
