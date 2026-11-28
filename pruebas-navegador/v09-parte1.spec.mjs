// D-77 v0.9 parte 1: rutas punteadas con «Trazo ESTIMADO» (maqueta aprobada: docs/maquetas/integral/).
// Revisa la regla (punteado, cada sentido con lo suyo, nada en vivo), no el pixel del día (lección 11).
import { test, expect } from '@playwright/test';
import { leerDatos, elegirRuta, sentido, vigilarRed } from './ayuda.mjs';

const { rutas } = leerDatos('rutas.json');
const trazos = leerDatos('trazos.json');
const de = (id) => trazos.rutas.find((r) => r.route_id === id);
const conPunto = (s) => s.paradas.filter((p) => p.lat != null).length;
const R1 = 'U-001';
const INTERMUNICIPAL = trazos.rutas.find((r) => Object.values(r.sentidos).every((s) => s.estado !== 'con trazo')).route_id;

test.beforeEach(async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await page.goto('/');
  await page.waitForLoadState('networkidle');
});

const trazo = (page) => page.locator('.leaflet-overlay-pane path.trazo-punteado');
const numeroEn = (page, s) => page.locator(s).first().innerText();

test('p1-a: la ruta se dibuja con su trazo PUNTEADO y sus paradas con punto (regla 8)', async ({ page }) => {
  await elegirRuta(page, R1);
  await expect(trazo(page)).toHaveCount(1);
  // Ninguna línea del mapa es continua: todas llevan dasharray.
  const trazos_ = await page.locator('.leaflet-overlay-pane path').evaluateAll((ps) => ps.map((p) => p.getAttribute('stroke-dasharray')));
  expect(trazos_.length, 'borde blanco + trazo').toBe(2);
  for (const d of trazos_) expect(d, 'línea punteada').toMatch(/\d/);
  const ida = de(R1).sentidos.IDA;
  await expect(page.locator('.parada-num')).toHaveCount(conPunto(ida));
  await expect(page.locator('.parada-num.inicio')).toHaveCount(1);
  await expect(page.locator('.parada-num.fin')).toHaveCount(1);
});

test('p1-b: cambiar de sentido cambia trazo, paradas y conteo; cada sentido con lo suyo (regla 10)', async ({ page }) => {
  await elegirRuta(page, R1);
  const d1 = await trazo(page).getAttribute('d');
  const ida = de(R1).sentidos.IDA, vuelta = de(R1).sentidos.REGRESO;
  await expect(page.locator('.fila-paradas .valor')).toHaveText(String(ida.paradas.length));
  await sentido(page, 1);
  await expect(page.locator('.fila-paradas .valor')).toHaveText(String(vuelta.paradas.length));
  await expect(page.locator('.parada-num')).toHaveCount(conPunto(vuelta));
  const d2 = await trazo(page).getAttribute('d');
  expect(d2, 'el trazo de la vuelta no es el de la ida').not.toBe(d1);
  expect(ida.paradas.length, 'los dos sentidos no repiten su conteo').not.toBe(vuelta.paradas.length);
  await sentido(page, 0);
  await expect(page.locator('.fila-paradas .valor')).toHaveText(String(ida.paradas.length));
  await expect(trazo(page)).toHaveCount(1);
  expect(await trazo(page).getAttribute('d')).toBe(d1);
});

test('p1-c: «Trazo ESTIMADO» a la vista; «¿Cómo obtenemos el trazo?» es un enlace con la explicación y el «N de M»; nada de eso en el mapa (ajuste 3)', async ({ page }) => {
  await elegirRuta(page, R1);
  await expect(page.locator('.trazo-pill')).toHaveText('Trazo ESTIMADO');
  const enlace = page.locator('#boton-trazo');
  await expect(enlace).toHaveText('¿Cómo obtenemos el trazo?');
  expect(await enlace.evaluate((e) => e.tagName === 'BUTTON' && getComputedStyle(e).textDecorationLine.includes('underline')), 'es un texto de enlace, no un botón lleno').toBe(true);
  await expect(page.locator('#trazo-texto')).toBeHidden();
  await enlace.click();
  const ida = de(R1).sentidos.IDA;
  await expect(page.locator('#trazo-texto')).toContainText(`${conPunto(ida)} de las ${ida.paradas.length} paradas`);
  await expect(page.locator('#trazo-texto')).toContainText('ESTIMADO · Nivel C');
  // Al cambiar de sentido la explicación se cierra y trae SU conteo.
  await sentido(page, 1);
  await expect(page.locator('#trazo-texto')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#chip-ruta small')).toHaveText('Vuelta · ESTIMADO');
  // En el mapa no hay «N de M paradas con punto» (ajuste 3).
  await expect(page.locator('#aviso-paradas')).toBeHidden();
  expect(await page.locator('#mapa').innerText()).not.toMatch(/con punto/);
});

test('p1-d: el botón de paradas, con una ruta con trazo, alterna SUS paradas', async ({ page }) => {
  await elegirRuta(page, R1);
  await page.keyboard.press('Escape');
  const boton = page.locator('#boton-paradas');
  await expect(boton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.parada-num').first()).toBeVisible();
  await boton.click();
  await expect(boton).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.parada-num')).toHaveCount(0);
  await boton.click();
  await expect(page.locator('.parada-num')).toHaveCount(conPunto(de(R1).sentidos.IDA));
});

test('p1-e: una ruta sin trazo dice «Sin trazo», no dibuja línea y sigue con sus zonas de D-50', async ({ page }) => {
  await elegirRuta(page, INTERMUNICIPAL);
  await expect(trazo(page)).toHaveCount(0);
  await expect(page.locator('.leaflet-overlay-pane path.trazo-borde')).toHaveCount(0);
  await expect(page.locator('.trazo-pill')).toHaveText('Sin trazo');
  await page.locator('#boton-trazo').click();
  // D-80 O-07: con 0 paradas con punto el texto dice «Ninguna de sus N paradas tiene punto aún» (la pastilla de al lado ya dice «Sin trazo»).
  await expect(page.locator('#trazo-texto')).toContainText('Ninguna de sus 12 paradas tiene punto aún');
  await expect(page.locator('.leaflet-zonas-pane path.zona')).toHaveCount(2);
  await expect(page.locator('.parada-num')).toHaveCount(0);
});

test('p1-f: las 42 rutas, en el orden de routes.txt, y en cada una los dos sentidos con SU conteo y SUS paradas (reglas 9 y 10)', async ({ page }) => {
  test.setTimeout(180_000);
  const ids = await page.locator('#tarjetas .tarjeta-ruta').evaluateAll((ts) => ts.map((t) => t.dataset.ruta));
  expect(ids).toEqual(rutas.map((r) => r.route_id));
  expect(ids.length).toBe(42);
  for (const id of ids) {
    await elegirRuta(page, id);
    for (const [i, k] of [[0, 'IDA'], [1, 'REGRESO']]) {
      if (i) await sentido(page, 1);
      const s = de(id).sentidos[k];
      await expect(page.locator('.fila-paradas .valor'), `${id} ${k}: paradas`).toHaveText(String(s.paradas.length));
      await expect(page.locator('.parada-num'), `${id} ${k}: paradas con punto en el mapa`).toHaveCount(s.estado === 'con trazo' ? conPunto(s) : 0);
      await expect(trazo(page), `${id} ${k}: trazo`).toHaveCount(s.estado === 'con trazo' ? 1 : 0);
    }
  }
});

test('p1-g: la app no consulta OSRM, Nominatim ni Overpass; los trazos salen de un archivo propio (regla 7)', async ({ page }) => {
  const vistas = await vigilarRed(page);
  await elegirRuta(page, R1);
  await sentido(page, 1);
  await expect(trazo(page)).toHaveCount(1);
  for (const url of vistas) expect(url, 'petición de la app').not.toMatch(/osrm|nominatim|overpass|google/i);
});

for (const ancho of [390, 320]) {
  test(`p1-h (${ancho} px): el detalle con trazo no desborda de lado`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 700 });
    await elegirRuta(page, R1);
    await page.locator('#boton-trazo').click();
    const hoja = await page.locator('.hoja-cuerpo').evaluate((e) => [e.scrollWidth, e.clientWidth]);
    expect(hoja[0], 'sin scroll de lado en el menú').toBeLessThanOrEqual(hoja[1]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ancho);
  });
}

// El encuadre: el trazo y sus extremos quedan dentro del mapa y sin quedar debajo de la barra, el aviso de la
// ruta, el zoom ni «mi ubicación» (parado, acostado y computadora).
const choca = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
for (const [nombre, v, movil] of [['parado 390 × 844', { width: 390, height: 844 }, true], ['acostado 844 × 280', { width: 844, height: 280 }, true], ['computadora 1280 × 800', { width: 1280, height: 800 }, false]]) {
  test.describe(`p1-i ${nombre}`, () => {
    test.use({ viewport: v, isMobile: movil, hasTouch: movil });
    test('el trazo y sus extremos se ven enteros y nada los tapa', async ({ page }) => {
      await elegirRuta(page, R1);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(900); // el encuadre espera 330 ms y anima
      const mapa = await page.locator('#mapa').boundingBox();
      const tapan = [];
      for (const s of ['#chip-ruta', '#barra', '.leaflet-control-zoom', '#ubicame']) {
        const b = await page.locator(s).boundingBox();
        if (b) tapan.push([s, b]);
      }
      for (const s of ['path.trazo-punteado', '.parada-num.inicio', '.parada-num.fin']) {
        const b = await page.locator(s).first().boundingBox();
        expect(b.x >= mapa.x - 1 && b.y >= mapa.y - 1 && b.x + b.width <= mapa.x + mapa.width + 1 && b.y + b.height <= mapa.y + mapa.height + 1, `${s} dentro del mapa`).toBe(true);
      }
      for (const s of ['.parada-num.inicio', '.parada-num.fin']) {
        const b = await page.locator(s).first().boundingBox();
        for (const [nom, t] of tapan) expect(choca(b, t), `${s} tapado por ${nom}`).toBe(false);
      }
    });
  });
}
