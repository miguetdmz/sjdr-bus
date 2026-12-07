// Pilar 5B del Plan de Control: «Calcula tu ruta» y Bottom Sheet A1 «Cerca de ti» (320 px y 390 px).
import { test, expect } from '@playwright/test';
import { bloquearTeselas, fijarHora, vigilarSalud } from './ayuda.mjs';

const UBICACION_PEDREGOSO = { latitude: 20.38529, longitude: -99.96639 };

test('recorrido B1: planear viaje Granjas Banthí → Centro en «Calcula tu ruta»', async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  await page.locator('#boton-destino').click();
  await expect(page.locator('#modo-calcula')).toBeVisible();

  // Elegir origen manual «Granjas Banthí».
  await page.locator('#calcula-contenedor button[data-acc="otro"]').click();
  await page.locator('#calc-origen').fill('Granjas Banthí');
  await page.locator('[data-r="lista-origen"] button').first().click();

  // Elegir destino «Centro».
  await page.locator('#calc-destino').fill('Centro');
  await page.locator('#calcula-contenedor .calc-lugares button').first().click();

  // Elegir la ruta directa recomendada y verificar detalle + trazo en el mapa.
  const primeraDirecta = page.locator('[data-r="r-directas"] button').first();
  await expect(primeraDirecta).toBeVisible();
  await primeraDirecta.click();

  await expect(page.locator('[data-r="ruta-recomendada"]')).toBeVisible();
  await expect(page.locator('[data-r="ruta-recomendada"]')).toContainText('ESTIMADO');
  await expect(page.locator('.leaflet-overlay-pane path').first()).toBeVisible();

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
});

test('recorrido B2: Bottom Sheet A1 «Cerca de ti» con GPS simulado, cambio de sentido y sin desborde a 320 px', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'es-MX',
    permissions: ['geolocation'],
    geolocation: UBICACION_PEDREGOSO,
  });
  const page = await context.newPage();
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  const hojaCerca = page.locator('#hoja-cerca');
  await expect(hojaCerca).toBeVisible();
  await expect(hojaCerca).toContainText('CERCA DE TI');
  await expect(hojaCerca.locator('.fila-cerca').first()).toContainText(/ESTIMADO|EJEMPLO/);
  await expect(hojaCerca.locator('.fila-cerca').first()).toContainText(/min|llegando/);

  // Expandir el Bottom Sheet y probar el botón de 2 puntos para alternar sentido.
  await hojaCerca.locator('.cerca-manija').click();
  await expect(hojaCerca).toHaveAttribute('data-abierta', 'true');
  const filaConPuntos = hojaCerca.locator('.fila-cerca:has(.puntos-sentido)').first();
  const destinoAntes = await filaConPuntos.locator('.fc-destino').textContent();
  await filaConPuntos.locator('.puntos-sentido').click();
  await expect(filaConPuntos.locator('.fc-destino')).not.toHaveText(destinoAntes ?? '');

  // Verificar sin desborde a 320 px con el Bottom Sheet abierto.
  await page.setViewportSize({ width: 320, height: 664 });
  const desborde = await page.evaluate(() => {
    const h = document.querySelector('#hoja-cerca');
    return {
      doc: document.documentElement.scrollWidth - window.innerWidth,
      hoja: h ? Math.round(h.getBoundingClientRect().right - window.innerWidth) : 0,
    };
  });
  expect(desborde.doc).toBeLessThanOrEqual(1);
  expect(desborde.hoja).toBeLessThanOrEqual(1);

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
  await context.close();
});
