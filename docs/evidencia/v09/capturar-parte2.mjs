// Capturas de la parte 2 (ficha de parada con «próximo camión»): la app contra la maqueta, 390x844 y 1280x800.
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
// Con el mapa lejos las áreas de toque de 44 px se encimarían: se despacha el clic en la parada pedida.
const tocarParada = async (p, n) => { await p.locator('.leaflet-marker-icon.parada-num', { hasText: new RegExp(`^${n}$`) }).dispatchEvent('click'); await p.waitForTimeout(900); };
const sinDato = async (page) => page.route('**/datos/estimador.json', async (r) => { const res = await r.fetch(); const j = await res.json(); j.rutas['U-001'].unidades = { valor: null, tipo: 'POR CAPTURAR' }; await r.fulfill({ response: res, json: j }); });
const casos = [
  ['parada', 'parada', null, async (p) => { await elegirRutaApp(p, 'U-001', { menu: false }); await tocarParada(p, 5); }],
  ['formula', 'formula', null, async (p) => { await elegirRutaApp(p, 'U-001', { menu: false }); await tocarParada(p, 5); await p.locator('#boton-formula').click(); await p.waitForTimeout(400); }],
  ['sin-dato', 'sin-dato', sinDato, async (p) => { await elegirRutaApp(p, 'U-001', { menu: false }); await tocarParada(p, 5); }],
];
const solo = process.argv[2];
for (const [ancho, alto] of [[390, 844], [1280, 800]]) {
  for (const [nombre, vista, antes, accion] of casos) {
    if (solo && solo !== nombre) continue;
    const a = await abrirApp({ ancho, alto, preparar: antes });
    await accion(a.page);
    await a.page.evaluate(() => document.activeElement?.blur());
    await a.page.screenshot({ path: `${sal}parte-2-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await a.navegador.close();
    const m = await abrirMaqueta(vista, { ancho, alto });
    await m.page.screenshot({ path: `${sal}maqueta-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await m.navegador.close();
  }
}
console.log('listo');
