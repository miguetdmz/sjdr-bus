// D-84 · v0.10: la misma prueba de usuario de d84.spec.mjs en el iPhone 13 (WebKit, 390 × 664 de pantalla útil), como la usa Miguel
// (lección 5, 5.ª y 6.ª vez). Va en archivo aparte porque el motor (WebKit) se elige para todo el archivo.
import { test, expect, devices } from '@playwright/test';
import { abrirD84, TODOS } from './d84-pasos.mjs';

const { defaultBrowserType, ...iphone } = devices['iPhone 13'];
test.use({ ...iphone, browserName: defaultBrowserType, timezoneId: 'America/Mexico_City' });
test.describe.configure({ timeout: 150_000 });

test.describe('d84 · iPhone 13 (WebKit)', () => {
  for (const [nombre, paso] of Object.entries(TODOS)) {
    test(nombre, async ({ page }) => {
      const u = await abrirD84(page, { tel: true, ancho: 390, webkit: true });
      await paso(u);
      expect(u.errores, 'errores de la página').toEqual([]);
    });
  }
});
