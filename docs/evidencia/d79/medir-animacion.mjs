// D-79 · Lección 5: el último cuadro de la animación = el reposo. Con el reloj de la demo congelado, se toca la cápsula, se espera a
// que TODAS las animaciones terminen, se captura la caja del módulo (A) y 1 s después otra vez (B): diferencia de píxeles = 0.
// Igual para el reacomodo de las 15 s (el número rueda): se cambia la hora de la demo, se espera el recálculo y se mide (C, D).
// Uso: node docs/evidencia/d79/medir-animacion.mjs
import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const URL_APP = pathToFileURL(join(aqui, '..', '..', 'maquetas', 'integral', 'app.html')).href;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const p = await ctx.newPage();
await p.goto(URL_APP + '?vista=cercana');
await p.waitForFunction(() => document.body.dataset.listo === '1');
await p.waitForFunction(() => ![...document.querySelectorAll('.leaflet-tile')].some((t) => !t.classList.contains('leaflet-tile-loaded')), null, { timeout: 12000 }).catch(() => {});
await p.waitForTimeout(1200);
const quietas = () => p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0))).then(() => document.getAnimations().length));
const caja = async () => { const r = await p.locator('#cercana').boundingBox(); return { x: 0, y: Math.max(0, r.y - 4), width: 390, height: Math.min(844, r.height + 40) }; };
// Sin dependencias nuevas: se comparan las capturas PNG byte por byte (la codificación es determinista: igual dibujo = igual archivo).
const tomar = async () => p.screenshot({ clip: await caja() });
function dif(a, c) { if (a.length !== c.length) return -1; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== c[i]) n++; return n; }
let falla = 0;
const dice = (nombre, n) => { if (n !== 0) falla++; console.log(`${n === 0 ? 'PASA ' : 'FALLA'} ${nombre}: bytes distintos (0 = dibujo idéntico) = ${n}`); };

await p.locator('#cercana-cab').tap();
const vivas = await p.evaluate(() => document.getAnimations().length);
console.log(`animaciones en curso justo después de tocar: ${vivas}`);
await quietas(); await p.waitForTimeout(100);
const A = await tomar(); await p.waitForTimeout(1000); const B = await tomar();
dice('entrada del tablero (al terminar vs 1 s después)', dif(A, B));

// Reposo del otro estado: plegar y volver a abrir deja el mismo dibujo que la primera vez.
await p.locator('#cercana-cab').tap(); await quietas(); await p.waitForTimeout(100);
await p.locator('#cercana-cab').tap(); await quietas(); await p.waitForTimeout(100);
const A2 = await tomar();
dice('abrir, plegar y abrir otra vez = el mismo dibujo de reposo', dif(A, A2));

// Reacomodo / número que rueda: se mueve la hora de la demo (congelada) y se espera el recálculo de 15 s.
const antes = await p.evaluate(() => [...document.querySelectorAll('.cn-fila')].map((f) => f.dataset.proximo).join(','));
await p.evaluate(() => window.SJDR_APP.RELOJ.fijar('12:20'));
await p.waitForFunction((a) => [...document.querySelectorAll('.cn-fila')].map((f) => f.dataset.proximo).join(',') !== a, antes, { timeout: 20000 });
const empezo = await p.evaluate(() => document.getAnimations().length);
console.log(`números ${antes} → ${await p.evaluate(() => [...document.querySelectorAll('.cn-fila')].map((f) => f.dataset.proximo).join(','))}; animaciones al cambiar: ${empezo}`);
await quietas(); await p.waitForTimeout(100);
const C = await tomar(); await p.waitForTimeout(1000); const D = await tomar();
dice('número que rueda / reacomodo (al terminar vs 1 s después)', dif(C, D));
const hijos = await p.evaluate(() => [...document.querySelectorAll('.cn-num')].map((n) => n.children.length).join(','));
console.log(`piezas por número tras terminar (debe ser 1 cada una): ${hijos}`);
if (/[^1,]/.test(hijos)) { falla++; console.log('FALLA queda una pieza vieja en el número'); }
await b.close();
console.log(falla ? `FALLAS: ${falla}` : 'Todo en 0');
process.exit(falla ? 1 : 0);
