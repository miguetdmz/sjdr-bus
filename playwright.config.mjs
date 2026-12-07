// Plan de Control E2E (Playwright) a 390 × 844 sobre la app compilada (web/dist).
// Dos proyectos:
//   - chromium-movil (rápido en local: `npm run navegador`)
//   - safari-iphone  (motor WebKit de Safari iOS: `npm run navegador:safari` y CI)
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const PUERTO = 4317;

function detectarBinario(envVar, prefijo, rutaRelativa) {
  if (process.env[envVar]) return process.env[envVar];
  const base = '/opt/ms-playwright';
  if (existsSync(base)) {
    const dirs = readdirSync(base)
      .filter((d) => d.startsWith(prefijo))
      .sort()
      .reverse();
    for (const d of dirs) {
      const bin = join(base, d, rutaRelativa);
      if (existsSync(bin)) return bin;
    }
  }
  return undefined;
}

const chromiumBin = detectarBinario('PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH', 'chromium-', join('chrome-linux64', 'chrome'));
const webkitBin = detectarBinario('PLAYWRIGHT_WEBKIT_EXECUTABLE_PATH', 'webkit-', 'pw_run.sh');

export default defineConfig({
  testDir: 'pruebas-navegador',
  timeout: 30_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PUERTO}/`,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    locale: 'es-MX',
    trace: 'off',
    serviceWorkers: 'block',
    storageState: {
      cookies: [],
      origins: [{ origin: `http://localhost:${PUERTO}`, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }],
    },
  },
  projects: [
    {
      name: 'chromium-movil',
      use: {
        browserName: 'chromium',
        ...(chromiumBin ? { launchOptions: { executablePath: chromiumBin } } : {}),
      },
    },
    {
      name: 'safari-iphone',
      use: {
        browserName: 'webkit',
        ...(webkitBin ? { launchOptions: { executablePath: webkitBin } } : {}),
      },
    },
  ],
  webServer: {
    command: `npx vite preview --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}/`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
