// Evidencia extra de v0.9 (D-77, criterio 7 y D-78): las pruebas nuevas de v0.9 en el motor de Safari (WebKit) con el perfil
// «iPhone 13» de Playwright. NO forma parte de `npm run verificar` (que corre en Chromium a 390 px).
// Uso: npx playwright test -c docs/evidencia/v09/playwright.webkit.config.mjs
import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../../', import.meta.url));
const PUERTO = 4317;
export default defineConfig({
  testDir: `${raiz}pruebas-navegador`,
  testMatch: /v09-parte\d\.spec\.mjs/,
  timeout: 40_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    ...devices['iPhone 13'],
    baseURL: `http://localhost:${PUERTO}/`,
    locale: 'es-MX',
    serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin: `http://localhost:${PUERTO}`, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  },
  webServer: { command: `npx vite preview --port ${PUERTO} --strictPort`, cwd: raiz, url: `http://localhost:${PUERTO}/`, reuseExistingServer: false, timeout: 30_000 },
});
