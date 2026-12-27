// D-93 · Entrega 1: ninguna pieza tapa a otra, nada sale de la pantalla y ningún texto se corta o se parte.
// D-94 · Con el teléfono acostado, además, nada tapa el trazo ni las paradas de la ruta.
// Mide las cajas de la app compilada en los 6 tamaños de la auditoría y en 4 más (iPhone SE, teléfono chico acostado y tableta).
import { expect, test } from '@playwright/test';
import { abrirMenu, bloquearTeselas, elegirRuta, fijarHora } from './ayuda.mjs';

const TAMANOS = [
  { w: 320, h: 568, movil: true },
  { w: 375, h: 667, movil: true },
  { w: 390, h: 844, movil: true },
  { w: 852, h: 283, movil: true },
  { w: 844, h: 390, movil: true },
  { w: 1440, h: 900, movil: false },
  { w: 1280, h: 720, movil: false },
  { w: 667, h: 375, movil: true },
  { w: 568, h: 320, movil: true },
  { w: 768, h: 1024, movil: true },
];
const PEDREGOSO = { latitude: 20.38529, longitude: -99.96639 };

// Corre dentro de la página: devuelve la lista de defectos de lo que se ve ahora.
function defectos() {
  const $ = (s) => document.querySelector(s);
  const visible = (e) => {
    if (!e) return null;
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    for (let x = e; x; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.visibility === 'hidden' || c.display === 'none' || Number(c.opacity) < 0.05) return null;
    }
    return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom };
  };
  const texto = (e) => {
    if (!visible(e)) return null;
    const g = document.createRange();
    g.selectNodeContents(e);
    const q = [...g.getClientRects()].filter((r) => r.width > 0.5);
    if (!q.length) return null;
    return {
      x0: Math.min(...q.map((r) => r.left)),
      y0: Math.min(...q.map((r) => r.top)),
      x1: Math.max(...q.map((r) => r.right)),
      y1: Math.max(...q.map((r) => r.bottom)),
    };
  };
  const hoja = $('#hoja');
  const abierto = $('.app').classList.contains('menu-abierto');
  const escritorio = matchMedia('(min-width: 768px) and (min-height: 501px)').matches;
  const acostado = matchMedia('(max-height: 500px) and (orientation: landscape)').matches;
  // El menú lateral del teléfono tapa la pantalla a propósito; lo suyo es no chocar con el pie.
  const cajon = abierto && !escritorio && !(hoja.classList.contains('modo-hoja-detalle') && innerWidth < 768);

  const flotantes = {
    'botón menú': visible($('#boton-menu')),
    buscador: visible($('#boton-destino')),
    'texto del buscador': texto($('#boton-destino span')),
    'botón tema': visible($('#boton-tema')),
    'aviso de ubicación': visible($('#aviso-ubicacion')),
    'sin conexión': visible($('#aviso-offline')),
    'tarjeta de inicio': visible($('#cercana-pedir')),
    'cerca de ti': visible($('#hoja-cerca')),
    'barra de ruta': visible($('#chip-ruta')),
    'ficha de parada': visible($('#ficha-est')),
    zoom: visible($('.leaflet-control-zoom')),
    'mi ubicación': visible($('#ubicame')),
  };
  const pie = { 'texto del pie': texto($('.pie-legal')), 'firma del pie': visible($('.pie .midot-badge')) };
  const menu = {};
  if (abierto && !cajon) flotantes.hoja = visible(hoja);
  if (cajon) {
    menu['cabeza del menú'] = visible($('.hoja-cabeza'));
    menu['pestañas del menú'] = visible($('#pestanas'));
    menu['cuerpo del menú'] = visible($('#cuerpo'));
    if (acostado) menu.menú = visible(hoja);
  }
  const permitido = (a, b) => {
    const par = [a, b];
    if (!par.includes('buscador')) return false;
    // «Sin conexión» y el aviso van dentro del buscador con el teléfono acostado, sin tocar su texto.
    return par.includes('texto del buscador') || (acostado && (par.includes('sin conexión') || par.includes('aviso de ubicación')));
  };

  const malos = [];
  const chocar = (A, B, mismo) => {
    const a = Object.entries(A).filter(([, r]) => r);
    const b = Object.entries(B).filter(([, r]) => r);
    a.forEach(([na, ra], i) => {
      (mismo ? b.slice(i + 1) : b).forEach(([nb, rb]) => {
        const w = Math.min(ra.x1, rb.x1) - Math.max(ra.x0, rb.x0);
        const h = Math.min(ra.y1, rb.y1) - Math.max(ra.y0, rb.y0);
        if (w > 0.5 && h > 0.5 && !permitido(na, nb)) malos.push(`«${na}» se encima con «${nb}» (${Math.round(w)} × ${Math.round(h)} px)`);
      });
    });
  };
  chocar(flotantes, flotantes, true);
  chocar(flotantes, pie, false);
  chocar(menu, pie, false);
  chocar(pie, pie, true);
  for (const [n, r] of Object.entries({ ...flotantes, ...pie, ...menu })) {
    if (r && (r.x0 < -1 || r.y0 < -1 || r.x1 > innerWidth + 1 || r.y1 > innerHeight + 1)) malos.push(`«${n}» sale de la pantalla`);
  }

  // Texto cortado o fuera de su caja.
  for (const e of document.querySelectorAll(
    '#aviso-ubicacion, #aviso-offline, .nombre-chip, .ver, .ficha-est-titulo b, .fc-destino, .fc-min, .fc-chips span, .fc-pie, #boton-destino span',
  )) {
    const t = texto(e);
    if (!t) continue;
    const c = (e.closest('#aviso-offline, .chip-ruta, .ficha-est, .fila-cerca, .buscar') ?? e).getBoundingClientRect();
    if ((e.clientWidth && e.scrollWidth > e.clientWidth + 1) || t.x0 < c.left - 1 || t.x1 > c.right + 1 || t.y1 > c.bottom + 1)
      malos.push(`texto cortado: «${e.textContent.trim().slice(0, 40)}»`);
  }
  // Palabras partidas en dos renglones.
  for (const e of document.querySelectorAll('.fc-dest-txt, .fc-pie span, .nombre-chip, .ficha-est-titulo b')) {
    if (!visible(e)) continue;
    for (const n of e.childNodes) {
      if (n.nodeType !== Node.TEXT_NODE) continue;
      for (const m of n.data.matchAll(/\S+/g)) {
        if (m[0].includes('-')) continue;
        const g = document.createRange();
        g.setStart(n, m.index);
        g.setEnd(n, m.index + m[0].length);
        if (new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size > 1) malos.push(`palabra partida: «${m[0]}»`);
      }
    }
  }
  // La barra de ruta es una sola pieza: insignia, nombre y botón no se enciman, y los dos primeros van en el mismo renglón.
  if (flotantes['barra de ruta']) {
    const [placa, nombre, ver] = ['.placa', '.nombre-chip', '.ver'].map((s) => visible($(`#chip-ruta ${s}`)));
    chocar({ insignia: placa, nombre, botón: ver }, { insignia: placa, nombre, botón: ver }, true);
    if (Math.abs((placa.y0 + placa.y1) / 2 - (nombre.y0 + nombre.y1) / 2) > 4) malos.push('la barra de ruta se parte en renglones');
  }
  if (document.documentElement.scrollWidth > innerWidth) malos.push('la página se desborda a lo ancho');
  return [...new Set(malos)];
}

// Corre dentro de la página: qué piezas tapan el trazo o las paradas de la ruta dibujada, o si queda fuera de la pantalla.
function rutaTapada() {
  const linea = document.querySelector('path.trazo-linea');
  if (!linea) return ['no hay ruta dibujada'];
  const piezas = Object.entries({
    'la barra de arriba': '#boton-menu, #boton-destino, #boton-tema',
    'el menú': '#hoja:not(.cerrada)',
    'la ficha': '#ficha-est',
    '«Cerca de ti»': '#hoja-cerca',
    'la barra de ruta': '#chip-ruta',
    'el aviso de ubicación': '#aviso-ubicacion',
    '«Sin conexión»': '#aviso-offline',
    'el zoom': '.leaflet-control-zoom',
    '«mi ubicación»': '#ubicame',
    'el pie': '.pie-legal, .pie .midot-badge',
  }).flatMap(([nombre, s]) =>
    [...document.querySelectorAll(s)]
      .filter((e) => e.offsetHeight && getComputedStyle(e).visibility !== 'hidden')
      .flatMap((e) => [...(e.matches('.pie-legal') ? e.getClientRects() : [e.getBoundingClientRect()])].map((r) => ({ nombre, r }))),
  );
  const malos = new Set();
  const revisar = (x, y, que) => {
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) malos.add(`${que} fuera de la pantalla`);
    for (const { nombre, r } of piezas) if (x > r.left && x < r.right && y > r.top && y < r.bottom) malos.add(`${nombre} tapa ${que}`);
  };
  const m = linea.getScreenCTM();
  const largo = linea.getTotalLength();
  for (let i = 0; i <= 200; i++) {
    const p = linea.getPointAtLength((largo * i) / 200).matrixTransform(m);
    revisar(p.x, p.y, 'el trazo');
  }
  for (const e of document.querySelectorAll('.parada-num')) {
    const r = e.getBoundingClientRect();
    revisar((r.left + r.right) / 2, (r.top + r.bottom) / 2, 'una parada');
  }
  if (linea.getBoundingClientRect().width < 60) malos.add('la ruta se ve demasiado chica');
  return [...malos];
}

function contraste([a, b]) {
  const lum = (css) => {
    const [r, g, z] = css
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map((v) => {
        const c = Number(v) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * z;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

async function abrirApp(browser, baseURL, { w, h, movil }, extra = {}) {
  const contexto = await browser.newContext({
    baseURL,
    viewport: { width: w, height: h },
    isMobile: movil,
    hasTouch: movil,
    locale: 'es-MX',
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    ...extra,
  });
  const page = await contexto.newPage();
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  await page.goto('/');
  await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(42);
  return { contexto, page };
}

// Mide cuando la pantalla ya está quieta: reintenta mientras termina de acomodarse.
const sinDefectos = (page, estado) => expect.poll(() => page.evaluate(defectos), { message: estado, timeout: 3000 }).toEqual([]);

// Acostado, la ruta queda completa a la vista en todos los estados (Miguel, 26 dic 2026).
const rutaALaVista = async (page, { w, h }, estado) => {
  if (h > 500 || w < h) return;
  await expect.poll(() => page.evaluate(rutaTapada), { message: `ruta a la vista: ${estado}`, timeout: 3000 }).toEqual([]);
};

for (const t of TAMANOS) {
  test(`nada se encima a ${t.w} × ${t.h}: inicio, avisos, menú, ruta y ficha`, async ({ browser, baseURL }) => {
    const { contexto, page } = await abrirApp(browser, baseURL, t);
    const aviso = page.locator('#aviso-ubicacion');
    await sinDefectos(page, 'inicio');

    await page.locator('#cercana-btn-ubic').click();
    await expect(aviso).toContainText('Sin permiso de ubicación');
    await sinDefectos(page, 'inicio con aviso de ubicación');

    await abrirMenu(page);
    await sinDefectos(page, 'menú de rutas');
    await elegirRuta(page, 'U-001');
    await sinDefectos(page, 'detalle de ruta');
    await rutaALaVista(page, t, 'detalle de ruta');

    await page.keyboard.press('Escape');
    await expect(page.locator('#chip-ruta')).toBeVisible();
    await sinDefectos(page, 'barra de ruta');
    await rutaALaVista(page, t, 'barra de ruta');
    await page.locator('#ubicame').click();
    await expect(aviso).toBeVisible();
    await sinDefectos(page, 'barra de ruta con aviso');
    await rutaALaVista(page, t, 'barra de ruta con aviso');

    await abrirMenu(page);
    await page.locator('#detalle-datos button[aria-controls="lista-paradas"]').click();
    await page.locator('.linea-paradas button, .linea-paradas [role=button]').nth(4).click();
    await expect(page.locator('#ficha-est')).toBeVisible();
    await sinDefectos(page, 'ficha de parada');
    await rutaALaVista(page, t, 'ficha de parada');
    // Los enlaces de la ficha se ven completos, con sus 44 px. Con reintento: al cerrarse el menú el pie cambia de alto y la ficha se
    // acomoda en el mismo cuadro; medir a medio paso daba una falla falsa.
    const enlacesCortados = () =>
      page.evaluate(() => {
        const c = document.querySelector('.ficha-cuerpo').getBoundingClientRect();
        const altos = [...document.querySelectorAll('.ficha-enlaces .enlace')].map((e) => {
          const r = e.getBoundingClientRect();
          return Math.round(Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top));
        });
        return altos.length < 2 ? ['faltan enlaces'] : altos.filter((alto) => alto < 44);
      });
    await expect.poll(enlacesCortados, { message: 'enlaces de la ficha', timeout: 3000 }).toEqual([]);

    await page.locator('#ubicame').click();
    await expect(aviso).toBeVisible();
    await sinDefectos(page, 'ficha con aviso');
    await rutaALaVista(page, t, 'ficha con aviso');
    await page.locator('#boton-formula').click();
    await sinDefectos(page, 'ficha con la explicación abierta');
    await rutaALaVista(page, t, 'ficha con la explicación abierta');
    await contexto.close();
  });

  test(`nada se encima a ${t.w} × ${t.h}: «Cerca de ti», sin conexión y viaje calculado`, async ({ browser, baseURL }) => {
    const { contexto, page } = await abrirApp(browser, baseURL, t, { permissions: ['geolocation'], geolocation: PEDREGOSO });
    await expect(page.locator('.fila-cerca').first()).toBeVisible();
    await sinDefectos(page, 'cerca de ti');
    await rutaALaVista(page, t, 'cerca de ti');
    await contexto.setOffline(true);
    await expect(page.locator('#aviso-offline')).toBeVisible();
    await sinDefectos(page, 'cerca de ti sin conexión');
    // Holgura: la misma letra puede salir más ancha en otro sistema (en Linux este aviso se cortaba a 320 px y en la Mac no).
    const ensanchada = await page.addStyleTag({ content: '.aviso-offline span { word-spacing: 4px; padding-right: 4px; }' });
    await sinDefectos(page, 'sin conexión con letra más ancha');
    await ensanchada.evaluate((e) => e.remove());
    await rutaALaVista(page, t, 'cerca de ti sin conexión');
    await page.locator('.cerca-manija').click();
    await expect(page.locator('#hoja-cerca')).toHaveAttribute('data-abierta', 'true');
    await sinDefectos(page, 'cerca de ti abierta');
    await rutaALaVista(page, t, 'cerca de ti abierta');
    await abrirMenu(page);
    await sinDefectos(page, 'menú sin conexión');

    await page.locator('#pestana-calcula').click();
    await page.locator('#calc-destino').fill('Centro');
    await page.locator('#calcula-contenedor .calc-lugares button').first().click();
    await page.locator('#calcula-contenedor button[data-acc="otro"]').first().click();
    await page.locator('#calc-origen').fill('Granjas Banthí');
    await page.locator('[data-r="lista-origen"] button').first().click();
    await page.locator('[data-r="r-directas"] button').first().click();
    await sinDefectos(page, 'viaje calculado');
    await page.locator('#calcula-contenedor button[data-acc="mapa"]').first().click();
    if ((await page.locator('.app').getAttribute('class')).includes('menu-abierto')) await page.keyboard.press('Escape');
    await expect(page.locator('#chip-ruta')).toBeVisible();
    await sinDefectos(page, 'barra del viaje');
    await contexto.close();
  });
}

test('acostado, «Cerca de ti»: al cambiar de sentido, girar o abrir el menú, el mapa sigue mostrando la ruta que toca', async ({
  browser,
  baseURL,
}) => {
  const acostado = { w: 844, h: 390, movil: true };
  const { contexto, page } = await abrirApp(browser, baseURL, acostado, { permissions: ['geolocation'], geolocation: PEDREGOSO });
  const trazo = page.locator('path.trazo-linea');
  await rutaALaVista(page, acostado, 'primera ruta');
  // El punto del usuario también queda a la vista.
  await expect(page.locator('.punto-yo')).toBeInViewport();
  const ida = await trazo.getAttribute('d');

  // Cambiar de sentido la primera fila cambia el trazo.
  await page.locator('.fila-cerca').first().locator('.puntos-sentido').click();
  await expect(page.locator('.fila-cerca').first()).toHaveAttribute('data-sentido', 'REGRESO');
  await expect.poll(() => trazo.getAttribute('d')).not.toBe(ida);
  await rutaALaVista(page, acostado, 'primera ruta de regreso');

  // «Mi ubicación» no se acerca a un punto: la ruta sigue completa.
  await page.locator('#ubicame').click();
  await page.waitForTimeout(600);
  await rutaALaVista(page, acostado, 'después de «mi ubicación»');

  // Parado no se dibuja ninguna ruta hasta elegirla, como siempre; al volver a acostarlo, sí.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(trazo).toHaveCount(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await rutaALaVista(page, acostado, 'después de girar');

  // Con el menú abierto se quita; al cerrarlo, vuelve. Queda un solo trazo.
  await abrirMenu(page);
  await expect(trazo).toHaveCount(0);
  await page.keyboard.press('Escape');
  await rutaALaVista(page, acostado, 'después de cerrar el menú');
  await expect(trazo).toHaveCount(1);

  // Tocar la fila abre esa ruta, con su trazo a la derecha del menú.
  await page.locator('.fila-cerca').first().click();
  await expect(page.locator('#ruta-elegida')).toBeVisible();
  await rutaALaVista(page, acostado, 'ruta elegida desde «Cerca de ti»');
  await expect(trazo).toHaveCount(1);
  await contexto.close();
});

for (const colorScheme of ['light', 'dark']) {
  test(`Calcula: el icono de «Usar mi ubicación» se ve en su botón y el aviso lo nombra (${colorScheme})`, async ({ browser, baseURL }) => {
    const { contexto, page } = await abrirApp(browser, baseURL, TAMANOS[2], { colorScheme });
    await abrirMenu(page);
    await page.locator('#pestana-calcula').click();
    await page.locator('#calc-destino').fill('Centro');
    await page.locator('#calcula-contenedor .calc-lugares button').first().click();
    await expect(page.locator('[data-r="falta-salida"]')).toContainText('«Usar mi ubicación»');
    for (const acc of ['gps', 'otro']) {
      const colores = await page
        .locator(`.calc-redondo[data-acc="${acc}"]`)
        .evaluate((b) => [getComputedStyle(b.querySelector('svg')).color, getComputedStyle(b).backgroundColor]);
      expect(contraste(colores)).toBeGreaterThanOrEqual(3);
    }
    await contexto.close();
  });
}
