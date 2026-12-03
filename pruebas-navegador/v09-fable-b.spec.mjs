// D-80 (auditoría de tercera parte de v0.9) · grupo B: lo que se ve en pantallas chicas y con teclado, y Calcula.
// H-05 (acostado solo si el ancho supera al alto), H-09 (la ✕ de la ficha siempre a la
// vista), H-10 (pie legal), H-12 (la ficha del camión no tapa al camión), H-15 (teclado), O-05 (doble toque) y O-07. Calcula (H-06, O-09) está en v09-fable-c.spec.mjs.
// Revisa la REGLA, no el conteo del día (lección 11). Cada prueba se corrió con el defecto puesto (lecciones 15 y 17); el
// resultado está en docs/evidencia/v09/correcciones-fable.md.
import { test, expect } from '@playwright/test';
import { abrirMenu, elegirRuta, leerDatos } from './ayuda.mjs';
import { abrirListaParadas, fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const YO = { latitude: 20.38529, longitude: -99.96639 };
const ORIGEN = 'http://localhost:4317';
const trazos = leerDatos('trazos.json').rutas;

async function abrir(browser, { ancho = 390, alto = 844, movil = true, hora = '11:55', corre = false, ubicacion = null, bienvenida = false, extra = {} } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, hasTouch: movil, isMobile: movil, locale: 'es-MX', serviceWorkers: 'block',
    ...(ubicacion ? { geolocation: ubicacion, permissions: ['geolocation'] } : {}),
    storageState: { cookies: [], origins: bienvenida ? [] : [{ origin: ORIGEN, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
    ...extra,
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await fijarHora(page, hora, { corre });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  return { ctx, page };
}
const dentro = (r, vw, vh) => r.x >= -0.5 && r.y >= -0.5 && r.x + r.width <= vw + 0.5 && r.y + r.height <= vh + 0.5;
const choca = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
async function abrirFicha(page, route_id, orden) {
  await elegirRuta(page, route_id);
  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
  await page.locator(`.parada-fila[data-orden="${orden}"]`).click();
  await expect(page.locator('#ficha-est')).toBeVisible();
  await page.waitForTimeout(400);
}
// ¿Lo que hay en el centro de la ✕ es la ✕ (nada la tapa)?
const equis = (page) => page.evaluate(() => {
  const x = document.querySelector('#cerrar-ficha-est');
  const r = x.getBoundingClientRect();
  const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return { x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, libre: !!t && (t === x || x.contains(t)) };
});

// ───────────────────────────── H-05 ─────────────────────────────
for (const [ancho, alto] of [[260, 443], [320, 460]]) {
  test(`fb-01 (H-05): teléfono parado de ${ancho}×${alto}: no es «acostado»; la ficha cabe en la pantalla y su ✕ se puede tocar`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto });
    expect(await page.evaluate(() => matchMedia('(max-height: 500px) and (orientation: landscape)').matches)).toBe(false);
    await abrirFicha(page, 'U-001', 5);
    const f = await page.locator('#ficha-est').boundingBox();
    expect(dentro(f, ancho, alto), `la ficha ${JSON.stringify(f)} cabe en ${ancho}×${alto}`).toBe(true);
    expect(f.width, 'ocupa el ancho de un teléfono parado, no 320 px fijos').toBeLessThanOrEqual(ancho - 20);
    const x = await equis(page);
    expect(x.libre, 'nada tapa la ✕').toBe(true);
    expect(x.x).toBeGreaterThanOrEqual(0);
    expect(x.x + x.w).toBeLessThanOrEqual(ancho);
    expect(x.w).toBeGreaterThanOrEqual(36);
    await page.touchscreen.tap(x.x + x.w / 2, x.y + x.h / 2);
    await expect(page.locator('#ficha-est')).toBeHidden();
    await ctx.close();
  });
}
test('fb-01b (H-05): acostado de verdad (más ancho que alto, 500 px de alto o menos) sigue acostado: ficha de 320 px a la izquierda y zoom abajo', async ({ browser }) => {
  for (const [ancho, alto] of [[844, 390], [740, 360], [667, 375]]) {
    const { ctx, page } = await abrir(browser, { ancho, alto });
    expect(await page.evaluate(() => matchMedia('(max-height: 500px) and (orientation: landscape)').matches)).toBe(true);
    await abrirFicha(page, 'U-001', 5);
    const f = await page.locator('#ficha-est').boundingBox();
    expect(Math.round(f.width), `${ancho}×${alto}`).toBe(320);
    const z = await page.locator('.leaflet-control-zoom').boundingBox();
    expect(z.y, 'acostado el zoom va abajo').toBeGreaterThan(alto / 2);
    await ctx.close();
  }
});

// ───────────────────────────── H-09 ─────────────────────────────
const TAMANOS = [[390, 844, true], [320, 658, true], [360, 780, true], [260, 443, true], [844, 390, true], [1024, 700, false]];
for (const [ancho, alto, movil] of TAMANOS) {
  test(`fb-02 (H-09): a ${ancho}×${alto}${movil ? '' : ' (computadora)'}, con «¿Cómo se calcula?» y «¿Qué lo mueve?» abiertos la ✕ sigue a la vista y la ficha no queda bajo la barra ni la cápsula`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto, movil, ubicacion: YO });
    await expect(page.locator('#cercana .cn-caja')).toBeVisible();
    await abrirFicha(page, 'U-001', 5);
    await page.locator('#boton-formula').click();
    await page.locator('#boton-mueve').click();
    await page.waitForTimeout(300);
    const x = await equis(page);
    expect(x.libre, 'nada tapa la ✕').toBe(true);
    expect(x.y, '✕ dentro de la pantalla (arriba)').toBeGreaterThanOrEqual(0);
    expect(x.y + x.h, '✕ dentro de la pantalla (abajo)').toBeLessThanOrEqual(alto);
    expect(x.x + x.w).toBeLessThanOrEqual(ancho);
    const f = await page.locator('#ficha-est').boundingBox();
    expect(dentro(f, ancho, alto), `la ficha ${JSON.stringify(f)} cabe en ${ancho}×${alto}`).toBe(true);
    const barra = await page.locator('#barra').boundingBox();
    const caps = await page.locator('#cercana .cn-caja').boundingBox();
    const horiz = f.x < caps.x + caps.width && caps.x < f.x + f.width;
    if (movil && ancho < alto) expect(f.y, 'no se mete bajo la cápsula').toBeGreaterThanOrEqual(caps.y + caps.height - 0.5);
    if (!movil && horiz) expect(f.y, 'no se mete bajo la cápsula (computadora)').toBeGreaterThanOrEqual(caps.y + caps.height - 0.5);
    if (movil) expect(f.y, 'no se mete bajo la barra').toBeGreaterThanOrEqual(barra.y + barra.height - 0.5);
    await page.locator('#cerrar-ficha-est').click();
    await expect(page.locator('#ficha-est')).toBeHidden();
    await ctx.close();
  });
}
test('fb-02b (H-09): la ficha del camión con «¿Qué lo mueve?» abierto también deja la ✕ a la vista', async ({ browser }) => {
  for (const [ancho, alto] of [[390, 844], [320, 658], [844, 390]]) {
    const { ctx, page } = await abrir(browser, { ancho, alto });
    await elegirRuta(page, 'U-001');
    await page.keyboard.press('Escape');
    await expect(page.locator('.bus-mapa')).toHaveCount(1);
    await mapaQuieto(page);
    await page.locator('.bus-mapa').click();
    await expect(page.locator('#ficha-est .cam')).toBeVisible();
    await page.locator('#boton-mueve').click();
    await page.waitForTimeout(300);
    const x = await equis(page);
    expect(x.libre, `${ancho}×${alto}: nada tapa la ✕`).toBe(true);
    expect(x.y).toBeGreaterThanOrEqual(0);
    expect(x.y + x.h).toBeLessThanOrEqual(alto);
    await ctx.close();
  }
});

// ───────────────────────────── H-12 ─────────────────────────────
for (const [ancho, alto, ruta] of [[844, 390, 'U-001'], [932, 430, 'U-001'], [740, 360, 'U-001'], [844, 390, 'U-011'], [932, 430, 'U-011'], [740, 360, 'U-011']]) {
  test(`fb-03 (H-12): acostado a ${ancho}×${alto} con la ${ruta === 'U-001' ? 'R1' : 'R11'}, la ficha del camión no tapa al camión que se tocó (queda a la vista, a su lado)`, async ({ browser }) => {
    // con el reloj andando: con la hora congelada el desplazamiento suave de Leaflet no avanza (lo mismo que en la prueba p7-p)
    const { ctx, page } = await abrir(browser, { ancho, alto, corre: true });
    await elegirRuta(page, ruta);
    await page.keyboard.press('Escape');
    await expect(page.locator('.bus-mapa').first()).toBeVisible();
    await mapaQuieto(page);
    await page.locator('.bus-mapa').first().click();
    await expect(page.locator('#ficha-est .cam')).toBeVisible();
    await mapaQuieto(page);
    await page.waitForTimeout(500);
    const f = await page.locator('#ficha-est').boundingBox();
    const b = await page.locator('.bus-mapa .bus-mosaico').first().boundingBox();
    expect(dentro(b, ancho, alto), `el camión ${JSON.stringify(b)} está en la pantalla`).toBe(true);
    expect(choca(f, b), `la ficha ${JSON.stringify(f)} no tapa al camión ${JSON.stringify(b)}`).toBe(false);
    const quien = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.bus-mapa') !== null, { x: b.x + b.width / 2, y: b.y + b.height / 2 });
    expect(quien, 'el camión se ve (nada encima)').toBe(true);
    await ctx.close();
  });
}

// ───────────────────────────── H-10 (solo el enlace) ─────────────────────────────
// El encimado del pie sobre el menú queda como pregunta para Miguel (regla 6: la atribución de OSM visible en todo momento).
test('fb-04 (H-10): los enlaces del pie abren en otra pestaña (no sacan de la app)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  const enlaces = await page.locator('#pie a').evaluateAll((as) => as.map((a) => ({ t: a.textContent, target: a.target, rel: a.rel })));
  expect(enlaces.length).toBeGreaterThanOrEqual(2);
  for (const e of enlaces) {
    expect(e.target, e.t).toBe('_blank');
    expect(e.rel, e.t).toContain('noopener');
  }
  await ctx.close();
});

// ───────────────────────────── H-15 ─────────────────────────────
test('fb-05 (H-15): la bienvenida recibe el foco, es modal, atrapa el foco y Escape la cierra devolviendo el foco al menú', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ancho: 1280, alto: 800, movil: false, bienvenida: true });
  const b = page.locator('#bienvenida');
  await expect(b).toBeVisible();
  await expect(b).toHaveAttribute('aria-modal', 'true');
  expect(await page.evaluate(() => !!document.activeElement?.closest('#bienvenida')), 'el foco empieza dentro de la bienvenida').toBe(true);
  for (let i = 0; i < 9; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#bienvenida')), `Tab ${i + 1} sigue dentro`).toBe(true);
  }
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#bienvenida')), `Mayús+Tab ${i + 1} sigue dentro`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(b).toBeHidden();
  expect(await page.evaluate(() => document.activeElement?.id), 'el foco vuelve al botón del menú').toBe('boton-menu');
  await ctx.close();
});
test('fb-06 (H-15): Escape cierra la ficha abierta', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ancho: 1280, alto: 800, movil: false });
  await abrirFicha(page, 'U-001', 5);
  await page.keyboard.press('Escape'); // en computadora el menú sigue abierto: el primer Escape lo cierra
  if (await page.locator('#ficha-est').isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('#ficha-est')).toBeHidden();
  await ctx.close();
});
test('fb-07 (H-15): al elegir una ruta con Enter el foco va al detalle de la ruta, no se pierde', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ancho: 1280, alto: 800, movil: false });
  await page.locator('#boton-menu').click();
  await page.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#ruta-elegida')).toBeVisible();
  const donde = await page.evaluate(() => ({ id: document.activeElement?.id, dentro: !!document.activeElement?.closest('#ruta-elegida'), tag: document.activeElement?.tagName }));
  expect(donde.dentro, `el foco quedó en ${JSON.stringify(donde)}`).toBe(true);
  await ctx.close();
});
test('fb-08 (H-15): con el menú abierto el foco se queda dentro del menú (Tab y Mayús+Tab dan la vuelta)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ancho: 1280, alto: 800, movil: false });
  await page.locator('#boton-menu').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#hoja')), `Tab ${i + 1} sigue dentro del menú`).toBe(true);
  }
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('#hoja')), `Mayús+Tab ${i + 1} sigue dentro del menú`).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
  await ctx.close();
});

// ───────────────────────────── O-05 ─────────────────────────────
test('fb-09 (O-05): doble toque muy rápido (≤ 60 ms) en «¿A dónde quieres ir?» de la bienvenida: el menú queda abierto, igual que con un toque', async ({ browser }) => {
  // D-83 (2 dic 2026, con el sí de Miguel): la prueba pedía «0 ms entre toques», pero con la máquina cargada los dos clics
  // llegaron a 124 ms uno del otro y la guarda de la app (120 ms) los tomó, con razón, como dos toques: fallaba el instrumento,
  // no la app (docs/evidencia/v09-github/diagnostico.md). Ahora se mide el tiempo real entre los dos clics; si la máquina los
  // separó más de la pausa + 40 ms (lo normal es 25 a 34 ms de más), ese par no cuenta y se repite, hasta 5 veces. Si llegaron
  // a tiempo y el menú se cerró, la prueba falla igual que antes.
  for (const pausa of [0, 30, 60]) {
    const limite = pausa + 40;
    const medidos = [];
    let valido = false;
    for (let intento = 1; intento <= 5 && !valido; intento++) {
      const { ctx, page } = await abrir(browser, { bienvenida: true });
      await page.evaluate(() => {
        window.__clics = [];
        window.addEventListener('click', (e) => { if (e.isTrusted) window.__clics.push(performance.now()); }, true); // solo los clics de un toque, no los que la app genera
      });
      const b = await page.locator('#bienvenida-destino').boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await page.touchscreen.tap(x, y);
      if (pausa) await page.waitForTimeout(pausa);
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(700);
      const clics = await page.evaluate(() => window.__clics);
      expect(clics.length, `con ${pausa} ms: los dos toques dieron dos clics`).toBe(2);
      const entre = Math.round(clics[1] - clics[0]);
      medidos.push(entre);
      if (entre <= limite) {
        valido = true;
        expect(await page.locator('#hoja').getAttribute('class'), `con ${pausa} ms entre toques (medidos: ${entre} ms)`).not.toContain('cerrada');
        await expect(page.locator('#calc-destino')).toBeVisible();
      }
      await ctx.close();
    }
    test.info().annotations.push({ type: 'fb-09', description: `pausa ${pausa} ms · medidos ${medidos.join(', ')} ms` });
    expect(valido, `con ${pausa} ms: en 5 intentos la máquina nunca dio los dos clics en ${limite} ms o menos (${medidos.join(', ')} ms)`).toBe(true);
  }
});

// ───────────────────────────── O-07 ─────────────────────────────
test('fb-10 (O-07): una intermunicipal sin ninguna parada con punto dice «Ninguna de sus 12 paradas tiene punto aún», no «solo 0…», y no repite «Sin trazo»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  await elegirRuta(page, 'I-062');
  await page.locator('#boton-trazo').click();
  const t = await page.locator('#detalle').innerText();
  expect(t).not.toMatch(/solo 0/i);
  expect(t).toMatch(/Ninguna de sus 12 paradas tiene punto/);
  expect((t.match(/sin trazo/gi) ?? []).length, '«Sin trazo» una sola vez (la pastilla)').toBe(1);
  await ctx.close();
});
