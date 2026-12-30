// Pilar 5A del Plan de Control: recorrido principal en «Rutas» + verificación de layout a 320 px y 390 px.
import { test, expect } from '@playwright/test';
import { bloquearTeselas, elegirRuta, fijarHora, vigilarSalud } from './ayuda.mjs';

test('recorrido A: filtrar y elegir R1, ver salidas Transit, cambiar sentido, tocar parada y ver estimado', async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '11:55');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  await expect(page.locator('#mapa')).toBeVisible();
  await expect(page.locator('#pie')).toContainText('OpenStreetMap');
  await expect(page.locator('#pie')).toContainText('developed by MIDOT Lab');
  await expect(page.locator('#pie .midot-badge .midot-mark')).toHaveText('MIDOT Lab');
  await expect(page.locator('#pie .midot-badge canvas.midot-canvas')).toHaveCount(0);
  expect(await page.locator('#pie').evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  // En móvil táctil no hay botones + / − ni el antiguo botón de paradas OSM.
  await expect(page.locator('.leaflet-control-zoom')).toBeHidden();
  await expect(page.locator('#boton-paradas')).toHaveCount(0);
  // Nuevo CTA inferior impreso (MIDOT Lab) con sus 5 franjas de marca antes de activar GPS.
  await expect(page.locator('#cercana-pedir .midot-franjas i')).toHaveCount(5);
  await expect(page.locator('#cercana-btn-ubic')).toBeVisible();
  await expect(page.locator('#cercana-btn-ubic')).toContainText('Ver camiones cerca de mí');
  // Botón Modo Oscuro MIDOT (carbón cálido #171613 / papel #e4e1d6): alterna data-tema y theme-color y persiste al recargar.
  const btnTema = page.locator('#boton-tema');
  await expect(btnTema).toBeVisible();
  await btnTema.click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#171613');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  await btnTema.click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
  expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#e4e1d6');

  // 1. Abrir menú, filtrar por «R1» (con font-size >= 16 px para cero auto-zoom en iPhone) y elegir U-001.
  await page.locator('#boton-menu').click();
  const filtro = page.locator('#filtro-rutas');
  await filtro.click();
  const filtroMetricas = await filtro.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const c = document.querySelector('#cuerpo').getBoundingClientRect();
    return {
      fontPx: parseFloat(getComputedStyle(el).fontSize),
      cabeHoriz: r.left >= c.left - 1 && r.right <= c.right + 1,
    };
  });
  expect(filtroMetricas.fontPx).toBeGreaterThanOrEqual(16);
  expect(filtroMetricas.cabeHoriz).toBe(true);
  await filtro.fill('R1');
  await expect(page.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]')).toBeVisible();
  await page.locator('#filtro-limpiar').click();
  await elegirRuta(page, 'U-001');

  // 2. Bottom Sheet de detalle con tarjeta Transit (B2 + próximas salidas + Fijar) y línea continua ancha en mapa.
  await expect(page.locator('#ruta-elegida')).toBeVisible();
  await expect(page.locator('#detalle-transit .ins86')).toContainText('R1');
  await expect(page.locator('#detalle-transit .prox86').first()).toContainText('ESTIMADO');
  const lineaTrazo = page.locator('.leaflet-overlay-pane path.trazo-linea').first();
  await expect(lineaTrazo).toBeVisible();
  const estiloLinea = await lineaTrazo.evaluate((el) => ({
    dash: el.getAttribute('stroke-dasharray'),
    ancho: Number(el.getAttribute('stroke-width') || 0),
  }));
  expect(estiloLinea.dash).toBeNull();
  expect(estiloLinea.ancho).toBeGreaterThanOrEqual(7);
  await page.locator('#fijar-ruta').click();
  await expect(page.locator('#fijar-ruta')).toHaveAttribute('aria-pressed', 'true');

  // 3. Cambiar a Vuelta y regresar a Ida.
  await page.locator('#segmento label').nth(1).click();
  await expect(page.locator('#segmento input[value="vuelta"]')).toBeChecked();
  await page.locator('#segmento label').nth(0).click();
  await expect(page.locator('#segmento input[value="ida"]')).toBeChecked();

  // 4. Abrir paradas plegables (con horas estimadas y conexiones) y tocar parada 5.
  const btnParadas = page.locator('#detalle-datos button[aria-controls="lista-paradas"]');
  await btnParadas.click();
  await expect(page.locator('.linea-paradas')).toBeVisible();
  await expect(page.locator('.linea-paradas .pf-hora').first()).toBeVisible();
  await page.locator('.linea-paradas button').nth(4).click();

  // 5. Ficha de parada (14 min a las 11:55 en R1 ida parada 5/29) y camión B2 en círculo blanco.
  await expect(page.locator('#ficha-est')).toBeVisible();
  await expect(page.locator('#ficha-est')).toContainText('14');
  await expect(page.locator('#ficha-est')).toContainText('ESTIMADO');
  await expect(page.locator('.leaflet-marker-pane .bus86-mapa').first()).toBeVisible();

  expect(externas, `peticiones externas inesperadas: ${externas.join(', ')}`).toEqual([]);
  expect(errores, `errores en consola/página: ${errores.join(' | ')}`).toEqual([]);
});

test('layout móvil: sin desbordes horizontales a 320 px ni a 390 px en Bottom Sheet de detalle y 1 sola ×', async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');

  for (const ancho of [320, 390]) {
    await page.setViewportSize({ width: ancho, height: 664 });
    await page.goto('/');
    await elegirRuta(page, 'U-001');
    await expect(page.locator('#detalle-transit')).toBeVisible();
    await expect(page.locator('#cerrar-detalle')).toBeVisible();
    await expect(page.locator('.hoja-cabeza')).toBeHidden();

    const desborde = await page.evaluate(() => {
      const hoja = document.querySelector('#hoja');
      const cuerpo = document.querySelector('#cuerpo');
      return {
        doc: document.documentElement.scrollWidth - window.innerWidth,
        hoja: hoja ? Math.round(hoja.getBoundingClientRect().right - window.innerWidth) : 0,
        cuerpo: cuerpo ? cuerpo.scrollWidth - cuerpo.clientWidth : 0,
      };
    });
    expect(desborde.doc, `desborde de documento a ${ancho}px`).toBeLessThanOrEqual(1);
    expect(desborde.hoja, `desborde de hoja a ${ancho}px`).toBeLessThanOrEqual(1);
    expect(desborde.cuerpo, `desborde interno de detalle a ${ancho}px`).toBeLessThanOrEqual(1);

    await page.locator('#cerrar-detalle').click();
    await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
  }
});

test('v0.15: enlace directo ?ruta=U-001&sentido=vuelta, botón Compartir y modal Acerca de sin desbordes', async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '11:55');
  const { errores, externas } = vigilarSalud(page);

  // 1. Abrir enlace directo compartido: aterriza en R1 en sentido Vuelta automáticamente.
  await page.goto('/?ruta=U-001&sentido=vuelta');
  await expect(page.locator('#ruta-elegida')).toBeVisible();
  await expect(page.locator('#detalle-transit .ins86')).toContainText('R1');
  await expect(page.locator('#segmento input[value="vuelta"]')).toBeChecked();

  // 2. Probar botón Compartir (en entorno sin navigator.share muestra confirmación ✓ Copiado).
  await page.locator('#compartir-ruta').click();
  await expect(page.locator('#compartir-ruta')).toContainText('Copiado');

  // 3. Cerrar detalle y abrir modal «Acerca de» desde el pie legal; verificar contenido y cierre.
  await page.locator('#cerrar-detalle').click();
  await page.locator('#boton-acerca').click();
  await expect(page.locator('#modal-acerca')).toBeVisible();
  await expect(page.locator('#modal-acerca')).toContainText('Privacidad total');
  await expect(page.locator('#modal-acerca .midot-mark')).toHaveText('MIDOT Lab');

  // Verificar cero desborde horizontal del modal a 320 px.
  await page.setViewportSize({ width: 320, height: 664 });
  const desbordeModal = await page.evaluate(() => {
    const caja = document.querySelector('#modal-acerca .acerca-caja');
    return {
      doc: document.documentElement.scrollWidth - window.innerWidth,
      cajaDer: caja ? Math.round(caja.getBoundingClientRect().right - window.innerWidth) : 0,
    };
  });
  expect(desbordeModal.doc).toBeLessThanOrEqual(1);
  expect(desbordeModal.cajaDer).toBeLessThanOrEqual(1);

  await page.locator('#cerrar-acerca').click();
  await expect(page.locator('#modal-acerca')).toBeHidden();

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
});
