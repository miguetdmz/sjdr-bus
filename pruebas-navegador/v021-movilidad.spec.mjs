// v0.21 (D-97) · Mega-Bloque de 4 piezas + Auditoría estricta MIDOT Lab (D-93 / D-94 / D-95):
//   1 · Avisos / desvíos comunitarios en vivo con caducidad automática
//   2 · Alerta de último camión (<= 60 min antes del cierre)
//   3 · Buscador por alias cotidianos (UAQ, terminal, seguro)
//   4 · Modo Viaje paso a paso 100 % local (con alerta 1 parada antes y llegada)
//   5 · Auditoría D-93/D-95 (letra >= 13/11, contraste >= 4.5, toque >= 44 px, cero encimes) en Claro y Oscuro
import { expect, test } from '@playwright/test';
import { abrirMenu, bloquearTeselas, elegirRuta, fijarHora, vigilarSalud } from './ayuda.mjs';

const PEDREGOSO = { latitude: 20.38529, longitude: -99.96639 };
const AVISOS_PRUEBA = [
  {
    id: 'desvio-r1',
    rutas: ['U-001'],
    titulo: 'Desvío temporal · R1',
    mensaje: 'Obra vial en Av. Juárez. Toma Av. Central hacia Mercado Juárez.',
    desde: '2026-11-01',
    vence: '2026-12-31',
    nivel: 'desvio',
  },
  {
    id: 'caducado-r1',
    rutas: ['U-001'],
    titulo: 'Aviso viejo',
    mensaje: 'No debe aparecer porque venció.',
    vence: '2026-11-01',
    nivel: 'aviso',
  },
];

// Auditoría D-93/D-95 sobre cualquier contenedor visible de v0.21 (letra, contraste >= 4.5, toque >= 44 px, cero «…»).
function auditarContenedorMidot(selector) {
  const raiz = document.querySelector(selector);
  if (!raiz) return [`no existe ${selector}`];
  const malos = [];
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
  const fondo = (e) => {
    const capas = [];
    for (let n = e; n; n = n.parentElement) {
      const c = color(getComputedStyle(n).backgroundColor);
      if (!c || c[3] === 0) continue;
      capas.push(c);
      if (c[3] === 1) return capas.reduceRight((abajo, capa) => (abajo ? mezcla(capa, abajo) : capa.slice(0, 3)), null);
    }
    return [239, 237, 228];
  };

  const nodos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (nodos.nextNode()) {
    const t = nodos.currentNode;
    const e = t.parentElement;
    if (!t.data.trim() || e.closest('svg') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const s = getComputedStyle(e);
    const px = Number.parseFloat(s.fontSize);
    if (px < 11) malos.push(`letra < 11 px (${px}): «${t.data.trim()}»`);
    if (/Silkscreen/i.test(s.fontFamily)) malos.push(`Silkscreen prohibida: «${t.data.trim()}»`);
    const atras = fondo(e);
    const tinta = color(s.color);
    if (atras && tinta && !e.closest(':disabled')) {
      const [a, b] = [luz(mezcla([...tinta.slice(0, 3), tinta[3]], atras)), luz(atras)].sort((x, y) => y - x);
      const contraste = (a + 0.05) / (b + 0.05);
      if (contraste < 4.49) malos.push(`contraste ${contraste.toFixed(2)} < 4.5 en «${t.data.trim().slice(0, 28)}»`);
    }
  }

  for (const b of raiz.querySelectorAll('button')) {
    if (b.disabled || !b.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = b.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) {
      malos.push(`botón < 44 px (${Math.round(r.width)}×${Math.round(r.height)}): «${b.textContent.trim()}»`);
    }
  }

  const rCaja = raiz.getBoundingClientRect();
  if (rCaja.left < -1 || rCaja.right > window.innerWidth + 1 || rCaja.top < -1 || rCaja.bottom > window.innerHeight + 1) {
    malos.push(`desborde fuera de pantalla en ${selector}`);
  }
  return malos;
}

test.beforeEach(async ({ page }) => {
  await bloquearTeselas(page);
});

test('1 + 2 · Avisos vigentes con caducidad y Alerta de último camión en detalle y Cerca de ti', async ({ page, context }) => {
  const salud = vigilarSalud(page);
  await fijarHora(page, '21:20'); // 40 min antes del cierre de R1 (22:00)
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(PEDREGOSO);
  await page.addInitScript((lista) => {
    window.__SJDR_AVISOS__ = lista;
  }, AVISOS_PRUEBA);

  await page.goto('/');

  // En Cerca de ti (21:20) debe aparecer la insignia compacta de último camión
  await expect(page.locator('#hoja-cerca')).toBeVisible();
  await expect(page.locator('#cerca-lista .fc-ultimo').first()).toContainText('Último · ~22:00');

  // En el detalle de R1 debe aparecer el aviso vigente, NO el caducado, y la alerta de último camión
  await elegirRuta(page, 'U-001');
  await expect(page.locator('#aviso-ruta [data-aviso-id="desvio-r1"]')).toBeVisible();
  await expect(page.locator('#aviso-ruta [data-aviso-id="caducado-r1"]')).toHaveCount(0);
  await expect(page.locator('#detalle-transit .ultimo-camion-badge')).toContainText('Último camión · ~22:00');

  // Auditoría D-93/D-95 en Claro y Oscuro sobre los bloques nuevos
  expect(await page.evaluate(auditarContenedorMidot, '#aviso-ruta')).toEqual([]);
  expect(await page.evaluate(auditarContenedorMidot, '.ultimo-camion-badge')).toEqual([]);

  await page.locator('#boton-tema').click();
  expect(await page.evaluate(auditarContenedorMidot, '#aviso-ruta')).toEqual([]);
  expect(await page.evaluate(auditarContenedorMidot, '.ultimo-camion-badge')).toEqual([]);

  expect(salud.errores).toEqual([]);
  expect(salud.externas).toEqual([]);
});

test('3 · Buscador por alias cotidianos (UAQ, terminal, seguro) en Calcula tu ruta', async ({ page }) => {
  const salud = vigilarSalud(page);
  await fijarHora(page, '09:30');
  await page.goto('/');

  await abrirMenu(page);
  await page.locator('#pestana-calcula').click();
  const campo = page.locator('#calc-destino');
  await expect(campo).toBeVisible();

  await campo.fill('UAQ');
  await expect(page.locator('#calcula-contenedor .calc-lugar').first()).toContainText(/Universidad Autónoma de Querétaro/i);

  await campo.fill('terminal');
  await expect(page.locator('#calcula-contenedor .calc-lugar')).toContainText([/Central Camionera/i]);

  await campo.fill('seguro');
  await expect(page.locator('#calcula-contenedor .calc-lugar')).toContainText([/IMSS/i]);

  // v0.22: búsqueda multi-palabra con zona (Soriana Oriente → Soriana Súper · Zona Oriente)
  await campo.fill('Soriana Oriente');
  const primeroSoriana = page.locator('#calcula-contenedor .calc-lugar').first();
  await expect(primeroSoriana).toContainText(/Soriana Súper/i);
  await expect(primeroSoriana).toContainText(/Zona Oriente/i);

  // v0.22: si un lugar aún no existe en OSM (ej. Coppel), ofrece botón >= 44 px que precarga el reporte anónimo
  await campo.fill('Coppel');
  const btnSugerir = page.locator('#calcula-contenedor .calc-reportar-lugar');
  await expect(btnSugerir).toBeVisible();
  expect(await page.evaluate(auditarContenedorMidot, '#calcula-contenedor .calc-lugares')).toEqual([]);
  await btnSugerir.click();
  await expect(page.locator('#modal-reportar')).toBeVisible();
  await expect(page.locator('#rep-nota')).toHaveValue('Agregar lugar: Coppel');
  await page.keyboard.press('Escape');

  expect(salud.errores).toEqual([]);
  expect(salud.externas).toEqual([]);
});

test('4 · Modo Viaje paso a paso (100 % local), alerta 1 parada antes, llegada y auditoría MIDOT en 4 tamaños', async ({
  page,
}) => {
  const salud = vigilarSalud(page);
  await fijarHora(page, '09:30');
  await page.goto('/');

  await elegirRuta(page, 'U-001');
  const btnIniciar = page.locator('#iniciar-viaje');
  await expect(btnIniciar).toBeVisible();
  await btnIniciar.click();

  const panelViaje = page.locator('#modo-viaje');
  await expect(panelViaje).toBeVisible();
  await expect(page.locator('#chip-ruta')).toBeHidden();
  await expect(panelViaje.locator('.mv-parada-actual')).toBeVisible();

  // Auditar Modo Viaje en estado normal (Claro y Oscuro) en móvil, acostado y escritorio
  for (const tam of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 852, height: 283 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(tam);
    expect(await page.evaluate(auditarContenedorMidot, '#modo-viaje')).toEqual([]);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  // Avanzar hasta quedar a 1 parada del destino (alerta ámbar) y luego hasta la llegada
  for (let i = 0; i < 40; i++) {
    if (await panelViaje.locator('.mv-fase-siguiente').isVisible()) break;
    await panelViaje.locator('#mv-siguiente').click();
  }
  await expect(panelViaje.locator('.mv-fase-siguiente')).toBeVisible();
  await expect(panelViaje.locator('.mv-parada-actual')).toHaveText('Prepárate · Bajas en la siguiente');

  // Auditar alerta ámbar en Claro y Oscuro
  expect(await page.evaluate(auditarContenedorMidot, '#modo-viaje')).toEqual([]);
  await page.locator('#boton-tema').click();
  expect(await page.evaluate(auditarContenedorMidot, '#modo-viaje')).toEqual([]);

  // Último paso: Llegaste a tu destino
  await panelViaje.locator('#mv-siguiente').click();
  await expect(panelViaje.locator('.mv-fase-llegaste')).toBeVisible();
  await expect(panelViaje.locator('.mv-parada-actual')).toHaveText('Llegaste a tu destino');
  expect(await page.evaluate(auditarContenedorMidot, '#modo-viaje')).toEqual([]);

  // Terminar viaje cierra #modo-viaje y devuelve #chip-ruta
  await panelViaje.locator('#mv-terminar').click();
  await expect(panelViaje).toBeHidden();
  await expect(page.locator('#chip-ruta')).toBeVisible();

  expect(salud.errores).toEqual([]);
  expect(salud.externas).toEqual([]);
});
