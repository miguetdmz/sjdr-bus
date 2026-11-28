// Capturas de la parte 4 (lista de paradas vertical): la app contra la maqueta, 390x844 y 1280x800.
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const casos = [
  ['lista', 'ruta', async (p) => { await elegirRutaApp(p, 'U-001'); }],
  ['lista-regreso', 'ruta-regreso', async (p) => { await elegirRutaApp(p, 'U-001'); await p.locator('#segmento label').nth(1).click(); await p.waitForTimeout(600); }],
  ['lista-sin-trazo', 'sin-trazo', async (p) => { await elegirRutaApp(p, 'I-062'); }],
  ['lista-final', null, async (p) => { await elegirRutaApp(p, 'U-001'); await p.locator('.detalle-pie').scrollIntoViewIfNeeded(); await p.waitForTimeout(300); }],
];
const solo = process.argv[2];
for (const [ancho, alto] of [[390, 844], [1280, 800]]) {
  for (const [nombre, vista, accion] of casos) {
    if (solo && solo !== nombre) continue;
    const a = await abrirApp({ ancho, alto });
    await accion(a.page);
    await a.page.screenshot({ path: `${sal}parte-4-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await a.navegador.close();
  }
}
console.log('listo');
