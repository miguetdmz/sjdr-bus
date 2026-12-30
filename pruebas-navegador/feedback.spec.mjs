// v0.20 · PWA pantalla completa (edge-to-edge) + Reporte ciudadano anónimo en 2 toques.
import { expect, test } from '@playwright/test';
import { bloquearTeselas, elegirRuta, fijarHora, vigilarSalud } from './ayuda.mjs';

test.beforeEach(async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '09:30');
});

test('1A · PWA incluye meta tags de pantalla completa (edge-to-edge) para iOS y Android', async ({ page }) => {
  const salud = vigilarSalud(page);
  await page.goto('/');

  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/);
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute(
    'content',
    'black-translucent',
  );
  await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');

  expect(salud.errores).toEqual([]);
  expect(salud.externas).toEqual([]);
});

test('1B · Reporte en 2 toques desde detalle de R1 precarga ruta, cambia cuadritos y envía payload anónimo', async ({
  page,
}) => {
  const salud = vigilarSalud(page);
  let cuerpoRecibido = null;

  await page.route('https://script.google.com/macros/s/prueba/exec', async (route) => {
    cuerpoRecibido = route.request().postData();
    await route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' });
  });

  await page.addInitScript(() => {
    window.__SJDR_FEEDBACK_URL__ = 'https://script.google.com/macros/s/prueba/exec';
  });

  await page.goto('/');
  await elegirRuta(page, 'U-001');

  const btnReportar = page.locator('#reportar-ruta');
  await expect(btnReportar).toBeVisible();
  await btnReportar.click();

  const modal = page.locator('#modal-reportar');
  await expect(modal).toBeVisible();
  await expect(modal.locator('.rep-ruta-pill')).toHaveText('R1 · Ida');

  // 4 mosaicos SVG sin emojis, botón Enviar deshabilitado hasta elegir cuadrito o nota
  await expect(modal.locator('[data-rep-cat]')).toHaveCount(4);
  await expect(modal.locator('#rep-enviar')).toBeDisabled();

  // Al cambiar a Parada, se actualizan los 4 cuadritos rápidos
  await modal.locator('[data-rep-cat="parada"]').click();
  await expect(modal.locator('[data-rep-chip="Falta parada"]')).toBeVisible();

  // 2do toque en un cuadrito rápido habilita Enviar al instante sin escribir nada
  await modal.locator('[data-rep-chip="Falta parada"]').click();
  await expect(modal.locator('#rep-enviar')).toBeEnabled();

  await modal.locator('#rep-enviar').click();
  await expect(modal.locator('.rep-listo-tit')).toHaveText('Reporte enviado');

  expect(cuerpoRecibido).toBeTruthy();
  const payload = JSON.parse(cuerpoRecibido);
  expect(payload).toEqual({
    ruta: 'R1 · Ida',
    categoria: 'Parada',
    detalle: 'Falta parada',
    nota: '',
    version: 'v0.20',
  });

  await modal.locator('#rep-listo-cerrar').click();
  await expect(modal).toBeHidden();
  expect(salud.errores).toEqual([]);
});

test('1B · Reporte desde Acerca de abre en modo General y cierra con Escape', async ({ page }) => {
  const salud = vigilarSalud(page);
  await page.goto('/');

  await page.locator('#boton-acerca').click();
  await expect(page.locator('#modal-acerca')).toBeVisible();

  await page.locator('#boton-reportar-acerca').click();
  await expect(page.locator('#modal-acerca')).toBeHidden();
  await expect(page.locator('#modal-reportar')).toBeVisible();
  await expect(page.locator('#modal-reportar .rep-ruta-pill')).toHaveText('General');

  await page.keyboard.press('Escape');
  await expect(page.locator('#modal-reportar')).toBeHidden();

  expect(salud.errores).toEqual([]);
  expect(salud.externas).toEqual([]);
});
