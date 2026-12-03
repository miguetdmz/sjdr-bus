// D-81 · Calcula recupera lo que v0.9 había perdido de D-56 fase 2 (maqueta aprobada: docs/maquetas/d81/) y el aviso «sin ruta
// directa» se pliega (ajuste de Miguel, 28 nov 2026, 9:54 pm). Revisa la regla, no el conteo del día (lección 11); a 390 y 320 px.
import { test, expect } from '@playwright/test';
import { vigilarRed, leerDatos } from './ayuda.mjs';
import { fijarHora } from './v09-ayuda.mjs';

const PLAZA = { latitude: 20.38883, longitude: -99.99639 }; // ubicación de PRUEBA (Plaza Independencia), no es la de nadie
const { lugares } = leerDatos('lugares.json');
const distancia = (a, b) => {
  const g = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * g) / 2) ** 2 + Math.cos(a.lat * g) * Math.cos(b.lat * g) * Math.sin(((b.lon - a.lon) * g) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
};
const texto = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`);
// Lo esperado sale de los datos: los lugares con ese nombre (dos puntos a ≤ 100 m son el mismo), del más cercano al más lejano.
function esperadas(nombre, desde, quien) {
  const unicos = [];
  for (const l of lugares.filter((x) => x.nombre === nombre)) if (!unicos.some((u) => distancia(u, l) <= 100)) unicos.push(l);
  return unicos.map((l) => distancia(desde, l)).sort((a, b) => a - b).map((m) => `· a ${texto(m)} ${quien}`);
}
const { rutas } = leerDatos('rutas.json');
const CENTRO = rutas.flatMap((r) => [r.extremos.origen, r.extremos.destino]).find((z) => z.lugar === 'Centro' && z.lat != null);

async function abrirCalcula(page) {
  await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  await fijarHora(page, '11:55', { corre: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.locator('#boton-menu').click();
  await page.locator('#pestana-calcula').click();
  await expect(page.locator('#calc-destino')).toBeVisible();
}
const deNombre = (page, zona, nombre) => page.locator(`${zona} .calc-lugar`).filter({ has: page.locator(`b:text-is("${nombre}")`) });
async function revisarRepetidos(page, zona, nombre, desde, quien) {
  const filas = deNombre(page, zona, nombre);
  const esp = esperadas(nombre, desde, quien);
  expect(esp.length, `${nombre} ya no se repite en los datos`).toBeGreaterThan(1);
  await expect(filas).toHaveCount(esp.length);
  expect(await filas.locator('.calc-lejos').allInnerTexts()).toEqual(esp);
  const pedazos = await filas.locator('.calc-lejos').evaluateAll((es) => es.map((e) => e.getClientRects().length));
  expect(pedazos, 'la distancia no se parte en dos renglones').toEqual(pedazos.map(() => 1));
}
async function cabe(page) {
  const r = await page.evaluate(() => {
    const c = document.querySelector('#cuerpo');
    const k = c.getBoundingClientRect();
    const ver = [...document.querySelectorAll('#modo-calcula button, #modo-calcula .calc-campo, #modo-calcula .calc-mas > summary')].filter((e) => e.offsetParent);
    return {
      lado: c.scrollWidth > c.clientWidth || document.documentElement.scrollWidth > innerWidth,
      fuera: ver.filter((e) => e.getBoundingClientRect().right > k.right + 1).map((e) => e.className),
      chicos: ver.filter((e) => e.offsetHeight < 44).map((e) => e.className),
    };
  });
  expect(r).toEqual({ lado: false, fuera: [], chicos: [] });
}
async function salida(page, t, nombre) {
  await page.locator('[data-acc="otro"]').click();
  await page.locator('#calc-origen').fill(t);
  await deNombre(page, '[data-r="lista-origen"]', nombre).first().click();
}
async function sinDirecta(page) {
  await abrirCalcula(page);
  await salida(page, 'loma alta', 'Loma Alta');
  await page.locator('#calc-destino').fill('central de autobuses');
  await page.locator('.calc-lugares .calc-lugar').first().click();
  await expect(page.locator('.calc-mas')).toBeVisible();
}
// La ficha de la parada, entera y sin nada encima, y su × funciona.
async function fichaLibre(page) {
  const ficha = page.locator('.leaflet-popup');
  await expect(ficha).toBeVisible();
  const r = await ficha.evaluate((e) => {
    const k = e.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect();
    const tapan = [];
    for (const x of [k.left + 14, k.left + k.width / 2, k.right - 14])
      for (const y of [k.top + 14, k.top + k.height / 2, k.bottom - 14]) {
        const t = document.elementFromPoint(x, y);
        if (!e.contains(t)) tapan.push(String(t?.className || t?.tagName));
      }
    return { tapan, dentro: k.left >= 0 && k.top >= 0 && k.right <= innerWidth && k.bottom <= innerHeight };
  });
  expect(r).toEqual({ tapan: [], dentro: true });
  await page.locator('.leaflet-popup-close-button').click();
  await expect(ficha).toHaveCount(0);
}

for (const tam of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
  test.describe(`${tam.width} px`, () => {
    test.use({ viewport: tam });

    test('d81-a: sin ubicación, los repetidos dicen «del Centro», el más cercano primero; los no repetidos no llevan distancia', async ({ page }) => {
      await abrirCalcula(page);
      await page.locator('#calc-destino').fill('bodega');
      await revisarRepetidos(page, '.calc-lugares', 'Bodega Aurrera', CENTRO, 'del Centro');
      await cabe(page);
      await page.locator('#calc-destino').fill('plaza');
      await expect(page.locator('.calc-lugares .calc-lugar')).not.toHaveCount(0);
      await expect(page.locator('.calc-lejos')).toHaveCount(0);
    });

    test('d81-b: × cancela: regresan la salida y el resultado; sin salida previa, regresa el renglón con sus dos círculos', async ({ page }) => {
      await abrirCalcula(page);
      await page.locator('[data-ej="0"]').click();
      const antes = await page.locator('#calcula-contenedor').innerText();
      await page.locator('[data-acc="otro"]').click();
      await page.locator('#calc-origen').fill('merca');
      await cabe(page);
      await page.getByRole('button', { name: 'Cancelar' }).click();
      expect(await page.locator('#calcula-contenedor').innerText()).toBe(antes);
      // Sin salida previa y con destino.
      await page.reload();
      await abrirCalcula(page);
      await page.locator('#calc-destino').fill('centro');
      await page.locator('.calc-lugar').first().click();
      await page.locator('[data-acc="otro"]').click();
      await page.getByRole('button', { name: 'Cancelar' }).click();
      await expect(page.locator('[data-r="falta-salida"]')).toBeVisible();
      await expect(page.locator('.calc-redondo')).toHaveCount(2);
    });

    test('d81-c: la salida enseña 5 y «Ver 5 más» hasta todos; al escribir otra cosa vuelve a 5; sin resultados lo dice', async ({ page }) => {
      await abrirCalcula(page);
      await page.locator('[data-acc="otro"]').click();
      const campo = page.locator('#calc-origen');
      const filas = page.locator('[data-r="lista-origen"] .calc-lugar');
      const mas = page.locator('[data-vermas-salida]');
      await campo.fill('parque');
      await expect(filas).toHaveCount(5);
      const quedan = Number(/quedan (\d+)/.exec(await mas.innerText())[1]);
      let vistos = 5;
      while (await mas.count()) {
        await expect(mas).toHaveText(`Ver ${Math.min(5, 5 + quedan - vistos)} más · quedan ${5 + quedan - vistos}`);
        await mas.click();
        vistos = Math.min(5 + quedan, vistos + 5);
        await expect(filas).toHaveCount(vistos);
      }
      expect(vistos).toBe(5 + quedan);
      await cabe(page);
      await campo.fill('parqu');
      await expect(filas).toHaveCount(5);
      await campo.fill('zzqqxx');
      await expect(page.locator('[data-r="lista-origen"]')).toContainText('No está entre los lugares guardados');
      await campo.fill('');
      await expect(page.locator('[data-r="lista-origen"]')).toBeEmpty();
    });

    test('d81-d: sin ruta directa, el aviso nace plegado («Ver más»), se despliega y se repliega sin cambiar de alto', async ({ page }) => {
      await sinDirecta(page);
      const aviso = page.locator('.calc-mas');
      const detalle = aviso.locator('p');
      const boton = aviso.locator('summary');
      await expect(boton).toContainText('Sin ruta directa con los datos de hoy');
      await expect(boton.getByText('Ver más')).toBeVisible();
      await expect(boton.getByText('Ver menos')).toBeHidden();
      for (const p of await detalle.all()) await expect(p).toBeHidden();
      const alto = (await aviso.boundingBox()).height;
      expect(alto).toBeLessThanOrEqual(tam.width >= 390 ? 84 : 104); // 2 o 3 renglones, con margen para la letra más ancha de Linux (lección 5)
      await cabe(page);
      // «Ver más» es texto, no un botón con fondo (defecto visto en la maqueta: chocaba con otra clase).
      expect(await boton.getByText('Ver más').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      // La parada del destino queda a la vista sin deslizar (a 320 px, al menos su parte tocable).
      const b = await page.locator('[data-acc="parada-destino"]').boundingBox();
      const c = await page.locator('#cuerpo').boundingBox();
      expect(b.y + (tam.width >= 390 ? b.height : 44)).toBeLessThanOrEqual(c.y + c.height);
      await boton.click();
      for (const p of await detalle.all()) await expect(p).toBeVisible();
      await expect(boton.getByText('Ver menos')).toBeVisible();
      await expect(boton.getByText('Ver más')).toBeHidden();
      await expect(aviso).toContainText('No se inventa un transbordo');
      await expect(aviso).toContainText('Tu parada más cercana');
      await cabe(page);
      await boton.click();
      for (const p of await detalle.all()) await expect(p).toBeHidden();
      expect((await aviso.boundingBox()).height).toBe(alto);
    });

    test('d81-e: sin ruta directa, la parada del destino dice su nombre y distancia; al tocarla se cierra el menú y abre su ficha libre', async ({ page }) => {
      await sinDirecta(page);
      const b = page.locator('[data-acc="parada-destino"]');
      await expect(b).toContainText('Parada más cercana a tu destino');
      await expect(b).toContainText(/a \d+ m de Central de Autobuses, en línea recta · ESTIMADO/i);
      const nombre = await b.locator('b').innerText();
      await b.click();
      await expect(page.locator('#hoja')).toHaveClass(/cerrada/);
      const ficha = page.locator('.leaflet-popup .ficha-parada');
      await expect(ficha.locator('b')).toHaveText(nombre);
      await expect(ficha).toContainText('ESTIMADO');
      await expect(ficha).toContainText(/Pasan?: R\d/);
      await expect(ficha.locator('.marca-verificar')).toContainText('POR VERIFICAR EN CAMPO');
      await expect(page.locator('.calc-punto-destino')).toHaveCount(1);
      await fichaLibre(page);
      // Al volver al menú el resultado sigue ahí.
      await page.locator('#boton-menu').click();
      await expect(b).toBeVisible();
    });
  });
}

test.describe('con tu ubicación (de prueba)', () => {
  test.use({ geolocation: PLAZA, permissions: ['geolocation'] });

  test('d81-f: los repetidos dicen «de ti», también en la salida; con una salida elegida vuelven a «del Centro»; sin red', async ({ page }) => {
    await abrirCalcula(page);
    const red = await vigilarRed(page);
    await page.locator('.calc-redondo[data-acc="gps"]').click();
    await expect(page.locator('.calc-salida-texto')).toContainText('Tu ubicación');
    await page.locator('#calc-destino').fill('bodega');
    const yo = { lat: PLAZA.latitude, lon: PLAZA.longitude };
    await revisarRepetidos(page, '.calc-lugares', 'Bodega Aurrera', yo, 'de ti');
    await page.locator('[data-acc="otro"]').click();
    await page.locator('#calc-origen').fill('banamex');
    await revisarRepetidos(page, '[data-r="lista-origen"]', 'Banamex', yo, 'de ti');
    await page.locator('#calc-origen').fill('loma alta');
    await page.locator('[data-r="lista-origen"] .calc-lugar').first().click();
    await page.locator('#calc-destino').fill('bodeg');
    await revisarRepetidos(page, '.calc-lugares', 'Bodega Aurrera', CENTRO, 'del Centro');
    expect(red).toEqual([]);
  });

  test('d81-g: «Usar mi ubicación» está al elegir la salida', async ({ page }) => {
    await abrirCalcula(page);
    await page.locator('[data-acc="otro"]').click();
    const b = page.getByRole('button', { name: 'Usar mi ubicación' });
    await expect(b).toBeVisible();
    expect(await b.evaluate((e) => getComputedStyle(e).color)).toBe('rgb(255, 255, 255)');
    await b.click();
    await expect(page.locator('.calc-salida-texto')).toContainText('Tu ubicación');
    await expect(page.locator('.calc-redondo')).toHaveCount(2);
  });

  test('d81-h: con el tablero de D-79 en el mapa, la ficha de la parada del destino tampoco queda tapada', async ({ page }) => {
    await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
    await fijarHora(page, '11:55', { corre: false });
    await page.goto('/');
    await page.locator('#ubicame').click();
    await expect(page.locator('#cercana .cn-caja')).toBeVisible();
    await sinDirecta(page);
    await page.locator('[data-acc="parada-destino"]').click();
    await fichaLibre(page);
  });
});

test('d81-i: sin permiso, «Usar mi ubicación» lo dice y se puede seguir', async ({ page }) => {
  await abrirCalcula(page);
  await page.locator('[data-acc="otro"]').click();
  await page.getByRole('button', { name: 'Usar mi ubicación' }).click();
  await expect(page.locator('[data-r="aviso-gps"]')).toContainText('No diste permiso');
  await page.locator('#calc-origen').fill('loma alta');
  await page.locator('[data-r="lista-origen"] .calc-lugar').first().click();
  await expect(page.locator('.calc-salida-texto')).toContainText('Loma Alta');
});

for (const ancho of [1024, 1280]) {
  test.describe(`computadora ${ancho} px`, () => {
    test.use({ viewport: { width: ancho, height: 800 }, isMobile: false, hasTouch: false });
    test('d81-j: el menú se queda y la ficha de la parada del destino se ve entera a su lado', async ({ page }) => {
      await sinDirecta(page);
      await page.locator('[data-acc="parada-destino"]').click();
      await expect(page.locator('#hoja')).not.toHaveClass(/cerrada/);
      await fichaLibre(page);
    });
  });
}

// Carreras (lección 16): lo que mueva el mapa por su cuenta no deja la ficha fuera de la vista.
test.describe('carreras', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, reducedMotion: 'no-preference' });
  for (const espera of [0, 60, 150]) {
    test(`d81-k: tocarla ${espera} ms después de un acercamiento animado la deja a la vista`, async ({ page }) => {
      await sinDirecta(page);
      await page.locator('.leaflet-control-zoom-in').click();
      await page.waitForTimeout(espera);
      await page.locator('[data-acc="parada-destino"]').evaluate((e) => e.click());
      await page.waitForTimeout(1200);
      await fichaLibre(page);
    });
  }
});
test('d81-l: si el mapa se mide mal un instante mientras se cierra el menú (visto 1 vez en WebKit), la ficha termina a la vista', async ({ page }) => {
  await sinDirecta(page);
  await page.locator('[data-acc="parada-destino"]').evaluate((e) => {
    e.click();
    // Entre 200 y 360 ms el mapa mide 0 de alto: cae ahí la re-medición del menú (320 ms).
    const m = document.querySelector('#mapa');
    setTimeout(() => (m.style.maxHeight = '0px'), 200);
    setTimeout(() => (m.style.maxHeight = ''), 360);
  });
  await page.waitForTimeout(1500);
  await fichaLibre(page);
});
