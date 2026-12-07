// Pilar 5B del Plan de Control: «Calcula tu ruta» y «Tu parada más cercana».
// Verifica en móvil (390 × 844): planear un viaje directo y verlo en el mapa, y consultar
// llegadas cercanas con GPS simulado sin errores JS ni red externa.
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

  // Elegir la ruta directa recomendada (p. ej. R14) y verificar detalle + trazo en el mapa.
  const primeraDirecta = page.locator('[data-r="r-directas"] button').first();
  await expect(primeraDirecta).toBeVisible();
  await primeraDirecta.click();

  await expect(page.locator('[data-r="ruta-recomendada"]')).toBeVisible();
  await expect(page.locator('[data-r="ruta-recomendada"]')).toContainText('ESTIMADO');
  await expect(page.locator('.leaflet-overlay-pane path').first()).toBeVisible();

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
});

test('recorrido B2: «Tu parada más cercana» con GPS simulado muestra llegadas ESTIMADO', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'es-MX',
    permissions: ['geolocation'],
    geolocation: UBICACION_PEDREGOSO,
    storageState: {
      cookies: [],
      origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }],
    },
  });
  const page = await context.newPage();
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  const cercana = page.locator('#cercana');
  await expect(cercana).toBeVisible();
  await expect(cercana).toContainText(/ESTIMADO|EJEMPLO/);
  await expect(cercana).toContainText(/min|llegando/);

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
  await context.close();
});
