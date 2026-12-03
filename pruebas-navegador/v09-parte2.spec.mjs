// D-77 v0.9 parte 2: ficha de parada con el «próximo camión» (maqueta aprobada: docs/maquetas/integral/).
// Revisa la regla, no el pixel del día (lección 11). La hora de la app se fija a las 11:55 de México (la de las
// vistas de la maqueta) y los números esperados se calcularon A MANO con la fórmula de HANDOFF §5.2:
//   R1 ida, parada 5 de 29: sale cada 990 min ÷ (5 unidades × 8 vueltas) = 24.75 min; en ruta 4 tramos × (20 min ÷ 28 tramos)
//   = 2.9 min; a las 11:55 van 385 min desde las 05:30 → siguiente salida k = 16 → 16 × 24.75 + 2.9 − 385 = 13.9 → 14 min.
//   R1 vuelta, parada 3 de 21: 2 tramos × (18 min ÷ 20 tramos) = 1.8 min → 16 × 24.75 + 1.8 − 385 = 12.8 → 13 min.
import { test, expect } from '@playwright/test';
import { elegirRuta, leerDatos, sentido, vigilarRed } from './ayuda.mjs';
import { fijarHora, mapaQuieto } from './v09-ayuda.mjs';

const R1 = 'U-001';
const trazos = leerDatos('trazos.json');
const regreso = trazos.rutas.find((r) => r.route_id === R1).sentidos.REGRESO.paradas;
// Fórmula de HANDOFF §5.2 a mano, para la R1 (5 unidades × 8 vueltas, 05:30 a 22:00): el oráculo de la prueba.
function proximoR1(orden, total, duracionMin, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const frecuencia = (22 * 60 - (5 * 60 + 30)) / (5 * 8);
  const enRuta = ((duracionMin * 60) / (total - 1)) * (orden - 1) / 60;
  const desde = h * 60 + m - (5 * 60 + 30);
  const k = Math.max(0, Math.ceil((desde - enRuta) / frecuencia));
  return Math.round(k * frecuencia + enRuta - desde);
}
const choca = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function abrir(page, hhmm = '11:55', { corre = false } = {}) {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, hhmm, { corre });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
}
async function sinUnidades(page) {
  await page.route('**/datos/estimador.json', async (route) => {
    const res = await route.fetch();
    const j = await res.json();
    j.rutas[R1].unidades = { valor: null, tipo: 'POR CAPTURAR' };
    await route.fulfill({ response: res, json: j });
  });
}
// Con el mapa lejos las áreas de toque de 44 px de las paradas se encienman: se despacha el clic en esa parada.
// (El toque con el dedo, por la lista de paradas del menú, lo prueba la parte 4.)
async function tocarParada(page, n) {
  await mapaQuieto(page);
  await page.locator('.leaflet-marker-icon.parada-num', { hasText: new RegExp(`^${n}$`) }).dispatchEvent('click');
  await expect(page.locator('#ficha-est')).toBeVisible();
}
async function rutaYParada(page, n = 5) {
  await elegirRuta(page, R1);
  await page.keyboard.press('Escape');
  await tocarParada(page, n);
}
const ficha = (page) => page.locator('#ficha-est');

test('p2-a: al tocar la parada 5 de la R1 sale «≈ 14 min» ESTIMADO y EJEMPLO, con su nombre, «5/29» y la ruta; sin código de parada', async ({ page }) => {
  await abrir(page);
  await rutaYParada(page, 5);
  const f = ficha(page);
  await expect(f.locator('.proximo-num')).toHaveText(/≈\s*14\s*min/);
  await expect(f.locator('.proximo')).toHaveAttribute('data-proximo', '14');
  await expect(f.locator('.proximo-chips')).toContainText('ESTIMADO');
  await expect(f.locator('.proximo-chips')).toContainText('EJEMPLO');
  await expect(f.locator('.ficha-est-titulo > b')).toHaveText('AV. LOMAS DE SAN JUAN-UNIDAD DE MEDICINA NO. 7');
  await expect(f.locator('.mini-orden')).toHaveAttribute('aria-label', 'Parada 5 de 29');
  await expect(f.locator('.mini-orden')).toContainText('5/29');
  await expect(f.locator('.mini-insignia')).toHaveText('R1');
  // El código de parada no se ve: solo vive en data-codigo.
  await expect(f).toHaveAttribute('data-codigo', /^P-\d+$/);
  expect(await page.locator('body').innerText()).not.toMatch(/P-\d{3,}/);
  // Nunca EN VIVO (regla 2).
  expect(await page.locator('body').innerText()).not.toMatch(/en vivo/i);
});

test('p2-b: cada sentido con su cálculo: la vuelta (21 paradas, 18 min) da su propio número, no el de la ida', async ({ page }) => {
  await abrir(page);
  await elegirRuta(page, R1);
  await sentido(page, 1);
  await page.keyboard.press('Escape');
  // Una parada de la vuelta con punto en el mapa (las SIN PUNTO no tienen marcador) y donde los 18 min de la vuelta
  // se noten contra los 20 de la ida (una parada del final: así un cálculo con los datos del otro sentido falla).
  const candidatas = regreso.filter((p) => p.orden > 1 && p.orden < regreso.length && p.lat != null);
  const orden = candidatas.find((p) => proximoR1(p.orden, regreso.length, 18, '11:55') !== proximoR1(p.orden, regreso.length, 20, '11:55'))?.orden;
  expect(orden, 'hay una parada donde la duración de cada sentido se nota').toBeDefined();
  const esperado = proximoR1(orden, regreso.length, 18, '11:55');
  await tocarParada(page, orden);
  await expect(ficha(page).locator('.proximo')).toHaveAttribute('data-proximo', String(esperado));
  await expect(ficha(page).locator('.mini-orden')).toContainText(`${orden}/${regreso.length}`);
  await expect(ficha(page).locator('.mini-sentido')).toHaveAttribute('data-sentido', 'REGRESO');
});

test('p2-c: el rango solo va dentro de «¿Cómo se calcula?» (enlace); ahí están la frecuencia, la fórmula y cada dato con su tipo', async ({ page }) => {
  await abrir(page);
  await rutaYParada(page, 5);
  const f = ficha(page);
  // Cerrada: ni rango ni explicación a la vista.
  expect(await f.innerText()).not.toMatch(/puede variar|0 a 25/i);
  await expect(page.locator('#formula-texto')).toHaveCount(0);
  const enlace = page.locator('#boton-formula');
  expect(await enlace.evaluate((e) => e.tagName === 'BUTTON' && getComputedStyle(e).textDecorationLine.includes('underline')), 'es texto de enlace').toBe(true);
  await enlace.click();
  const formula = page.locator('#formula-texto');
  await expect(formula).toContainText('Puede variar de 0 a 25 min');
  await expect(formula).toContainText('Sale un camión cada 25 min');
  await expect(formula.locator('ol li')).toHaveCount(5);
  await expect(formula).toContainText('Unidades: 5 DATO');
  await expect(formula).toContainText('hay días con 4');
  for (const campo of ['Vueltas al día: 8', 'Horario: 05:30 a 22:00', 'Duración de ida: 20 min']) {
    await expect(formula.locator('li', { hasText: campo })).toContainText('EJEMPLO');
  }
  // La ficha crece para mostrar la explicación sin salirse de la pantalla.
  const caja = await f.boundingBox();
  const { height } = page.viewportSize();
  expect(caja.y).toBeGreaterThanOrEqual(0);
  expect(caja.y + caja.height).toBeLessThanOrEqual(height);
  await enlace.click();
  await expect(page.locator('#formula-texto')).toHaveCount(0);
});

test('p2-d: sin dato (unidades POR CAPTURAR) no hay número: dice «dato por capturar», nunca «≈ 0 min»', async ({ page }) => {
  await sinUnidades(page);
  await abrir(page);
  await rutaYParada(page, 5);
  const f = ficha(page);
  await expect(f.locator('.proximo')).toHaveAttribute('data-proximo', 'sin-dato');
  await expect(f.locator('.proximo-motivo')).toContainText('Dato por capturar: unidades');
  const texto = await f.innerText();
  expect(texto).not.toMatch(/≈/);
  expect(texto).not.toMatch(/\b0 min\b/);
  await expect(f.locator('.proximo-num')).toHaveCount(0);
  await page.locator('#boton-formula').click();
  await expect(page.locator('#formula-texto')).toContainText('Faltan datos para calcular: unidades');
});

test('p2-e: fuera del horario de servicio (23:30) no hay número y se dice por qué', async ({ page }) => {
  await abrir(page, '23:30');
  await rutaYParada(page, 5);
  await expect(ficha(page).locator('.proximo')).toHaveAttribute('data-proximo', 'sin-dato');
  await expect(ficha(page).locator('.proximo-motivo')).toHaveText('Fuera del horario de servicio (05:30–22:00)');
  expect(await ficha(page).innerText()).not.toMatch(/≈/);
});

test('p2-f: el número cambia con la hora (12:30 → 4 min en la parada 5 de la R1)', async ({ page }) => {
  // 12:30 = 420 min desde las 05:30; k = ceil((420 − 2.9) ÷ 24.75) = 17; 17 × 24.75 + 2.9 − 420 = 3.7 → 4 min
  await abrir(page, '12:30');
  await rutaYParada(page, 5);
  await expect(ficha(page).locator('.proximo')).toHaveAttribute('data-proximo', '4');
});

test('p2-g: tocar la parada no hace ninguna petición de red (regla 7)', async ({ page }) => {
  await abrir(page);
  await elegirRuta(page, R1);
  await page.keyboard.press('Escape');
  const vistas = await vigilarRed(page);
  await tocarParada(page, 5);
  await page.locator('#boton-formula').click();
  expect(vistas, 'peticiones después del toque').toEqual([]);
});

test('p2-h: la X cierra la ficha y vuelve el aviso de la ruta; cambiar de sentido la cierra (sin restos)', async ({ page }) => {
  await abrir(page);
  await rutaYParada(page, 5);
  await expect(page.locator('#chip-ruta')).toBeHidden();
  await page.locator('#cerrar-ficha-est').click();
  await expect(ficha(page)).toBeHidden();
  await expect(page.locator('#chip-ruta')).toBeVisible();
  await expect(page.locator('.parada-num.elegida')).toHaveCount(0);
  await tocarParada(page, 5);
  await expect(page.locator('.parada-num.elegida')).toHaveCount(1);
  await page.locator('#boton-menu').click();
  await sentido(page, 1);
  await expect(ficha(page)).toBeHidden();
});

for (const [nombre, v, movil] of [['390 × 844', { width: 390, height: 844 }, true], ['320 × 658', { width: 320, height: 658 }, true], ['acostado 844 × 280', { width: 844, height: 280 }, true], ['computadora 1280 × 800', { width: 1280, height: 800 }, false]]) {
  test.describe(`p2-i ${nombre}`, () => {
    test.use({ viewport: v, isMobile: movil, hasTouch: movil });
    test('la ficha cabe en la pantalla, no desborda de lado y la parada elegida se ve y no queda bajo la ficha, el zoom ni «mi ubicación»', async ({ page }) => {
      // Reloj corriendo (Miguel, 2 dic 2026, D-83): Leaflet anima el mapa con `new Date()`; con la hora congelada el mapa
      // nunca se recorre y la prueba medía un mapa quieto. Esta prueba mide posiciones, no minutos.
      await abrir(page, '11:55', { corre: true });
      await rutaYParada(page, 5);
      await page.waitForTimeout(900); // el mapa se acomoda para que la parada quede a la vista
      await mapaQuieto(page);
      const f = await ficha(page).boundingBox();
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x + f.width).toBeLessThanOrEqual(v.width);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.y + f.height).toBeLessThanOrEqual(v.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(v.width);
      expect(await ficha(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
      const mapa = await page.locator('#mapa').boundingBox();
      const p = await page.locator('.parada-num.elegida').boundingBox();
      expect(p.x >= mapa.x && p.y >= mapa.y && p.x + p.width <= mapa.x + mapa.width && p.y + p.height <= mapa.y + mapa.height, 'la parada elegida está dentro del mapa').toBe(true);
      for (const s of ['#ficha-est', '#barra', '.leaflet-control-zoom', '#ubicame']) {
        const b = await page.locator(s).boundingBox();
        if (b) expect(choca(p, b), `la parada elegida no queda bajo ${s}`).toBe(false);
      }
      // La ficha no tapa el zoom ni «mi ubicación».
      for (const s of ['.leaflet-control-zoom', '#ubicame']) {
        const b = await page.locator(s).boundingBox();
        if (b) expect(choca(f, b), `la ficha no tapa ${s}`).toBe(false);
      }
    });
  });
}
