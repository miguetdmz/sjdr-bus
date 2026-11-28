// Capturas de la parte 3 (autobús y su ficha compacta): la app contra la maqueta, 390x844 y 1280x800.
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const conBus = async (p) => { await elegirRutaApp(p, 'U-001', { menu: false }); await p.locator('.bus-mapa').first().waitFor(); await p.waitForTimeout(700); };
const casos = [
  ['autobus', 'autobus', async (p) => { await conBus(p); await p.locator('.bus-mapa').first().click(); await p.waitForTimeout(600); }],
  ['autobus-mueve', 'autobus-mueve', async (p) => { await conBus(p); await p.locator('.bus-mapa').first().click(); await p.locator('#boton-mueve').click(); await p.waitForTimeout(500); }],
  ['mapa', 'ruta-mapa', async (p) => { await conBus(p); }],
];
const solo = process.argv[2];
for (const [ancho, alto] of [[390, 844], [1280, 800]]) {
  for (const [nombre, vista, accion] of casos) {
    if (solo && solo !== nombre) continue;
    const a = await abrirApp({ ancho, alto });
    await accion(a.page);
    await a.page.evaluate(() => document.activeElement?.blur());
    await a.page.screenshot({ path: `${sal}parte-3-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await a.navegador.close();
    const m = await abrirMaqueta(vista, { ancho, alto });
    await m.page.screenshot({ path: `${sal}maqueta-${nombre === 'mapa' ? 'mapa-bus' : nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await m.navegador.close();
  }
}
console.log('listo');
