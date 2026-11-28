// Ayudas de las capturas y comparaciones de v0.9 (D-77): la app compilada contra la maqueta aprobada.
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { fijarHora, mapaQuieto } from '../../../pruebas-navegador/v09-ayuda.mjs';

export const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
export const APP = process.env.APP_URL ?? 'http://localhost:4318/';
export const MAQUETA = `file://${RAIZ}docs/maquetas/integral/app.html`;
export const HORA = '11:55'; // la hora fija de las vistas de la maqueta (11:55 del 27 nov 2026, México)

export const UBICACION = { latitude: 20.38529, longitude: -99.96639 }; // la de la maqueta de D-79 (a 150 m de una parada de R1, R11 y R14)

export async function abrir({ ancho = 390, alto = 844, bienvenida = true, hora = HORA, ubicacion = false } = {}) {
  const navegador = await chromium.launch();
  const ctx = await navegador.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, hasTouch: true, isMobile: ancho < 768, locale: 'es-MX', serviceWorkers: 'block',
    timezoneId: 'America/Mexico_City',
    ...(ubicacion ? { geolocation: UBICACION, permissions: ['geolocation'] } : {}),
    storageState: bienvenida ? { cookies: [], origins: [{ origin: new URL(APP).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } : undefined,
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await fijarHora(page, hora, { corre: false });
  return { navegador, ctx, page };
}

export async function abrirApp(opts = {}) {
  const x = await abrir(opts);
  if (opts.preparar) await opts.preparar(x.page); // p. ej. servir otra configuración del estimador
  await x.page.goto(APP);
  await x.page.waitForLoadState('networkidle');
  return x;
}

export async function abrirMaqueta(vista, opts) {
  const x = await abrir(opts);
  await x.page.goto(`${MAQUETA}?vista=${vista}`);
  await x.page.waitForSelector('body[data-listo="1"]');
  await x.page.waitForTimeout(900);
  return x;
}

// Ruta elegida en la app tocando como lo haría la persona.
export async function elegirRutaApp(page, id, { menu = true } = {}) {
  if ((await page.locator('#hoja').getAttribute('class')).includes('cerrada')) await page.locator('#boton-menu').click();
  await page.locator('#pestana-rutas').click();
  if (await page.locator('#ruta-elegida').isVisible()) await page.locator('#cambiar-ruta').click();
  await page.locator(`#tarjetas .tarjeta-ruta[data-ruta="${id}"]`).click();
  await page.waitForTimeout(700);
  if (!menu) { await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
  await mapaQuieto(page);
}
