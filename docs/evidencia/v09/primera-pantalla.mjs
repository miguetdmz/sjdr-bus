// Primera pantalla en teléfono (D-53, cambiada por D-79): la app de ahora contra v0.8 (main, 603a63c) construida aparte.
// 390 × 844, con la bienvenida cerrada (como la ve quien ya la leyó) y con la bienvenida abierta (primera visita), teselas bloqueadas,
// sin ubicación. D-79 aprobó UN solo cambio: la pastilla «Activa tu ubicación» bajo el buscador. Aquí se mide píxel por píxel:
//   · FUERA de la caja de la pastilla (la caja + 40 px de margen por su sombra) la diferencia debe ser 0;
//   · además se informa cuántos píxeles difieren fuera de la caja SIN margen (solo la sombra de la pastilla);
//   · con la bienvenida abierta (primera visita) también se excluyen los 3 círculos numerados de «Así funciona», que cambian a
//     tres tonos por el ajuste 4.2 de D-77 (aprobado en la maqueta); fuera de eso la diferencia debe ser 0.
// Uso: V08_URL=http://localhost:4319/ APP_URL=http://localhost:4318/ node docs/evidencia/v09/primera-pantalla.mjs
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { RAIZ } from './lib.mjs';

const V08 = process.env.V08_URL ?? 'http://localhost:4319/';
const APP = process.env.APP_URL ?? 'http://localhost:4318/';
const MARGEN_SOMBRA = 40; // 0 10px 30px de sombra de la pastilla: 30 de difuminado + 10 de desplazamiento
const navegador = await chromium.launch();
async function captura(url, bienvenidaCerrada) {
  const ctx = await navegador.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'es-MX', serviceWorkers: 'block',
    storageState: bienvenidaCerrada ? { cookies: [], origins: [{ origin: new URL(url).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } : undefined,
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const png = await page.screenshot();
  const pastilla = await page.locator('#cercana-pill').boundingBox().catch(() => null);
  const circulos = bienvenidaCerrada ? [] : await page.locator('#bienvenida .pasos .num').evaluateAll((es) => es.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  await ctx.close();
  return { png, pastilla, circulos };
}
// Compara dos PNG en una página (canvas): cuenta los píxeles distintos fuera de una caja.
const comparador = await navegador.newPage();
async function comparar(a, b, caja, circulos) {
  return comparador.evaluate(async ({ a, b, caja, circulos }) => {
    const cargar = (b64) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = `data:image/png;base64,${b64}`; });
    const [ia, ib] = await Promise.all([cargar(a), cargar(b)]);
    const dato = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); };
    const da = dato(ia), db = dato(ib);
    let fuera = 0, dentro = 0, fueraSinMargen = 0, enCirculos = 0;
    for (let y = 0; y < da.height; y++) for (let x = 0; x < da.width; x++) {
      const k = (y * da.width + x) * 4;
      const igual = da.data[k] === db.data[k] && da.data[k + 1] === db.data[k + 1] && da.data[k + 2] === db.data[k + 2] && da.data[k + 3] === db.data[k + 3];
      if (igual) continue;
      const enCaja = (m) => x >= caja.x - m && x <= caja.x + caja.width + m && y >= caja.y - m && y <= caja.y + caja.height + m;
      if (circulos.some((c) => x >= c.x - 1 && x <= c.x + c.width + 1 && y >= c.y - 1 && y <= c.y + c.height + 1)) { enCirculos++; continue; }
      if (enCaja(caja.margen)) dentro++; else fuera++;
      if (!enCaja(0)) fueraSinMargen++;
    }
    return { ancho: da.width, alto: da.height, fuera, dentro, fueraSinMargen, enCirculos };
  }, { a: a.toString('base64'), b: b.toString('base64'), caja, circulos });
}
let todoIgual = true;
for (const [nombre, cerrada] of [['bienvenida-cerrada', true], ['bienvenida-abierta', false]]) {
  const v = await captura(V08, cerrada), n = await captura(APP, cerrada);
  writeFileSync(`${RAIZ}docs/evidencia/v09/capturas/primera-${nombre}-v08.png`, v.png);
  writeFileSync(`${RAIZ}docs/evidencia/v09/capturas/primera-${nombre}-ahora.png`, n.png);
  if (!n.pastilla) { console.log(`${nombre}: la app no muestra la pastilla «Activa tu ubicación» (D-79)`); todoIgual = false; continue; }
  const r = await comparar(v.png, n.png, { ...n.pastilla, margen: MARGEN_SOMBRA }, n.circulos);
  const ok = r.fuera === 0;
  todoIgual &&= ok;
  console.log(`${nombre}: pastilla en x ${Math.round(n.pastilla.x)}–${Math.round(n.pastilla.x + n.pastilla.width)}, y ${Math.round(n.pastilla.y)}–${Math.round(n.pastilla.y + n.pastilla.height)} (${r.ancho}×${r.alto}); píxeles distintos FUERA de la caja + ${MARGEN_SOMBRA} px: ${r.fuera}; dentro: ${r.dentro}; fuera de la caja sin margen (sombra): ${r.fueraSinMargen}; en los 3 círculos de «Así funciona» (ajuste 4.2): ${r.enCirculos} → ${ok ? '0 FUERA: IDÉNTICA salvo la pastilla' : 'DISTINTA'}`);
}
await navegador.close();
process.exit(todoIgual ? 0 : 1);
