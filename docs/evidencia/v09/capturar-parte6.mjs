// Capturas de la parte 6 (cabecera de computadora, icono nuevo, «Así funciona» en tres tonos, búsqueda en teléfonos angostos):
// la app contra la maqueta, en la misma vista y a la misma hora fija.
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const casos = [
  // [nombre, vista maqueta, bienvenida cerrada en la app, tamaños, acción en la app]
  ['inicio', 'inicio', true, [[1280, 800], [390, 844], [360, 740], [320, 640]], async () => {}],
  ['bienvenida', 'bienvenida', false, [[1280, 800], [390, 844]], async () => {}],
  ['menu', 'menu', true, [[1280, 800]], async (p) => { await p.locator('#boton-menu').click(); await p.waitForTimeout(700); }],
  ['ruta', 'ruta', true, [[1280, 800]], async (p) => { await elegirRutaApp(p, 'U-001'); }],
];
const solo = process.argv[2];
for (const [nombre, vista, cerrada, tamanos, accion] of casos) {
  if (solo && solo !== nombre) continue;
  for (const [ancho, alto] of tamanos) {
    const a = await abrirApp({ ancho, alto, bienvenida: cerrada });
    await accion(a.page);
    await a.page.waitForTimeout(500);
    await a.page.evaluate(() => document.activeElement?.blur());
    await a.page.screenshot({ path: `${sal}parte-6-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await a.navegador.close();
    const m = await abrirMaqueta(vista, { ancho, alto });
    await m.page.evaluate(() => document.activeElement?.blur());
    await m.page.screenshot({ path: `${sal}maqueta-parte6-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
    await m.navegador.close();
  }
}
console.log('listo');
