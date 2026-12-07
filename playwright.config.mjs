// Plan de Control E2E (Playwright) a 390 × 844 sobre la app compilada (web/dist).
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

const PUERTO = 4317;

// Si existe un Chromium preinstalado en el entorno (p. ej. VM o CI) y no se indicó otro,
// úsalo como respaldo cuando el binario exacto de la versión de Playwright no esté descargado.
function detectarChromium() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  const base = '/opt/ms-playwright';
  if (existsSync(base)) {
    const dirs = readdirSync(base)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse();
    for (const d of dirs) {
      const bin = join(base, d, 'chrome-linux64', 'chrome');
      if (existsSync(bin)) return bin;
    }
  }
  return undefined;
}

const executablePath = detectarChromium();

export default defineConfig({
  testDir: 'pruebas-navegador',
  timeout: 30_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PUERTO}/`,
    browserName: 'chromium',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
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
  webServer: {
    command: `npx vite preview --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}/`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
