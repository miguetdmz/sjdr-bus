// D-53: criterios de aceptación de la construcción (docs/evidencia/d53/criterios.md),
// escritos antes de construir, contra la maqueta aprobada (docs/maquetas/d53/).
// Cada prueba revisa la regla, no el dato del día (lección 11).
//
// Con CAPTURAS=1 deja cargar las teselas y guarda las 6 pantallas de la maqueta,
// a 390 y 1280 px, en docs/evidencia/d53/ con los mismos nombres, para
// compararlas una a una (lección 3).
import { test, expect } from '@playwright/test';
import { abrirMenu, elegirRuta, leerDatos, sentido, sinTapar, vigilarRed } from './ayuda.mjs';
import { conZonas } from './v09-ayuda.mjs';

const CAPTURAS = process.env.CAPTURAS === '1';
const { rutas } = leerDatos('rutas.json');
const { paradas } = leerDatos('paradas.json');
const PRIMARIO = 'rgb(13, 122, 114)';
// Ubicación de PRUEBA (no es la de nadie): Plaza Independencia, HANDOFF §11.3.
const PLAZA = { latitude: 20.38883, longitude: -99.99639 };
const OSM_COPYRIGHT = '#pie a[href="https://www.openstreetmap.org/copyright"]';

const distancia = (a, b) => {
  const R = 6371000;
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
// Las capturas van al doble de resolución, como las de la maqueta.
if (CAPTURAS) test.use({ deviceScaleFactor: 2 });

const metros = (t) => (t === 'ahí' ? 0 : t.endsWith(' km') ? parseFloat(t.slice(2)) * 1000 : parseFloat(t.slice(2)));

async function captura(page, nombre) {
  if (!CAPTURAS) return;
  await page.waitForTimeout(1500);
  // Sin el anillo de foco del teclado, para compararla con la maqueta.
  await page.evaluate(() => document.activeElement?.blur());
  const ancho = page.viewportSize().width;
  await page.screenshot({ path: `docs/evidencia/d53/${nombre}-${ancho}.jpg`, type: 'jpeg', quality: 82 });
}

test.beforeEach(async ({ page }) => {
  if (!CAPTURAS) await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(rutas.length);
});

// ── (a) ──────────────────────────────────────────────────────────────────────
test('a1: no hay desplegable en la app', async ({ page }) => {
  await expect(page.locator('select')).toHaveCount(0);
  await elegirRuta(page, 'U-001');
  await expect(page.locator('select')).toHaveCount(0);
});

test('a2: menú cerrado = mapa completo; arriba solo ☰, «¿A dónde quieres ir?» y paradas', async ({ page }) => {
  const alto = page.viewportSize().height;
  await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
  await expect(page.locator('#hoja')).toBeHidden();
  for (const sel of ['#velo', '#chip-ruta', '#aviso-paradas']) await expect(page.locator(sel), sel).toBeHidden();
  const botones = await page.locator('#barra button').evaluateAll((bs) => bs.filter((b) => b.offsetParent).map((b) => b.id));
  expect(botones).toEqual(['boton-menu', 'boton-destino', 'boton-paradas']);
  await expect(page.locator('#boton-destino')).toHaveText('¿A dónde quieres ir?');
  const barra = await page.locator('#barra').boundingBox();
  expect(barra.y + barra.height).toBeLessThan(alto / 5);
  expect(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight)).toBe(false);
  await captura(page, '1-inicio');
});

test('a3: Ida / Vuelta solo dentro del detalle, en el menú', async ({ page }) => {
  expect(await page.locator('input[name="sentido"]').evaluateAll((is) => is.every((i) => i.closest('#hoja #detalle')))).toBe(true);
  await elegirRuta(page, 'U-001');
  await expect(page.locator('#detalle #sentido')).toBeVisible();
});

test('a4: pestañas arriba del cuerpo del menú, de al menos 44 px', async ({ page }) => {
  await abrirMenu(page);
  const pest = await page.locator('#pestanas').boundingBox();
  const cuerpo = await page.locator('#cuerpo').boundingBox();
  expect(pest.y + pest.height).toBeLessThanOrEqual(cuerpo.y + 1);
  for (const sel of ['#pestana-rutas', '#pestana-calcula']) {
    const c = await page.locator(sel).boundingBox();
    expect(Math.min(c.width, c.height), sel).toBeGreaterThanOrEqual(44);
  }
});

test('a5: tarjeta → detalle; al cerrar, aviso de la ruta con insignia y «Ver detalle»; zonas sin línea', async ({ page }) => {
  await conZonas(page); // v0.9 (D-77): las zonas son del camino «sin trazo»
  const r = rutas.find((x) => x.route_id === 'U-001');
  // Para la captura, las 3 recientes de la maqueta.
  await page.evaluate(() => localStorage.setItem('sjdrbus.recientes', JSON.stringify(['U-001', 'U-012', 'I-062'])));
  await page.reload();
  await abrirMenu(page);
  await captura(page, '2-menu');
  await elegirRuta(page, r.route_id);
  await expect(page.locator('#detalle')).toBeVisible();
  await captura(page, '3-detalle');
  await page.keyboard.press('Escape');
  const chip = page.locator('#chip-ruta');
  await expect(chip).toBeVisible();
  await expect(chip.locator('.camion')).toHaveText('R1');
  await expect(chip).toContainText(r.nombre);
  await expect(page.locator('.leaflet-zonas-pane path.zona')).toHaveCount(2);
  await expect(page.locator('.leaflet-overlay-pane path')).toHaveCount(0);
  await captura(page, '4-ruta');
  await page.locator('#ver-detalle').click();
  await expect(page.locator('#detalle')).toBeVisible();
});

// ── (b) ──────────────────────────────────────────────────────────────────────
test('b1–b4: paradas ocultas; el botón muestra círculos con camión y guía, con aviso; ninguna línea', async ({ page }) => {
  const boton = page.locator('#boton-paradas');
  const caja = await boton.boundingBox();
  expect(Math.min(caja.width, caja.height)).toBeGreaterThanOrEqual(44);
  await expect(boton).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.parada-toque')).toHaveCount(0);
  await boton.click();
  await expect(boton).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.parada-toque')).toHaveCount(paradas.length);
  // Círculo levantado con camión (rect) y guía de puntitos (line con guiones).
  const forma = await page.locator('.parada-toque svg').first().evaluate((s) => ({
    circulos: s.querySelectorAll('circle').length,
    guia: s.querySelector('line')?.getAttribute('stroke-dasharray'),
    camion: s.querySelectorAll('rect').length,
  }));
  expect(forma.circulos).toBeGreaterThanOrEqual(2);
  expect(forma.guia).toBeTruthy();
  expect(forma.camion).toBeGreaterThanOrEqual(2);
  await expect(page.locator('#aviso-paradas')).toHaveText(`${paradas.length} paradas de OpenStreetMap · por verificar en campo`);
  await expect(page.locator('.leaflet-overlay-pane path')).toHaveCount(0);
  await captura(page, '5-paradas');
  await page.locator('.parada-toque').first().evaluate((e) => e.click());
  await expect(page.locator('.ficha-parada')).toContainText('POR VERIFICAR EN CAMPO');
  await expect(page.locator('.ficha-parada')).toContainText('Fuente: OpenStreetMap');
  await boton.click();
  await expect(page.locator('.parada-toque')).toHaveCount(0);
  await expect(page.locator('#aviso-paradas')).toBeHidden();
});

// ── (c) ──────────────────────────────────────────────────────────────────────
test('c1: «Ruta 001» nunca en pantalla ni en lo que lee el lector, con ninguna ruta ni sentido', async ({ page }) => {
  const revisar = async () => {
    const t = await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'))].join('\n'));
    expect(t).not.toMatch(/Ruta\s+\d{3}/);
  };
  await abrirMenu(page);
  await revisar();
  for (const r of rutas) {
    await elegirRuta(page, r.route_id);
    for (const i of [0, 1]) {
      await sentido(page, i);
      await revisar();
    }
  }
});

test('c4 y c5: insignia del aviso más grande que la de la tarjeta; mismo color tarjeta y detalle', async ({ page }) => {
  await elegirRuta(page, 'U-001');
  const tam = (sel) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  const colorTarjeta = await page.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]').evaluate((t) => getComputedStyle(t).backgroundColor);
  expect(await page.locator('#encabezado-ruta').evaluate((t) => getComputedStyle(t).backgroundColor)).toBe(colorTarjeta);
  await page.keyboard.press('Escape');
  expect(await page.locator('#chip-ruta .placa').evaluate((t) => getComputedStyle(t).backgroundColor)).toBe(colorTarjeta);
  expect(await tam('#chip-ruta .camion')).toBeGreaterThan(await tam('#tarjetas .tarjeta-ruta .insignia')); // D-55: tarjeta partida
});

// ── (d) ──────────────────────────────────────────────────────────────────────
test('d1–d4: un solo pie legal, verde, chico y sin fondo; avisos discretos; «estimado» en minúscula en el aviso de la ruta', async ({ page }) => {
  await conZonas(page); // v0.9 (D-77): con trazo el aviso de la ruta dice «Ida · ESTIMADO» (maqueta aprobada)
  const pie = page.locator('#pie');
  for (const t of ['Iniciativa ciudadana independiente', 'no oficial', 'datos en proceso de validación', 'Leaflet', 'colaboradores de OpenStreetMap']) {
    await expect(pie).toContainText(t);
  }
  await expect(pie.locator('a[href="https://leafletjs.com"]')).toHaveCount(1);
  await expect(page.locator(OSM_COPYRIGHT)).toHaveCount(1);
  await expect(page.locator('.leaflet-control-attribution')).toHaveCount(0);
  const estilo = await pie.evaluate((p) => ({ c: getComputedStyle(p).color, f: getComputedStyle(p).backgroundColor, t: parseFloat(getComputedStyle(p).fontSize) }));
  expect(estilo.c).toBe(PRIMARIO);
  expect(estilo.f).toBe('rgba(0, 0, 0, 0)');
  expect(estilo.t).toBeLessThanOrEqual(10);
  // d2: el pie no lo tapa nada con el menú cerrado; D-80 H-10: con el menú abierto queda debajo del menú (no encima de sus tarjetas).
  expect(await sinTapar(page, OSM_COPYRIGHT)).toBe(true);
  await abrirMenu(page);
  expect(await sinTapar(page, OSM_COPYRIGHT)).toBe(false);
  await page.keyboard.press('Escape');
  await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
  expect(await sinTapar(page, OSM_COPYRIGHT)).toBe(true);
  // d3: aviso de paradas sin recuadro, verde y chico.
  await page.locator('#boton-paradas').click();
  const aviso = await page.locator('#aviso-paradas').evaluate((p) => ({ c: getComputedStyle(p).color, f: getComputedStyle(p).backgroundColor, t: parseFloat(getComputedStyle(p).fontSize) }));
  expect(aviso).toEqual({ c: PRIMARIO, f: 'rgba(0, 0, 0, 0)', t: aviso.t });
  expect(aviso.t).toBeLessThanOrEqual(11);
  // d4: «estimado» en minúscula en el aviso de ruta y en las leyendas.
  await elegirRuta(page, 'U-001');
  await page.keyboard.press('Escape');
  await expect(page.locator('#chip-ruta small')).toContainText('(estimado)');
  expect(await page.locator('body').innerText()).not.toContain('ESTIMADO');
});

// ── (e) ──────────────────────────────────────────────────────────────────────
// v0.9 parte 5 (D-72, maqueta aprobada): «Calcula tu ruta» (web/src/calcula.ts) reemplaza el flujo de D-56 fase 2. Lo que sigue
// valiendo de (e): el botón abre la pestaña con el campo listo, busca solo entre lugares guardados y sin red (regla 7), no
// inventa lugares, y la ubicación se usa solo si se da. Las pruebas del flujo nuevo están en v09-parte5.spec.mjs.
test('e1–e3: «¿A dónde quieres ir?» abre «Calcula tu ruta» con el campo listo y busca en los lugares guardados, sin red', async ({ page }) => {
  const red = await vigilarRed(page);
  await page.locator('#boton-destino').click();
  await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
  await expect(page.locator('#modo-calcula')).toBeVisible();
  await expect(page.locator('#calc-destino')).toBeFocused();
  const lugar = rutas.find((r) => !r.extremos.destino.faltante).extremos.destino;
  await page.locator('#calc-destino').pressSequentially(lugar.lugar.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''));
  const resultado = page.locator('.calc-lugar').filter({ hasText: lugar.lugar }).first();
  await expect(resultado).toBeVisible();
  await expect(resultado).toContainText(/zona aproximada|OpenStreetMap/);
  // e2: ninguna petición de red al buscar (solo teselas del mapa).
  expect(red).toEqual([]);
  // Sin resultados: lo dice, sin inventar.
  await page.locator('#calc-destino').fill('zzzz');
  await expect(page.locator('.calc-lugares')).toContainText('No está entre los lugares guardados');
});

test.describe('con ubicación de PRUEBA (Plaza Independencia)', () => {
  test.use({ geolocation: PLAZA, permissions: ['geolocation'] });

  test('e5: el botón de ubicación de «Calcula tu ruta» toma tu ubicación, la pone una vez en el mapa y no pide nada a la red', async ({ page }) => {
    const red = await vigilarRed(page);
    await page.locator('#boton-destino').click();
    await page.locator('[data-acc="gps"]').click();
    await expect(page.locator('.calc-salida-texto')).toContainText('Tu ubicación');
    await expect(page.locator('.yo')).toHaveCount(1);
    expect(red).toEqual([]);
    await captura(page, '6-destino');
  });
});

test('e6: sin permiso de ubicación, la app lo dice y sigue funcionando', async ({ page, context }) => {
  await context.clearPermissions();
  await page.locator('#boton-destino').click();
  await page.locator('[data-acc="gps"]').click();
  await expect(page.locator('[data-r="aviso-gps"]')).toContainText(/permiso|ubicación/);
  await expect(page.locator('[data-acc="gps"]')).toBeEnabled();
  await page.locator('#pestana-rutas').click();
  await page.locator('#tarjetas .tarjeta-ruta').first().click();
  await expect(page.locator('#detalle')).toBeVisible();
});

// ── Computadora: mismas reglas a 1280 y capturas de la maqueta ───────────────
test.describe('computadora 1280 × 800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, geolocation: PLAZA, permissions: ['geolocation'] });

  test('a4, a6 y d2 en computadora; capturas de las 6 pantallas', async ({ page }) => {
    await captura(page, '1-inicio');
    await page.evaluate(() => localStorage.setItem('sjdrbus.recientes', JSON.stringify(['U-001', 'U-012', 'I-062'])));
    await page.reload();
    await abrirMenu(page);
    const pest = await page.locator('#pestanas').boundingBox();
    const cuerpo = await page.locator('#cuerpo').boundingBox();
    expect(pest.y + pest.height).toBeLessThanOrEqual(cuerpo.y + 1);
    await expect(async () => {
      const hoja = await page.locator('#hoja').boundingBox();
      const mapa = await page.locator('#mapa').boundingBox();
      // v0.9 parte 6 (maqueta aprobada): el menú es una tarjeta flotante; el mapa no se recorre.
      expect(hoja.x).toBe(16);
      expect(mapa.x).toBe(0);
    }).toPass();
    expect(await sinTapar(page, OSM_COPYRIGHT)).toBe(true);
    await captura(page, '2-menu');
    await elegirRuta(page, 'U-001');
    await captura(page, '3-detalle');
    await page.locator('#boton-menu').click();
    await expect(page.locator('#chip-ruta')).toBeVisible();
    await captura(page, '4-ruta');
    await page.locator('#cambiar-ruta').evaluate((b) => b.click());
    await page.locator('#boton-paradas').click();
    await expect(page.locator('#aviso-paradas')).toBeVisible();
    await captura(page, '5-paradas');
    await page.locator('#boton-paradas').click();
    await page.locator('#boton-destino').click();
    await page.locator('[data-acc="gps"]').click();
    await expect(page.locator('.calc-salida-texto')).toContainText('Tu ubicación');
    await captura(page, '6-destino');
  });
});
