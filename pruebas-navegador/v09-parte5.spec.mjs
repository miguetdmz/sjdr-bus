// D-77 v0.9 parte 5 · «Calcula tu ruta» (D-72 A, B y C; maqueta aprobada: docs/maquetas/integral/modulos/calcula.js).
// Revisa la regla, no el conteo del día (lección 11). Todo con toques y escribiendo, como la persona, desde la pantalla de
// inicio con la bienvenida ya cerrada. Hora de la app: la que pide cada prueba (México, 27 nov 2026).
// Números esperados, calculados con la fórmula de HANDOFF §5.2 y con la maqueta (no con el código de la app):
//   Granjas Banthí → Centro: la parada sugerida es «Colón-la Tortuga» a ~290 m; la recomendada, R14 ida (30 paradas); a las
//   10:00 el siguiente camión es «≈ 3 min» (la maqueta da lo mismo con los mismos datos).
import { test, expect } from '@playwright/test';
import { vigilarRed } from './ayuda.mjs';
import { fijarHora } from './v09-ayuda.mjs';

const UBICACION = { latitude: 20.38529, longitude: -99.96639 }; // la misma de la maqueta (D-79)

async function abrirCalcula(page, hhmm = '10:00') {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, hhmm, { corre: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.locator('#boton-menu').click();
  await page.locator('#pestana-calcula').click();
  await expect(page.locator('#calc-destino')).toBeVisible();
}
const ejemplo = (page, i = 0) => page.locator(`[data-ej="${i}"]`).click();
async function aRuta(page, i = 0) {
  await page.locator('.calc-parada').click();
  await page.locator(`[data-ruta="${i}"]`).click();
  await expect(page.locator('.calc-ruta-ficha')).toBeVisible();
  await page.waitForTimeout(900); // el desplazamiento suave de la hoja
}
async function salidaOtro(page, texto, nombre) {
  await page.locator('[data-acc="otro"]').click();
  await page.locator('#calc-origen').fill(texto);
  await page.locator('[data-o]', { hasText: nombre }).first().click();
}
async function destino(page, texto, nombre) {
  await page.locator('#calc-destino').fill(texto);
  await page.locator('.calc-lugar', { hasText: nombre }).first().click();
}
const numero = (loc) => loc.getAttribute('data-proximo');

test('p5-a: Granjas Banthí → Centro: UNA parada sugerida, las rutas que pasan, la ruta con iconos y 4 indicaciones; «Centro» no se repite como lugar y como parada', async ({ page }) => {
  await abrirCalcula(page);
  await ejemplo(page);
  await expect(page.locator('.calc-parada')).toHaveCount(1);
  await expect(page.locator('.calc-parada')).toContainText('Colón-la Tortuga');
  await expect(page.locator('.calc-lugar'), 'ya elegido el destino no quedan filas de lugares').toHaveCount(0);
  await expect(page.locator('.calc-destino-ok')).toContainText('Centro');
  await expect(page.locator('.calc-pasos li')).toHaveCount(3); // 3.ª fila = «elige una ruta»
  await page.locator('.calc-parada').click();
  const tarjetas = page.locator('.calc-ruta:not(.no)');
  expect(await tarjetas.count()).toBeGreaterThanOrEqual(1);
  await tarjetas.first().click();
  await expect(page.locator('.calc-pasos li')).toHaveCount(4);
  await expect(page.locator('.calc-pasos')).toContainText('Toma la R14');
  const cab = page.locator('[data-r="ruta-recomendada"]');
  await expect(cab.locator('.calc-insignia')).toContainText('R14');
  await expect(cab.locator('[data-r="ic-sentido"]')).toContainText('Ida');
  await expect(cab.locator('[data-r="ic-paradas"]')).toContainText('30 paradas');
  await expect(cab.locator('[data-r="ic-pie"]')).toContainText('ESTIMADO');
  // todo lo que es caminata o tiempo dice ESTIMADO
  for (const li of await page.locator('.calc-pasos li:not(.calc-pend)').all()) {
    const t = await li.innerText();
    if (/camina/i.test(t)) expect(t, 'caminata sin ESTIMADO').toContain('ESTIMADO');
  }
  // sin códigos de parada a la vista
  expect(await page.locator('#modo-calcula').innerText()).not.toMatch(/P-\d{3,}/);
});

test('p5-b: el siguiente camión es el MISMO componente que la ficha de parada y da el MISMO número (lección 3)', async ({ page }) => {
  await abrirCalcula(page);
  await ejemplo(page);
  await aRuta(page);
  const sig = page.locator('.calc-sig .proximo');
  await expect(sig).toHaveCount(1);
  await expect(sig.locator('.proximo-anim .px-bus')).toHaveCount(1); // la mini animación del camión llegando, de proximo.ts
  await expect(sig).toContainText('ESTIMADO');
  await expect(sig).toContainText('EJEMPLO'); // R14 tiene valores de EJEMPLO
  const enCalcula = await numero(sig);
  expect(enCalcula).toMatch(/^\d+$/);
  expect(await sig.innerText()).toMatch(/≈\s*\d+\s*min/);
  await page.locator('.calc-enlace-mapa').click();
  await page.locator('.calc-pin84.et-parada .calc-et').click(); // D-84 renglón 4 (maqueta aprobada el 3 dic 2026): «Ver en el mapa» ya no abre la ficha; se abre tocando tu parada en el mapa
  await expect(page.locator('#ficha-est .proximo')).toBeVisible();
  expect(await numero(page.locator('#ficha-est .proximo')), 'la ficha de la misma parada dice otro número').toBe(enCalcula);
});

test('p5-c: el destino se busca entre lugares ya guardados, dice su tipo y fuente, y nunca consulta la red en vivo', async ({ page }) => {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, '10:00', { corre: false });
  await page.goto('/');
  const peticiones = await vigilarRed(page);
  await page.locator('#boton-menu').click();
  await page.locator('#pestana-calcula').click();
  await page.locator('#calc-destino').fill('hospital');
  const filas = page.locator('.calc-lugar');
  expect(await filas.count()).toBeGreaterThanOrEqual(1);
  expect(await filas.count()).toBeLessThanOrEqual(5);
  await expect(filas.first()).toContainText(/zona aproximada · POR VERIFICAR|OpenStreetMap/);
  for (const t of await filas.allInnerTexts()) expect(t, 'cada lugar dice su tipo y su fuente').toMatch(/ · /);
  await page.locator('#calc-destino').fill('zzzz no existe 9999');
  await expect(page.locator('.calc-lugares .calc-nota')).toContainText('No está entre los lugares guardados');
  await page.locator('#calc-destino').fill('');
  await ejemplo(page);
  await aRuta(page);
  expect(peticiones, 'Calcula no debe pedir nada fuera de los archivos de la app').toEqual([]);
});

test('p5-d: sin salida no se inventa el punto de partida: «Falta saber de dónde sales» (ninguna ubicación de EJEMPLO)', async ({ page }) => {
  await abrirCalcula(page);
  await expect(page.locator('.calc-salida-texto')).toContainText('Elige de dónde sales');
  await expect(page.locator('.calc-salida-texto .calc-etq')).toHaveCount(0);
  await destino(page, 'centro', 'Centro');
  await expect(page.locator('[data-r="falta-salida"]')).toBeVisible();
  await expect(page.locator('.calc-parada')).toHaveCount(0);
  expect(await page.locator('#modo-calcula').innerText()).not.toContain('UBICACIÓN DE EJEMPLO');
});

test('p5-e: casos sin número: dato por capturar, fuera de horario y sin ruta directa (nunca «≈ 0 min» ni transbordo inventado)', async ({ page }) => {
  // dato por capturar: de Centro a Pedregoso pasa una ruta sin configuración
  await abrirCalcula(page);
  await salidaOtro(page, 'centro', 'Centro');
  await destino(page, 'pedregoso', 'Pedregoso');
  await page.locator('.calc-parada').click();
  const lista = page.locator('.calc-ruta:not(.no)');
  let visto = false;
  for (let i = 0; i < (await lista.count()); i++) {
    await page.locator('.calc-ruta:not(.no)').nth(i).click();
    await page.waitForTimeout(150);
    if ((await numero(page.locator('.calc-sig .proximo'))) === 'sin-dato') {
      visto = true;
      const t = await page.locator('.calc-sig .proximo').innerText();
      expect(t).toMatch(/Dato por capturar/i);
      expect(t).not.toMatch(/≈/);
      break;
    }
    await page.locator('.calc-parada').click();
  }
  expect(visto, 'ninguna ruta de Centro a Pedregoso trae «dato por capturar»').toBe(true);
});

test('p5-f: fuera de horario (23:30) el siguiente camión dice el motivo y no da número', async ({ page }) => {
  await abrirCalcula(page, '23:30');
  await ejemplo(page);
  await aRuta(page);
  const sig = page.locator('.calc-sig .proximo');
  expect(await numero(sig)).toBe('sin-dato');
  await expect(sig).toContainText('Fuera del horario');
  expect(await sig.innerText()).not.toMatch(/≈/);
});

test('p5-g: sin ruta directa: se dice, se da la parada cercana y no se inventa un transbordo', async ({ page }) => {
  await abrirCalcula(page);
  await salidaOtro(page, 'loma alta', 'Loma Alta');
  await destino(page, 'central de autobuses', 'Central de autobuses');
  const tarjeta = page.locator('.calc-tarjeta.aviso');
  await expect(tarjeta).toContainText('Sin ruta directa con los datos de hoy');
  await expect(tarjeta).toContainText('No se inventa un transbordo');
  await expect(page.locator('.calc-parada')).toHaveCount(0);
  await expect(page.locator('.calc-pasos')).toHaveCount(0);
  await expect(page.locator('.calc-sig')).toHaveCount(0);
});

test('p5-h: «Ver en el mapa» abre la ruta en SU sentido (la vuelta, no la ida) y la parada de subida; el número coincide (regla 10)', async ({ page }) => {
  // Pedregoso → Loma Alta: la recomendada es la R11 en REGRESO (calculado con la lógica de la maqueta).
  await abrirCalcula(page);
  await salidaOtro(page, 'pedregoso', 'Pedregoso');
  await destino(page, 'loma alta', 'Loma Alta');
  await aRuta(page);
  await expect(page.locator('[data-r="ic-sentido"]')).toContainText('Vuelta');
  const orden = await page.locator('.calc-pasos').innerText();
  expect(orden).toContain('R11');
  const enCalcula = await numero(page.locator('.calc-sig .proximo'));
  await page.locator('.calc-enlace-mapa').click();
  await page.locator('.calc-pin84.et-parada .calc-et').click(); // D-84 renglón 4 (maqueta aprobada el 3 dic 2026): «Ver en el mapa» ya no abre la ficha; se abre tocando tu parada en el mapa
  await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
  await expect(page.locator('#ficha-est')).toBeVisible();
  await expect(page.locator('#chip-ruta')).toBeHidden();
  // D-84 (sí de Miguel, 3 dic 2026): «Ver en el mapa» ya no lleva a Rutas (renglón 4). La misma regla por el camino nuevo: el mapa
  // dibuja las paradas de la VUELTA de la R11, no las de la ida (regla 10).
  const T = await (await page.request.get('datos/trazos.json')).json();
  const vta = T.rutas.find((r) => r.insignia === 'R11').sentidos.REGRESO.paradas.filter((p) => p.lat != null).map((p) => `Parada ${p.orden}: ${p.nombre}`);
  const enMapa = await page.locator('.leaflet-marker-pane .leaflet-marker-icon.parada-num').evaluateAll((ms) => ms.map((m) => m.getAttribute('title') || ''));
  expect(enMapa.length).toBe(vta.length);
  expect(enMapa.filter((t) => !vta.includes(t))).toEqual([]);
  const subida = await page.locator('#ficha-est .ficha-est-cab').getAttribute('aria-label');
  expect(subida).toMatch(/Vuelta, ruta R11/);
  expect(await numero(page.locator('#ficha-est .proximo'))).toBe(enCalcula);
});

test('p5-i: tu ubicación (GPS emulado) es la salida, sin la etiqueta de EJEMPLO; sin permiso se dice y la app sigue', async ({ browser }) => {
  const conPermiso = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, geolocation: UBICACION, permissions: ['geolocation'], serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
  const p = await conPermiso.newPage();
  await abrirCalcula(p);
  await p.locator('[data-acc="gps"]').click();
  await expect(p.locator('.calc-salida-texto')).toContainText('Tu ubicación');
  await expect(p.locator('.calc-salida-texto .calc-etq')).toHaveText('TU UBICACIÓN');
  await destino(p, 'centro', 'Centro');
  await expect(p.locator('.calc-parada')).toHaveCount(1);
  expect(await p.locator('#modo-calcula').innerText()).not.toContain('EJEMPLO DE UBICACIÓN');
  expect(await p.locator('#modo-calcula').innerText()).not.toContain('UBICACIÓN DE EJEMPLO');
  await conPermiso.close();
  // sin permiso
  const sinPermiso = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
  const q = await sinPermiso.newPage();
  await abrirCalcula(q);
  await q.locator('[data-acc="gps"]').click();
  await expect(q.locator('[data-r="aviso-gps"]')).toContainText(/No diste permiso|No se pudo leer/);
  await expect(q.locator('.calc-salida-texto')).toContainText('Elige de dónde sales');
  await expect(q.locator('#calc-destino')).toBeVisible();
  await sinPermiso.close();
});

// Medidas a 320 × 658 (Galaxy S9+) y otros anchos: nada se sale del ancho y el siguiente camión (el componente «≈ N min», no sus
// enlaces de abajo) queda a la vista sin tocar el scroll (D-78 lo encontró en la maqueta a 320 px: faltaban
// 2 px). Flujo como lo hizo la prueba de usuario de D-78: salir de Pedregoso, «centro», la parada, la R1.
for (const [ancho, alto] of [[390, 844], [360, 780], [320, 658], [320, 640]]) {
  test(`p5-j: a ${ancho} × ${alto} nada se sale del ancho y el siguiente camión queda a la vista sin scroll manual (D-78)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true, serviceWorkers: 'block',
      storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
    const page = await ctx.newPage();
    await abrirCalcula(page, '10:15');
    await salidaOtro(page, 'pedregoso', 'Pedregoso');
    await destino(page, 'centro', 'Centro');
    await page.locator('.calc-parada').click();
    await page.locator('.calc-ruta:not(.no)', { hasText: /(^|\s)R1\s/ }).first().click();
    await expect(page.locator('.calc-ruta-ficha')).toBeVisible();
    await page.waitForTimeout(900); // el desplazamiento suave de la hoja
    const m = await page.evaluate(() => {
      const cu = document.querySelector('#hoja .hoja-cuerpo').getBoundingClientRect();
      const sig = document.querySelector('.calc-sig .proximo').getBoundingClientRect();
      const ruta = document.querySelector('[data-r="ruta-recomendada"]').getBoundingClientRect();
      const hoja = document.querySelector('#hoja').getBoundingClientRect();
      const fuera = [...document.querySelectorAll('#modo-calcula *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > hoja.right + 1; }).map((e) => `${e.className} ${Math.round(e.getBoundingClientRect().right)}`);
      return { bordeSig: Math.round(sig.bottom), bordeHoja: Math.round(Math.min(cu.bottom, innerHeight)), rutaArriba: Math.round(ruta.top), cuerpoArriba: Math.round(cu.top), desborde: document.documentElement.scrollWidth - innerWidth, fuera: fuera.slice(0, 4) };
    });
    expect(m.desborde, JSON.stringify(m)).toBeLessThanOrEqual(0);
    expect(m.fuera, JSON.stringify(m)).toEqual([]);
    expect(m.bordeSig, `el siguiente camión queda bajo el borde: ${JSON.stringify(m)}`).toBeLessThanOrEqual(m.bordeHoja + 1);
    expect(m.rutaArriba, `la ruta recomendada queda fuera por arriba: ${JSON.stringify(m)}`).toBeGreaterThanOrEqual(m.cuerpoArriba - 1);
    await ctx.close();
  });
}

test('p5-k: en computadora (1280 × 800) Calcula tu ruta funciona igual y «Ver en el mapa» deja el menú abierto con la ficha', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
  const page = await ctx.newPage();
  await abrirCalcula(page);
  await ejemplo(page);
  await aRuta(page);
  await expect(page.locator('.calc-sig .proximo')).toContainText('ESTIMADO');
  await page.locator('.calc-enlace-mapa').click();
  await page.locator('.calc-pin84.et-parada .calc-et').click(); // D-84 renglón 4 (maqueta aprobada el 3 dic 2026): «Ver en el mapa» ya no abre la ficha; se abre tocando tu parada en el mapa
  await expect(page.locator('#ficha-est')).toBeVisible();
  await ctx.close();
});

test('p5-l: la lista de lugares enseña 5 y «Ver 5 más · quedan N» hasta mostrarlos todos; al escribir otra cosa vuelve a 5', async ({ page }) => {
  await abrirCalcula(page);
  await page.locator('#calc-destino').fill('a');
  await expect(page.locator('.calc-lugar')).toHaveCount(5);
  const mas = page.locator('[data-acc="vermas"]');
  await expect(mas).toContainText(/^Ver 5 más · quedan \d+$/);
  const quedan = Number((await mas.innerText()).match(/quedan (\d+)/)[1]);
  await mas.click();
  await expect(page.locator('.calc-lugar')).toHaveCount(10);
  expect(Number((await page.locator('[data-acc="vermas"]').innerText()).match(/quedan (\d+)/)[1])).toBe(quedan - 5);
  await page.locator('#calc-destino').fill('ab');
  expect(await page.locator('.calc-lugar').count()).toBeLessThanOrEqual(5);
});

// D-78: a ≤ 340 px (Galaxy S9+) los pasos de las indicaciones van más juntos para que el siguiente camión no quede bajo el borde;
// a más ancho se quedan como la maqueta (5 px).
for (const [ancho, alto, gap] of [[320, 658, '2px'], [340, 700, '2px'], [360, 780, '5px'], [390, 844, '5px']]) {
  test(`p5-m: a ${ancho} px los pasos de las indicaciones llevan ${gap} de separación (D-78)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true, serviceWorkers: 'block',
      storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
    const page = await ctx.newPage();
    await abrirCalcula(page);
    await ejemplo(page);
    expect(await page.locator('.calc-pasos').evaluate((e) => getComputedStyle(e).rowGap)).toBe(gap);
    await ctx.close();
  });
}
