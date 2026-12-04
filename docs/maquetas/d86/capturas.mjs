// D-86 · capturas de la revisión (evidencia para Miguel) y del lienzo de diseño. No mide nada: lo que se mide está en probar.mjs.
// Mismo escenario que probar.mjs: ubicación de PRUEBA de D-79, hora 10:10 del 27 nov 2026 con el reloj andando, teselas de
// OpenStreetMap reales (con su atribución en la pantalla). 390 = WebKit iPhone 13; 320 = WebKit 320 × 658; 1280 = WebKit 1280 × 800;
// lienzo = WebKit iPhone a 375 × 812 (más una a 1280 × 800).
// Uso: node docs/maquetas/d86/capturas.mjs <carpeta v0.10> <carpeta maqueta>
//   Antes de correrlo, las dos compilaciones deben haber salido con código 0 (lección 17).
import { webkit, devices } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fijarHora } from '../../../pruebas-navegador/v09-ayuda.mjs';

const [V010, MAQ] = process.argv.slice(2).map((d) => resolve(d));
for (const d of [V010, MAQ]) if (!d || !existsSync(join(d, 'index.html'))) throw new Error(`No hay app compilada en ${d}`);
const CAP = fileURLToPath(new URL('./capturas/', import.meta.url));
const LIENZO = CAP + 'lienzo/';
mkdirSync(LIENZO, { recursive: true });
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const servir = (dir) => new Promise((ok) => {
  const s = createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const f = join(dir, u === '/' ? 'index.html' : u);
    if (!existsSync(f)) {
      r.statusCode = 404;
      return r.end();
    }
    r.setHeader('Content-Type', TIPO[extname(f)] ?? 'application/octet-stream');
    r.end(readFileSync(f));
  }).listen(0, () => ok(s));
});
const sV = await servir(V010);
const sM = await servir(MAQ);
const BASE = { antes: `http://localhost:${sV.address().port}/`, despues: `http://localhost:${sM.address().port}/` };
const UBIC = { latitude: 20.38529, longitude: -99.96639 };
const EQUIPO = {
  390: { ...devices['iPhone 13'] },
  320: { viewport: { width: 320, height: 658 }, screen: { width: 320, height: 658 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  1280: { viewport: { width: 1280, height: 800 } },
  375: { ...devices['iPhone 13'], viewport: { width: 375, height: 812 }, screen: { width: 375, height: 812 } },
};
const hechas = [];

async function abrir(fase, ancho, q = '?a=1&b=1') {
  const nav = await webkit.launch();
  const url = BASE[fase];
  const ctx = await nav.newContext({
    ...EQUIPO[ancho], locale: 'es-MX', timezoneId: 'America/Mexico_City', serviceWorkers: 'block', geolocation: UBIC, permissions: ['geolocation'],
    storageState: { cookies: [], origins: [{ origin: new URL(url).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(8000);
  await fijarHora(p, '10:10');
  await p.goto(url + (fase === 'despues' ? q : ''));
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(1200);
  return { nav, p, tel: ancho !== 1280 };
}
const toca = async (u, sel) => {
  const l = typeof sel === 'string' ? u.p.locator(sel).first() : sel.first();
  await l.scrollIntoViewIfNeeded();
  if (u.tel) await l.tap();
  else await l.click();
  await u.p.waitForTimeout(700);
};
const reposo = async (u) => {
  await u.p.waitForLoadState('networkidle').catch(() => {});
  await u.p.waitForTimeout(1300);
};
const foto = async (u, nombre, dir = CAP) => {
  await reposo(u);
  await u.p.screenshot({ path: dir + nombre, quality: 80 });
  hechas.push((dir === LIENZO ? 'lienzo/' : '') + nombre);
};
const menuAbierto = async (u) => !(await u.p.locator('#hoja').getAttribute('class')).includes('cerrada');
async function rutaR1(u) {
  if (!(await menuAbierto(u))) await toca(u, '#boton-menu');
  await toca(u, '#pestana-rutas');
  await toca(u, '#tarjetas .tarjeta-ruta[data-ruta="U-001"]');
  await u.p.waitForTimeout(900);
}
async function abrirCerca(u, fase) {
  if (fase === 'antes' || (await u.p.locator('#cercana-cab').isVisible().catch(() => false))) await toca(u, '#cercana-cab');
  else await toca(u, '#cerca-manija');
}
async function verMapa(u) {
  if (u.tel && (await menuAbierto(u))) await toca(u, '#ver-mapa');
  await u.p.waitForTimeout(900);
}
async function abrirParadas(u) {
  const b = u.p.locator('#detalle-datos button[aria-controls="lista-paradas"]');
  if ((await b.getAttribute('aria-expanded')) !== 'true') await toca(u, b);
  const tu = u.p.locator('.linea-paradas li.tu-parada86, .linea-paradas .parada-fila[data-orden="9"]').first();
  await tu.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await u.p.waitForTimeout(500);
}
async function deslizarFila(u, sel, dx) {
  const b = await u.p.locator(sel).first().boundingBox();
  const x = b.x + b.width * 0.55;
  const y = b.y + b.height / 2;
  await u.p.mouse.move(x, y);
  await u.p.mouse.down();
  for (let i = 1; i <= 10; i++) await u.p.mouse.move(x + (dx * i) / 10, y);
  await u.p.mouse.up();
  await u.p.waitForTimeout(900);
}
async function caso(fase, ancho, pasos, q) {
  const u = await abrir(fase, ancho, q);
  try {
    await pasos(u);
  } catch (e) {
    console.log(`  NO SALIÓ ${fase} ${ancho}: ${String(e.message).split('\n')[0]}`);
  } finally {
    await u.nav.close();
  }
}

// ── Renglones: antes (v0.10) y después (maqueta a=1&b=1) ──
for (const fase of ['antes', 'despues']) {
  for (const ancho of [390, 1280, 320]) {
    // R1 «Cerca de ti» (320: cambia tamaño)
    await caso(fase, ancho, async (u) => {
      await abrirCerca(u, fase);
      await foto(u, `R1-${fase}-${ancho}-cerca-de-ti-1010.jpg`);
    });
    // R3 detalle de la R1 (ida) y R2 sentido cambiado; R4 línea de paradas (no a 320)
    await caso(fase, ancho, async (u) => {
      await rutaR1(u);
      await foto(u, `R3-${fase}-${ancho}-detalle-r1-ida-1010.jpg`);
      if (ancho !== 320) {
        await abrirParadas(u);
        await foto(u, `R4-${fase}-${ancho}-paradas-r1-ida-1010.jpg`);
        await u.p.locator('#ruta-elegida').evaluate((e) => e.scrollIntoView({ block: 'start' }));
        if (fase === 'despues') await toca(u, '#det86 .puntos-sentido');
        else await toca(u, u.p.locator('#segmento label').nth(1));
        await u.p.locator('#ruta-elegida').evaluate((e) => e.scrollIntoView({ block: 'start' }));
        await foto(u, `R2-${fase}-${ancho}-r1-vuelta-detalle-1010.jpg`);
        if (u.tel) {
          await verMapa(u);
          await foto(u, `R2-${fase}-${ancho}-r1-vuelta-mapa-1010.jpg`);
        }
      }
    });
    // R5 camión en el mapa y columna de botones (320: cambia posición)
    await caso(fase, ancho, async (u) => {
      await rutaR1(u);
      await verMapa(u);
      await foto(u, `R5-${fase}-${ancho}-mapa-r1-botones-1010.jpg`);
    });
  }
}

// ── Opciones A y B a 390: primera pantalla con ubicación y detalle de la R1 ──
for (const [op, q] of [['A1', '?a=1&b=1'], ['A2', '?a=2&b=1'], ['B1', '?a=1&b=1'], ['B2', '?a=1&b=2']]) {
  await caso('despues', 390, async (u) => {
    await foto(u, `${op}-390-primera-pantalla-1010.jpg`);
    await rutaR1(u);
    await foto(u, `${op}-390-detalle-r1-1010.jpg`);
  }, q);
}

// ── Lienzo de diseño (375 × 812, maqueta) ──
await caso('despues', 375, async (u) => foto(u, '01-primera-pantalla-A1.jpg', LIENZO), '?a=1&b=1');
await caso('despues', 375, async (u) => foto(u, '02-primera-pantalla-A2.jpg', LIENZO), '?a=2&b=1');
await caso('despues', 375, async (u) => {
  await toca(u, '#cerca-manija');
  await foto(u, '03-cerca-de-ti-abierta.jpg', LIENZO);
  await deslizarFila(u, '.fila-cerca[data-ruta="U-001"]', -60);
  await foto(u, '04-fila-r1-deslizada-a-la-vuelta.jpg', LIENZO);
}, '?a=1&b=1');
await caso('despues', 375, async (u) => {
  await toca(u, '#cerca-manija');
  await toca(u, '.fila-cerca[data-ruta="U-001"] .fc-abrir');
  await u.p.waitForTimeout(900);
  await foto(u, '05-detalle-r1-proximos.jpg', LIENZO);
  await abrirParadas(u);
  await foto(u, '06-linea-de-paradas-abierta.jpg', LIENZO);
  await u.p.locator('#ruta-elegida').evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await toca(u, '#det86 .puntos-sentido');
  await verMapa(u);
  await foto(u, '07-r1-vuelta-mapa-acercado.jpg', LIENZO);
}, '?a=1&b=1');
await caso('despues', 375, async (u) => {
  await toca(u, '#cerca-manija');
  await foto(u, '08-B2-cerca-de-ti-color-de-ruta.jpg', LIENZO);
}, '?a=1&b=2');
await caso('despues', 1280, async (u) => {
  await rutaR1(u);
  await foto(u, '09-computadora-1280-detalle-r1.jpg', LIENZO);
}, '?a=1&b=1');

sV.close();
sM.close();
console.log(`${hechas.length} capturas:\n${hechas.map((h) => '  ' + h).join('\n')}`);
