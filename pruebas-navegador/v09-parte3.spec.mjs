// D-77 v0.9 parte 3: autobús ESTIMADO en el mapa y su ficha compacta (maqueta aprobada: docs/maquetas/integral/).
// Revisa la regla, no el pixel del día (lección 11). Hora de la app: la que pide cada prueba (México, 27 nov 2026).
// Números esperados calculados A MANO (HANDOFF §5.2) para la R1 ida a las 11:55:00:
//   salen camiones cada 990 min ÷ (5 unidades × 8 vueltas) = 24.75 min desde las 05:30; a las 11:55 van 385 min:
//   sale el k = 15 (a los 371.25 min) y lleva 13.75 min de 20 → va al 68.75 % del recorrido; de las 28 distancias entre
//   las 29 paradas ya recorrió 19.25: la parada que acaba de pasar es la 20 y la siguiente la 21, a 0.75 tramos
//   × (20 min ÷ 28) = 0.54 min → «≈ 1 min».
import { test, expect } from '@playwright/test';
import { elegirRuta, leerDatos, vigilarRed } from './ayuda.mjs';
import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const R1 = 'U-001';
const ida = leerDatos('trazos.json').rutas.find((r) => r.route_id === R1).sentidos.IDA;
const choca = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function abrir(page, hhmm = '11:55', opciones = {}) {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, hhmm, { corre: false, ...opciones });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
}
async function conBus(page, hhmm, opciones) {
  await abrir(page, hhmm, opciones);
  await elegirRuta(page, R1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.bus-mapa')).toHaveCount(1);
  await mapaQuieto(page);
}
// Distancia (px) y posición a lo largo del trazo (px desde el inicio) de un elemento del mapa.
const sobreElTrazo = (page, sel, texto) =>
  page.evaluate(({ sel, texto }) => {
    const trazo = document.querySelector('path.trazo-punteado');
    const el = [...document.querySelectorAll(sel)].find((e) => texto == null || e.textContent === texto);
    const r = el.getBoundingClientRect();
    const px = r.x + r.width / 2, py = r.y + r.height / 2;
    const m = trazo.getScreenCTM();
    let mejor = { d: Infinity, s: 0 };
    const largo = trazo.getTotalLength();
    for (let s = 0; s <= largo; s += 1) {
      const p = trazo.getPointAtLength(s);
      const q = new DOMPoint(p.x, p.y).matrixTransform(m);
      const d = Math.hypot(q.x - px, q.y - py);
      if (d < mejor.d) mejor = { d, s };
    }
    return mejor;
  }, { sel, texto });
const ficha = (page) => page.locator('#ficha-est');

test('p3-a: el camión sale con su mosaico y «R1 · ESTIMADO», sobre el trazo y entre la parada 20 y la 21 (nunca EN VIVO)', async ({ page }) => {
  await conBus(page);
  await expect(page.locator('.bus-rotulo')).toHaveText('R1 · ESTIMADO');
  await expect(page.locator('.bus-mosaico-mapa svg')).toHaveCount(1);
  await expect(page.locator('.bus-mapa')).toHaveAttribute('title', 'Autobús ESTIMADO de la ruta R1');
  expect(await page.locator('body').innerText()).not.toMatch(/en vivo/i);
  const bus = await sobreElTrazo(page, '.bus-mapa');
  expect(bus.d, 'el camión va sobre el trazo').toBeLessThanOrEqual(3);
  // Entre la última parada que pasó (20) y la siguiente (21), por donde van sus puntos en el mapa.
  const conPunto = (orden, paso) => { for (let o = orden; o >= 1 && o <= ida.paradas.length; o += paso) if (ida.paradas[o - 1].lat != null) return o; return null; };
  const antes = await sobreElTrazo(page, '.parada-num', String(conPunto(20, -1)));
  const despues = await sobreElTrazo(page, '.parada-num', String(conPunto(21, +1)));
  expect(bus.s, 'pasó la parada 20').toBeGreaterThanOrEqual(antes.s - 4);
  expect(bus.s, 'todavía no llega a la 21').toBeLessThanOrEqual(despues.s + 4);
});

test('p3-b: al tocarlo sale la ficha compacta: camión que late, «Próxima parada», su nombre y «≈ 1 min» ESTIMADO + EJEMPLO, «parada 20 de 29»', async ({ page }) => {
  await conBus(page);
  await page.locator('.bus-mapa').click();
  const f = ficha(page);
  await expect(f.locator('.cam')).toBeVisible();
  await expect(f.locator('.cam-rotulo')).toHaveText('Próxima parada');
  await expect(f.locator('.cam-nombre')).toHaveText(ida.paradas[20].nombre); // la parada 21
  await expect(f.locator('.cam-min')).toHaveText(/≈\s*1\s*min/);
  await expect(f.locator('.cam-chips')).toContainText('ESTIMADO');
  await expect(f.locator('.cam-chips')).toContainText('EJEMPLO');
  await expect(f.locator('.cam-pie')).toContainText(`parada 20 de ${ida.paradas.length}`);
  await expect(f.locator('.cam')).toHaveAttribute('data-parada', '20');
  await expect(f.locator('.cam-pie')).toContainText('R1');
  await expect(f.locator('.cam-pie')).toContainText('Centro');
  // «¿Qué lo mueve?» es un enlace (texto subrayado); la explicación solo aparece al tocarlo.
  const enlace = page.locator('#boton-mueve');
  expect(await enlace.evaluate((e) => e.tagName === 'BUTTON' && getComputedStyle(e).textDecorationLine.includes('underline'))).toBe(true);
  expect(await f.innerText()).not.toMatch(/no hay GPS/);
  await enlace.click();
  await expect(page.locator('#mueve-texto')).toContainText('no hay GPS en el camión');
  // Sin código de parada ni «EN VIVO», sin «%» (ajuste 2 y 4: ni el porcentaje del recorrido ni nombres de parada sueltos).
  expect(await page.locator('body').innerText()).not.toMatch(/P-\d{3,}|en vivo|69\s?%/i);
  await expect(f.locator('.cam-halo')).toHaveCount(1);
});

test('p3-c: la ficha del camión mide lo mismo o menos que la de parada (el mismo tamaño para que luzca la ruta)', async ({ page }) => {
  await conBus(page);
  await page.locator('.bus-mapa').click();
  await expect(ficha(page).locator('.cam')).toBeVisible();
  const cam = await ficha(page).boundingBox();
  await page.locator('#cerrar-ficha-est').click();
  await page.locator('.leaflet-marker-icon.parada-num', { hasText: /^5$/ }).dispatchEvent('click');
  await expect(ficha(page).locator('.proximo')).toBeVisible();
  const parada = await ficha(page).boundingBox();
  expect(cam.height, `ficha del camión ${cam.height} px, de parada ${parada.height} px`).toBeLessThanOrEqual(parada.height + 1);
  expect(cam.width).toBeCloseTo(parada.width, 0);
  expect(cam.x).toBeCloseTo(parada.x, 0);
});

test('p3-d: el latido no salta (lección 5): el primer y el último cuadro del ciclo son el mismo dibujo, y en medio sí se ve', async ({ page }) => {
  await conBus(page);
  await page.locator('.bus-mapa').click();
  const celda = ficha(page).locator('.cam-celda');
  await expect(celda).toBeVisible();
  const cuadro = async (ms) => {
    await page.evaluate((t) => document.getAnimations().filter((a) => a.animationName === 'cam-latido').forEach((a) => { a.pause(); a.currentTime = t; }), ms);
    return celda.screenshot({ animations: 'allow' });
  };
  const primero = await cuadro(0);
  const medio = await cuadro(1200);
  const ultimo = await cuadro(2399.9);
  expect(Buffer.compare(primero, ultimo), 'el primer y el último cuadro son el mismo dibujo (0 píxeles de diferencia)').toBe(0);
  expect(Buffer.compare(primero, medio), 'a mitad del ciclo el halo sí se ve (la prueba no está vacía)').not.toBe(0);
  const curva = await page.evaluate(() => getComputedStyle(document.querySelector('.cam-halo')).animationTimingFunction);
  expect(curva, 'sale ease-out: sin resorte, no se pasa de su destino').toBe('ease-out');
});

test.describe('con «reducir movimiento»', () => {
  test.use({ reducedMotion: 'reduce' });
  test('p3-e: el latido, el camión llegando y el desvanecer quedan quietos', async ({ page }) => {
    await conBus(page);
    await page.locator('.bus-mapa').click();
    const est = await page.evaluate(() => {
      const c = (s) => getComputedStyle(document.querySelector(s));
      return { halo: c('.cam-halo').animationName, haloOpacidad: c('.cam-halo').opacity, bus: c('.bus-mapa').transitionDuration };
    });
    expect(est.halo).toBe('none');
    expect(est.haloOpacidad).toBe('0');
    expect(est.bus).toBe('0s');
    await page.locator('#cerrar-ficha-est').click();
    await page.locator('.leaflet-marker-icon.parada-num', { hasText: /^5$/ }).dispatchEvent('click');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.px-bus')).animationName)).toBe('none');
  });
  test('p3-f: el camión no se mueve solo (quieto) mientras pasan los segundos', async ({ page }) => {
    await abrir(page, '11:55', { corre: true });
    await elegirRuta(page, R1);
    await page.keyboard.press('Escape');
    await expect(page.locator('.bus-mapa')).toHaveCount(1);
    await mapaQuieto(page);
    const a = await sobreElTrazo(page, '.bus-mapa');
    await page.waitForTimeout(4000);
    const b = await sobreElTrazo(page, '.bus-mapa');
    expect(b.s, 'quieto').toBe(a.s);
  });
});

test('p3-g: el camión avanza sobre el trazo con el tiempo, sin saltos (se mueve unos píxeles en 8 s y sigue sobre el trazo)', async ({ page }) => {
  await abrir(page, '11:55', { corre: true });
  await elegirRuta(page, R1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.bus-mapa')).toHaveCount(1);
  await mapaQuieto(page, '.parada-num');
  const centro = () => page.locator('.bus-mapa').evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const a = await centro();
  await page.waitForTimeout(8000);
  const b = await centro();
  const mov = Math.hypot(b[0] - a[0], b[1] - a[1]);
  expect((await sobreElTrazo(page, '.bus-mapa')).d, 'sigue sobre el trazo').toBeLessThanOrEqual(3);
  expect(mov, `se movió ${mov.toFixed(1)} px`).toBeGreaterThanOrEqual(1.5);
  expect(mov, 'sin saltos: 8 s no son más de 40 px').toBeLessThanOrEqual(40);
});

test('p3-g2: más tarde va más adelante: a las 11:58 el camión va al 84 % (parada 24), a las 11:55 al 69 % (parada 20)', async ({ page, browser }) => {
  // 11:58 = 388 min desde las 05:30 − 371.25 de la salida del k = 15 = 16.75 min de 20 → 83.75 % (23.45 de 28 distancias)
  const pct = async (p, hhmm) => {
    await abrir(p, hhmm);
    await elegirRuta(p, R1);
    await p.keyboard.press('Escape');
    await expect(p.locator('.bus-mapa')).toHaveCount(1);
    await p.locator('.bus-mapa').click();
    return [await p.locator('.cam').getAttribute('data-pct'), await p.locator('.cam').getAttribute('data-parada')];
  };
  expect(await pct(page, '11:55')).toEqual(['69', '20']);
  const otra = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
  expect(await pct(otra, '11:58')).toEqual(['84', '24']);
  await otra.close();
});

test('p3-h: al llegar al final se queda en la última parada y se desvanece, sin pasarse (12:01:15 es la llegada)', async ({ page }) => {
  await abrir(page, '12:01', { corre: true, segundos: 12 });
  await elegirRuta(page, R1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.bus-mapa')).toHaveCount(1);
  const aFin = () => page.evaluate(() => {
    const c = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const bus = document.querySelector('.bus-mapa'), fin = document.querySelector('.parada-num.fin');
    if (!bus) return null;
    const [x, y] = c(bus), [u, v] = c(fin);
    return Math.hypot(x - u, y - v);
  });
  const medidas = [];
  for (let i = 0; i < 14; i++) {
    const d = await aFin();
    if (d == null) break;
    medidas.push(d);
    await page.waitForTimeout(400);
  }
  expect(medidas.length, 'se vio al camión antes de que se desvaneciera').toBeGreaterThan(2);
  for (let i = 1; i < medidas.length; i++) expect(medidas[i], `a ${medidas[i].toFixed(1)} px de la última parada, antes a ${medidas[i - 1].toFixed(1)}`).toBeLessThanOrEqual(medidas[i - 1] + 1);
  expect(medidas.at(-1), 'queda en la última parada').toBeLessThanOrEqual(3);
  await expect(page.locator('.bus-mapa')).toHaveCount(0, { timeout: 8000 });
});

test('p3-i: sin dato (unidades POR CAPTURAR) o fuera de horario no hay camión y el detalle lo dice', async ({ page }) => {
  await page.route('**/datos/estimador.json', async (route) => {
    const res = await route.fetch();
    const j = await res.json();
    j.rutas[R1].unidades = { valor: null, tipo: 'POR CAPTURAR' };
    await route.fulfill({ response: res, json: j });
  });
  await abrir(page);
  await elegirRuta(page, R1);
  await expect(page.locator('#bus-estado')).toContainText('Dato por capturar: unidades'); // D-84 (sí de Miguel, 3 dic 2026): mismo texto que la ficha; mide lo mismo
  await page.keyboard.press('Escape');
  await expect(page.locator('.bus-mapa')).toHaveCount(0);
});
test('p3-j: fuera del horario de servicio (23:30) no hay camión y el detalle lo dice', async ({ page }) => {
  await abrir(page, '23:30');
  await elegirRuta(page, R1);
  await expect(page.locator('#bus-estado')).toContainText('Ningún autobús ESTIMADO en este momento');
  await page.keyboard.press('Escape');
  await expect(page.locator('.bus-mapa')).toHaveCount(0);
});

test('p3-k: el detalle dice cuántos camiones hay y «¿Qué lo mueve?» (enlace) abre la explicación sin tocar el camión', async ({ page }) => {
  await abrir(page);
  await elegirRuta(page, R1);
  await expect(page.locator('#bus-estado span')).toHaveText('1 autobús ESTIMADO en este sentido a las 11:55 (con valores EJEMPLO).');
  const enlace = page.locator('#detalle-mueve');
  expect(await enlace.evaluate((e) => getComputedStyle(e).textDecorationLine.includes('underline'))).toBe(true);
  await enlace.click();
  await expect(page.locator('#hoja')).toHaveClass(/cerrada/); // en teléfono el menú se quita para ver el mapa
  await expect(ficha(page).locator('.ficha-bus-id .etiqueta').first()).toHaveText('ESTIMADO');
  await expect(page.locator('#mueve-texto')).toContainText('Es una posición calculada, no medida');
});

test('p3-l: cambiar de sentido cambia el camión (la vuelta lleva su propia posición y su propio recorrido)', async ({ page }) => {
  await conBus(page);
  await page.locator('#boton-menu').click();
  await page.locator('#segmento label').nth(1).click();
  await page.keyboard.press('Escape');
  await mapaQuieto(page);
  // Vuelta de la R1: 18 min, 21 paradas. A las 11:55 va el camión k = 15 con 13.75 min de 18 → 76 % del recorrido.
  await expect(page.locator('.bus-mapa')).toHaveCount(1);
  await page.locator('.bus-mapa').click();
  const n = leerDatos('trazos.json').rutas.find((r) => r.route_id === R1).sentidos.REGRESO.paradas.length;
  await expect(ficha(page).locator('.cam-pie')).toContainText(`de ${n}`);
  // pasó la parada ⌊0.7639 × 20⌋ + 1 = 16; la siguiente es la 17
  await expect(ficha(page).locator('.cam')).toHaveAttribute('data-parada', '16');
  await expect(ficha(page).locator('.cam-pie')).toContainText('Pedregoso'); // la vuelta va hacia el otro extremo
});

test('p3-m: tocar el camión no hace ninguna petición de red (regla 7)', async ({ page }) => {
  await conBus(page);
  const vistas = await vigilarRed(page);
  await page.locator('.bus-mapa').click();
  await page.locator('#boton-mueve').click();
  expect(vistas, 'peticiones después del toque').toEqual([]);
});

for (const [nombre, v, movil] of [['390 × 844', { width: 390, height: 844 }, true], ['320 × 658', { width: 320, height: 658 }, true], ['acostado 844 × 280', { width: 844, height: 280 }, true], ['computadora 1280 × 800', { width: 1280, height: 800 }, false]]) {
  test.describe(`p3-n ${nombre}`, () => {
    test.use({ viewport: v, isMobile: movil, hasTouch: movil });
    test('la ficha del camión cabe, no desborda de lado, no tapa el zoom ni «mi ubicación» y con «¿Qué lo mueve?» abierto sigue entera', async ({ page }) => {
      await conBus(page);
      await page.locator('.bus-mapa').click();
      await expect(ficha(page).locator('.cam')).toBeVisible();
      for (const abierta of [false, true]) {
        if (abierta) await page.locator('#boton-mueve').click();
        const f = await ficha(page).boundingBox();
        expect(f.x).toBeGreaterThanOrEqual(0);
        expect(f.x + f.width).toBeLessThanOrEqual(v.width);
        expect(f.y).toBeGreaterThanOrEqual(0);
        expect(f.y + f.height).toBeLessThanOrEqual(v.height);
        expect(await ficha(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(v.width);
        // Con la explicación abierta la ficha crece hasta ~85 % del alto (como la maqueta) y en pantallas chicas cubre el
        // zoom y «mi ubicación» mientras se lee; se cierra con el enlace. Cerrada, no tapa nada.
        if (!abierta) {
          for (const s of ['.leaflet-control-zoom', '#ubicame']) {
            const b = await page.locator(s).boundingBox();
            if (b) expect(choca(f, b), `la ficha no tapa ${s}`).toBe(false);
          }
        }
        // Nada del texto de la ficha queda cortado: la explicación abierta se puede leer hasta el final.
        if (abierta) await expect(page.locator('#mueve-texto p').last()).toBeVisible();
      }
    });
  });
}
