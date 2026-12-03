// Capturas de la parte 0 (consistencia del lote 1): la ficha de parada de la app contra la de la maqueta, a la MISMA hora fija
// (11:55 del 27 nov 2026), 390x844 y 1280x800. Salida: parte-0-parada-* y maqueta-parte0-parada-*.
import { abrirApp, abrirMaqueta, elegirRutaApp, RAIZ } from './lib.mjs';
const sal = `${RAIZ}docs/evidencia/v09/capturas/`;
const tocarParada = async (p, n) => { await p.locator('.leaflet-marker-icon.parada-num', { hasText: new RegExp(`^${n}$`) }).dispatchEvent('click'); await p.waitForTimeout(900); };
for (const [ancho, alto] of [[390, 844], [1280, 800]]) {
  const a = await abrirApp({ ancho, alto });
  await elegirRutaApp(a.page, 'U-001', { menu: false });
  await tocarParada(a.page, 5);
  await a.page.evaluate(() => document.activeElement?.blur());
  await a.page.screenshot({ path: `${sal}parte-0-parada-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
  await a.navegador.close();
  const m = await abrirMaqueta('parada', { ancho, alto });
  await m.page.screenshot({ path: `${sal}maqueta-parte0-parada-${ancho}x${alto}.jpg`, type: 'jpeg', quality: 88 });
  await m.navegador.close();
}
console.log('listo');
