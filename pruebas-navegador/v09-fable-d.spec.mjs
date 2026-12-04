// D-80 · segunda ronda (re-auditoría de Fable): R-02 (ESTIMADO siempre a la vista en la ficha), R-03 (parado y bajito con el tablero
// abierto nada se encima con el aviso de la ruta) y H-12 (girar con la ficha del camión abierta no deja al camión bajo la ficha).
// Cada prueba se corrió con el código de antes y debía fallar; el resultado está en docs/evidencia/v09/correcciones-fable.md.
import { test, expect } from '@playwright/test';
import { elegirRuta } from './ayuda.mjs';
import { abrirListaParadas, fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const YO = { latitude: 20.38529, longitude: -99.96639 };
const ORIGEN = 'http://localhost:4317';
async function abrir(browser, { ancho = 390, alto = 844, ubicacion = null, corre = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'es-MX', serviceWorkers: 'block',
    ...(ubicacion ? { geolocation: ubicacion, permissions: ['geolocation'] } : {}),
    storageState: { cookies: [], origins: [{ origin: ORIGEN, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await fijarHora(page, '11:55', { corre });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  return { ctx, page };
}
const choca = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

// R-02 ───────────────────────────────────────────────
const TAMANOS = [[260, 443], [240, 520], [320, 460], [390, 844], [402, 874], [440, 763], [412, 915], [360, 780], [320, 658]];
for (const [ancho, alto, sin] of [...TAMANOS.map((t) => [...t, false]), [260, 443, true], [240, 520, true], [320, 460, true], [390, 844, true]]) {
  test(`fd-01 (R-02): a ${ancho}×${alto}${sin ? ' SIN ubicación' : ''} ESTIMADO y EJEMPLO quedan completos, en la fila visible del número, con la explicación cerrada y abierta`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto, ubicacion: sin ? null : YO });
    if (sin) await expect(page.locator('#cercana-pill')).toBeVisible(); else await expect(page.locator('#cercana .cn-caja')).toBeVisible();
    await elegirRuta(page, 'U-011');
    await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
    await page.locator('.parada-fila[data-orden="15"]').click();
    await expect(page.locator('#ficha-est')).toBeVisible();
    await page.waitForTimeout(500);
    for (const abierta of [false, true]) {
      if (abierta) { await page.locator('#boton-formula').click(); await page.waitForTimeout(300); }
      const r = await page.evaluate(() => {
        const f = document.querySelector('#ficha-est').getBoundingClientRect();
        const num = document.querySelector('#ficha-est .proximo-num').getBoundingClientRect();
        const chips = [...document.querySelectorAll('#ficha-est .proximo-chips .px-chip')].map((c) => { const b = c.getBoundingClientRect(); return { t: c.textContent, x: b.x, y: b.y, r: b.right, b: b.bottom }; });
        return { f: { x: f.x, y: f.y, r: f.right, b: f.bottom }, num: { y: num.y, b: num.bottom }, chips, vh: innerHeight, vw: innerWidth };
      });
      expect(r.chips.map((c) => c.t)).toEqual(expect.arrayContaining(['ESTIMADO', 'EJEMPLO']));
      for (const c of r.chips) {
        expect(c.y, `${c.t} dentro de la ficha (arriba)`).toBeGreaterThanOrEqual(r.f.y);
        expect(c.b, `${c.t} dentro de la ficha (abajo): ficha hasta ${r.f.b}`).toBeLessThanOrEqual(r.f.b + 0.5);
        expect(c.b).toBeLessThanOrEqual(r.vh);
        expect(c.r).toBeLessThanOrEqual(r.vw);
      }
      expect(r.num.b, 'el número también a la vista').toBeLessThanOrEqual(r.f.b + 0.5);
    }
    await ctx.close();
  });
}

// R-03 ───────────────────────────────────────────────
for (const [ancho, alto] of [[320, 460], [260, 443], [240, 520], [280, 560]]) {
  test(`fd-02 (R-03): a ${ancho}×${alto} con ruta elegida y el tablero abierto, nada se encima con el aviso de la ruta («Ver detalle»)`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto, ubicacion: YO });
    await expect(page.locator('#cercana .cn-caja')).toBeVisible();
    await page.locator('#cercana-cab').click();
    await page.waitForTimeout(900);
    await page.locator('#cercana .cn-fila').first().click();
    await expect(page.locator('#ficha-est')).toBeVisible();
    await page.locator('#cerrar-ficha-est').click();
    await expect(page.locator('#ficha-est')).toBeHidden();
    await page.locator('#cercana-cab').click();
    await expect(page.locator('#cercana')).toHaveAttribute('data-abierto', 'true');
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const caja = (s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); const b = e.getBoundingClientRect(); return cs.visibility === 'hidden' || cs.display === 'none' || !b.width ? null : { x: b.x, y: b.y, width: b.width, height: b.height }; };
      return { chip: caja('#chip-ruta'), ver: caja('#ver-detalle'), zoom: caja('.leaflet-control-zoom'), ubic: caja('#ubicame'), tablero: caja('#cercana .cn-caja') };
    });
    // lo que se ve no se encima: el zoom y «mi ubicación» no rozan el tablero, y el aviso no se encima con nada visible
    for (const c of ['zoom', 'ubic']) if (r[c]) expect(choca(r[c], r.tablero), `${c} no roza el tablero`).toBe(false);
    for (const otro of ['zoom', 'ubic', 'tablero']) {
      if (r.chip && r[otro]) expect(choca(r.chip, r[otro]), `el aviso de la ruta no se encima con ${otro}`).toBe(false);
      if (r.ver && r[otro]) expect(choca(r.ver, r[otro]), `«Ver detalle» no se encima con ${otro}`).toBe(false);
    }
    // plegado de nuevo el aviso vuelve
    await page.locator('#cercana-cab').click();
    await page.waitForTimeout(700);
    // y plegado: o el aviso está a la vista y no se encima con nada visible, o se apartó porque no hay lugar (se llega por ☰)
    const p2 = await page.evaluate(() => {
      const caja = (s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); const b = e.getBoundingClientRect(); return cs.visibility === 'hidden' || cs.display === 'none' || !b.width ? null : { x: b.x, y: b.y, width: b.width, height: b.height }; };
      return { chip: caja('#chip-ruta'), zoom: caja('.leaflet-control-zoom'), ubic: caja('#ubicame'), tablero: caja('#cercana .cn-caja') };
    });
    for (const otro of ['zoom', 'ubic', 'tablero']) if (p2.chip && p2[otro]) expect(choca(p2.chip, p2[otro]), `plegado: el aviso no se encima con ${otro}`).toBe(false);
    if (alto >= 600) await expect(page.locator('#ver-detalle')).toBeVisible();
    await ctx.close();
  });
}
test('fd-02b (R-03): los teléfonos altos no cambian: el aviso de la ruta sigue visible con el tablero abierto (390×844)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ubicacion: YO });
  await expect(page.locator('#cercana .cn-caja')).toBeVisible();
  await elegirRuta(page, 'U-001');
  await page.keyboard.press('Escape');
  await page.locator('#cercana-cab').click();
  await page.waitForTimeout(900);
  await expect(page.locator('#chip-ruta')).toBeVisible();
  expect(await page.locator('#chip-ruta').evaluate((e) => getComputedStyle(e).visibility)).toBe('visible');
  await ctx.close();
});

// H-12 al girar ───────────────────────────────────────────────
for (const [ancho, alto, ruta] of [[390, 844, 'U-001'], [390, 844, 'U-011'], [360, 780, 'U-011'], [320, 658, 'U-011'], [412, 915, 'U-011'], [440, 763, 'U-011']]) {
  test(`fd-03 (H-12): ${ancho}×${alto} con la ${ruta === 'U-001' ? 'R1' : 'R11'}: tocar el camión parado y girar deja al camión libre, no bajo la ficha`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto, corre: true });
    await elegirRuta(page, ruta);
    await page.keyboard.press('Escape');
    await expect(page.locator('.bus-mapa').first()).toBeVisible();
    await mapaQuieto(page);
    await page.locator('.bus-mapa').first().click();
    await expect(page.locator('#ficha-est .cam')).toBeVisible();
    await page.setViewportSize({ width: alto, height: ancho });
    await page.waitForTimeout(1500);
    await mapaQuieto(page);
    const f = await page.locator('#ficha-est').boundingBox();
    const b = await page.locator('.bus-mapa .bus-mosaico').first().boundingBox();
    expect(b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= alto + 0.5 && b.y + b.height <= ancho + 0.5, `el camión ${JSON.stringify(b)} está en la pantalla`).toBe(true);
    expect(choca(f, b), `la ficha ${JSON.stringify(f)} no tapa al camión ${JSON.stringify(b)}`).toBe(false);
    await ctx.close();
  });
}
