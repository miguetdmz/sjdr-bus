// D-77 v0.9 parte 6 · cabecera de computadora, icono nuevo, «Así funciona» en tres tonos y búsqueda legible en teléfonos angostos
// (maqueta aprobada: docs/maquetas/integral/app.css, ajustes 1.6, 2.4, 3.3 y 4.2). Revisa la regla, no el pixel del día.
import { test, expect } from '@playwright/test';
import { elegirRuta } from './ayuda.mjs';

const MOSTAZA = 'rgb(240, 160, 50)';
const BLANCO = 'rgb(255, 255, 255)';

async function abrir(page, { bienvenida = false } = {}) {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await page.goto('/');
  if (bienvenida) {
    await page.evaluate(() => localStorage.removeItem('sjdrbus.bienvenida'));
    await page.reload();
  }
  await page.waitForLoadState('networkidle');
}
const estilo = (loc, ...props) => loc.evaluate((e, ps) => Object.fromEntries(ps.map((p) => [p, getComputedStyle(e)[p]])), props);
const luz = (rgb) => {
  const [r, g, b] = rgb.match(/\d+/g).slice(0, 3).map((v) => { const c = Number(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test.describe('computadora 1280 × 800', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test('p6-a: sin barra verde de lado a lado: cápsula con icono y «SJDR Bus», búsqueda de 260 px y botón de paradas en mostaza', async ({ page }) => {
    await abrir(page);
    const barra = page.locator('#barra');
    const caja = await barra.boundingBox();
    expect((await estilo(barra, 'backgroundColor')).backgroundColor, 'la barra ya no es verde').toBe('rgba(0, 0, 0, 0)');
    expect(caja.width, 'la barra ya no va de lado a lado').toBeLessThan(700);
    expect((await page.locator('#mapa').boundingBox()).y, 'el mapa llega hasta arriba').toBe(0);
    const marca = page.locator('.marca-barra');
    await expect(marca).toBeVisible();
    await expect(marca).toContainText('SJDR Bus');
    const e = await estilo(marca, 'backgroundColor', 'borderTopLeftRadius', 'height');
    expect(e.backgroundColor).toBe(BLANCO);
    expect(parseFloat(e.borderTopLeftRadius)).toBe(26);
    expect(parseFloat(e.height)).toBe(52);
    const img = marca.locator('img');
    await expect(img).toHaveAttribute('src', /iconos\/icono-sjdr-bus\.svg$/);
    expect(await img.evaluate((i) => i.complete && i.naturalWidth > 0), 'el icono se carga').toBe(true);
    // búsqueda 25 % más larga: 208 → 260 px
    const b = await page.locator('#boton-destino').boundingBox();
    expect(Math.round(b.width)).toBe(260);
    // botón de paradas en mostaza, apagado y encendido
    const par = page.locator('#boton-paradas');
    expect((await estilo(par, 'backgroundColor')).backgroundColor).toBe(MOSTAZA);
    await elegirRuta(page, 'U-001');
    await page.keyboard.press('Escape');
    await expect(par).toHaveAttribute('aria-pressed', 'true');
    expect((await estilo(par, 'backgroundColor')).backgroundColor, 'encendido sigue mostaza').toBe(MOSTAZA);
    // el orden de la cabecera: ☰, cápsula, búsqueda, paradas, en una sola fila a la izquierda
    const xs = await Promise.all(['#boton-menu', '.marca-barra', '#boton-destino', '#boton-paradas'].map(async (s) => (await page.locator(s).boundingBox()).x));
    expect([...xs].sort((m, n) => m - n)).toEqual(xs);
  });

  test('p6-b: el menú es una tarjeta flotante a la izquierda (16 px, 400 de ancho, 22 de esquina) y el mapa ya no se recorre', async ({ page }) => {
    await abrir(page);
    await page.locator('#boton-menu').click();
    await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
    await page.waitForTimeout(500);
    const h = await page.locator('#hoja').boundingBox();
    expect(Math.round(h.x)).toBe(16);
    expect(Math.round(h.width)).toBe(400);
    expect(Math.round(h.y)).toBe(84);
    expect(parseFloat((await estilo(page.locator('#hoja'), 'borderTopLeftRadius')).borderTopLeftRadius)).toBe(22);
    const m = await page.locator('#mapa').boundingBox();
    expect(m.x, 'el mapa no se recorre con el menú abierto').toBe(0);
    expect(m.width).toBe(1280);
  });

  test('p6-c: con una ruta y el menú abierto, la ruta se encuadra fuera de la tarjeta; al cerrarla se vuelve a encuadrar', async ({ page }) => {
    await abrir(page);
    await elegirRuta(page, 'U-001');
    await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
    await page.waitForTimeout(1200); // el encuadre espera 330 ms y anima
    const izquierda = () => page.evaluate(() => Math.min(...[...document.querySelectorAll('.parada-num')].map((e) => e.getBoundingClientRect().left + 22)));
    const hoja = await page.locator('#hoja').boundingBox();
    expect(await izquierda(), 'la ruta no debe quedar bajo el menú').toBeGreaterThanOrEqual(hoja.x + hoja.width);
    await page.keyboard.press('Escape');
    await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
    await page.waitForTimeout(1200);
    expect(await izquierda(), 'con el menú cerrado la ruta puede usar todo el mapa').toBeLessThan(hoja.x + hoja.width);
  });
});

test('p6-d: «Así funciona»: los pasos 1, 2 y 3 llevan tres tonos del verde, de claro a fuerte, con contraste ≥ 4.5:1', async ({ page }) => {
  await abrir(page, { bienvenida: true });
  await expect(page.locator('#bienvenida')).toBeVisible();
  const fondos = [];
  for (const n of [1, 2, 3]) {
    const e = await estilo(page.locator(`.pasos li:nth-child(${n}) .num`), 'backgroundColor', 'color');
    expect(contraste(e.backgroundColor, e.color), `contraste del paso ${n}`).toBeGreaterThanOrEqual(4.5);
    fondos.push(e.backgroundColor);
  }
  expect(new Set(fondos).size, 'tres tonos distintos').toBe(3);
  expect(fondos.map(luz), 'de claro a fuerte').toEqual([...fondos.map(luz)].sort((a, b) => b - a));
});

// Búsqueda legible: a 320 y 360 px la letra baja a 12.5 px y el texto cabe completo; a 390 px es la de v0.8 (16 px, 16 px de relleno).
for (const [ancho, alto, letra, relleno] of [[320, 640, '12.5px', '10px'], [360, 740, '12.5px', '10px'], [374, 800, '12.5px', '10px'], [375, 812, '16px', '16px'], [390, 844, '16px', '16px']]) {
  test(`p6-e: a ${ancho} px la búsqueda «¿A dónde quieres ir?» usa letra de ${letra} y se lee completa`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, hasTouch: true, isMobile: true, serviceWorkers: 'block',
      storageState: { cookies: [], origins: [{ origin: 'http://localhost:4317', localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
    const page = await ctx.newPage();
    await abrir(page);
    const b = page.locator('#boton-destino');
    const e = await estilo(b, 'fontSize', 'paddingLeft');
    expect(e.fontSize).toBe(letra);
    expect(e.paddingLeft).toBe(relleno);
    const cabe = await b.evaluate((x) => { const s = x.querySelector('span'); const r = x.getBoundingClientRect(); const t = s.getBoundingClientRect(); return { scroll: x.scrollWidth <= x.clientWidth, dentro: t.right <= r.right - 1 }; });
    expect(cabe.scroll, 'el texto se corta').toBe(true);
    expect(cabe.dentro, 'el texto se sale de la búsqueda').toBe(true);
    await ctx.close();
  });
}

test('p6-f: el icono nuevo de la app sale en el menú del teléfono (36 px) y los dos archivos se cargan', async ({ page }) => {
  await abrir(page);
  await page.locator('#boton-menu').click();
  const img = page.locator('.hoja-cabeza .logo img');
  await expect(img).toBeVisible();
  const caja = await img.boundingBox();
  expect([Math.round(caja.width), Math.round(caja.height)]).toEqual([36, 36]);
  expect(await img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  await expect(img).toHaveAttribute('src', /iconos\/icono-sjdr-bus\.svg$/);
  // en el teléfono la cápsula de la cabecera no se ve (primera pantalla de D-53)
  await page.keyboard.press('Escape');
  await expect(page.locator('.marca-barra')).toBeHidden();
});
