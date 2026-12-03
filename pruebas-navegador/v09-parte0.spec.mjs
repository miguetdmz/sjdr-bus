// D-77 v0.9 parte 0 · consistencia del lote 1: la ficha de parada y el mapa muestran lo mismo que la maqueta aprobada
// (docs/maquetas/integral, vista «parada», 11:55 del 27 nov 2026). Dos cosas que la maqueta tiene y se comprobaron:
//  (a) la ficha de parada trae los DOS enlaces, «¿Cómo se calcula?» y «¿Qué lo mueve?»;
//  (b) con la ficha de parada abierta el camión ESTIMADO sigue en el mapa (a esa hora, R1 ida: 1 camión), a la vista y
//      sin quedar bajo la ficha.
import { test, expect } from '@playwright/test';
import { elegirRuta } from './ayuda.mjs';
import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';

async function conParada(page, n = 5) {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, '11:55', { corre: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await elegirRuta(page, 'U-001');
  await page.keyboard.press('Escape');
  await mapaQuieto(page);
  await page.locator('.leaflet-marker-icon.parada-num', { hasText: new RegExp(`^${n}$`) }).dispatchEvent('click');
  await expect(page.locator('#ficha-est')).toBeVisible();
}

test('p0-a: la ficha de parada trae «¿Cómo se calcula?» y «¿Qué lo mueve?», y el segundo abre su explicación', async ({ page }) => {
  await conParada(page);
  const f = page.locator('#ficha-est');
  await expect(f.getByRole('button', { name: '¿Cómo se calcula?' })).toBeVisible();
  const mueve = f.getByRole('button', { name: '¿Qué lo mueve?' });
  await expect(mueve).toBeVisible();
  await mueve.click();
  await expect(f.locator('#mueve-texto')).toBeVisible();
  await expect(f.locator('#mueve-texto')).toContainText('no hay GPS en el camión');
});

test('p0-b: con la ficha de parada abierta el camión ESTIMADO sigue a la vista en el mapa y no queda bajo la ficha', async ({ page }) => {
  await conParada(page);
  const bus = page.locator('.bus-mapa');
  await expect(bus).toHaveCount(1);
  await expect(bus).toBeVisible();
  await expect(bus).toContainText('R1 · ESTIMADO');
  const [b, f, m] = await Promise.all([bus.boundingBox(), page.locator('#ficha-est').boundingBox(), page.locator('#mapa').boundingBox()]);
  expect(b.y + b.height, 'el camión queda encima de la ficha').toBeLessThanOrEqual(f.y);
  expect(b.x >= m.x && b.x + b.width <= m.x + m.width, 'el camión queda dentro del mapa').toBe(true);
  expect(b.y >= m.y, 'el camión queda dentro del mapa').toBe(true);
});
