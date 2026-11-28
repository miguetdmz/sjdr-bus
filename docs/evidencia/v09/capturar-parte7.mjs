// Capturas de la parte 7 (D-79 «Tu parada más cercana»): la app contra la maqueta, en las mismas vistas, 390x844, 1280x800 y 844x390.
// La app usa la geolocalización emulada de Playwright con la misma coordenada de la maqueta [20.38529, -99.96639].
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const sinDato = (page) => page.route('**/datos/estimador.json', async (r) => { const res = await r.fetch(); const j = await res.json(); for (const id of ['U-001', 'U-011', 'U-014']) j.rutas[id].unidades = { valor: null, tipo: 'POR CAPTURAR' }; await r.fulfill({ response: res, json: j }); });
const esperaCapsula = (p) => p.locator('#cercana[data-estado="con"] .cn-caja').waitFor({ state: 'visible' });
const casos = [
  // [nombre, vista maqueta, ubicación en la app, preparar, acción en la app]
  ['sin', 'cercana-sin', false, null, async () => {}],
  ['capsula', 'cercana', true, null, async (p) => { await esperaCapsula(p); await p.waitForTimeout(700); }],
  ['tablero', 'cercana-tablero', true, null, async (p) => { await esperaCapsula(p); await p.locator('#cercana-cab').click(); await p.waitForTimeout(1400); }],
  ['sin-dato', 'cercana-sin-dato', true, sinDato, async (p) => { await esperaCapsula(p); await p.locator('#cercana-cab').click(); await p.waitForTimeout(1400); }],
  ['ruta', 'cercana-tablero&ruta=U-001', true, null, async (p) => { await esperaCapsula(p); await elegirRutaApp(p, 'U-001', { menu: false }); await p.locator('#cercana-cab').click(); await p.waitForTimeout(1600); }],
];
const solo = process.argv[2];
for (const [ancho, alto] of [[390, 844], [1280, 800], [844, 390]]) {
  for (const [nombre, vista, ubicacion, preparar, accion] of casos) {
    if (solo && solo !== nombre) continue;
    const a = await abrirApp({ ancho, alto, ubicacion, preparar });
    await accion(a.page);
    await a.page.evaluate(() => document.activeElement?.blur());
    await a.page.screenshot({ path: `${sal}parte-7-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await a.navegador.close();
    const m = await abrirMaqueta(vista, { ancho, alto });
    await m.page.waitForTimeout(1200);
    await m.page.evaluate(() => document.activeElement?.blur());
    await m.page.screenshot({ path: `${sal}maqueta-parte7-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await m.navegador.close();
  }
}
console.log('listo');
