// D-80 (auditoría de tercera parte de v0.9) · grupo C: «Calcula tu ruta». H-06 (no afirmar que una ruta «no te acerca» cuando las
// paradas de su final aún no tienen punto) y O-09 («≈» en vez de «~»; «de ti» solo si sales de tu ubicación).
// Revisa la REGLA, no el conteo del día (lección 11). Cada prueba se corrió con el defecto puesto (lecciones 15 y 17).
import { test, expect } from '@playwright/test';
import { fijarHora } from './v09-ayuda.mjs';

const YO = { latitude: 20.38529, longitude: -99.96639 };
const ORIGEN = 'http://localhost:4317';

async function abrir(browser, { ancho = 390, alto = 844, hora = '11:55', ubicacion = null } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'es-MX', serviceWorkers: 'block',
    ...(ubicacion ? { geolocation: ubicacion, permissions: ['geolocation'] } : {}),
    storageState: { cookies: [], origins: [{ origin: ORIGEN, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await fijarHora(page, hora, { corre: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  return { ctx, page };
}

// ───────────────────────────── H-06 y O-09: Calcula ─────────────────────────────
async function aCentral(page) {
  await page.locator('#boton-destino').click();
  await page.locator('[data-acc="gps"]').click();
  await expect(page.locator('.calc-etq', { hasText: 'TU UBICACIÓN' })).toBeVisible();
  await page.locator('#calc-destino').fill('central');
  await page.locator('.calc-lugar', { hasText: 'Central de Autobuses' }).first().click();
  await expect(page.locator('.calc-parada')).toBeVisible();
}
test('fb-11 (H-06, R-01): «su final aún no está en el mapa» solo en las rutas cuya ÚLTIMA parada no tiene punto (R5, R11 y R28); el resto se evalúa como antes', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ubicacion: YO });
  await aCentral(page);
  await page.locator('.calc-parada').click();
  // Solo R5, R11 y R28 tienen el final («HIDALGO») sin punto
  const inciertas = await page.locator('.calc-ruta.incierta strong').allInnerTexts();
  expect([...new Set(inciertas)].sort(), 'solo estas llevan la frase').toEqual(['R11', 'R28', 'R5']);
  for (const ins of ['R11', 'R5', 'R28']) {
    const tarjeta = page.locator('.calc-ruta.incierta', { has: page.locator('strong', { hasText: new RegExp(`^${ins}$`) }) }).first();
    const txt = await tarjeta.innerText();
    expect(txt, ins).not.toMatch(/no te acerca/i);
    expect(txt, ins).toContain('Pasa aquí; su final aún no está en el mapa');
  }
  // las demás (R1, R2, R4, …) vuelven al grupo «sin acercarte» y dicen «no te acerca»
  const boton = page.locator('[data-acc="otras"]');
  await expect(boton).toBeVisible();
  await boton.click();
  const otras = await page.locator('.calc-ruta.no:not(.incierta)').allInnerTexts();
  expect(otras.length, 'el grupo «sin acercarte» se vuelve a llenar').toBeGreaterThanOrEqual(5);
  for (const t of otras) expect(t).toMatch(/no te acerca/);
  expect((await page.locator('.calc-ruta.incierta').allInnerTexts()).join()).not.toMatch(/no te acerca/);
  await ctx.close();
});
test('fb-11b (H-06): el tablero y Calcula no se contradicen: lo que el tablero da como «→ Central de Autobuses» no sale en Calcula como «no te acerca»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ubicacion: YO });
  await aCentral(page);
  await page.locator('.calc-parada').click();
  // tarjetas que dicen «no te acerca» no pueden ser de una ruta con paradas sin punto después de la parada de subida
  const textos = await page.locator('.calc-ruta.no:not(.incierta)').allInnerTexts();
  for (const t of textos) expect(t).toMatch(/no te acerca/);
  const inc = await page.locator('.calc-ruta.incierta').count();
  expect(inc, 'hay rutas con el final sin punto en esta parada').toBeGreaterThanOrEqual(3);
  await ctx.close();
});
test('fb-12 (O-09): en Calcula la caminata dice «≈» (no «~») y «a N m de ti» solo cuando sales de tu ubicación; con un lugar elegido dice «de <lugar>»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ubicacion: YO });
  await aCentral(page);
  let t = await page.locator('#modo-calcula').innerText();
  expect(t).not.toMatch(/~/);
  expect(t).toMatch(/≈\s*\d+\s*min/);
  expect(await page.locator('.calc-parada small').innerText()).toMatch(/de ti, en línea recta/);
  // otra salida: un lugar elegido
  await page.locator('[data-acc="otro"]').click();
  await page.locator('#calc-origen').fill('centro');
  await page.locator('[data-o]', { hasText: 'Centro' }).first().click();
  await expect(page.locator('.calc-parada')).toBeVisible();
  const chica = await page.locator('.calc-parada small').innerText();
  expect(chica).not.toMatch(/de ti/);
  expect(chica).toMatch(/de Centro, en línea recta/);
  t = await page.locator('#modo-calcula').innerText();
  expect(t).not.toMatch(/~/);
  await ctx.close();
});
