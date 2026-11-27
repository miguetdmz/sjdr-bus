// D-77 · B2 · capturas y medidas de «Calcula tu ruta» (prueba-calcula.html) y de la ficha (ficha.html).
// Sin servidor: file://. Uso: node docs/maquetas/integral/capturar-b2.mjs
// Capturas a 390×844 y 1280×800; medida a 320×640: sin desborde, nada cortado, sin errores de página.
import { chromium, webkit, devices } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';

const aqui = dirname(fileURLToPath(import.meta.url));
const salida = join(aqui, 'capturas');
mkdirSync(salida, { recursive: true });
const urlCalcula = (q = '') => pathToFileURL(join(aqui, 'prueba-calcula.html')).href + q;
const urlFicha = pathToFileURL(join(aqui, process.env.FICHA_ARCHIVO || 'ficha.html')).href;   // FICHA_ARCHIVO: solo para validar con un defecto puesto
const TAMANOS = [[390, 844], [1280, 800], [320, 640]];

// Medida común: nada se sale del ancho ni queda cortado (revisa cada elemento, no solo la página).
async function medir(pagina, selRaiz) {
  return pagina.evaluate((sel) => {
    const raiz = document.querySelector(sel);
    const r0 = raiz.getBoundingClientRect();
    const dePagina = document.documentElement.scrollWidth - innerWidth;
    const fuera = [], cortados = [];
    for (const e of raiz.querySelectorAll('*')) {
      if (e.closest('.leaflet-container') && !e.closest(sel)) continue;
      const r = e.getBoundingClientRect();
      if (!r.width) continue;
      if (r.right > r0.right + 1 || r.left < r0.left - 1) fuera.push((e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ' ' + Math.round(r.left) + '–' + Math.round(r.right));
      // Un elemento no puede salirse de la caja de su padre (atrapa etiquetas y textos que se cortan en una celda).
      const pa = e.parentElement && e.parentElement.getBoundingClientRect();
      const posPa = e.parentElement && getComputedStyle(e.parentElement).display;
      if (pa && pa.width && posPa !== 'contents' && getComputedStyle(e).position !== 'absolute' && !e.closest('.leaflet-container') && r.right > pa.right + 1.5) fuera.push('sale de su celda: ' + (e.className || e.tagName) + ' +' + Math.round(r.right - pa.right) + ' px');
      const cs = getComputedStyle(e);
      const textual = e.children.length === 0 && (e.textContent || '').trim();
      if (textual && e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline') cortados.push(e.className + ' «' + e.textContent.trim().slice(0, 30) + '»');
    }
    const enIngles = /\b(live|loading|route|stop|next bus|walk)\b/i.test(raiz.innerText);
    const enVivo = /EN VIVO/i.test(raiz.innerText);
    return { dePagina, fuera: fuera.slice(0, 5), cortados: cortados.slice(0, 5), enIngles, enVivo };
  }, selRaiz);
}

const navegador = await chromium.launch();
let fallas = 0, total = 0;

async function vista(w, h, nombre, qCalcula, pasos, { raiz = '#cuerpo', ficha = false } = {}) {
  const pagina = await navegador.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errores = [];
  pagina.on('pageerror', (e) => errores.push(e.message));
  pagina.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errores.push(m.text()); });
  await pagina.route(/tile\.openstreetmap\.org/, (r) => r.abort());   // sin red: el mapa queda liso, las líneas y los pines sí se ven
  await pagina.goto(ficha ? urlFicha : urlCalcula(qCalcula));
  if (!ficha) await pagina.waitForFunction('window.__listo === true', null, { timeout: 8000 });
  await pasos(pagina);
  await pagina.waitForTimeout(350);
  const m = await medir(pagina, raiz);
  const ok = m.dePagina <= 0 && !m.fuera.length && !m.cortados.length && !errores.length && !m.enVivo && !m.enIngles;
  total++; if (!ok) fallas++;
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre} ${w}x${h}`, ok ? '' : JSON.stringify({ ...m, errores }));
  if (w !== 320) await pagina.screenshot({ path: join(salida, `${nombre}-${w}x${h}.jpg`), type: 'jpeg', quality: 82 });
  else await pagina.screenshot({ path: join(salida, `${nombre}-${w}x${h}.jpg`), type: 'jpeg', quality: 70 });
  await pagina.close();
}

const ir = (sel) => async (p) => { await p.locator(sel).first().scrollIntoViewIfNeeded(); };
const escribir = async (p, t) => { await p.locator('#calc-destino').fill(t); };
const ejemplo = async (p, i) => { await p.locator(`[data-ej="${i}"]`).click(); };
async function aRuta(p, i) { await p.locator('.calc-parada').click(); await p.locator(`[data-ruta="${i}"]`).click(); }
async function otraSalida(p, texto) {
  await p.locator('[data-acc="otro"]').click(); await p.locator('#calc-origen').fill(texto);
  await p.locator('[data-o]').first().click();
}

for (const [w, h] of (process.env.SOLO === 'ficha' ? [] : TAMANOS)) {
  // 1. Buscar: se escribe el destino y salen los lugares guardados
  await vista(w, h, 'calcula-1-buscar', '', async (p) => { await escribir(p, 'plaza'); });
  // 2. Resultado A: UNA parada; al tocarla, las rutas que pasan ahí
  await vista(w, h, 'calcula-2-resultado-A', '', async (p) => { await ejemplo(p, 0); await p.locator('.calc-parada').click(); await ir('.calc-parada')(p); });
  // 3. Indicaciones B con la ruta elegida (R14)
  await vista(w, h, 'calcula-3-indicaciones-B', '?hora=10:00', async (p) => { await ejemplo(p, 0); await aRuta(p, 0); await ir('.calc-pasos')(p); });
  // 4. Siguiente camión C (≈ N min ESTIMADO · EJEMPLO)
  await vista(w, h, 'calcula-4-siguiente-C', '?hora=10:00', async (p) => { await ejemplo(p, 0); await aRuta(p, 0); await ir('.calc-sig')(p); });
  // 5. Sin número: ruta con dato por capturar (R2) y fuera de horario (R14 a las 23:30)
  await vista(w, h, 'calcula-5-por-capturar', '?hora=10:00', async (p) => {
    await otraSalida(p, 'centro'); await escribir(p, 'pedregoso'); await p.locator('.calc-lugar').first().click();
    await aRuta(p, 0); await ir('.calc-sig')(p);
  });
  await vista(w, h, 'calcula-6-fuera-horario', '?hora=23:30', async (p) => { await ejemplo(p, 0); await aRuta(p, 0); await ir('.calc-sig')(p); });
  // 7. Sin ruta directa: se dice, no se inventa transbordo
  await vista(w, h, 'calcula-7-sin-directa', '', async (p) => {
    await otraSalida(p, 'loma alta'); await escribir(p, 'central de autobuses'); await p.locator('.calc-lugar').first().click();
  });
}
const SOLO = process.env.SOLO || '';   // SOLO=calcula o SOLO=ficha para correr una parte
for (const [w, h] of (SOLO === 'calcula' ? [] : TAMANOS)) {
  await vista(w, h, 'ficha-1-arriba', '', async () => {}, { raiz: 'body', ficha: true });
  await vista(w, h, 'ficha-2-rutas', '', async (p) => { await p.locator('[data-ruta="U-011"]').first().scrollIntoViewIfNeeded(); }, { raiz: 'body', ficha: true });
  await vista(w, h, 'ficha-3-texto', '', async (p) => {
    await p.locator('[data-ruta="U-001"] input[data-campo="unidades"]').first().fill('4');
    await p.locator('#copiar').click(); await p.locator('#salida-texto').scrollIntoViewIfNeeded();
  }, { raiz: 'body', ficha: true });
}
// ── Compatibilidad: el módulo corre sin cambios con los tres archivos de datos (CONTRATO.md) ──
if (SOLO !== 'ficha') {
  for (const [dato, q] of [['prueba-calcula.js', ''], ['piloto.js', '?datos=piloto'], ['rutas-trazos.js', '?datos=trazos']]) {
    const pagina = await navegador.newPage({ viewport: { width: 390, height: 844 } });
    const errores = [];
    pagina.on('pageerror', (e) => errores.push(e.message));
    await pagina.route(/tile\.openstreetmap\.org/, (r) => r.abort());
    await pagina.goto(urlCalcula(q + (q ? '&' : '?') + 'hora=10:00'));
    await pagina.waitForFunction('window.__listo === true', null, { timeout: 8000 });
    const n = await pagina.evaluate(() => window.SJDR_RUTAS.rutas.length);
    const hayEjemplo = await pagina.locator('[data-ej]').count();
    let siguiente = 'sin ejemplo directo';
    if (hayEjemplo) {
      await pagina.locator('[data-ej="0"]').click(); await pagina.locator('.calc-parada').click();
      await pagina.locator('[data-ruta]').first().click();
      siguiente = (await pagina.locator('.calc-sig').first().innerText()).replace(/\s+/g, ' ').slice(0, 70);
    }
    const ok = !errores.length && n > 0;
    total++; if (!ok) fallas++;
    console.log(`${ok ? 'ok   ' : 'FALLA'} datos ${dato}: ${n} rutas, ejemplos ofrecidos ${hayEjemplo}, «${siguiente}»`, errores.length ? JSON.stringify(errores) : '');
    await pagina.close();
  }
}

// ── Reloj: el siguiente camión se recalcula solo cada 15 s con la hora que da opts.ahora (función) ──
if (SOLO !== 'ficha') {
  const pagina = await navegador.newPage({ viewport: { width: 390, height: 844 } });
  const errores = [];
  pagina.on('pageerror', (e) => errores.push(e.message));
  await pagina.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await pagina.goto(urlCalcula('?hora=10:00'));
  await pagina.waitForFunction('window.__listo === true', null, { timeout: 8000 });
  await pagina.locator('[data-ej="1"]').click(); await pagina.locator('.calc-parada').click(); await pagina.locator('[data-ruta]').first().click();
  const num = async () => Number(/≈ (\d+) min/.exec(await pagina.locator('.calc-sig-num').innerText())[1]);
  const rangoTxt = (await pagina.locator('.calc-sig .calc-nota').innerText());
  const antes = await num();
  await pagina.evaluate(() => { window.__hora = '10:05'; });      // el reloj avanza 5 min
  const inmediato = await num();
  await pagina.waitForTimeout(16500);                               // pasa un ciclo de 15 s
  const despues = await num();
  const ok = inmediato === antes && despues === antes - 5 && /0–31 min/.test(rangoTxt) && !errores.length;
  total++; if (!ok) fallas++;
  console.log(`${ok ? 'ok   ' : 'FALLA'} reloj: 10:00 → ≈ ${antes} min; reloj a 10:05 sin esperar → ≈ ${inmediato}; a los 16.5 s → ≈ ${despues} (esperado ${antes - 5}); rango «${rangoTxt.slice(0, 40)}»`, errores.length ? JSON.stringify(errores) : '');
  await pagina.close();
}

// ── Prueba de uso en WebKit con iPhone 13, solo con toques (lección 5): como si fuera Miguel ──
if (SOLO !== 'ficha') {
  const wk = await webkit.launch();
  const ctx = await wk.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  await p.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const pasos = [];
  const paso = async (nombre, fn) => { try { const extra = await fn(); pasos.push([true, nombre, extra || '']); } catch (e) { pasos.push([false, nombre, String(e.message).split('\n')[0]]); } };
  const tocar = async (sel) => {
    const l = p.locator(sel).first();
    await l.scrollIntoViewIfNeeded();
    const caja = await l.boundingBox();
    if (!caja || caja.height < 40 || caja.width < 40) throw new Error(`zona táctil chica (${caja && Math.round(caja.width)}×${caja && Math.round(caja.height)}) en ${sel}`);
    await l.tap();
  };
  await p.goto(urlCalcula('?hora=10:00'));
  await p.waitForFunction('window.__listo === true', null, { timeout: 8000 });
  await paso('1. Abrir la página: se ve «¿A dónde quieres ir?» y de dónde sales', async () => {
    const t = await p.locator('.calc').innerText();
    if (!/¿A dónde quieres ir\?/i.test(t) || !/Sales de/i.test(t)) throw new Error('faltan textos'); });
  await paso('2. Tocar el campo y escribir «centro»', async () => { await tocar('#calc-destino'); await p.keyboard.type('centro', { delay: 40 }); await p.waitForSelector('.calc-lugar'); return (await p.locator('.calc-lugar').count()) + ' lugares'; });
  await paso('3. Tocar el lugar «Centro» de la lista', async () => { await tocar('.calc-lugar >> nth=0'); await p.waitForSelector('.calc-parada'); return (await p.locator('.calc-parada b').innerText()); });
  await paso('4. Se ve UNA sola parada recomendada', async () => { const n = await p.locator('.calc-parada').count(); if (n !== 1) throw new Error('paradas: ' + n); });
  await paso('5. Tocar la parada: salen las rutas que pasan ahí', async () => { await tocar('.calc-parada'); await p.waitForSelector('.calc-ruta'); return (await p.locator('.calc-ruta').allInnerTexts()).map((t) => t.split('\n')[0]).join(', '); });
  await paso('6. Tocar la ruta: sale su información y las indicaciones completas (bajarse y caminar)', async () => {
    await tocar('.calc-ruta >> nth=0'); await p.waitForSelector('.calc-ficha');
    const t = await p.locator('.calc-pasos').innerText();
    if (!/Bájate/.test(t) || !/Camina \d+ m/.test(t)) throw new Error('faltan indicaciones: ' + t.replace(/\s+/g, ' ')); });
  await paso('7. La ruta se pidió al mapa (irARuta con ruta, sentido y orden)', async () => { const r = await p.evaluate(() => window.__ultimaRuta); if (!r || !r.route_id) throw new Error('irARuta no se llamó'); return JSON.stringify(r); });
  await paso('8. Se ve el siguiente camión «≈ N min» con ESTIMADO y EJEMPLO', async () => {
    const t = (await p.locator('.calc-sig-num').innerText()).replace(/\s+/g, ' ');
    if (!/≈ \d+ min/.test(t) || !/ESTIMADO/.test(t) || !/EJEMPLO/.test(t)) throw new Error(t); return t; });
  await paso('9. Se puede abrir «¿Cómo se calcula?» con un toque', async () => { await tocar('.calc-formula summary'); if (!(await p.locator('.calc-formula li').first().isVisible())) throw new Error('no se abrió'); });
  await paso('10. Borrar el destino con la X y volver a empezar', async () => { await tocar('.calc-quitar'); await p.waitForSelector('[data-ej]'); });
  await p.screenshot({ path: join(salida, 'calcula-iphone13-webkit.jpg'), type: 'jpeg', quality: 80 });
  for (const [ok, n, x] of pasos) console.log(`${ok ? 'ok   ' : 'FALLA'} iPhone 13 WebKit · ${n}${x ? ' → ' + x : ''}`);
  const malos = pasos.filter((x) => !x[0]).length + errores.length;
  total++; if (malos) fallas++;
  console.log(`WebKit iPhone 13: ${pasos.length - pasos.filter((x) => !x[0]).length} de ${pasos.length} pasos; errores de página: ${errores.length}`, errores.length ? JSON.stringify(errores) : '');
  await wk.close();
}

await navegador.close();
console.log(`vistas ${total}, fallas ${fallas}`);
console.log(fallas ? `fail ${fallas}` : 'fail 0');
process.exitCode = fallas ? 1 : 0;
