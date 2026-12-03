// Capturas de la parte 5 («Calcula tu ruta»): la app contra la maqueta, 390x844, 1280x800 y 320x640, con las mismas acciones.
// En la maqueta la salida por omisión es la ubicación de EJEMPLO (Pedregoso); en la app no hay: se usa el ejemplo calculado
// (Granjas Banthí → Centro) o se elige la salida, igual en las dos.
import { abrirApp, abrirMaqueta, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const menuCalcula = async (p) => { await p.locator('#boton-menu').click(); await p.locator('#pestana-calcula').click(); await p.waitForSelector('#calc-destino'); };
const ejemplo = async (p, i) => { await p.locator(`[data-ej="${i}"]`).click(); };
const aRuta = async (p, i) => { await p.locator('.calc-parada').click(); await p.locator(`[data-ruta="${i}"]`).click(); await p.waitForTimeout(900); };
const casos = [
  ['1-buscar', '10:00', async (p) => { await p.locator('#calc-destino').fill('plaza'); }],
  ['2-resultado-A', '10:00', async (p) => { await ejemplo(p, 0); await p.locator('.calc-parada').click(); }],
  ['3-indicaciones-B', '10:00', async (p) => { await ejemplo(p, 0); await aRuta(p, 0); }],
  ['6-fuera-horario', '23:30', async (p) => { await ejemplo(p, 0); await aRuta(p, 0); }],
];
const solo = process.argv[2];
for (const [ancho, alto] of [[390, 844], [1280, 800], [320, 640]]) {
  for (const [nombre, hora, accion] of casos) {
    if (solo && solo !== nombre) continue;
    const a = await abrirApp({ ancho, alto, hora });
    await menuCalcula(a.page);
    await accion(a.page);
    await a.page.addStyleTag({ content: '.px-bus{animation:none!important;transform:translateX(22px)!important;opacity:1!important}' });
    await a.page.evaluate(() => document.activeElement?.blur());
    await a.page.screenshot({ path: `${sal}parte-5-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 85 });
    await a.navegador.close();
    const m = await abrirMaqueta(`calcula&hora=${hora}`, { ancho, alto, hora });
    await accion(m.page);
    await m.page.addStyleTag({ content: '.px-bus{animation:none!important;transform:translateX(22px)!important;opacity:1!important}' });
    await m.page.evaluate(() => document.activeElement?.blur());
    await m.page.screenshot({ path: `${sal}maqueta-parte5-${nombre}-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 85 });
    await m.navegador.close();
  }
}
console.log('listo');
