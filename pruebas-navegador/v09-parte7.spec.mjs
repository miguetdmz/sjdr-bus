// D-79 · v0.9 parte 7 · «Tu parada más cercana» (aprobada por Miguel, 27 nov 2026; maqueta: docs/maquetas/integral/modulos/cercana.js).
// Revisa la regla, no el conteo del día (lección 11). La ubicación es la geolocalización emulada de Playwright con la coordenada
// de la maqueta [20.38529, -99.96639]; en la app real nunca hay ubicación de ejemplo. Hora de la app: 11:55 del 27 nov 2026 (México).
// Los números se calculan AQUÍ con la fórmula de HANDOFF §5.2 y con las paradas de trazos.json (no con el código de la app):
//   frecuencia = (fin − inicio) ÷ (unidades × vueltas); en ruta = (duración ÷ (paradas − 1)) × (orden − 1); salidas parejas desde el
//   inicio del servicio; próximo = k × frecuencia + en ruta − minutos desde el inicio, con k el primer entero que no sea negativo.
import { test, expect } from '@playwright/test';
import { leerDatos, vigilarRed } from './ayuda.mjs';
import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const YO = { latitude: 20.38529, longitude: -99.96639 };
const ORIGEN = 'http://localhost:4317';
const trazos = leerDatos('trazos.json').rutas;
const config = leerDatos('estimador.json').rutas;
const rad = Math.PI / 180;
const metros = (a, b) => {
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};
const min = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// Oráculo 1: la parada con punto (UBICADO o APROXIMADO) más cercana y los ruta-sentidos que pasan por ella.
function oraculo(yo = { lat: YO.latitude, lon: YO.longitude }) {
  const todas = [];
  trazos.forEach((r, idx) => {
    for (const key of ['IDA', 'REGRESO']) {
      const s = r.sentidos[key];
      for (const p of s?.paradas ?? []) if (p.lat != null && (p.estado === 'UBICADO' || p.estado === 'APROXIMADO')) todas.push({ ...p, route_id: r.route_id, insignia: r.insignia, key, total: s.paradas.length, idx });
    }
  });
  const mejor = todas.reduce((a, b) => (metros(yo, a) <= metros(yo, b) ? a : b));
  const pasan = new Map();
  for (const x of todas) if (x.numero === mejor.numero || (x.lat === mejor.lat && x.lon === mejor.lon)) pasan.set(`${x.route_id}|${x.key}`, x);
  return { parada: mejor, metros: metros(yo, mejor), pasan: [...pasan.values()] };
}
// Oráculo 2: minutos al próximo camión (HANDOFF §5.2) para un ruta-sentido; null si falta un dato o está fuera de servicio.
function proximo(x, hhmm) {
  const c = config[x.route_id];
  const v = (o) => (o && o.tipo !== 'POR CAPTURAR' && o.valor != null ? o.valor : null);
  const unidades = v(c.unidades), vueltas = v(c.vueltas_dia), hor = v(c.horario), dur = v(c[x.key].duracion_min);
  if ([unidades, vueltas, hor, dur].some((z) => z == null) || !c.IDA || !c.REGRESO || v(c.IDA.duracion_min) == null || v(c.REGRESO.duracion_min) == null) return null;
  const t = min(hhmm);
  if (t < min(hor.inicio) || t > min(hor.fin)) return null;
  const servicio = min(hor.fin) - min(hor.inicio), frec = servicio / (unidades * vueltas);
  const enRuta = ((dur * 60) / Math.max(1, x.total - 1)) * Math.max(0, x.orden - 1) / 60;
  const desde = t - min(hor.inicio);
  const k = Math.max(0, Math.ceil((desde - enRuta) / frec));
  return k * frec <= servicio ? Math.round(k * frec + enRuta - desde) : null;
}
const esperadas = (hhmm = '11:55', yo) => {
  const o = oraculo(yo);
  const con = o.pasan.map((x) => ({ x, n: proximo(x, hhmm) })).filter((e) => e.n != null).sort((a, b) => a.n - b.n || a.x.idx - b.x.idx || (a.x.key < b.x.key ? -1 : 1));
  return { ...o, con, sin: o.pasan.length - con.length };
};

// Un teléfono con la bienvenida ya vista. permiso: 'concedido' (la app puede leer la posición sin diálogo) o 'pregunta' (aún no se da).
async function abrir(browser, { ancho = 390, alto = 844, permiso = 'pregunta', hora = '11:55', corre = false, segundos = 0, antes, reducido = false, escritorio = false, ubicacion = YO } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: ancho, height: alto }, deviceScaleFactor: 1, hasTouch: !escritorio, isMobile: !escritorio && ancho < 768, locale: 'es-MX', serviceWorkers: 'block',
    geolocation: ubicacion, ...(permiso === 'concedido' ? { permissions: ['geolocation'] } : {}), ...(reducido ? { reducedMotion: 'reduce' } : {}),
    storageState: { cookies: [], origins: [{ origin: ORIGEN, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  // Cuenta cuántas veces la app pide la posición al arrancar (la regla: nunca sin permiso).
  await page.addInitScript(() => {
    window.__geo = 0;
    window.__easings = []; // las curvas de las animaciones hechas con JS (animate)
    const an = Element.prototype.animate;
    Element.prototype.animate = function (k, o) { window.__easings.push(String(o && o.easing)); return an.call(this, k, o); };
    const g = navigator.geolocation;
    if (g) for (const f of ['getCurrentPosition', 'watchPosition']) { const o = g[f].bind(g); g[f] = (...a) => { window.__geo++; return o(...a); }; }
  });
  await fijarHora(page, hora, { corre, segundos });
  if (antes) await antes(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  return { ctx, page };
}
const capsula = (page) => page.locator('#cercana .cn-caja');
const filas = (page) => page.locator('#cercana .cn-fila');
async function abrirTablero(page) {
  await page.locator('#cercana-cab').click();
  await expect(page.locator('#cercana')).toHaveAttribute('data-abierto', 'true');
  await expect(filas(page).first()).toBeVisible();
  await page.waitForTimeout(900); // entradas escalonadas (380 ms + 130 ms por fila)
}

test('p7-a: sin ubicación solo hay la pastilla «Activa tu ubicación»; la app NO pide la posición ni el permiso al abrir', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  const pill = page.locator('#cercana-pill');
  await expect(pill).toBeVisible();
  await expect(pill).toHaveText('Activa tu ubicación');
  await expect(capsula(page)).toBeHidden();
  expect(await page.evaluate(() => window.__geo), 'la app pidió la posición al abrir sin permiso').toBe(0);
  // la pastilla va bajo el buscador, a la izquierda, sin tapar el zoom ni el círculo
  const [p, b, z] = await Promise.all([pill.boundingBox(), page.locator('#boton-destino').boundingBox(), page.locator('.leaflet-control-zoom').boundingBox()]);
  expect(p.y, 'bajo el buscador').toBeGreaterThanOrEqual(b.y + b.height);
  expect(p.x + p.width, 'no llega al zoom').toBeLessThanOrEqual(z.x);
  expect(p.height, 'zona de toque de 40 px o más').toBeGreaterThanOrEqual(40);
  // la zona de toque llega a 44 px: un toque 1.5 px por fuera de la píldora, arriba y abajo, cae en la pastilla
  const zona = await pill.evaluate((e) => { const r = e.getBoundingClientRect(); const hit = (y) => { const t = document.elementFromPoint(r.x + r.width / 2, y); return !!t && (t === e || e.contains(t)); }; return [hit(r.y - 1.5), hit(r.y + r.height + 1.5)]; });
  expect(zona, 'zona de toque de 44 px').toEqual([true, true]);
  await ctx.close();
});

test('p7-b: tocar la pastilla pide la ubicación (lo mismo que el círculo), muestra la cápsula con la parada más cercana y la distancia ESTIMADA', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  await ctx.grantPermissions(['geolocation'], { origin: ORIGEN });
  const red = await vigilarRed(page);
  await page.locator('#cercana-pill').click();
  await expect(capsula(page)).toBeVisible();
  await expect(page.locator('#cercana-pill')).toBeHidden();
  const o = esperadas();
  const cab = page.locator('#cercana-cab');
  const nombre = o.parada.nombre;
  await expect(cab.locator('.cn-nombre')).toHaveText(nombre);
  const txt = await cab.locator('.cn-pie-txt').innerText();
  const [, m, mi] = /^(\d+) m · (\d+) min$/.exec(txt) ?? [];
  expect(Math.abs(Number(m) - o.metros), `distancia mostrada «${txt}» contra ${Math.round(o.metros)} m`).toBeLessThanOrEqual(10);
  expect(Number(mi)).toBe(Math.max(1, Math.round(o.metros / 80)));
  await expect(page.locator('#cercana')).toContainText('ESTIMADO');
  expect(await page.evaluate(() => document.querySelector('#cercana').innerText)).not.toMatch(/P-\d{3,}/);
  await expect(page.locator('#cercana')).toHaveAttribute('data-codigo', o.parada.numero); // el código solo en el atributo
  // el punto «Tú» sale una vez (el del círculo) y es la ubicación del teléfono, nunca una de ejemplo
  await expect(page.locator('.leaflet-marker-pane .yo')).toHaveCount(1);
  expect(await page.locator('body').innerText()).not.toMatch(/EJEMPLO.*ubicaci|ubicaci.*de EJEMPLO/i);
  expect(red, 'la ubicación no debe salir a la red').toEqual([]);
  await ctx.close();
});

test('p7-c: con el permiso ya concedido la cápsula sale sola, sin pastilla, y no se abre ningún diálogo', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'concedido' });
  await expect(capsula(page)).toBeVisible();
  await expect(page.locator('#cercana-pill')).toBeHidden();
  expect(await page.evaluate(() => window.__geo), 'se leyó la posición una vez, sin tocar nada').toBeGreaterThanOrEqual(1);
  await ctx.close();
});

test('p7-d: sin permiso, tocar la pastilla lo dice y la app sigue (la pastilla se queda)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser);
  await page.locator('#cercana-pill').click();
  await expect(page.locator('#aviso-ubicacion')).toContainText(/Sin permiso|No se pudo/);
  await expect(page.locator('#cercana-pill')).toBeVisible();
  await expect(capsula(page)).toBeHidden();
  await page.locator('#boton-menu').click();
  await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
  await ctx.close();
});

test('p7-e: el tablero tiene 2 filas ordenadas por el próximo camión, «+N rutas más», ESTIMADO (y EJEMPLO) junto a cada tiempo, sin «EN VIVO» ni «≈ 0»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'concedido' });
  await expect(capsula(page)).toBeVisible();
  await abrirTablero(page);
  const o = esperadas();
  await expect(filas(page)).toHaveCount(2);
  const nums = await filas(page).evaluateAll((fs) => fs.map((f) => f.dataset.proximo));
  expect(nums.map(Number), 'las 2 primeras, de la más próxima a la menos').toEqual(o.con.slice(0, 2).map((e) => e.n));
  const insignias = await filas(page).locator('.cn-ins').allInnerTexts();
  expect(insignias).toEqual(o.con.slice(0, 2).map((e) => e.x.insignia));
  const sentidos = await filas(page).evaluateAll((fs) => fs.map((f) => f.dataset.sentido));
  expect(sentidos, 'cada fila lleva SU sentido (regla 10)').toEqual(o.con.slice(0, 2).map((e) => e.x.key));
  for (const f of await filas(page).all()) {
    await expect(f.locator('.cn-chips .est')).toHaveText('ESTIMADO');
    await expect(f.locator('.cn-chips .eje')).toHaveText('EJEMPLO'); // R11 y R14 traen valores de EJEMPLO
  }
  const resto = o.pasan.length - 2;
  await expect(page.locator('#cercana-mas')).toHaveText(`+${resto} ${resto === 1 ? 'ruta más' : 'rutas más'}`);
  const t = await page.locator('#cercana').innerText();
  expect(t).not.toMatch(/en vivo|tiempo real/i);
  expect(t).not.toMatch(/≈\s*0\s*min/);
  expect(t).not.toMatch(/P-\d{3,}/);
  await expect(page.locator('#cercana .cn-nota')).toContainText('ESTIMADO');
  await ctx.close();
});

test('p7-f: tocar una fila abre ESA ruta, en SU sentido, y ESA parada; el número de la ficha es el mismo de la fila (lección 3)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'concedido' });
  await expect(capsula(page)).toBeVisible();
  await abrirTablero(page);
  const o = esperadas();
  const segunda = o.con[1]; // la fila de abajo
  const fila = filas(page).nth(1);
  const n = await fila.getAttribute('data-proximo');
  await fila.click();
  await expect(page.locator('#ficha-est')).toBeVisible();
  const aria = await page.locator('#ficha-est .ficha-est-cab').getAttribute('aria-label');
  expect(aria).toContain(`ruta ${segunda.x.insignia}`);
  expect(aria).toContain(segunda.x.key === 'IDA' ? 'Ida' : 'Vuelta');
  expect(aria).toContain(`Parada ${segunda.x.orden} de ${segunda.x.total}`);
  expect(await page.locator('#ficha-est .proximo').getAttribute('data-proximo')).toBe(n);
  await expect(page.locator('#cercana')).toHaveAttribute('data-abierto', 'false'); // el tablero se pliega al irse
  await ctx.close();
});

test('p7-g: sin dato de las rutas: «dato por capturar», sin número (nunca inventado)', async ({ browser }) => {
  const quitar = (page) => page.route('**/datos/estimador.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    for (const id of ['U-001', 'U-011', 'U-014']) j.rutas[id].unidades = { valor: null, tipo: 'POR CAPTURAR' };
    await r.fulfill({ response: res, json: j });
  });
  const { ctx, page } = await abrir(browser, { permiso: 'concedido', antes: quitar });
  await expect(capsula(page)).toBeVisible();
  await expect(page.locator('#cercana .cn-primera')).toContainText('dato por capturar');
  await expect(page.locator('#cercana .cn-primera')).toHaveAttribute('data-proximo', 'sin-dato');
  await abrirTablero(page);
  for (const f of await filas(page).all()) {
    await expect(f).toHaveAttribute('data-proximo', 'sin-dato');
    await expect(f.locator('.cn-sin')).toHaveText('dato por capturar');
    await expect(f.locator('.cn-num')).toHaveCount(0);
  }
  expect(await page.locator('#cercana').innerText()).not.toMatch(/≈\s*\d+\s*min/);
  await ctx.close();
});

test('p7-h: con menos de 1 minuto dice «llegando» y nunca «≈ 0»', async ({ browser }) => {
  // una hora en que el próximo de alguna ruta que pasa por la parada es 0 min (buscada con el oráculo, ruta y hora)
  const o = oraculo();
  const hh = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  let hallado = null;
  for (const x of o.pasan) for (let t = min('05:00'); t < min('22:30') && !hallado; t++) if (proximo(x, hh(t)) === 0) hallado = { x, hora: hh(t) };
  expect(hallado, 'una hora con próximo = 0 para alguna ruta de la parada').not.toBeNull();
  const { ctx, page } = await abrir(browser, { permiso: 'concedido', hora: hallado.hora });
  await expect(capsula(page)).toBeVisible();
  await abrirTablero(page);
  const t = await page.locator('#cercana').innerText();
  expect(t).toContain('llegando');
  expect(t).not.toMatch(/≈\s*0\b/);
  const f = filas(page).first();
  await expect(f).toHaveAttribute('data-proximo', '0');
  await expect(f.locator('.cn-llegando')).toHaveCount(1);
  await expect(f.locator('.cn-ins')).toHaveText(hallado.x.insignia);
  await ctx.close();
});

test('p7-i: se recalcula cada 15 s (el ciclo avanza y los minutos bajan con la hora) y las filas quedan ordenadas', async ({ browser }) => {
  // Solo para la prueba: el intervalo de 15 s corre cada 400 ms y la hora avanza (empieza a 11:54:57).
  const { ctx, page } = await abrir(browser, { permiso: 'concedido', hora: '11:54', segundos: 57, corre: true, antes: (p) => p.addInitScript(() => {
    const si = window.setInterval.bind(window);
    window.setInterval = (f, ms, ...a) => si(f, ms === 15000 ? 400 : ms, ...a);
  }) });
  await expect(capsula(page)).toBeVisible();
  await abrirTablero(page);
  const antes = await filas(page).evaluateAll((fs) => fs.map((f) => Number(f.dataset.proximo)));
  const ciclo0 = Number(await page.locator('#cercana').getAttribute('data-ciclo'));
  await expect.poll(async () => Number(await page.locator('#cercana').getAttribute('data-ciclo')), { timeout: 8000 }).toBeGreaterThan(ciclo0 + 2);
  await expect.poll(async () => (await filas(page).evaluateAll((fs) => fs.map((f) => Number(f.dataset.proximo)))).join(), { timeout: 12000 }).not.toBe(antes.join());
  const ahora = await filas(page).evaluateAll((fs) => fs.map((f) => Number(f.dataset.proximo)));
  expect([...ahora].sort((a, b) => a - b), 'siempre de la más próxima a la menos').toEqual(ahora);
  await ctx.close();
});

test('p7-j: animación sin resorte y sin salto: ease-out, la caja queda igual en reposo, y quieta con «reducir movimiento»', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'concedido' });
  await expect(capsula(page)).toBeVisible();
  // Ninguna curva del tablero se pasa de 1 (sin resorte): se revisan todas las transiciones declaradas en .cercana
  const curvas = await page.evaluate(() => {
    const out = new Set();
    for (const e of document.querySelectorAll('#cercana, #cercana *')) out.add(getComputedStyle(e).transitionTimingFunction);
    return [...out].join(' | ');
  });
  for (const m of curvas.matchAll(/cubic-bezier\(([^)]+)\)/g)) { const [, y1, , y2] = m[1].split(',').map(Number); expect(Math.max(y1, y2), `curva ${m[0]} se pasa de 1`).toBeLessThanOrEqual(1); }
  await abrirTablero(page);
  const js = await page.evaluate(() => window.__easings);
  expect(js.length, 'el tablero se anima con JS (entrada escalonada)').toBeGreaterThan(0);
  for (const e of js) for (const m of e.matchAll(/cubic-bezier\(([^)]+)\)/g)) { const [, y1, , y2] = m[1].split(',').map(Number); expect(Math.max(y1, y2), `curva JS ${m[0]} se pasa de 1`).toBeLessThanOrEqual(1); }
  // el último cuadro es el reposo: cada fila termina en su estilo natural (opacidad 1, sin desplazamiento)
  for (const f of await filas(page).all()) expect(await f.evaluate((e) => [getComputedStyle(e).opacity, getComputedStyle(e).transform]), 'la fila no terminó en reposo').toEqual(['1', 'none']);
  // el último cuadro es el reposo: dos fotos separadas por más de lo que dura cualquier animación son idénticas (0 bytes de diferencia)
  const foto = () => page.locator('#cercana').screenshot();
  const a = await foto();
  await page.waitForTimeout(1000);
  const b = await foto();
  expect(Buffer.compare(a, b), 'el tablero cambió después de terminar de abrirse').toBe(0);
  await page.locator('#cercana-cab').click(); // plegar
  await page.waitForTimeout(900);
  const c = await foto();
  await page.waitForTimeout(800);
  expect(Buffer.compare(c, await foto()), 'la cápsula cambió después de plegarse').toBe(0);
  await ctx.close();
  // con «reducir movimiento»: ninguna animación ni transición al abrir
  const q = await abrir(browser, { permiso: 'concedido', reducido: true });
  await expect(capsula(q.page)).toBeVisible();
  await q.page.locator('#cercana-cab').click();
  await q.page.waitForTimeout(50);
  const animaciones = await q.page.evaluate(() => document.getAnimations().filter((x) => x.effect?.target?.closest?.('#cercana')).length);
  expect(animaciones, 'animaciones corriendo con reducir movimiento').toBe(0);
  const dur = await q.page.evaluate(() => getComputedStyle(document.querySelector('#cercana .cn-cuerpo')).transitionDuration);
  expect(dur).toBe('0s');
  await q.ctx.close();
});

test('p7-k: el zoom y «mi ubicación» bajan lo que mide la cápsula y el tablero; nada se encima (390 × 844)', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { permiso: 'concedido' });
  await expect(capsula(page)).toBeVisible();
  const medir = async () => {
    const [c, z, u] = await Promise.all([capsula(page).boundingBox(), page.locator('.leaflet-control-zoom').boundingBox(), page.locator('#ubicame').boundingBox()]);
    expect(z.y, `zoom (${z.y}) bajo la cápsula (${c.y + c.height})`).toBeGreaterThanOrEqual(c.y + c.height - 1);
    expect(u.y, 'el círculo bajo el zoom').toBeGreaterThanOrEqual(z.y + z.height - 1);
  };
  await medir();
  await abrirTablero(page);
  await page.waitForTimeout(400);
  await medir();
  await ctx.close();
});

test('p7-l: teléfono acostado (844 × 390): tarjeta en la esquina bajo la barra, sin tapar la ruta; con la ficha de una parada abierta se aparta', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ancho: 844, alto: 390, permiso: 'concedido', corre: true });
  await expect(capsula(page)).toBeVisible();
  const barra = await page.locator('#barra').boundingBox();
  let c = await capsula(page).boundingBox();
  expect(c.x, 'a la izquierda').toBeLessThan(40);
  expect(c.y, 'bajo la barra').toBeGreaterThanOrEqual(barra.y + barra.height);
  expect(c.width).toBeLessThanOrEqual(400);
  // con una ruta elegida y el tablero abierto, la ruta se encuadra fuera de la tarjeta
  await page.locator('#boton-menu').click();
  await page.locator('#pestana-rutas').click();
  await page.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]').click();
  await page.keyboard.press('Escape');
  await mapaQuieto(page);
  await abrirTablero(page);
  await page.waitForTimeout(1200); // el encuadre espera 330 ms y anima
  c = await capsula(page).boundingBox();
  const bajo = await page.evaluate(({ c }) => [...document.querySelectorAll('.parada-num')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).filter((p) => p.x > c.x && p.x < c.x + c.width && p.y > c.y && p.y < c.y + c.height).length, { c });
  expect(bajo, 'paradas de la ruta bajo la tarjeta').toBe(0);
  // con la ficha de una parada abierta la tarjeta se aparta
  await page.locator('.leaflet-marker-icon.parada-num', { hasText: /^5$/ }).dispatchEvent('click');
  await expect(page.locator('#ficha-est')).toBeVisible();
  await expect(page.locator('#cercana')).toHaveClass(/cn-tapada/);
  expect(await page.locator('#cercana').evaluate((e) => getComputedStyle(e).visibility)).toBe('hidden');
  await ctx.close();
});

test('p7-m: computadora (1280 × 800): bajo la cabecera, de 400 px, y oculta con el menú abierto', async ({ browser }) => {
  const { ctx, page } = await abrir(browser, { ancho: 1280, alto: 800, permiso: 'concedido', escritorio: true });
  await expect(capsula(page)).toBeVisible();
  const barra = await page.locator('#barra').boundingBox();
  const r = await page.locator('#cercana').boundingBox();
  expect(Math.round(r.x)).toBe(16);
  expect(Math.round(r.width)).toBe(400);
  expect(r.y, 'bajo la cabecera').toBeGreaterThanOrEqual(barra.y + barra.height);
  await page.locator('#boton-menu').click();
  await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
  await page.waitForTimeout(400);
  expect(await page.locator('#cercana').evaluate((e) => getComputedStyle(e).visibility)).toBe('hidden');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  expect(await page.locator('#cercana').evaluate((e) => getComputedStyle(e).visibility)).toBe('visible');
  await ctx.close();
});

for (const [ancho, alto] of [[390, 844], [360, 780], [320, 658]]) {
  test(`p7-n: a ${ancho} px la cápsula plegada y el tablero no se salen del ancho; el nombre largo se corta con «…» plegada y va completo abierto (D-80 H-16)`, async ({ browser }) => {
    const { ctx, page } = await abrir(browser, { ancho, alto, permiso: 'concedido' });
    await expect(capsula(page)).toBeVisible();
    // lo que se VE se mide con su propia caja: plegado, la cabecera; abierto, la cabecera sin lo plegado y el cuerpo
    const medir = (abierto) => page.evaluate((abierto) => {
      const caja = document.querySelector('#cercana .cn-caja').getBoundingClientRect();
      const visibles = [...document.querySelectorAll('#cercana .cn-caja *')].filter((e) => !(abierto && e.closest('.cn-primera')) && !(!abierto && e.closest('.cn-cuerpo')));
      const fuera = visibles.filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && r.right > caja.right + 1; }).map((e) => (typeof e.className === 'string' ? e.className : e.tagName));
      const nombre = document.querySelector('#cercana .cn-nombre');
      return { desborde: document.documentElement.scrollWidth - innerWidth, fuera, cortado: nombre.scrollWidth > nombre.clientWidth, elipsis: getComputedStyle(nombre).textOverflow, derecha: Math.round(caja.right), ancho: innerWidth };
    }, abierto);
    for (const abierto of [false, true]) {
      if (abierto) await abrirTablero(page);
      const m = await medir(abierto);
      expect(m.desborde, JSON.stringify(m)).toBeLessThanOrEqual(0);
      expect(m.fuera, `abierto=${abierto} ${JSON.stringify(m)}`).toEqual([]);
      // D-80 H-16 (D-79: «se corta en la cápsula plegada y va completo en el tablero»): plegada se corta con «…»; abierto va completo.
      if (!abierto) {
        expect(m.elipsis).toBe('ellipsis');
        expect(m.cortado, 'el nombre de la parada es largo: plegada debe cortarse').toBe(true);
      } else expect(m.cortado, 'abierto el nombre va completo (la prueba fa-06 de v09-fable-a lo mide a fondo)').toBe(false);
    }
    await ctx.close();
  });
}

test('p7-o: otra ubicación (el Centro): la fila de la VUELTA abre la VUELTA de esa ruta, con su parada y su número (regla 10)', async ({ browser }) => {
  const centro = { latitude: 20.38883, longitude: -99.99639 };
  const o = esperadas('11:55', { lat: centro.latitude, lon: centro.longitude });
  expect(o.con.slice(0, 2).some((e) => e.x.key === 'REGRESO'), 'el oráculo espera una fila de REGRESO en el Centro').toBe(true);
  const { ctx, page } = await abrir(browser, { permiso: 'concedido', ubicacion: centro });
  await expect(capsula(page)).toBeVisible();
  await abrirTablero(page);
  const sentidos = await filas(page).evaluateAll((fs) => fs.map((f) => f.dataset.sentido));
  expect(sentidos).toEqual(o.con.slice(0, 2).map((e) => e.x.key));
  const i = sentidos.indexOf('REGRESO');
  const fila = filas(page).nth(i);
  const n = await fila.getAttribute('data-proximo');
  const esp = o.con[i].x;
  await fila.click();
  await expect(page.locator('#ficha-est')).toBeVisible();
  const aria = await page.locator('#ficha-est .ficha-est-cab').getAttribute('aria-label');
  expect(aria).toContain('Vuelta');
  expect(aria).toContain(`ruta ${esp.insignia}`);
  expect(aria).toContain(`Parada ${esp.orden} de ${esp.total}`); // el orden y el total de ESE sentido
  expect(await page.locator('#ficha-est .proximo').getAttribute('data-proximo')).toBe(n);
  await ctx.close();
});

test('p7-p: con una ruta ALTA elegida (R8) y el tablero abierto (390 × 844) la ruta se encuadra fuera del tablero', async ({ browser }) => {
  // con el reloj corriendo: con la hora congelada el desplazamiento suave de Leaflet no termina nunca (mide el tiempo con Date)
  const { ctx, page } = await abrir(browser, { permiso: 'concedido', corre: true });
  await expect(capsula(page)).toBeVisible();
  await page.locator('#boton-menu').click();
  await page.locator('#pestana-rutas').click();
  await page.locator('#tarjetas .tarjeta-ruta[data-ruta="U-008"]').click(); // la de más alto contra ancho: llena el alto y llegaría bajo el tablero
  await page.keyboard.press('Escape');
  await mapaQuieto(page);
  await abrirTablero(page);
  await page.waitForTimeout(1300); // el encuadre espera 330 ms y anima
  const c = await capsula(page).boundingBox();
  const arriba = await page.evaluate(() => document.querySelector('path.trazo-punteado').getBoundingClientRect().top);
  expect(arriba, 'el trazo de la ruta empieza bajo el tablero').toBeGreaterThanOrEqual(c.y + c.height - 2);
  const bajo = await page.evaluate(({ c }) => [...document.querySelectorAll('.parada-num, .bus-mapa')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }).filter((p) => p.x > c.x && p.x < c.x + c.width && p.y > c.y && p.y < c.y + c.height).length, { c });
  expect(bajo, 'paradas o camión de la ruta bajo el tablero').toBe(0);
  await ctx.close();
});
