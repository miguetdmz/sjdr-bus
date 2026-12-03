// Capturas de la parte 1 (rutas punteadas): la app contra la maqueta, a 390x844 y 1280x800.
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const tam = [[390, 844], [1280, 800]];
const casos = [
  ['ruta', 'ruta', async (p) => { await elegirRutaApp(p, 'U-001'); }],
  ['ruta-mapa', 'ruta-mapa', async (p) => { await elegirRutaApp(p, 'U-001', { menu: false }); }],
  ['ruta-regreso', 'ruta-regreso', async (p) => { await elegirRutaApp(p, 'U-001'); await p.locator('#segmento label').nth(1).click(); await p.waitForTimeout(700); }],
  ['ruta-trazo', 'ruta-trazo', async (p) => { await elegirRutaApp(p, 'U-001'); await p.locator('#boton-trazo').click(); }],
  ['sin-trazo', 'sin-trazo', async (p) => { await elegirRutaApp(p, 'I-062'); }],
];
const solo = process.argv[2];
for (const [ancho, alto] of tam) {
  for (const [nombre, vista, accion] of casos) {
    if (solo && solo !== nombre) continue;
    const a = await abrirApp({ ancho, alto });
    await accion(a.page);
    await a.page.screenshot({ path: `${sal}parte-1-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await a.navegador.close();
    const m = await abrirMaqueta(vista, { ancho, alto });
    await m.page.screenshot({ path: `${sal}maqueta-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await m.navegador.close();
  }
}
console.log('listo');
