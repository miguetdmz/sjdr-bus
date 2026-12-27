// D-95 · Look MIDOT v0.19: que se lea, que se toque, que avise cuando algo falla y que todo sea la misma familia.
// Mide la app compilada en claro y oscuro con los criterios de D-93:
//   letra ≥ 13 px en ruta, parada y minutos, y ≥ 11 px en lo demás · contraste ≥ 4.5 (3 en letra grande)
//   zona de toque ≥ 44 px · nombres completos, sin «…»
import { expect, test } from '@playwright/test';
import { abrirMenu, bloquearTeselas, elegirRuta, fijarHora } from './ayuda.mjs';

const TAMANOS = [
  { w: 320, h: 568, movil: true },
  { w: 390, h: 844, movil: true },
  { w: 852, h: 283, movil: true },
  { w: 1280, h: 720, movil: false },
];
const PEDREGOSO = { latitude: 20.38529, longitude: -99.96639 };

// Corre dentro de la página: devuelve la lista de defectos de lo que se ve ahora.
function ilegible() {
  const PARA_DECIDIR =
    '.tarjeta-nombre, .insignia, .placa, .nombre-chip, .fc-parada, .fc-min, .fc-destino, .fc-pie, .fc-sin, .pf-nombre, .pf-hora, .det86-parada, .det86-destino, .cerca-sub, .calc-tr-pie, .calc-lugar b, .calc-paso, .calc-parada-txt b, .ficha-est-titulo b';
  const ETIQUETA = 'small, .etiqueta, .calc-recom, .px-chip, .calc-etq';
  const malos = new Set();
  const nombre = (e) => (e.id ? `#${e.id}` : `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/).slice(0, 2).join('.')}`);
  const visible = (e) => {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  };
  const color = (css) => {
    const n = css.match(/[\d.]+/g)?.map(Number);
    if (!n) return null;
    const escala = css.startsWith('color(') ? 255 : 1;
    return [n[0] * escala, n[1] * escala, n[2] * escala, n[3] ?? 1];
  };
  const mezcla = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const luz = (c) => {
    const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // Color de atrás; null si lo de atrás es el mapa, que no tiene un color fijo.
  const fondo = (e) => {
    const capas = [];
    for (let n = e; n; n = n.parentElement) {
      if (n.matches('.leaflet-container, .pie')) return null;
      const c = color(getComputedStyle(n).backgroundColor);
      if (!c || c[3] === 0) continue;
      capas.push(c);
      if (c[3] === 1) return capas.reduceRight((abajo, capa) => (abajo ? mezcla(capa, abajo) : capa.slice(0, 3)), null);
    }
    return null;
  };
  const opacidad = (e) => {
    let o = 1;
    for (let n = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    return o;
  };

  // 1. Letra y contraste, texto por texto.
  let textos = 0;
  const nodos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nodos.nextNode()) {
    const t = nodos.currentNode;
    const e = t.parentElement;
    if (!t.data.trim() || e.closest('svg, script, style, .solo-lector, .maplibregl-map') || !visible(e)) continue;
    textos++;
    const s = getComputedStyle(e);
    const px = Number.parseFloat(s.fontSize);
    const minimo = e.closest(PARA_DECIDIR) && !e.closest(ETIQUETA) ? 13 : 11;
    if (px < minimo) malos.add(`letra de ${px} px (mínimo ${minimo}): ${nombre(e)} «${t.data.trim().slice(0, 24)}»`);
    const atras = fondo(e);
    const tinta = color(s.color);
    if (!atras || !tinta || e.closest(':disabled')) continue;
    const [a, b] = [luz(mezcla([...tinta.slice(0, 3), tinta[3] * opacidad(e)], atras)), luz(atras)].sort((x, y) => y - x);
    const contraste = (a + 0.05) / (b + 0.05);
    const grande = px >= 24 || (px >= 18.6 && Number(s.fontWeight) >= 700);
    if (contraste < (grande ? 3 : 4.5) - 0.005)
      malos.add(`contraste de ${contraste.toFixed(2)}: ${nombre(e)} «${t.data.trim().slice(0, 24)}»`);
  }
  if (!textos) malos.add('no hay texto que medir');

  // 2. Nombres cortados con «…».
  for (const e of document.querySelectorAll('body *')) {
    const s = getComputedStyle(e);
    const corta =
      (s.textOverflow === 'ellipsis' && s.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) ||
      (s.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2);
    if (corta && !e.matches('input') && visible(e)) malos.add(`nombre cortado: ${nombre(e)} «${e.textContent.trim().slice(0, 40)}»`);
  }

  // 3. Zona de toque: desde el centro se camina hacia los cuatro lados mientras responda el mismo botón. No cuenta los pines del mapa.
  // Un botón a medio salir de una lista que se desliza no se mide ahí: se mide cuando se ve entero.
  const recortado = (e, r) => {
    const falta = Math.max(0, (44 - r.height) / 2);
    for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (!/auto|scroll/.test(s.overflowX + s.overflowY)) continue;
      const c = n.getBoundingClientRect();
      if (r.top - falta < c.top - 1 || r.bottom + falta > c.bottom + 1 || r.left < c.left - 1 || r.right > c.right + 1) return true;
    }
    return false;
  };
  for (const e of document.querySelectorAll('button, a[href], input, select, [role=button], .fila-cerca')) {
    if (e.disabled || !visible(e) || e.closest('.leaflet-marker-pane')) continue;
    const r = e.getBoundingClientRect();
    if (r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || recortado(e, r)) continue;
    const responde = (x, y) => {
      const h = document.elementFromPoint(x, y);
      return (
        !!h &&
        (e.contains(h) ||
          !!h.closest('label')?.contains(e) ||
          (e.matches('input') && !!h.parentElement?.contains(e) && !h.closest('button')))
      );
    };
    const x = (r.left + r.right) / 2;
    const y = (r.top + r.bottom) / 2;
    if (!responde(x, y)) continue;
    const pasos = (dx, dy) => {
      let n = 0;
      while (n < 60 && responde(x + dx * (n + 1), y + dy * (n + 1))) n++;
      return n;
    };
    const ancho = pasos(-1, 0) + pasos(1, 0) + 1;
    const alto = pasos(0, -1) + pasos(0, 1) + 1;
    if (ancho < 43.5 || alto < 43.5) malos.add(`se toca de ${ancho} × ${alto} px: ${nombre(e)}`);
  }
  return [...malos];
}

const legible = (page, estado) => expect.poll(() => page.evaluate(ilegible), { message: estado, timeout: 3000 }).toEqual([]);

async function abrir(browser, baseURL, { w, h, movil }, tema, { preparar, ruta = '/', ...extra } = {}) {
  const contexto = await browser.newContext({
    baseURL,
    viewport: { width: w, height: h },
    isMobile: movil,
    hasTouch: movil,
    locale: 'es-MX',
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
    colorScheme: tema === 'oscuro' ? 'dark' : 'light',
    ...extra,
  });
  const page = await contexto.newPage();
  await bloquearTeselas(page);
  await fijarHora(page, '10:10');
  await preparar?.(page);
  await page.goto(ruta);
  return { contexto, page };
}

for (const t of TAMANOS) {
  for (const tema of ['claro', 'oscuro']) {
    test(`se lee y se toca a ${t.w} × ${t.h} en ${tema}: rutas, detalle, ficha y «Acerca de»`, async ({ browser, baseURL }) => {
      const { contexto, page } = await abrir(browser, baseURL, t, tema);
      await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(42);
      await expect(page.locator('html')).toHaveAttribute('data-tema', tema);
      await legible(page, 'inicio');
      await abrirMenu(page);
      await legible(page, 'menú de rutas');
      await page.locator('#filtro-rutas').fill('ban');
      await expect(page.locator('#filtro-limpiar')).toBeVisible();
      await legible(page, 'buscador con texto');
      await page.locator('#filtro-limpiar').click();
      await elegirRuta(page, 'U-001');
      await legible(page, 'detalle de ruta');
      await page.keyboard.press('Escape');
      await expect(page.locator('#chip-ruta')).toBeVisible();
      await legible(page, 'barra de ruta');
      await abrirMenu(page);
      const paradas = page.locator('#detalle-datos button[aria-controls="lista-paradas"]');
      await paradas.click();
      await paradas.evaluate((e) => e.scrollIntoView({ block: 'start' }));
      await legible(page, 'lista de paradas');
      await page.locator('.linea-paradas button, .linea-paradas [role=button]').nth(4).click();
      await expect(page.locator('#ficha-est')).toBeVisible();
      await legible(page, 'ficha de parada');
      await page.locator('#boton-formula').click();
      await legible(page, 'ficha con la explicación abierta');
      await page.keyboard.press('Escape');
      await page.locator('#boton-acerca').evaluate((b) => b.click());
      await expect(page.locator('#modal-acerca')).toBeVisible();
      await legible(page, '«Acerca de»');
      await contexto.close();
    });

    test(`se lee y se toca a ${t.w} × ${t.h} en ${tema}: «Cerca de ti» y Calcula`, async ({ browser, baseURL }) => {
      const { contexto, page } = await abrir(browser, baseURL, t, tema, { permissions: ['geolocation'], geolocation: PEDREGOSO });
      await expect(page.locator('.fila-cerca').first()).toBeVisible();
      await legible(page, 'cerca de ti');
      await page.locator('.cerca-manija').click();
      await expect(page.locator('#hoja-cerca')).toHaveAttribute('data-abierta', 'true');
      await legible(page, 'cerca de ti abierta');
      // Al final de la lista salen las filas que nombran otra parada.
      await page.locator('#cerca-lista').evaluate((e) => e.scrollTo(0, e.scrollHeight));
      await expect(page.locator('.fc-parada').last()).toBeInViewport();
      await legible(page, 'final de cerca de ti');
      await abrirMenu(page);
      await page.locator('#pestana-calcula').click();
      await legible(page, 'Calcula');
      await page.locator('#calc-destino').fill('Centro');
      await legible(page, 'lugares');
      await page.locator('#calcula-contenedor .calc-lugares button').first().click();
      await page.locator('#calcula-contenedor button[data-acc="otro"]').first().click();
      await page.locator('#calc-origen').fill('Granjas Banthí');
      await page.locator('[data-r="lista-origen"] button').first().click();
      await expect(page.locator('[data-r="r-directas"] .calc-recom')).toHaveText('RECOMENDADA');
      await page
        .locator('.calc-rutas')
        .first()
        .evaluate((e) => e.scrollIntoView({ block: 'start' }));
      await legible(page, 'rutas de Calcula');
      await page.locator('[data-r="r-directas"] button').first().click();
      await legible(page, 'viaje calculado');
      await page.locator('#calcula-contenedor button[data-acc="mapa"]').first().click();
      if ((await page.locator('.app').getAttribute('class')).includes('menu-abierto')) await page.keyboard.press('Escape');
      await expect(page.locator('#chip-ruta')).toBeVisible();
      await legible(page, 'barra del viaje');
      await contexto.close();
    });
  }
}

const MOVIL = TAMANOS[1];
const AVISO = '.estado-carga';
// Los datos fallan mientras `red.caida` sea verdadero; `cual` dice qué archivo.
const conFalla = (cual, red) => ({
  preparar: (page) => page.route(cual, (ruta) => (red.caida ? ruta.abort() : ruta.fallback())),
});

for (const tema of ['claro', 'oscuro']) {
  test(`si no cargan las rutas, lo dice y REINTENTAR las trae (${tema})`, async ({ browser, baseURL }) => {
    const red = { caida: true };
    const { contexto, page } = await abrir(browser, baseURL, MOVIL, tema, conFalla('**/datos/*.json', red));
    await abrirMenu(page);
    const aviso = page.locator('#estado-rutas').locator(AVISO);
    await expect(aviso).toContainText('No se pudieron cargar las rutas');
    await expect(aviso).toHaveAttribute('role', 'alert');
    await legible(page, 'falla en la lista de rutas');
    await page.locator('#pestana-calcula').click();
    await expect(page.locator('#calcula-contenedor').locator(AVISO)).toContainText('No se pudieron cargar las rutas');
    await legible(page, 'falla en Calcula');
    await page.locator('#pestana-rutas').click();
    red.caida = false;
    await aviso.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(42);
    await expect(page.locator(AVISO)).toHaveCount(0);
    await expect(page.locator('#calc-destino')).toBeAttached();
    await contexto.close();
  });

  test(`si no cargan las paradas, el detalle y «Cerca de ti» lo dicen; al volver la señal se arregla solo (${tema})`, async ({
    browser,
    baseURL,
  }) => {
    const red = { caida: true };
    const { contexto, page } = await abrir(browser, baseURL, MOVIL, tema, {
      ...conFalla('**/datos/trazos.json', red),
      permissions: ['geolocation'],
      geolocation: PEDREGOSO,
    });
    await expect(page.locator('#hoja-cerca').locator(AVISO)).toContainText('No se pudieron cargar las paradas');
    await expect(page.locator('#hoja-cerca')).not.toContainText('sin paradas cercanas', { ignoreCase: true });
    await legible(page, 'falla en «Cerca de ti»');
    await elegirRuta(page, 'U-001');
    await expect(page.locator('#ruta-elegida').locator(AVISO)).toContainText('No se pudieron cargar las paradas');
    await legible(page, 'falla en el detalle');
    red.caida = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.locator('#detalle-datos button[aria-controls="lista-paradas"]')).toBeVisible();
    await expect(page.locator(AVISO).filter({ visible: true })).toHaveCount(0);
    // Al quitar la ruta, «Cerca de ti» ya trae sus paradas.
    await page.locator('#cambiar-ruta').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.fila-cerca').first()).toBeVisible();
    await expect(page.locator(AVISO)).toHaveCount(0);
    await contexto.close();
  });

  test(`página que no existe y página de campo: se leen, se tocan y caben (${tema})`, async ({ browser, baseURL }) => {
    for (const [ruta, texto] of [
      ['/404.html', 'Esta página no existe'],
      ['/campo.html', ''],
    ]) {
      const { contexto, page } = await abrir(browser, baseURL, TAMANOS[0], tema, { ruta });
      await expect(page.locator('body')).toContainText(texto);
      await legible(page, ruta);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${ruta} cabe a lo ancho`).toBe(true);
      if (ruta === '/404.html') await expect(page.getByRole('link', { name: 'Ir al mapa' })).toHaveAttribute('href', '/');
      await contexto.close();
    }
  });
}

test('mientras llegan los datos dice «Cargando…», no una lista vacía', async ({ browser, baseURL }) => {
  let soltar;
  const espera = new Promise((ok) => {
    soltar = ok;
  });
  const { contexto, page } = await abrir(browser, baseURL, MOVIL, 'claro', {
    preparar: (p) => p.route('**/datos/rutas.json', (ruta) => espera.then(() => ruta.fallback())),
  });
  await abrirMenu(page);
  await expect(page.locator('#estado-rutas').locator(AVISO)).toHaveText('Cargando rutas…');
  await legible(page, 'cargando');
  soltar();
  await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(42);
  await expect(page.locator('#estado-rutas').locator(AVISO)).toHaveCount(0);
  await contexto.close();
});

test('sin WebGL el mapa es OpenStreetMap y el crédito solo dice lo que se ve', async ({ browser, baseURL }) => {
  const { contexto, page } = await abrir(browser, baseURL, MOVIL, 'claro', {
    preparar: (p) =>
      p.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (tipo, ...resto) {
          return /webgl/.test(tipo) ? null : original.call(this, tipo, ...resto);
        };
      }),
  });
  await expect(page.locator('html')).toHaveAttribute('data-mapa', 'osm');
  await expect(page.locator('#pie').getByText('© OpenStreetMap')).toBeVisible();
  await expect(page.locator('#pie').getByText('OpenFreeMap')).toBeHidden();
  await contexto.close();
});

test('una sola regla de movimiento: con el cursor encima todos los botones suben 2 px, y con «reducir movimiento», nada', async ({
  browser,
  baseURL,
}) => {
  for (const [reducedMotion, sube] of [
    ['no-preference', '0px -2px'],
    ['reduce', 'none'],
  ]) {
    const { contexto, page } = await abrir(browser, baseURL, TAMANOS[3], 'claro', { reducedMotion });
    await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(42);
    for (const boton of ['#boton-tema', '#boton-destino', '.cerca-cta-btn', '#ubicame', '.leaflet-control-zoom']) {
      await page.locator(boton).hover();
      await expect
        .poll(() => page.locator(boton).evaluate((e) => getComputedStyle(e).translate), { message: `${boton} (${reducedMotion})` })
        .toBe(sube);
    }
    await contexto.close();
  }
});

// Ajustes de Miguel del 26 dic 2026 sobre el PR 24: aire en las placas largas y próximas salidas que avisan que hay más.
for (const w of [320, 360, 390, 412]) {
  test(`a ${w} px: las claves de 4 caracteres caben con aire y las próximas salidas se leen`, async ({ browser, baseURL }) => {
    const { contexto, page } = await abrir(browser, baseURL, { w, h: w === 320 ? 568 : 844, movil: true }, 'claro');
    await abrirMenu(page);
    await expect(page.locator('#tarjetas .tarjeta-ruta')).toHaveCount(42);
    const placas = await page.locator('#tarjetas .tarjeta-ruta').evaluateAll((tarjetas) =>
      tarjetas.map((e) => {
        const clave = e.querySelector('.insignia');
        const [c, l] = [clave, e.querySelector('.lado')].map((x) => x.getBoundingClientRect());
        return { clave: clave.textContent, aire: Math.min(c.left - l.left, l.right - c.right) };
      }),
    );
    expect(placas.filter((p) => p.clave.length >= 4).map((p) => p.clave)).toEqual(expect.arrayContaining(['R11B', 'R15B', 'R24C']));
    expect(placas.filter((p) => p.aire < 2.5)).toEqual([]);

    await elegirRuta(page, 'U-001');
    const carril = page.locator('.proximos86');
    await expect(carril.locator('.prox86')).toHaveCount(3);
    // El primer tiempo sube como contador: se mide cuando ya está quieto. `corte` es cuánto le falta al texto para caber.
    const salidas = () =>
      carril.evaluate((c) => {
        const fin = c.getBoundingClientRect().right;
        const [, segunda, tercera] = c.children;
        return {
          corte: Math.max(0, Math.round(segunda.querySelector('.prox86-min').getBoundingClientRect().right - fin)),
          asoma: fin - tercera.getBoundingClientRect().left >= 16,
        };
      });
    await expect
      .poll(salidas, { message: 'segunda salida completa y tercera a la vista', timeout: 3000 })
      .toEqual({ corte: 0, asoma: true });
    await contexto.close();
  });
}
