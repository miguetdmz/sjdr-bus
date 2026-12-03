// D-84 · v0.10: prueba de usuario de la maqueta aprobada (renglones 1 a 15) y de las respuestas de Miguel (1, 3, 5, 9, 10 y 15), en
// Chromium: computadora (1280 × 800) y teléfono angosto (320 × 658, lección 5). El iPhone (WebKit, 390 px) está en d84-iphone.spec.mjs.
// Los pasos viven en d84-pasos.mjs (los mismos para los tres equipos). Cada caso se validó con el defecto puesto (lecciones 15 y 17):
// docs/evidencia/d84-v010/validacion-defectos.md.
import { test, expect } from '@playwright/test';
import { abrirD84, TODOS, SOLO_TELEFONO } from './d84-pasos.mjs';

const EQUIPOS = [
  { nombre: 'computadora 1280 × 800', tel: false, ancho: 1280, uso: { viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false } },
  { nombre: 'teléfono 320 × 658', tel: true, ancho: 320, uso: { viewport: { width: 320, height: 658 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
];

for (const eq of EQUIPOS) {
  test.describe(`d84 · ${eq.nombre}`, () => {
    test.use({ ...eq.uso, timezoneId: 'America/Mexico_City' });
    test.describe.configure({ timeout: 150_000 });
    for (const [nombre, paso] of Object.entries(TODOS)) {
      if (!eq.tel && SOLO_TELEFONO.has(nombre.split(' ')[0])) continue; // no aplica en computadora
      test(nombre, async ({ page }) => {
        const u = await abrirD84(page, { tel: eq.tel, ancho: eq.ancho });
        await paso(u);
        expect(u.errores, 'errores de la página').toEqual([]);
      });
    }
  });
}
