// D-80 (auditoría de tercera parte de v0.9) · grupo A: lo que dicen la ficha de parada, la ficha del camión y la cápsula/tablero
// de «Tu parada más cercana». H-01, H-02, H-03, H-04, H-08, H-13 (solo horario), H-14, H-16 y O-01.
// Revisa la REGLA, no el conteo del día (lección 11): los oráculos salen de trazos.json y estimador.json con la fórmula de HANDOFF §5.2.
// Cada prueba se corrió con el defecto puesto (código de la app antes del arreglo) y debía fallar (lecciones 15 y 17):
// el resultado está en docs/evidencia/v09/correcciones-fable.md.
import { test, expect } from '@playwright/test';
import { abrirMenu, elegirRuta, leerDatos, sentido } from './ayuda.mjs';
import { abrirListaParadas, fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const YO = { latitude: 20.38529, longitude: -99.96639 }; // la de la maqueta de D-79
const ORIGEN = 'http://localhost:4317';
const trazos = leerDatos('trazos.json').rutas;
const config = leerDatos('estimador.json').rutas;
const min = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hh = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const rad = Math.PI / 180;
const metros = (a, b) => {
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};
// Próximo camión en minutos (HANDOFF §5.2), igual que la prueba de la parte 7; null si falta un dato o fuera de servicio.
function proximo(route_id, key, orden, total, hhmm) {
  const c = config[route_id];
  const v = (o) => (o && o.tipo !== 'POR CAPTURAR' && o.valor != null ? o.valor : null);
  const unidades = v(c.unidades), vueltas = v(c.vueltas_dia), hor = v(c.horario), dur = v(c[key].duracion_min);
  if ([unidades, vueltas, hor, dur].some((z) => z == null) || v(c.IDA.duracion_min) == null || v(c.REGRESO.duracion_min) == null) return null;
  const t = min(hhmm);
  if (t < min(hor.inicio)) return null;
  const servicio = min(hor.fin) - min(hor.inicio), frec = servicio / (unidades * vueltas);
  const enRuta = ((dur * 60) / Math.max(1, total - 1)) * Math.max(0, orden - 1) / 60;
  const desde = t - min(hor.inicio);
  const k = Math.max(0, Math.ceil((desde - enRuta) / frec));
  return k * frec <= servicio ? Math.round(k * frec + enRuta - desde) : null;
}
const paradasConPunto = trazos.flatMap((r) => ['IDA', 'REGRESO'].flatMap((key) => (r.sentidos[key]?.paradas ?? []).filter((p) => p.lat != null && (p.estado === 'UBICADO' || p.estado === 'APROXIMADO')).map((p) => ({ ...p, route_id: r.route_id, key }))));

async function abrir(browser, { ancho = 390, alto = 844, permiso = 'concedido', hora = '11:55', corre = false, segundos = 0, ubicacion = YO, escala = 1, antes } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'es-MX', serviceWorkers: 'block',
    geolocation: ubicacion, ...(permiso === 'concedido' ? { permissions: ['geolocation'] } : {}),
    storageState: { cookies: [], origins: [{ origin: ORIGEN, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__opciones = [];
    const g = navigator.geolocation;
    if (g) { const o = g.getCurrentPosition.bind(g); g.getCurrentPosition = (ok, mal, op) => { window.__opciones.push(op ? { ...op } : null); return o(ok, mal, op); }; }
  });
  if (escala !== 1) {
    // Letra grande emulada (como el guion 08 de la auditoría): se multiplica solo el tamaño de la letra de la hoja de estilos.
    await page.addInitScript((f) => {
      const escalar = () => {
        const andar = (rs) => { for (const r of rs) { if (r.cssRules) andar(r.cssRules); if (r.style && !r.__esc) { r.__esc = 1; const fs = r.style.fontSize; if (/px$/.test(fs)) r.style.fontSize = `${parseFloat(fs) * f}px`; } } };
        for (const hoja of document.styleSheets) { try { andar(hoja.cssRules); } catch { /* otra hoja */ } }
      };
      addEventListener('load', escalar);
    }, escala);
  }
  await fijarHora(page, hora, { corre, segundos });
  if (antes) await antes(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  if (escala !== 1) await page.waitForTimeout(300);
  return { ctx, page };
}
const capsula = (page) => page.locator('#cercana .cn-caja');
async function abrirTablero(page) {
  await page.locator('#cercana-cab').click();
  await expect(page.locator('#cercana')).toHaveAttribute('data-abierto', 'true');
  await page.waitForTimeout(900);
}
// Abre la ficha de una parada con punto tocando su fila en la lista del menú (como la persona).
async function abrirFicha(page, route_id, key, orden) {
  await elegirRuta(page, route_id);
  if (key === 'REGRESO') await sentido(page, 1);
  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
  await page.locator(`.parada-fila[data-orden="${orden}"]`).click();
  await expect(page.locator('#ficha-est')).toBeVisible();
}

// ───────────────────────────── H-01 ─────────────────────────────
for (const hora of ['06:46', '17:33', '05:30', '07:09', '22:00']) {
  test(`fa-01 (H-01): a las ${hora}, una parada con menos de 1 min dice «llegando» en la ficha, no «≈ 0 min»`, async ({ browser }) => {
    // Una parada de las rutas con datos cuyo próximo, a esa hora, es 0 (buscada con el oráculo).
    const c = paradasConPunto
      .filter((p) => ['U-001', 'U-011', 'U-014'].includes(p.route_id))
      .map((p) => ({ p, total: trazos.find((r) => r.route_id === p.route_id).sentidos[p.key].paradas.length }))
      .find(({ p, total }) => proximo(p.route_id, p.key, p.orden, total, hora) === 0);
    expect(c, `una parada con próximo = 0 a las ${hora}`).toBeDefined();
    const { ctx, page } = await abrir(browser, { permiso: 'pregunta', hora });
    await abrirFicha(page, c.p.route_id, c.p.key, c.p.orden);
    const f = page.locator('#ficha-est');
    await expect(f.locator('.proximo')).toHaveAttribute('data-proximo', '0');
    await expect(f.locator('.proximo-num')).toHaveText(/llegando/);
    expect(await f.innerText()).not.toMatch(/≈\s*0\b/);
    await expect(f.locator('.proximo-chips')).toContainText('ESTIMADO');
    expect(await page.locator('body').innerText()).not.toMatch(/≈\s*0\s*min|\b0\s*min\b/);
    await ctx.close();
  });
}

test('fa-01b (H-01): la ficha del camión dice «llegando» (no «menos de 1 min») y nunca «0 min»; el mismo texto que las demás pantallas', async ({ browser }) => {
  let con0 = 0;
  for (const segundos of [0, 12, 24, 36, 48]) {
    const { ctx, page } = await abrir(browser, { permiso: 'pregunta', hora: '11:55', segundos });
    await elegirRuta(page, 'U-001');
    await page.keyboard.press('Escape');
    await expect(page.locator('.bus-mapa')).toHaveCount(1);
    await mapaQuieto(page);
    await page.locator('.bus-mapa').click();
    const prox = page.locator('[data-r="proxima-parada"]');
    await expect(prox).toBeVisible();
    const n = Number(await prox.getAttribute('data-min'));
    const t = (await page.locator('#ficha-est .cam-min').innerText()).replace(/\s+/g, ' ');
    if (n < 1) { con0++; expect(t, `a las 11:55:${segundos}`).toBe('llegando'); } else expect(t).toMatch(new RegExp(`^≈ ${n} min$`));
    expect(await page.locator('#ficha-est').innerText()).not.toMatch(/menos de 1 min|≈\s*0\b/);
    await ctx.close();
  }
  expect(con0, 'la prueba vio al menos un caso de menos de 1 min').toBeGreaterThan(0);
});

// ─────────────────── H-02 y H-13: el horario de muestra lleva EJEMPLO; fuera de horario no «faltan datos» ───────────────────
test('fa-02 (H-02, H-13): a las 00:10 la ficha dice que no hay servicio, con su horario y EJEMPLO; ni «Faltan datos» ni «no se inventa»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'pregunta', hora: '00:10' });
  await abrirFicha(page, 'U-001', 'IDA', 5);
  const f = page.locator('#ficha-est');
  await expect(f.locator('.proximo-motivo')).toHaveText('Fuera del horario de servicio (05:30–22:00)');
  await expect(f.locator('.proximo .px-ejemplo'), 'EJEMPLO junto al horario').toHaveText('EJEMPLO');
  expect(await f.innerText()).not.toMatch(/no se inventa/i);
  await page.locator('#boton-formula').click();
  const t = await f.innerText();
  expect(t).not.toMatch(/Faltan datos/i);
  expect(t).toMatch(/no hay servicio/i);
  await expect(page.locator('#formula-texto .formula-fuera')).toContainText('05:30–22:00');
  await expect(page.locator('#formula-texto .formula-fuera .px-ejemplo')).toHaveText('EJEMPLO');
  await ctx.close();
});

test('fa-02b (H-13): lo que NO cambia: una ruta sin datos sigue con su titular «Dato por capturar…» y su explicación', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'pregunta', hora: '11:55' });
  await elegirRuta(page, 'U-002');
  // R2 no tiene trazo con punto: se abre la primera parada con punto que tenga
  const r2 = trazos.find((r) => r.route_id === 'U-002').sentidos.IDA.paradas.find((p) => p.lat != null);
  if (r2) {
    await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
    await page.locator(`.parada-fila[data-orden="${r2.orden}"]`).click();
    await expect(page.locator('#ficha-est .proximo-motivo')).toHaveText(/^Dato por capturar: /);
    await expect(page.locator('#ficha-est .nota')).toContainText('no se inventa');
    await page.locator('#boton-formula').click();
    await expect(page.locator('#formula-texto')).toContainText('Faltan datos para calcular');
  }
  await ctx.close();
});

// ─────────────────── H-07 en pantalla: el camión del mapa y la ficha de la parada cuadran después del cierre ───────────────────
test('fa-07 (H-07): a las 22:03, con camión en el mapa, la ficha de una parada que le falta da «≈ N min» y no «Fuera del horario»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'pregunta', hora: '22:03' });
  await elegirRuta(page, 'U-001');
  await expect(page.locator('.bus-mapa')).toHaveCount(1);
  await expect(page.locator('#bus-estado')).toContainText('autobús ESTIMADO en este sentido a las 22:03');
  await abrirMenu(page);
  await abrirListaParadas(page); // D-84 renglón 13: la lista nace plegada; se abre «Paradas (N)» (respuesta 14 de Miguel)
  await page.locator('.parada-fila[data-orden="10"]').click();
  const f = page.locator('#ficha-est');
  await expect(f.locator('.proximo-num')).toBeVisible();
  expect(await f.innerText()).not.toMatch(/Fuera del horario/);
  await ctx.close();
});

// ─────────────────── H-02, H-08: cápsula y tablero de madrugada ───────────────────
test('fa-03 (H-02, H-08): a las 00:10 la cápsula plegada y el tablero dicen el MISMO motivo (fuera del horario, con EJEMPLO) y los minutos a pie llevan ESTIMADO', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { hora: '00:10' });
  await expect(capsula(page)).toBeVisible();
  const plegada = (await page.locator('#cercana .cn-primera').innerText()).replace(/\s+/g, ' ');
  expect(plegada).not.toMatch(/dato por capturar/i);
  expect(plegada).toMatch(/Fuera del horario/);
  await expect(page.locator('#cercana .cn-primera .eje'), 'EJEMPLO junto al motivo en la cápsula').toHaveText('EJEMPLO');
  await expect(page.locator('#cercana .cn-pie .est'), 'ESTIMADO junto a los minutos a pie, también plegada').toHaveText('ESTIMADO');
  await abrirTablero(page);
  const filas = page.locator('#cercana .cn-fila');
  for (const fila of await filas.all()) {
    const motivo = (await fila.locator('.cn-sin').innerText()).replace(/\s+/g, ' ');
    if (/Fuera del horario/.test(motivo)) {
      expect(motivo).toMatch(/\(\d\d:\d\d–\d\d:\d\d\)/);
      await expect(fila.locator('.cn-chips .eje'), 'EJEMPLO junto al horario en la fila').toHaveText('EJEMPLO');
    }
  }
  expect((await filas.first().locator('.cn-sin').innerText())).toMatch(/Fuera del horario/);
  await ctx.close();
});

test('fa-03b (H-01): la cápsula y el tablero dicen «llegando» con menos de 1 min (la misma función), nunca «≈ 0 min»', async ({ browser }) => {
  // hora y ubicación de la prueba p7-h: alguna ruta de la parada más cercana llega en 0 min
  const parada = paradasConPunto.filter((p) => metros({ lat: YO.latitude, lon: YO.longitude }, p) < 600)[0];
  expect(parada).toBeDefined();
  const mismas = paradasConPunto.filter((p) => p.numero === parada.numero || (p.lat === parada.lat && p.lon === parada.lon));
  let hallado = null;
  for (const x of mismas) {
    const total = trazos.find((r) => r.route_id === x.route_id).sentidos[x.key].paradas.length;
    for (let t = min('05:00'); t < min('22:30') && !hallado; t++) if (proximo(x.route_id, x.key, x.orden, total, hh(t)) === 0) hallado = { hora: hh(t) };
  }
  expect(hallado).not.toBeNull();
  const { ctx, page } = await abrir(browser, { hora: hallado.hora, ubicacion: { latitude: parada.lat, longitude: parada.lon } });
  await expect(capsula(page)).toBeVisible();
  expect(await page.locator('#cercana').innerText()).not.toMatch(/≈\s*0\b/);
  await abrirTablero(page);
  expect(await page.locator('#cercana').innerText()).toContain('llegando');
  expect(await page.locator('#cercana').innerText()).not.toMatch(/≈\s*0\b/);
  await ctx.close();
});

// ─────────────────── H-03: sin límite de distancia ───────────────────
const LEJOS = [
  ['Ciudad de México', { latitude: 19.4326, longitude: -99.1332 }],
  ['0,0', { latitude: 0, longitude: 0 }],
  ['Tequisquiapan', { latitude: 20.5176, longitude: -99.8955 }],
];
for (const [nombre, ubicacion] of LEJOS) {
  test(`fa-04 (H-03): con la ubicación en ${nombre} (lejos de toda parada) la cápsula dice que no hay paradas cerca, sin nombre, distancia ni minutos`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ubicacion });
    await expect(capsula(page)).toBeVisible();
    const t = (await page.locator('#cercana').innerText()).replace(/\s+/g, ' ');
    expect(t).toMatch(/Ninguna parada a menos de 1,5 km/);
    expect(t).not.toMatch(/\d+\s*min|\d\s*km ·|dato por capturar|llegando/i);
    await expect(page.locator('#cercana-cab')).toBeHidden();
    await expect(page.locator('#cercana')).toHaveAttribute('data-estado', 'lejos');
    await ctx.close();
  });
}
test('fa-04b (H-03): el tope es el de Calcula (1500 m): a 1.4 km de la parada más cercana sí hay cápsula; a 1.6 km, el aviso', async ({ browser }) => {
  const norte = paradasConPunto.reduce((a, b) => (a.lat > b.lat ? a : b));
  const dLat = (m) => m / 111195; // metros → grados de latitud
  const cerca = { latitude: norte.lat + dLat(1400), longitude: norte.lon };
  const lejos = { latitude: norte.lat + dLat(1600), longitude: norte.lon };
  const a = await abrir(browser, { ubicacion: cerca });
  await expect(capsula(a.page)).toBeVisible();
  await expect(a.page.locator('#cercana')).toHaveAttribute('data-estado', 'con');
  await expect(a.page.locator('#cercana-cab')).toBeVisible();
  await a.ctx.close();
  const b = await abrir(browser, { ubicacion: lejos });
  await expect(capsula(b.page)).toBeVisible();
  await expect(b.page.locator('#cercana')).toHaveAttribute('data-estado', 'lejos');
  await b.ctx.close();
});

// ─────────────────── H-04: zoom y letra grande: nunca se recortan ESTIMADO ni EJEMPLO ───────────────────
// «Dentro»: la caja de cada etiqueta cabe dentro de la cápsula y de la pantalla, y su texto cabe en su propia caja.
async function etiquetasDentro(page) {
  return page.evaluate(() => {
    const caja = document.querySelector('#cercana .cn-caja').getBoundingClientRect();
    const malas = [];
    const etiquetas = [...document.querySelectorAll('#cercana .cn-cab .cn-chips i')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).visibility !== 'hidden'; });
    for (const e of etiquetas) {
      const r = e.getBoundingClientRect();
      if (r.left < caja.left - 0.5 || r.right > caja.right + 0.5 || r.right > innerWidth + 0.5 || r.left < -0.5) malas.push(`${e.textContent}: ${Math.round(r.left)}..${Math.round(r.right)} fuera de ${Math.round(caja.left)}..${Math.round(caja.right)}`);
      if (e.scrollWidth > e.clientWidth + 0.5) malas.push(`${e.textContent} recortada por dentro`);
    }
    return { malas, n: etiquetas.length, textos: etiquetas.map((e) => e.textContent) };
  });
}
for (const [ancho, alto, escala, hora] of [[260, 443, 1, '11:55'], [288, 640, 1, '11:55'], [320, 640, 1, '11:55'], [360, 740, 1.3, '11:55'], [320, 640, 1, '00:10'], [260, 443, 1, '00:10']]) {
  test(`fa-05 (H-04): a ${ancho} px${escala !== 1 ? ` con letra ×${escala}` : ''} a las ${hora}, ESTIMADO y EJEMPLO se ven completos y dentro de la pantalla en la cápsula plegada`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto, hora, escala });
    await expect(capsula(page)).toBeVisible();
    await page.waitForTimeout(500);
    const r = await etiquetasDentro(page);
    expect(r.n, 'hay etiquetas que revisar').toBeGreaterThanOrEqual(2);
    expect(r.textos).toContain('ESTIMADO');
    expect(r.textos).toContain('EJEMPLO');
    expect(r.malas).toEqual([]);
    // El orden de recorte: si la distancia ya se recortó, el nombre ya no tiene lugar (se corta primero).
    const orden = await page.evaluate(() => {
      const nombre = document.querySelector('#cercana .cn-nombre').getBoundingClientRect().width;
      const dist = document.querySelector('#cercana .cn-dist');
      const cortada = dist.getBoundingClientRect().width === 0 || dist.scrollWidth > dist.clientWidth + 0.5;
      return { nombre, cortada };
    });
    if (orden.cortada) expect(orden.nombre, 'la distancia solo se corta cuando el nombre ya se agotó').toBeLessThan(30);
    await ctx.close();
  });
}

// ─────────────────── H-16: el tablero abierto lleva el nombre completo ───────────────────
for (const [ancho, alto] of [[390, 844], [440, 763], [360, 740], [320, 658]]) {
  test(`fa-06 (H-16): a ${ancho} px el tablero abierto muestra el nombre de la parada completo (hasta 2 renglones); plegada se sigue cortando`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto });
    await expect(capsula(page)).toBeVisible();
    const nombre = await page.locator('#cercana .cn-nombre').innerText();
    const largo = await page.locator('#cercana .cn-nombre').evaluate((e) => ({ recortado: e.scrollWidth > e.clientWidth + 0.5, w: e.clientWidth }));
    expect(nombre.length).toBeGreaterThan(20);
    await abrirTablero(page);
    const abierto = await page.locator('#cercana .cn-nombre').evaluate((e) => {
      const cs = getComputedStyle(e);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25;
      return { cortadoAncho: e.scrollWidth > e.clientWidth + 0.5, cortadoAlto: e.scrollHeight > e.clientHeight + 1, renglones: Math.round(e.getBoundingClientRect().height / lh), plegadoConPuntos: cs.textOverflow === 'ellipsis' && cs.whiteSpace === 'nowrap' };
    });
    expect(abierto.plegadoConPuntos, 'abierto ya no se corta con «…» en un renglón').toBe(false);
    expect(abierto.cortadoAncho).toBe(false);
    expect(abierto.cortadoAlto, 'el nombre cabe en sus renglones').toBe(false);
    expect(abierto.renglones).toBeLessThanOrEqual(2);
    expect(largo.recortado || ancho >= 360, 'plegada se corta (si no cabe)').toBeTruthy();
    // plegar de nuevo: vuelve a una sola línea
    await page.locator('#cercana-cab').click();
    await page.waitForTimeout(500);
    expect(await page.locator('#cercana .cn-nombre').evaluate((e) => getComputedStyle(e).whiteSpace)).toBe('nowrap');
    await ctx.close();
  });
}

// ─────────────────── O-01: «+N rutas más» no parece enlace ───────────────────
test('fa-07b (O-01): «+N rutas más» se lee como texto normal (no del color de los enlaces y sin subrayado)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  await expect(capsula(page)).toBeVisible();
  await abrirTablero(page);
  const mas = page.locator('#cercana-mas');
  await expect(mas).toBeVisible();
  const r = await page.evaluate(() => {
    const m = getComputedStyle(document.querySelector('#cercana-mas'));
    const enlace = getComputedStyle(document.querySelector('.cn-cab .cn-chev'));
    const nota = getComputedStyle(document.querySelector('#cercana .cn-nota'));
    return { color: m.color, enlace: enlace.color, nota: nota.color, subrayado: m.textDecorationLine, tag: document.querySelector('#cercana-mas').tagName };
  });
  expect(r.tag).toBe('SPAN');
  expect(r.color, 'el color del texto normal de la nota, no el de lo que se toca').toBe(r.nota);
  expect(r.color).not.toBe(r.enlace);
  expect(r.subrayado).toBe('none');
  await ctx.close();
});

// ─────────────────── H-14: «mi ubicación» pide una lectura nueva ───────────────────
test('fa-08 (H-14): al tocar «mi ubicación» se pide una lectura nueva (maximumAge 0) y la cápsula se recalcula con la posición nueva', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  await expect(capsula(page)).toBeVisible();
  const antes = (await page.locator('#cercana .cn-nombre').innerText()).trim();
  // Se mueve 1.5 km hacia otra parte de la ciudad: la parada de otra zona
  const otra = paradasConPunto.find((p) => metros({ lat: YO.latitude, lon: YO.longitude }, p) > 1800 && metros({ lat: YO.latitude, lon: YO.longitude }, p) < 3500);
  expect(otra).toBeDefined();
  await ctx.setGeolocation({ latitude: otra.lat, longitude: otra.lon });
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__opciones.length = 0; });
  await page.locator('#ubicame').click();
  await expect.poll(async () => page.evaluate(() => window.__opciones.length)).toBeGreaterThan(0);
  const op = await page.evaluate(() => window.__opciones.at(-1));
  expect(op.maximumAge, 'lectura nueva, no la guardada').toBe(0);
  await expect.poll(async () => (await page.locator('#cercana .cn-nombre').innerText()).trim(), { timeout: 8000 }).not.toBe(antes);
  await ctx.close();
});
