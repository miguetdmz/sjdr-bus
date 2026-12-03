// D-81 · caza de la carrera: N veces el toque a la parada del destino en un teléfono, con distinta espera antes del toque.
// Uso: node docs/maquetas/d81/repetir.mjs <url> <N> [teléfono]
import { webkit, chromium, devices } from '@playwright/test';
import { fijarHora } from '../../../pruebas-navegador/v09-ayuda.mjs';
const [, , url, N = '30', tel = 'iPhone 17 Pro Max'] = process.argv;
const nav = await (devices[tel].defaultBrowserType === 'webkit' ? webkit : chromium).launch();
let mal = 0;
for (let i = 0; i < +N; i++) {
  const ctx = await nav.newContext({ ...devices[tel], serviceWorkers: 'block', timezoneId: 'America/Mexico_City', storageState: { cookies: [], origins: [{ origin: new URL(url).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  await fijarHora(p, '11:55', { corre: false });
  await p.goto(url); await p.waitForLoadState('networkidle');
  await p.locator('#boton-destino').tap(); await p.locator('[data-acc="otro"]').tap(); await p.locator('#calc-origen').fill('loma alta');
  await p.locator('[data-r="lista-origen"] .calc-lugar').first().tap(); await p.locator('#calc-destino').fill('central de autobuses'); await p.locator('.calc-lugares .calc-lugar').first().tap();
  const espera = [0, 60, 150, 300, 600][i % 5]; await p.waitForTimeout(espera);
  await p.locator('.calc-mas > summary').tap(); await p.waitForTimeout(120); await p.locator('.calc-mas > summary').tap(); await p.waitForTimeout(espera);
  await p.locator('[data-acc="parada-destino"]').tap();
  await p.waitForTimeout(1200);
  const c = await p.locator('.leaflet-popup').boundingBox().catch(() => null);
  if (!c || c.y < 60 || c.y + c.height > p.viewportSize().height) { mal++; console.log(`MAL espera ${espera}`, JSON.stringify(c), await p.evaluate(() => { const m = document.querySelector('#mapa'); return JSON.stringify({ alto: m.clientHeight, sc: m.scrollTop, pane: document.querySelector('.leaflet-map-pane').style.transform, win: [innerHeight, scrollY, document.querySelector('.app').scrollTop] }); })); }
  await ctx.close();
}
console.log(`${tel}: ${mal} de ${N} mal`);
await nav.close();
