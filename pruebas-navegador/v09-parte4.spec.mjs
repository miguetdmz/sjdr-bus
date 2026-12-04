// D-77 v0.9 parte 4: lista de paradas vertical dentro del detalle de la ruta (maqueta aprobada: docs/maquetas/integral/).
// Línea vertical con círculos y nombres (ajustes 1.5 y 2.3), iconos grandes de inicio y fin, sin códigos, sin encabezado
// repetido. Revisa la regla, no el pixel del día (lección 11). Aquí los toques son de dedo: por la lista, no por el mapa.
import { test, expect } from '@playwright/test';
import { elegirRuta, leerDatos, sentido, vigilarRed } from './ayuda.mjs';
import { abrirListaParadas, fijarHora } from './v09-ayuda.mjs';

const R1 = 'U-001';
const trazos = leerDatos('trazos.json');
const de = (id, k) => trazos.rutas.find((r) => r.route_id === id).sentidos[k].paradas;
const CLASE = { UBICADO: 'ubicado', APROXIMADO: 'aprox', 'SIN PUNTO': 'sinpunto' };

test.beforeEach(async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, '11:55', { corre: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
});

const filas = (page) => page.locator('.linea-paradas .parada-fila');

test('p4-a: la lista trae las paradas de ESTE sentido, en orden, sin códigos y sin encabezado repetido', async ({ page }) => {
  await elegirRuta(page, R1);
  const ida = de(R1, 'IDA');
  await expect(filas(page)).toHaveCount(ida.length);
  await expect(page.locator('.linea-paradas .pf-nombre')).toHaveText(ida.map((p) => p.nombre));
  await expect(page.locator('.linea-paradas li.primera')).toHaveCount(1);
  await expect(page.locator('.linea-paradas li.ultima')).toHaveCount(1);
  await expect(page.locator('.linea-paradas > li').first()).toHaveClass(/primera/);
  await expect(page.locator('.linea-paradas > li').last()).toHaveClass(/ultima/);
  // Ningún código de parada a la vista (solo en data-codigo) y ningún «Paradas en orden · 29».
  const texto = await page.locator('#detalle').innerText();
  expect(texto).not.toMatch(/P-\d{3,}/);
  expect(texto).not.toMatch(/paradas en orden/i);
  await expect(filas(page).first()).toHaveAttribute('data-codigo', /^P-\d+$/);
  // La vuelta trae la suya.
  await sentido(page, 1);
  const vuelta = de(R1, 'REGRESO');
  await expect(filas(page)).toHaveCount(vuelta.length);
  await expect(page.locator('.linea-paradas .pf-nombre')).toHaveText(vuelta.map((p) => p.nombre));
  expect(vuelta.length).not.toBe(ida.length);
});

test('p4-b: el círculo dice el estado de cada parada (lleno, punteado, hueco gris) y una leyenda lo explica; cuadra con el mapa', async ({ page }) => {
  await elegirRuta(page, R1);
  const ida = de(R1, 'IDA');
  const clases = await page.locator('.linea-paradas .parada-fila').evaluateAll((fs) => fs.map((f) => [f.dataset.estado, f.querySelector('.pf-nodo').className]));
  expect(clases.length).toBe(ida.length);
  for (const [i, [estado, clase]] of clases.entries()) {
    expect(estado, `parada ${i + 1}`).toBe(ida[i].estado);
    expect(clase, `parada ${i + 1}`).toContain(CLASE[estado]);
  }
  expect(new Set(clases.map((c) => c[0])).size, 'la R1 ida trae los tres estados').toBe(3);
  await expect(page.locator('.lp-leyenda .lp-ley-item')).toHaveText(['En el mapa', 'Aproximado', 'Sin punto']);
  // Las que tienen punto son las que se dibujan en el mapa.
  await expect(page.locator('.parada-num')).toHaveCount(ida.filter((p) => p.estado !== 'SIN PUNTO').length);
});

test('p4-c: inicio y fin con iconos grandes; nombres y círculos del medio 25 % más chicos (ajuste 2.3)', async ({ page }) => {
  await elegirRuta(page, R1);
  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
  const medida = (sel) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return [parseFloat(c.fontSize), e.getBoundingClientRect().width]; });
  const [fMedio] = await medida('.linea-paradas li:not(.primera):not(.ultima) .pf-nombre');
  const [fInicio] = await medida('.linea-paradas li.primera .pf-nombre');
  const [fFin] = await medida('.linea-paradas li.ultima .pf-nombre');
  expect(fInicio).toBe(13);
  expect(fFin).toBe(13);
  expect(fMedio, '25 % menos que el inicio y el fin').toBeCloseTo(13 * 0.75, 2);
  const [, nMedio] = await medida('.linea-paradas li:not(.primera):not(.ultima) .pf-nodo');
  const [, nInicio] = await medida('.linea-paradas li.primera .pf-nodo');
  const [, nFin] = await medida('.linea-paradas li.ultima .pf-nodo');
  expect(nMedio).toBe(9);
  expect(nInicio).toBe(18);
  expect(nFin).toBe(18);
});

test('p4-d: tocar una parada de la lista abre su ficha con el «próximo camión» y la resalta; también una SIN PUNTO', async ({ page }) => {
  await elegirRuta(page, R1);
  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
  const ida = de(R1, 'IDA');
  const conPunto = ida.find((p) => p.orden > 2 && p.estado === 'UBICADO');
  await page.locator(`.parada-fila[data-orden="${conPunto.orden}"]`).click();
  const f = page.locator('#ficha-est');
  await expect(f).toBeVisible();
  await expect(f.locator('.ficha-est-titulo > b')).toHaveText(conPunto.nombre);
  await expect(f.locator('.mini-orden')).toContainText(`${conPunto.orden}/${ida.length}`);
  await expect(f.locator('.proximo')).toHaveAttribute('data-proximo', /^\d+$/);
  await expect(page.locator('#hoja')).toHaveClass(/cerrada/); // en teléfono el menú se quita para ver el mapa
  await expect(page.locator('.parada-num.elegida')).toHaveCount(1);
  // Al volver al menú, la fila elegida queda marcada.
  await page.locator('#boton-menu').click();
  await expect(page.locator('.parada-fila[aria-current="true"]')).toHaveAttribute('data-orden', String(conPunto.orden));
  // Una parada SIN PUNTO también abre su ficha (hay tiempo estimado), pero no tiene marcador en el mapa.
  const sinPunto = ida.find((p) => p.estado === 'SIN PUNTO' && p.orden > 1 && p.orden < ida.length);
  await page.locator(`.parada-fila[data-orden="${sinPunto.orden}"]`).click();
  await expect(f.locator('.ficha-est-titulo > b')).toHaveText(sinPunto.nombre);
  await expect(f.locator('.proximo')).toBeVisible();
  await expect(page.locator('.parada-num.elegida')).toHaveCount(0);
});

test('p4-e: en las 42 rutas y sus 2 sentidos la lista trae SUS paradas, de la primera a la última (reglas 9 y 10)', async ({ page }) => {
  test.setTimeout(180_000);
  for (const r of trazos.rutas) {
    await elegirRuta(page, r.route_id);
    for (const [i, k] of [[0, 'IDA'], [1, 'REGRESO']]) {
      if (i) await sentido(page, 1);
      const paradas = r.sentidos[k].paradas;
      await expect(filas(page), `${r.route_id} ${k}`).toHaveCount(paradas.length);
      await expect(page.locator('.linea-paradas .pf-nombre').first(), `${r.route_id} ${k}: primera`).toHaveText(paradas[0].nombre);
      await expect(page.locator('.linea-paradas .pf-nombre').last(), `${r.route_id} ${k}: última`).toHaveText(paradas.at(-1).nombre);
    }
  }
});

test('p4-f: tocar una parada de la lista no hace ninguna petición de red (regla 7)', async ({ page }) => {
  await elegirRuta(page, R1);
  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
  const vistas = await vigilarRed(page);
  await page.locator('.parada-fila[data-orden="5"]').click();
  await expect(page.locator('#ficha-est')).toBeVisible();
  expect(vistas, 'peticiones después del toque').toEqual([]);
});

for (const [nombre, v, movil] of [['390 × 844', { width: 390, height: 844 }, true], ['320 × 658', { width: 320, height: 658 }, true], ['acostado 844 × 280', { width: 844, height: 280 }, true], ['computadora 1280 × 800', { width: 1280, height: 800 }, false]]) {
  test.describe(`p4-g ${nombre}`, () => {
    test.use({ viewport: v, isMobile: movil, hasTouch: movil });
    test('la lista no desborda de lado, los nombres largos se parten, y se llega al final del detalle', async ({ page }) => {
      await elegirRuta(page, R1);
      await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
      const [sw, cw] = await page.locator('.hoja-cuerpo').evaluate((e) => [e.scrollWidth, e.clientWidth]);
      expect(sw, 'sin scroll de lado en el menú').toBeLessThanOrEqual(cw);
      const largo = await page.locator('.linea-paradas .pf-nombre').evaluateAll((ns) => ns.every((n) => n.scrollWidth <= n.clientWidth + 1 && n.getBoundingClientRect().right <= n.closest('.hoja-cuerpo').getBoundingClientRect().right + 1));
      expect(largo, 'ningún nombre se sale de su caja').toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(v.width);
      await page.locator('#detalle .detalle-pie').scrollIntoViewIfNeeded();
      await expect(page.locator('#detalle .detalle-pie')).toBeInViewport();
      await expect(page.locator('.lp-leyenda')).toBeVisible();
    });
  });
}
