// D-83 · cierre de v0.9 (2 dic 2026). Con la hora congelada Leaflet no anima el mapa (usa `new Date()`), así que p2-i medía un
// mapa quieto y nunca probó que el mapa se recorre. Aquí el reloj corre y la parada se pone a propósito donde abrirá la ficha
// (teléfono parado) o bajo la barra (acostado): al tocarla, el mapa debe recorrerse y dejarla a la vista.
// Evidencia y validación con el defecto puesto: docs/evidencia/v09-github/.
import { test, expect } from '@playwright/test';
import { elegirRuta } from './ayuda.mjs';
import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const choca = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

// Lugar de la parada antes de tocarla: parado, abajo, donde abrirá la ficha (arriba del aviso de la ruta); acostado, a la
// izquierda, donde abrirá la ficha (va a la izquierda, D-80 H-12): el mapa debe recorrerla a la derecha de la ficha.
for (const [nombre, v, destinoX, destinoY] of [
  ['390 × 844', { width: 390, height: 844 }, 195, 844 - 180],
  ['320 × 658', { width: 320, height: 658 }, 160, 658 - 180],
  ['acostado 844 × 280', { width: 844, height: 280 }, 170, 150],
]) {
  test(`c-01 ${nombre}: la parada tocada donde abrirá la ficha queda a la vista: el mapa se recorre`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: v, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'es-MX', serviceWorkers: 'block',
      storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
    });
    await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
    const page = await ctx.newPage();
    await fijarHora(page, '11:55', { corre: true });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await elegirRuta(page, 'U-001');
    await page.keyboard.press('Escape');
    await mapaQuieto(page);
    const marca = page.locator('.leaflet-marker-icon.parada-num', { hasText: /^5$/ });
    // Se arrastra el mapa (como una persona) para dejar la parada 5 en el lugar que se quiere probar.
    const a = await marca.boundingBox();
    const desdeX = v.width / 2;
    const desdeY = v.height / 2;
    const ax = a.x + a.width / 2;
    const ay = a.y + a.height / 2;
    await page.mouse.move(desdeX, desdeY);
    await page.mouse.down();
    await page.mouse.move(desdeX + (destinoX - ax), desdeY + (destinoY - ay), { steps: 12 });
    await page.waitForTimeout(400); // quieto antes de soltar: sin inercia, el mapa queda donde se soltó
    await page.mouse.up();
    await mapaQuieto(page);
    const antes = await marca.boundingBox();
    expect(Math.abs(antes.y + antes.height / 2 - destinoY), 'la parada quedó donde se quería antes de tocarla (alto)').toBeLessThan(30);
    expect(Math.abs(antes.x + antes.width / 2 - destinoX), 'la parada quedó donde se quería antes de tocarla (ancho)').toBeLessThan(30);
    // Toque de verdad (abajo y arriba): después de arrastrar, Leaflet ignora un clic suelto hasta el siguiente «abajo».
    await page.mouse.click(antes.x + antes.width / 2, antes.y + antes.height / 2);
    await expect(page.locator('#ficha-est')).toBeVisible();
    await page.waitForTimeout(900);
    await mapaQuieto(page);
    const p = await page.locator('.parada-num.elegida').boundingBox();
    const mapa = await page.locator('#mapa').boundingBox();
    expect(p.y >= mapa.y && p.y + p.height <= mapa.y + mapa.height, 'la parada elegida está dentro del mapa').toBe(true);
    for (const s of ['#ficha-est', '#barra', '.leaflet-control-zoom', '#ubicame']) {
      const b = await page.locator(s).boundingBox();
      if (b) expect(choca(p, b), `la parada elegida no queda bajo ${s}`).toBe(false);
    }
    await ctx.close();
  });
}
