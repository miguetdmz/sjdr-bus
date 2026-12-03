// v0.9: con el teléfono en otra zona horaria, la app da los mismos números que en San Juan del Río.
// Números esperados: los calculados a mano en v09-parte2 (11:55 en México → 14 min en la parada 5 de la R1).
import { test, expect } from '@playwright/test';
import { elegirRuta } from './ayuda.mjs';
import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const R1 = 'U-001';
async function abrir(page, hhmm) {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, hhmm, { corre: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
}
async function parada5(page) {
  await elegirRuta(page, R1);
  await expect(page.locator('#bus-estado span').first()).toBeAttached();
  const estado = await page.locator('#bus-estado').innerText();
  await page.keyboard.press('Escape');
  await mapaQuieto(page);
  await page.locator('.leaflet-marker-icon.parada-num', { hasText: /^5$/ }).dispatchEvent('click');
  await expect(page.locator('#ficha-est')).toBeVisible();
  return estado;
}

for (const zona of ['America/Mexico_City', 'UTC', 'America/Los_Angeles', 'Europe/Madrid', 'Asia/Tokyo']) {
  test.describe(`teléfono en ${zona}`, () => {
    test.use({ timezoneId: zona });

    test('hora-a: a las 11:55 de México, «≈ 14 min» en la parada 5 de la R1, y el detalle dice 11:55', async ({ page }) => {
      await abrir(page, '11:55');
      expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe(zona);
      const estado = await parada5(page);
      expect(estado).toContain('1 autobús ESTIMADO en este sentido a las 11:55');
      await expect(page.locator('#ficha-est .proximo')).toHaveAttribute('data-proximo', '14');
    });

    test('hora-b: a las 23:30 de México dice «Fuera del horario de servicio»', async ({ page }) => {
      await abrir(page, '23:30');
      await parada5(page);
      await expect(page.locator('#ficha-est .proximo-motivo')).toHaveText('Fuera del horario de servicio (05:30–22:00)');
    });
  });
}
