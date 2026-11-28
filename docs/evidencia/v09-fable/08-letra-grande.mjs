// D-80 · guion 08: adulto mayor con letra grande.
// EMULACIÓN (límite dicho en el reporte): Playwright no trae el ajuste «tamaño de letra» de Android ni el «aA» de Safari. Aquí se
// multiplica SOLO el tamaño de la letra de todas las reglas de la hoja de estilos (las cajas en px se quedan igual), que es lo
// que hace el ajuste de letra del sistema en Chrome de Android. Además, en computadora, el zoom del navegador a 150 % y 200 %
// equivale a una ventana de 853×533 y 640×400 px (eso sí es exacto).
//   FACTOR=1.5 DISPOSITIVO="Galaxy S24" node docs/evidencia/v09-fable/08-letra-grande.mjs
import { abrir, dedo, espera, visible, texto, revisar, cajas, encimados, cerrar, bitacora, APP, CAP, chromium } from './lib.mjs';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
const DISP = process.env.DISPOSITIVO || 'Galaxy S24';
const FACTOR = +(process.env.FACTOR || 1.5);
const VISTA = process.env.VISTA ? { width: +process.env.VISTA.split('x')[0], height: +process.env.VISTA.split('x')[1] } : null; // zoom de computadora
const slug = VISTA ? `compu${VISTA.width}x${VISTA.height}` : `${DISP.replace(/[^A-Za-z0-9]+/g, '').toLowerCase()}-x${String(FACTOR).replace('.', '')}`;
const dir = join(CAP, 'letra'); mkdirSync(dir, { recursive: true });
const { log } = bitacora(`08 · letra grande · ${VISTA ? `computadora con zoom (ventana ${VISTA.width}×${VISTA.height})` : `${DISP} · letra ×${FACTOR}`}`);
const T = VISTA ? await abrir({ dispositivo: 'Desktop Chrome', vista: VISTA, hora: '11:55', corre: true, motor: chromium }) : await abrir({ dispositivo: DISP, hora: '11:55', corre: true });
const { p } = T;
if (!VISTA) await p.addInitScript((f) => {
  const escalar = () => {
    for (const hoja of document.styleSheets) {
      let reglas; try { reglas = hoja.cssRules; } catch { continue; }
      const andar = (rs) => { for (const r of rs) { if (r.cssRules) andar(r.cssRules); if (r.style && !r.__esc) { r.__esc = 1; const fs = r.style.fontSize; if (/px$/.test(fs)) r.style.fontSize = `${parseFloat(fs) * f}px`; } } };
      andar(reglas);
    }
    document.documentElement.style.fontSize = `${16 * f}px`;
  };
  addEventListener('DOMContentLoaded', escalar); addEventListener('load', escalar);
}, FACTOR);
const FLOT = ['#barra', '#cercana .cn-caja', '#cercana-pill', '.leaflet-control-zoom', '#ubicame', '#chip-ruta', '#ficha-est', '#aviso-ubicacion', '#aviso-paradas'];
let n = 0;
// texto cortado: elementos con texto propio cuyo contenido no cabe (recortado por overflow) — se listan los que NO usan «…» a propósito y los que sí
const cortados = () => p.evaluate(() => {
  const out = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('[hidden], .cerrada, .leaflet-pane') || !e.childNodes.length) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
    const propio = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!propio) continue;
    const recH = e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible';
    const recV = e.scrollHeight > e.clientHeight + 2 && cs.overflowY === 'hidden';
    if (recH || recV) out.push(`${recH ? 'ancho' : 'alto'}${cs.textOverflow === 'ellipsis' ? '(…)' : ''} ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} «${e.innerText.replace(/\s+/g, ' ').slice(0, 40)}» ${e.scrollWidth}/${e.clientWidth}`);
  }
  return [...new Set(out)];
});
async function estado(nombre) {
  n++; const etq = `${String(n).padStart(2, '0')}-${nombre}`;
  await revisar(T, etq, { log, min44: false });
  const menu = await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'));
  if (!menu) { const c = await cajas(p, FLOT); const v = p.viewportSize(); for (const e of encimados(c)) log(`   [${etq}] ENCIMADO ${e}`); for (const [k, b] of Object.entries(c)) if (b.x < -1 || b.y < -1 || b.r > v.width + 1 || b.b > v.height + 1) log(`   [${etq}] FUERA DE PANTALLA ${k}: x ${b.x}..${b.r}, y ${b.y}..${b.b}`); }
  for (const c of await cortados()) log(`   [${etq}] CORTADO ${c}`);
  await p.screenshot({ path: join(dir, `${slug}-${etq}.jpg`), type: 'jpeg', quality: 72, scale: 'css' });
}
const paso = async (titulo, fn) => { try { log(`-- ${titulo}`); await fn(); } catch (e) { log(`   ERROR DEL GUION: ${e.message.split('\n')[0].slice(0, 220)}`); n++; await p.screenshot({ path: join(dir, `${slug}-${String(n).padStart(2, '0')}-error.jpg`), type: 'jpeg', quality: 72, scale: 'css' }).catch(() => {}); } };

await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 600);
log('   letra del título de la bienvenida:', await p.evaluate(() => getComputedStyle(document.querySelector('#bienvenida-titulo')).fontSize));
await paso('bienvenida', async () => {
  await estado('bienvenida');
  const b = await cajas(p, ['#bienvenida', '#bienvenida-rutas', '#bienvenida-destino', '#bienvenida-cerrar']); log('   cajas:', JSON.stringify(b), 'alto de pantalla', p.viewportSize().height);
  await dedo(T, p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(p, 500);
  if (await visible(p.locator('#bienvenida'), 300)) log('   !! la ✕ no cerró la bienvenida (¿fuera de la vista?)');
});
await paso('primera, pastilla, tablero', async () => {
  await estado('primera');
  await T.ctx.grantPermissions(['geolocation']);
  await dedo(T, p.locator('#cercana-pill'), 'pastilla', { desplazar: false }); await espera(p, 1500); await estado('capsula');
  await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1500); await estado('tablero');
  await dedo(T, p.locator('#cercana .cn-fila').first(), 'fila', { desplazar: false }); await espera(p, 1500); await estado('ficha-parada');
  await dedo(T, p.locator('#boton-formula'), '¿Cómo se calcula?'); await espera(p, 500); await estado('ficha-formula');
  await p.locator('#ficha-est').evaluate((e) => { e.scrollTop = 0; }); await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 500);
});
await paso('camión', async () => {
  await estado('ruta');
  if (await visible(p.locator('.bus-mapa'), 1000)) { const g = await dedo(T, p.locator('.bus-mapa'), 'camión', { desplazar: false }); await espera(p, 800); log('   toque al camión:', g.ok ? 'ok' : `cae en ${g.quien}`); await estado('ficha-camion'); if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 400); } }
});
await paso('menú: detalle y tarjetas', async () => {
  await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700); await estado('menu-detalle');
  await p.locator('#cuerpo').evaluate((e) => e.scrollTo(0, 420)); await espera(p, 300); await estado('menu-detalle-lista');
  await dedo(T, p.locator('#cambiar-ruta'), 'Cambiar ruta'); await espera(p, 600); await estado('menu-tarjetas');
  await p.locator('#cuerpo').evaluate((e) => e.scrollTo(0, 99999)); await espera(p, 300); await estado('menu-tarjetas-fondo');
});
await paso('Calcula', async () => {
  await dedo(T, p.locator('#pestana-calcula'), 'Calcula tu ruta', { desplazar: false }); await espera(p, 700); await estado('calcula-inicio');
  await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('hospital', { delay: 20 }); await espera(p, 500); await estado('calcula-lista');
  await dedo(T, p.locator('.calc-lugar').first(), 'lugar'); await espera(p, 900); await estado('calcula-parada');
  if (await visible(p.locator('.calc-parada'), 500)) { await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 600); await estado('calcula-rutas'); const r = p.locator('button.calc-ruta:not(.no)'); if (await r.count()) { await dedo(T, r.first(), 'ruta'); await espera(p, 1100); await estado('calcula-resultado'); await p.locator('#cuerpo').evaluate((e) => e.scrollTo(0, 99999)); await espera(p, 300); await estado('calcula-resultado-fondo'); } }
});
await cerrar(T, log);
