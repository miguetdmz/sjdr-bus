// Pilar 5A del Plan de Control: recorrido principal del pasajero en «Rutas».
// Verifica en móvil (390 × 844): abrir app, elegir ruta, cambiar de sentido (Ida/Vuelta),
// abrir paradas, tocar una parada y ver el tiempo ESTIMADO y el camión en el mapa, sin errores JS ni red externa.
import { test, expect } from '@playwright/test';
import { bloquearTeselas, elegirRuta, fijarHora, vigilarSalud } from './ayuda.mjs';

test('recorrido A: elegir R1, cambiar sentido, tocar parada y ver estimado sin errores', async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '11:55');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  await expect(page.locator('#mapa')).toBeVisible();
  await expect(page.locator('#pie')).toContainText('OpenStreetMap');

  // 1. Elegir ruta R1 y verificar que se dibuja el trazo y su detalle.
  await elegirRuta(page, 'U-001');
  await expect(page.locator('#ruta-elegida')).toBeVisible();
  await expect(page.locator('#encabezado-ruta')).toContainText('R1');
  await expect(page.locator('#detalle-datos')).toContainText('ESTIMADO');

  // 2. Cambiar a Vuelta y regresar a Ida.
  await page.locator('#segmento label').nth(1).click();
  await expect(page.locator('#segmento input[value="vuelta"]')).toBeChecked();
  await page.locator('#segmento label').nth(0).click();
  await expect(page.locator('#segmento input[value="ida"]')).toBeChecked();

  // 3. Abrir la lista plegable de paradas y tocar la parada 5.
  const btnParadas = page.locator('#detalle-datos button[aria-controls="lista-paradas"]');
  await btnParadas.click();
  await expect(page.locator('.linea-paradas')).toBeVisible();
  await page.locator('.linea-paradas button').nth(4).click();

  // 4. Ficha de parada con estimado (14 min a las 11:55 en R1 ida parada 5/29) y camión en el mapa.
  await expect(page.locator('#ficha-est')).toBeVisible();
  await expect(page.locator('#ficha-est')).toContainText('14');
  await expect(page.locator('#ficha-est')).toContainText('ESTIMADO');
  await expect(page.locator('.leaflet-marker-pane .bus-mapa').first()).toBeVisible();

  expect(externas, `peticiones externas inesperadas: ${externas.join(', ')}`).toEqual([]);
  expect(errores, `errores en consola/página: ${errores.join(' | ')}`).toEqual([]);
});
