// Pilar 5B del Plan de Control: «Calcula tu ruta» y Bottom Sheet A1 «Cerca de ti» (320 px y 390 px).
import { test, expect } from '@playwright/test';
import { bloquearTeselas, fijarHora, vigilarSalud } from './ayuda.mjs';

const UBICACION_PEDREGOSO = { latitude: 20.38529, longitude: -99.96639 };

test('recorrido B1: planear viaje Granjas Banthí → Centro en «Calcula tu ruta»', async ({ page }) => {
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  await page.locator('#boton-destino').click();
  await expect(page.locator('#modo-calcula')).toBeVisible();

  // Elegir origen manual «Granjas Banthí».
  await page.locator('#calcula-contenedor button[data-acc="otro"]').click();
  await page.locator('#calc-origen').fill('Granjas Banthí');
  await page.locator('[data-r="lista-origen"] button').first().click();

  // Elegir destino «Centro».
  await page.locator('#calc-destino').fill('Centro');
  await page.locator('#calcula-contenedor .calc-lugares button').first().click();

  // Verificar que todas las tarjetas (.calc-ruta directas e inciertas) miden igual y la recomendada solo muestra ★ adentro.
  const primeraDirecta = page.locator('[data-r="r-directas"] button').first();
  await expect(primeraDirecta).toBeVisible();
  const metricasTarjetas = await page.evaluate(() => {
    const tarjetas = [...document.querySelectorAll('#calcula-contenedor .calc-ruta')];
    const rects = tarjetas.map((t) => t.getBoundingClientRect());
    const estrella = document.querySelector('[data-r="r-directas"] .calc-recom');
    const re = estrella?.getBoundingClientRect();
    const rp = estrella?.closest('.calc-ruta')?.getBoundingClientRect();
    return {
      total: tarjetas.length,
      maxDiffAlto: rects.length > 1 ? Math.max(...rects.map((r) => Math.abs(r.height - rects[0].height))) : 0,
      maxDiffAncho: rects.length > 1 ? Math.max(...rects.map((r) => Math.abs(r.width - rects[0].width))) : 0,
      textoEstrella: estrella?.textContent?.trim() ?? null,
      estrellaDentro: !!(re && rp && re.top >= rp.top + 5 && re.right <= rp.right - 5),
    };
  });
  expect(metricasTarjetas.maxDiffAlto).toBeLessThanOrEqual(1);
  expect(metricasTarjetas.maxDiffAncho).toBeLessThanOrEqual(1);
  expect(metricasTarjetas.textoEstrella).toBe('RECOMENDADA');
  expect(metricasTarjetas.estrellaDentro).toBe(true);
  await primeraDirecta.click();

  await expect(page.locator('[data-r="ruta-recomendada"]')).toBeVisible();
  await expect(page.locator('[data-r="ruta-recomendada"]')).toContainText('ESTIMADO');
  await expect(page.locator('.leaflet-overlay-pane path.trazo-linea').first()).toBeVisible();

  // Al ver el viaje en el mapa, #hoja-cerca NO compite con el chip del viaje planeado.
  await page.locator('#calcula-contenedor button[data-acc="mapa"]').click();
  await expect(page.locator('#chip-ruta')).toBeVisible();
  await expect(page.locator('#hoja-cerca')).toBeHidden();

  // Al quitar destino (sin viaje elegido pero manteniendo origen manual Granjas Banthí) y cerrar panel,
  // la hoja inferior muestra «CERCA DE GRANJAS BANTHÍ» + botón para quitar/volver a GPS.
  await page.locator('#ver-indicaciones').click();
  await page.locator('#calcula-contenedor button[data-acc="quitar"]').click();
  await page.locator('#cerrar-menu').click();
  await expect(page.locator('#hoja-cerca')).toBeVisible();
  await expect(page.locator('#hoja-cerca .cerca-eyebrow')).toContainText('CERCA DE GRANJAS BANTHÍ');
  await expect(page.locator('#cerca-volver-gps')).toBeVisible();
  await page.locator('#cerca-volver-gps').click();
  await expect(page.locator('#hoja-cerca')).toBeHidden();

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
});

test('recorrido B2: Bottom Sheet A1 «Cerca de ti» sin recortes ni desbordes a 390 px y 320 px, giro de sentido y apertura directa del detalle', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'es-MX',
    permissions: ['geolocation'],
    geolocation: UBICACION_PEDREGOSO,
  });
  const page = await context.newPage();
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  const { errores, externas } = vigilarSalud(page);

  await page.goto('/');
  const hojaCerca = page.locator('#hoja-cerca');
  await expect(hojaCerca).toBeVisible();
  await expect(hojaCerca.locator('.midot-franjas i')).toHaveCount(5);
  await expect(hojaCerca).toContainText('CERCA DE TI');
  await expect(hojaCerca.locator('.fila-cerca').first()).toContainText(/ESTIMADO|EJEMPLO/);
  await expect(hojaCerca.locator('.fila-cerca').first()).toContainText(/min|llegando/);

  // Helper geométrico: comprueba que ningún hijo (.fc-pie, .puntos-sentido, .fc-destino, .fc-der) se sale de su .fila-cerca ni del #hoja-cerca.
  const revisarContencion = async (etiqueta) => {
    const reporte = await page.evaluate(() => {
      const hoja = document.querySelector('#hoja-cerca');
      const rHoja = hoja?.getBoundingClientRect();
      const filasVisibles = [...document.querySelectorAll('#hoja-cerca .fila-cerca')].filter(
        (el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0,
      );
      const fallos = [];
      for (const fila of filasVisibles) {
        const rf = fila.getBoundingClientRect();
        for (const sel of ['.fc-destino', '.fc-pie', '.puntos-sentido', '.fc-der']) {
          const hijo = fila.querySelector(sel);
          if (!hijo || getComputedStyle(hijo).display === 'none') continue;
          const rh = hijo.getBoundingClientRect();
          if (rh.height === 0 || rh.width === 0) continue;
          if (rh.left < rf.left - 1 || rh.right > rf.right + 1 || rh.top < rf.top - 1 || rh.bottom > rf.bottom + 1) {
            fallos.push(`${sel} fuera de .fila-cerca (${Math.round(rh.bottom - rf.bottom)}px abajo, ${Math.round(rh.right - rf.right)}px der)`);
          }
        }
      }
      return {
        visibles: filasVisibles.length,
        fallos,
        doc: document.documentElement.scrollWidth - window.innerWidth,
        hojaDer: rHoja ? Math.round(rHoja.right - window.innerWidth) : 0,
        hojaAbajo: rHoja ? Math.round(rHoja.bottom - window.innerHeight) : 0,
      };
    });
    expect(reporte.fallos, `hijos recortados en ${etiqueta}: ${reporte.fallos.join('; ')}`).toEqual([]);
    expect(reporte.doc, `desborde doc en ${etiqueta}`).toBeLessThanOrEqual(1);
    expect(reporte.hojaDer, `desborde der hoja en ${etiqueta}`).toBeLessThanOrEqual(1);
    expect(reporte.hojaAbajo, `desborde inf hoja en ${etiqueta}`).toBeLessThanOrEqual(1);
    return reporte.visibles;
  };

  // Plegada: exactamente 1 fila completa, en sentido IDA, sin segunda fila cortada ni texto salido del borde.
  const visiblesPlegada = await revisarContencion('390px plegada');
  expect(visiblesPlegada).toBe(1);
  const primeraRutaId = await hojaCerca.locator('.fila-cerca').first().getAttribute('data-ruta');
  expect(await hojaCerca.locator('.fila-cerca').first().getAttribute('data-sentido')).toBe('IDA');

  // Voltear sentido en la ruta #1 estando plegada, luego expandir y verificar que NO desaparece ni salta de lugar.
  await hojaCerca.locator('.fila-cerca').first().locator('.puntos-sentido').click();
  await expect(hojaCerca.locator('.fila-cerca').first()).toHaveAttribute('data-sentido', 'REGRESO');

  // Expandir el Bottom Sheet: todas las demás rutas con ambos sentidos deben nacer en IDA y la #1 debe seguir siendo la misma.
  await hojaCerca.locator('.cerca-manija').click();
  await expect(hojaCerca).toHaveAttribute('data-abierta', 'true');
  await page.waitForTimeout(420);
  await revisarContencion('390px expandida');
  expect(await hojaCerca.locator('.fila-cerca').first().getAttribute('data-ruta')).toBe(primeraRutaId);

  const sentidosRestantes = await page.evaluate((idPrimera) => {
    return [...document.querySelectorAll('#hoja-cerca .fila-cerca:has(.puntos-sentido)')]
      .filter((el) => el.getAttribute('data-ruta') !== idPrimera)
      .map((el) => el.getAttribute('data-sentido'));
  }, primeraRutaId);
  expect(sentidosRestantes.length).toBeGreaterThan(0);
  expect(sentidosRestantes.every((s) => s === 'IDA')).toBe(true);

  // Al volver a plegar, la ruta #1 sigue siendo exactamente la misma (nunca desaparece).
  await hojaCerca.locator('.cerca-manija').click();
  await expect(hojaCerca).toHaveAttribute('data-abierta', 'false');
  expect(await hojaCerca.locator('.fila-cerca').first().getAttribute('data-ruta')).toBe(primeraRutaId);

  // Reabrir para probar cambio de sentido en otra fila y contención a 320 px.
  await hojaCerca.locator('.cerca-manija').click();
  await expect(hojaCerca).toHaveAttribute('data-abierta', 'true');
  const filaConPuntos = hojaCerca.locator('.fila-cerca:has(.puntos-sentido)').nth(1);
  const destinoAntes = await filaConPuntos.locator('.fc-destino').textContent();
  await filaConPuntos.locator('.puntos-sentido').click();
  await expect(filaConPuntos.locator('.fc-destino')).not.toHaveText(destinoAntes ?? '');

  // Verificar contención estricta también a 320 px (iPhone SE / Android compacto).
  await page.setViewportSize({ width: 320, height: 664 });
  await page.waitForTimeout(100);
  await revisarContencion('320px expandida');

  // Tocar una fila debe abrir directo el Bottom Sheet de detalle (#detalle-transit), no la ficha aislada.
  await hojaCerca.locator('.fila-cerca').first().click();
  await expect(page.locator('#detalle-transit')).toBeVisible();
  await expect(page.locator('#ficha-est')).toBeHidden();

  expect(externas).toEqual([]);
  expect(errores).toEqual([]);
  await context.close();
});
