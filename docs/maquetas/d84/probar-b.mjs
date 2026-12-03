// D-84 · parte B (Rutas) · prueba de usuario de la maqueta: renglones 6, 7, 10, 11, 12, 13, 14 y 15 de ESPEC.md.
// Solo toques (dedo en iPhone, clic en computadora) y escribir; lo que se mide, se mide en la pantalla (cajas y lo que hay encima).
// Excepciones declaradas: (1) «bajar el panel hasta el fondo» en teléfono se hace desplazando el panel (Playwright no desliza con el
// dedo); en computadora es la rueda del ratón sobre el panel. (2) «pasar el cursor» sobre ESTIMADO en computadora es mover el ratón.
// (3) «acercar junto a una parada» (R15): doble clic en computadora, doble toque en 320 (Chromium) y rueda en el iPhone (WebKit de
// Playwright entrega el toque como clic de ratón y no hace doble toque).
// Mismo escenario que Miguel y Fable: ubicación de ejemplo (Pedregoso), R24, R1, Pedregoso → Galerías San Juan del Río con la R2.
// Hora de la app: 10:00 am del 27 nov 2026 (México), con el reloj andando (D-83). La R1 tiene servicio de 05:30 a 22:00 (EJEMPLO).
//
// Uso: node docs/maquetas/d84/probar-b.mjs <carpeta compilada> [capturas antes|despues] [solo=R6,R13] [equipos=iphone,pc,320]
//   Contra v0.9 (npm run build → web/dist) los pasos deben FALLAR (lección 15); contra la maqueta, pasar.
//   Antes de cada corrida, la compilación debe haber salido con código 0 (lección 17): el guion dice la huella de index.html.
//   Los pasos marcados «solo teléfono» (R7b, R12) no aplican en computadora: ahí se reportan como NO APLICA y no cuentan.
import { webkit, chromium, devices } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fijarHora } from '../../../pruebas-navegador/v09-ayuda.mjs';

const args = process.argv.slice(2);
const DIR = resolve(args[0] || 'web/dist');
const iCap = args.indexOf('capturas');
const FASE = iCap >= 0 ? args[iCap + 1] : null; // antes | despues
const SOLO = (args.find((a) => a.startsWith('solo=')) || '').slice(5).split(',').filter(Boolean);
const EQUIPOS = ((args.find((a) => a.startsWith('equipos=')) || '').slice(8) || 'iphone,pc,320').split(',');
const CAP = fileURLToPath(new URL('./capturas/', import.meta.url));
if (FASE) mkdirSync(CAP, { recursive: true });
if (!existsSync(join(DIR, 'index.html'))) {
  console.error(`No hay app compilada en ${DIR}`);
  process.exit(2);
}

const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const servidor = await new Promise((ok) => {
  const s = createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const f = join(DIR, u === '/' ? 'index.html' : u);
    if (!existsSync(f)) {
      r.statusCode = 404;
      return r.end();
    }
    r.setHeader('Content-Type', TIPO[extname(f)] ?? 'application/octet-stream');
    r.end(readFileSync(f));
  }).listen(0, () => ok(s));
});
const URL_APP = `http://localhost:${servidor.address().port}/`;
const TRAZOS = JSON.parse(readFileSync(join(DIR, 'datos/trazos.json'), 'utf8'));
const rutaDe = (ins) => TRAZOS.rutas.find((r) => r.insignia === ins);
const R24 = rutaDe('R24');
const conPunto = (s) => s.paradas.filter((p) => p.lat != null);

const PERFIL = {
  iphone: { motor: webkit, ancho: '390', ctx: { ...devices['iPhone 13'] }, tel: true },
  pc: { motor: chromium, ancho: '1280', ctx: { viewport: { width: 1280, height: 800 } }, tel: false },
  320: { motor: chromium, ancho: '320', ctx: { viewport: { width: 320, height: 658 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, tel: true },
};

// ───────────── ayudas de usuario (las mismas de probar-a.mjs) ─────────────
const exige = (c, m) => {
  if (!c) throw new Error(m);
};
class NoAplica extends Error {}
// Para que las capturas «antes» (v0.9) salgan completas, algunos pasos anotan cada criterio y fallan al final con el primero que no
// se cumplió (y cuántos más), en vez de detenerse en el primero.
const junta = () => {
  const f = [];
  return { nota: (c, m) => (c ? undefined : f.push(m)), fin: () => exige(!f.length, `${f[0]}${f.length > 1 ? ` (y ${f.length - 1} criterio(s) más)` : ''}`) };
};
async function abrir(perfil) {
  const nav = await perfil.motor.launch();
  const ctx = await nav.newContext({
    ...perfil.ctx, locale: 'es-MX', timezoneId: 'America/Mexico_City', serviceWorkers: 'block',
    storageState: { cookies: [], origins: [{ origin: new URL(URL_APP).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  if (!FASE) await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  const errores = [];
  p.on('pageerror', (e) => {
    if (!/ResizeObserver loop/.test(e.message)) errores.push(e.message);
  });
  await fijarHora(p, '10:00');
  await p.goto(URL_APP);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(400);
  return { nav, p, errores, tel: perfil.tel, ancho: perfil.ancho, webkit: perfil.motor === webkit };
}
// El dedo: toca el centro de lo que se ve; si en el centro hay otra cosa encima, es falla (como D-81).
async function dedo(u, sel) {
  const el = typeof sel === 'string' ? u.p.locator(sel).first() : sel.first();
  await el.waitFor({ state: 'visible' });
  await el.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
  await u.p.waitForTimeout(150);
  const b = await el.boundingBox();
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  const libre = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    return !!t && (e === t || e.contains(t));
  }, [x, y]);
  exige(libre, `tapado: ${sel}`);
  if (u.tel) await u.p.touchscreen.tap(x, y);
  else await u.p.mouse.click(x, y);
  await u.p.waitForTimeout(350);
}
async function tocarXY(u, x, y) {
  if (u.tel) await u.p.touchscreen.tap(x, y);
  else await u.p.mouse.click(x, y);
  await u.p.waitForTimeout(350);
}
const quieto = async (u) => {
  await u.p.waitForTimeout(500);
  await u.p.waitForFunction(() => new Promise((ok) => {
    let ultimo = '';
    let desde = performance.now();
    const paso = () => {
      const e = document.querySelector('.leaflet-map-pane');
      const t = e ? getComputedStyle(e).transform + document.querySelectorAll('.leaflet-zoom-anim').length : '';
      if (t !== ultimo) {
        ultimo = t;
        desde = performance.now();
      }
      if (performance.now() - desde > 500) ok(true);
      else requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }), null, { timeout: 8000 });
  await u.p.waitForTimeout(250);
};
const menuAbierto = async (u) => !(await u.p.locator('#hoja').getAttribute('class')).includes('cerrada');
async function abrirMenu(u) {
  if (!(await menuAbierto(u))) await dedo(u, '#boton-menu');
  await u.p.waitForTimeout(300);
}
async function cerrarMenuTel(u) {
  if (u.tel && (await menuAbierto(u))) await dedo(u, '#cerrar-menu');
  await quieto(u);
}
async function foto(u, renglon, que) {
  if (!FASE || u.ancho === '320') return;
  await u.p.screenshot({ path: `${CAP}B${renglon}-${FASE}-${u.ancho}-${que}.jpg`, quality: u.tel ? 55 : 70 });
}

// ───────────── el escenario ─────────────
async function rutaEnRutas(u, ins) {
  await abrirMenu(u);
  await dedo(u, '#pestana-rutas');
  if (await u.p.locator('#ruta-elegida').isVisible()) await dedo(u, '#cambiar-ruta');
  await dedo(u, `#tarjetas .tarjeta-ruta[data-ruta="${rutaDe(ins).route_id}"]`);
  await quieto(u);
}
async function vuelta(u) {
  await dedo(u, u.p.locator('#segmento label').nth(1));
  await quieto(u);
}
// La lista de paradas: en la maqueta nace plegada (renglón 13) y se abre con su botón; en v0.9 ya está abierta.
const botonLista = (u) => u.p.locator('#detalle-datos button[aria-controls="lista-paradas"]');
async function abrirLista(u) {
  if (await u.p.locator('.linea-paradas').isVisible()) return;
  await dedo(u, botonLista(u));
}
const tarjetaDe = (u, ins) => u.p.locator('.calc-ruta', { has: u.p.locator('strong', { hasText: new RegExp(`^${ins}$`) }) }).first();
async function galeriasR2(u) {
  await abrirMenu(u);
  await dedo(u, '#pestana-calcula');
  await u.p.waitForSelector('#calc-destino');
  await dedo(u, u.p.locator('[data-ej]', { hasText: 'Pedregoso → Centro' }));
  await quieto(u);
  await dedo(u, '[data-acc="quitar"]');
  await dedo(u, '#calc-destino');
  await u.p.keyboard.type('Galerías', { delay: 30 });
  await u.p.waitForTimeout(300);
  await dedo(u, u.p.locator('.calc-lugar', { hasText: 'Plaza comercial' }).filter({ hasText: /Galerías San Juan del Río/ }));
  await quieto(u);
  if (!(await tarjetaDe(u, 'R2').isVisible().catch(() => false))) await dedo(u, '.calc-parada');
  await dedo(u, tarjetaDe(u, 'R2'));
  await quieto(u);
}

// ───────────── medidas en la pantalla ─────────────
// Cada marcador de parada de la ruta: su título, su caja de toque (44 px, centrada en el punto), la caja del dibujo (primer hijo),
// si lleva un dibujo de camión (svg con carrocería: un rect) a la vista, su número (texto) y si ese número se ve (nada encima).
const marcadores = (u) =>
  u.p.evaluate(() => {
    const vis = (e) => {
      if (!e) return false;
      const k = e.getBoundingClientRect();
      if (k.width < 1 || k.height < 1) return false;
      for (let x = e; x && x !== document.body; x = x.parentElement) {
        const cs = getComputedStyle(x);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      }
      return true;
    };
    const mapa = document.querySelector('#mapa').getBoundingClientRect();
    return [...document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon.parada-num')].map((m) => {
      const caja = m.getBoundingClientRect();
      const dib = (m.firstElementChild || m).getBoundingClientRect();
      const camion = [...m.querySelectorAll('svg')].find((s) => s.querySelector('rect') && vis(s) && s.getBoundingClientRect().width >= 5);
      const textos = [...m.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
      const num = textos.find((e) => /^\d+$/.test(e.textContent.trim()));
      let numVe = false;
      let numPx = 0;
      if (num && vis(num)) {
        const k = num.getBoundingClientRect();
        numPx = parseFloat(getComputedStyle(num).fontSize);
        const t = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2);
        numVe = !!t && m.contains(t) && numPx >= 6;
      }
      const cx = dib.left + dib.width / 2;
      const cy = dib.top + dib.height / 2;
      const enVista = cx > mapa.left && cx < mapa.right && cy > mapa.top && cy < mapa.bottom && cx > 0 && cy > 0 && cx < innerWidth && cy < innerHeight;
      // ¿Qué hay encima del centro del dibujo? (un marcador tapado por otro no se ve)
      const t = enVista ? document.elementFromPoint(cx, cy) : null;
      const libreDeMenu = !!t && !!t.closest('#mapa');
      return {
        titulo: m.getAttribute('title') || '', orden: Number((/^Parada (\d+):/.exec(m.getAttribute('title') || '') || [])[1]),
        enVista: enVista && libreDeMenu, seVe: !!t && m.contains(t), camion: !!camion, numero: num ? num.textContent.trim() : null, numVe, numPx,
        dib: { l: dib.left, t: dib.top, r: dib.right, b: dib.bottom }, caja: { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 },
      };
    });
  });
const lejos = (u) => u.p.locator('#mapa').evaluate((e) => e.classList.contains('zoom-lejos'));
async function zoomTocando(u, cual, veces) {
  for (let i = 0; i < veces; i++) {
    await dedo(u, cual === '+' ? '.leaflet-control-zoom-in' : '.leaflet-control-zoom-out');
    await quieto(u);
  }
}
// Botones a la vista (no tapados) con su nombre: texto o aria-label.
const botonesVisibles = (u, dentro = 'body') =>
  u.p.evaluate((sel) => {
    const raiz = document.querySelector(sel);
    return [...raiz.querySelectorAll('button, a[href]')].flatMap((b, i) => {
      const k = b.getBoundingClientRect();
      if (k.width < 8 || k.height < 8) return [];
      const x = k.left + k.width / 2;
      const y = k.top + k.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return [];
      const t = document.elementFromPoint(x, y);
      if (!t || !(t === b || b.contains(t))) return [];
      b.dataset.pb = String(i);
      return [{ i, nombre: `${b.innerText || ''} ${b.getAttribute('aria-label') || ''} ${b.title || ''}`.replace(/\s+/g, ' ').trim() }];
    });
  }, dentro);
// Textos que dicen «Dato por capturar…» o «dato por capturar» con su tamaño de letra (el del elemento que tiene el texto).
const textosDato = (u, sel) =>
  u.p.evaluate((sel) => {
    const out = [];
    for (const raiz of document.querySelectorAll(sel)) {
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!/dato por capturar/i.test(n.textContent)) continue;
        const e = n.parentElement;
        const k = e.getBoundingClientRect();
        if (!k.width || getComputedStyle(e).visibility === 'hidden') continue;
        out.push({ texto: n.textContent.trim().slice(0, 60), px: parseFloat(getComputedStyle(e).fontSize) });
      }
    }
    return out;
  }, sel);
// Acercar el mapa sobre un punto, como una persona: doble toque (teléfono) o doble clic (computadora) junto a la parada, en un lugar
// del mapa sin marcador (el doble toque sobre la parada abriría su ficha). Leaflet acerca alrededor del punto tocado.
async function acercarJunto(u, orden, hasta = 2) {
  for (let i = 0; i < 5 && hasta > 0; i++) {
    const m = (await marcadores(u)).find((x) => x.orden === orden);
    exige(m && m.enVista, `la parada ${orden} no está a la vista para acercar junto a ella`);
    const libre = await u.p.evaluate(([x, y]) => {
      for (const [dx, dy] of [[0, 34], [0, 48], [34, 10], [-34, 10], [0, 64]]) {
        const t = document.elementFromPoint(x + dx, y + dy);
        if (t && t.closest('#mapa') && !t.closest('.leaflet-marker-icon, .leaflet-control, path')) return [x + dx, y + dy];
      }
      return null;
    }, [m.caja.x, m.caja.y]);
    exige(libre, `no hay mapa libre junto a la parada ${orden} para el doble toque`);
    if (u.webkit) {
      // Excepción declarada: en WebKit de Playwright el toque llega como clic de ratón y no hay doble toque (ni rueda en móvil); se
      // envía al mapa, en ese mismo punto, el «dblclick» que daría el doble toque. En el iPhone real se acerca con dos dedos.
      await u.p.evaluate(([x, y]) => {
        const t = document.elementFromPoint(x, y);
        t.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window }));
      }, libre);
    } else if (u.tel) {
      await u.p.touchscreen.tap(libre[0], libre[1]);
      await u.p.waitForTimeout(70);
      await u.p.touchscreen.tap(libre[0], libre[1]);
    } else await u.p.mouse.dblclick(libre[0], libre[1]);
    await quieto(u);
    if (!(await lejos(u))) hasta--;
  }
  exige(!(await lejos(u)), `no se pudo acercar el mapa junto a la parada ${orden}`);
}
// Toca, en el mapa, una parada de la ruta que se vea (su dibujo, libre), como una persona.
async function tocarParadaEnMapa(u) {
  const ms = (await marcadores(u)).filter((m) => m.enVista && m.seVe);
  exige(ms.length, 'no hay ninguna parada a la vista en el mapa para tocar');
  const m = ms[Math.floor(ms.length / 2)];
  await tocarXY(u, (m.dib.l + m.dib.r) / 2, (m.dib.t + m.dib.b) / 2);
  await u.p.waitForTimeout(400);
  exige(await u.p.locator('#ficha-est').isVisible(), `tocar la parada «${m.titulo}» no abre su ficha`);
  return m;
}

// ───────────── los pasos (cada uno, un criterio de ESPEC.md) ─────────────
const PASOS = {
  // Renglón 6: icono de camión en cada parada; acercado, todas con número.
  'R6a R24 ida en Rutas, alejado y acercado: cada parada dibujada es un icono de camión; acercado, todas llevan número (se ve)': async (u) => {
    await rutaEnRutas(u, 'R24');
    await cerrarMenuTel(u);
    for (let i = 0; i < 3 && !(await lejos(u)); i++) await zoomTocando(u, '-', 1);
    exige(await lejos(u), 'no se pudo alejar el mapa');
    await foto(u, 6, 'R24-ida-alejado');
    const j = junta();
    const al = await marcadores(u);
    j.nota(al.length === conPunto(R24.sentidos.IDA).length, `alejado: ${al.length} paradas dibujadas, la ida tiene ${conPunto(R24.sentidos.IDA).length} con punto`);
    const sin = al.filter((m) => !m.camion);
    j.nota(!sin.length, `alejado: ${sin.length} de ${al.length} paradas sin icono de camión (p. ej. ${sin[0]?.titulo})`);
    // Acercado: toques al «+» hasta que el mapa deja de estar alejado (zoom 15, donde salen los números) y uno más (zoom 16: en la
    // R24 no hay dos paradas distintas a menos de 81 m; a zoom 15 las cabezas de 30 px de las que están a ~100 m se tocan).
    for (let i = 0; i < 6 && (await lejos(u)); i++) await zoomTocando(u, '+', 1);
    exige(!(await lejos(u)), 'después de 6 toques al «+» el mapa sigue alejado');
    await zoomTocando(u, '+', 1);
    await foto(u, 6, 'R24-ida-acercado');
    const ac = (await marcadores(u)).filter((m) => m.enVista);
    j.nota(ac.length >= 1, 'acercado: ninguna parada a la vista');
    const sinCamion = ac.filter((m) => !m.camion);
    j.nota(!sinCamion.length, `acercado: ${sinCamion.length} de ${ac.length} paradas sin icono de camión (p. ej. ${sinCamion[0]?.titulo})`);
    const sinNum = ac.filter((m) => !m.numVe || m.numero !== String(m.orden));
    j.nota(!sinNum.length, `acercado: ${sinNum.length} de ${ac.length} paradas sin su número a la vista: ${sinNum.slice(0, 3).map((m) => `${m.titulo} (número ${m.numero}, ${m.numPx}px)`).join('; ')}`);
    j.fin();
  },
  'R6b Calcula, Galerías + R2: cada parada del viaje es el mismo icono de camión': async (u) => {
    await galeriasR2(u);
    await cerrarMenuTel(u);
    await foto(u, 6, 'calcula-galerias-r2');
    const ms = await marcadores(u);
    exige(ms.length === conPunto(rutaDe('R2').sentidos.IDA).length, `${ms.length} paradas de la R2 dibujadas`);
    const sin = ms.filter((m) => !m.camion);
    exige(!sin.length, `${sin.length} de ${ms.length} paradas del viaje sin icono de camión (p. ej. ${sin[0]?.titulo})`);
  },
  // Renglón 7: «Cambiar ruta» siempre a la vista; en teléfono, con la ficha abierta, hay cómo volver al detalle.
  'R7a R24 vuelta con la lista abierta y el panel bajado hasta el fondo: «Cambiar ruta» está a la vista y se puede tocar': async (u) => {
    await rutaEnRutas(u, 'R24');
    await vuelta(u);
    await abrirLista(u);
    const cuerpo = u.p.locator('#hoja .hoja-cuerpo');
    const [sh, ch] = await cuerpo.evaluate((c) => [c.scrollHeight, c.clientHeight]);
    exige(sh > ch + 100, `no hay nada que bajar (alto ${sh}, visible ${ch})`);
    if (u.tel) await cuerpo.evaluate((c) => c.scrollTo(0, c.scrollHeight));
    else {
      const k = await cuerpo.boundingBox();
      await u.p.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
      for (let i = 0; i < 12; i++) await u.p.mouse.wheel(0, 600);
    }
    await u.p.waitForTimeout(500);
    const fondo = await cuerpo.evaluate((c) => c.scrollTop + c.clientHeight >= c.scrollHeight - 2);
    exige(fondo, 'el panel no llegó al fondo');
    await foto(u, 7, 'panel-al-fondo');
    const cr = u.p.locator('#cambiar-ruta');
    const ve = await cr.evaluate((b) => {
      const k = b.getBoundingClientRect();
      const c = b.closest('.hoja-cuerpo').getBoundingClientRect();
      const x = k.left + k.width / 2;
      const y = k.top + k.height / 2;
      const t = document.elementFromPoint(x, y);
      return k.width > 0 && k.top >= c.top - 1 && k.bottom <= c.bottom + 1 && k.top >= 0 && k.bottom <= innerHeight && !!t && (t === b || b.contains(t));
    });
    exige(ve, '«Cambiar ruta» no está a la vista con el panel al fondo');
    const k = await cr.boundingBox();
    await tocarXY(u, k.x + k.width / 2, k.y + k.height / 2);
    exige(await u.p.locator('#tarjetas').isVisible(), '«Cambiar ruta» no regresó a las tarjetas');
  },
  'R7b (solo teléfono) con la ficha de una parada abierta hay cómo volver al detalle de la ruta, en un toque': async (u) => {
    if (!u.tel) throw new NoAplica('en computadora el detalle sigue abierto junto a la ficha');
    await rutaEnRutas(u, 'R24');
    await cerrarMenuTel(u);
    await tocarParadaEnMapa(u);
    await foto(u, 7, 'ficha-abierta');
    const bs = (await botonesVisibles(u)).filter((b) => /detalle|ver la ruta/i.test(b.nombre));
    exige(bs.length, 'con la ficha abierta no hay ningún control a la vista para volver al detalle de la ruta');
    await dedo(u, u.p.locator(`[data-pb="${bs[0].i}"]`));
    await u.p.waitForTimeout(400);
    exige(await menuAbierto(u), 'el control no abre el menú');
    exige(await u.p.locator('#ruta-elegida').isVisible(), 'el control no lleva al detalle de la ruta');
    exige(/R24/.test(await u.p.locator('#encabezado-ruta').innerText()), 'el detalle no es el de la R24');
  },
  // Renglón 10: sin «Dato por capturar» de titular.
  'R10a ficha de una parada de la R24: ningún «Dato por capturar…» con letra de más de 14 px, y el detalle de lo que falta sigue': async (u) => {
    await rutaEnRutas(u, 'R24');
    await cerrarMenuTel(u);
    await tocarParadaEnMapa(u);
    await foto(u, 10, 'ficha-parada-r24');
    const t = await textosDato(u, '#ficha-est');
    exige(t.length, 'la ficha ya no dice qué dato falta («Dato por capturar…»)');
    const grandes = t.filter((x) => x.px > 14);
    exige(!grandes.length, `«${grandes[0]?.texto}» con letra de ${grandes[0]?.px} px`);
  },
  'R10b Calcula, Galerías + R2: la tarjeta de la ruta no tiene «Dato por capturar…» con letra de más de 14 px': async (u) => {
    await galeriasR2(u);
    const sig = u.p.locator('.calc-sig').first();
    await sig.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 10, 'calcula-tarjeta-r2');
    const t = await textosDato(u, '#modo-calcula');
    exige(t.length, 'Calcula ya no dice qué dato falta («Dato por capturar…»)');
    const grandes = t.filter((x) => x.px > 14);
    exige(!grandes.length, `«${grandes[0]?.texto}» con letra de ${grandes[0]?.px} px`);
  },
  // Renglón 11: «¿Qué lo mueve?» dice la verdad de cada ruta.
  'R11 R24: «¿Qué lo mueve?» no dice «El camión del mapa se mueve» y dice que falta el dato; la R11 (con camión) sigue igual y la R1 (sin camión a esa hora) lo dice': async (u) => {
    await rutaEnRutas(u, 'R24');
    await dedo(u, u.p.locator('#detalle-datos button', { hasText: '¿Qué lo mueve?' }));
    await quieto(u);
    await foto(u, 11, 'que-lo-mueve-r24');
    const t24 = await u.p.locator('#mueve-texto').innerText();
    exige(!(await u.p.locator('.bus-mapa').count()), 'la R24 tiene camión en el mapa: el escenario cambió');
    exige(!/El camión del mapa se mueve/i.test(t24), `la R24 dice «El camión del mapa se mueve»: ${t24.replace(/\s+/g, ' ').slice(0, 120)}`);
    exige(/falta|por capturar/i.test(t24), `la R24 no dice por qué no hay camión: ${t24.replace(/\s+/g, ' ').slice(0, 120)}`);
    // Las rutas con sus datos (EJEMPLO): la explicación cuadra con lo que hay en el mapa en ese momento. A las 10:00 la R11 tiene camión
    // (sigue el texto de v0.9) y la R1 no (su camión de las 9:37 llegó a las 9:57 y el siguiente sale a las 10:02).
    for (const ins of ['R11', 'R1']) {
      await rutaEnRutas(u, ins);
      const buses = await u.p.locator('.bus-mapa').count();
      await dedo(u, u.p.locator('#detalle-datos button', { hasText: '¿Qué lo mueve?' }));
      await quieto(u);
      const t1 = await u.p.locator('#mueve-texto').innerText();
      if (ins === 'R11') exige(buses > 0, 'la R11 no tiene camión en el mapa a las 10:00: el escenario cambió');
      if (buses) exige(/El camión del mapa se mueve/i.test(t1), `la ${ins} tiene camión en el mapa y perdió su explicación: ${t1.replace(/\s+/g, ' ').slice(0, 120)}`);
      else exige(!/El camión del mapa se mueve/i.test(t1) && /no hay camión/i.test(t1), `la ${ins} no tiene camión a esta hora y el texto no lo dice: ${t1.replace(/\s+/g, ' ').slice(0, 160)}`);
      exige(/no hay GPS/i.test(t1), `la ${ins} perdió «no hay GPS en el camión»`);
    }
  },
  // Renglón 12: en teléfono se sabe que la ruta ya está en el mapa.
  'R12 (solo teléfono) recién elegida la R24 hay un control a la vista que lleva al mapa en un toque y deja «R24 · Ver detalle»': async (u) => {
    if (!u.tel) throw new NoAplica('en computadora el mapa se ve junto al menú');
    await rutaEnRutas(u, 'R24');
    await foto(u, 12, 'r24-recien-elegida');
    const bs = (await botonesVisibles(u, '#hoja')).filter((b) => /\bver (el )?mapa\b/i.test(b.nombre));
    exige(bs.length, 'recién elegida la R24 no hay ningún control a la vista que lleve al mapa');
    // Cabe en la cabecera junto a «Tu ruta» y «Cambiar ruta», sin desbordar ni partirse (también a 320 px y con la letra de Linux).
    const cabe = await u.p.locator(`[data-pb="${bs[0].i}"]`).evaluate((b) => {
      const fila = b.parentElement;
      const k = b.getBoundingClientRect();
      const cr = document.querySelector('#cambiar-ruta').getBoundingClientRect();
      const f = fila.getBoundingClientRect();
      const renglones = [...fila.children].every((h) => Math.abs(h.getBoundingClientRect().top + h.getBoundingClientRect().height / 2 - (f.top + f.height / 2)) < 4);
      return { ok: fila.scrollWidth <= fila.clientWidth + 1 && k.right <= cr.left + 1 && cr.right <= f.right + 1 && renglones && b.scrollWidth <= b.clientWidth + 1, det: `${Math.round(fila.scrollWidth)}/${Math.round(fila.clientWidth)}` };
    });
    exige(cabe.ok, `«Ver mapa» no cabe en la cabecera junto a «Cambiar ruta» (${cabe.det})`);
    await dedo(u, u.p.locator(`[data-pb="${bs[0].i}"]`));
    await quieto(u);
    await foto(u, 12, 'despues-de-ver-mapa');
    exige(!(await menuAbierto(u)), 'el control no cerró el panel');
    const chip = u.p.locator('#chip-ruta');
    exige(await chip.isVisible(), 'no quedó la barra de abajo');
    const tc = await chip.innerText();
    exige(/R24/.test(tc) && /Ver detalle/.test(tc), `la barra de abajo no dice «R24 · Ver detalle»: ${tc.replace(/\s+/g, ' ')}`);
    exige((await marcadores(u)).some((m) => m.enVista && m.seVe), 'no se ve ninguna parada de la R24 en el mapa');
  },
  // Renglón 13: lista desplegable.
  'R13 recién elegida la R24, la lista de paradas está plegada y dice «Paradas (34)»; un toque la abre y otro la cierra': async (u) => {
    await rutaEnRutas(u, 'R24');
    const n = R24.sentidos.IDA.paradas.length;
    await foto(u, 13, 'lista-plegada');
    exige(!(await u.p.locator('.linea-paradas').isVisible()), 'la lista de paradas nace abierta');
    const b = botonLista(u);
    exige(await b.isVisible().catch(() => false), 'no hay botón para desplegar la lista');
    const txt = (await b.innerText()).replace(/\s+/g, ' ').trim();
    exige(new RegExp(`Paradas \\(${n}\\)`).test(txt), `el botón no dice «Paradas (${n})»: «${txt}»`);
    exige((await b.getAttribute('aria-expanded')) === 'false', 'el botón no dice que está plegada (aria-expanded)');
    await dedo(u, b);
    exige(await u.p.locator('.linea-paradas').isVisible(), 'un toque no abre la lista');
    exige((await u.p.locator('.linea-paradas .parada-fila').count()) === n, 'la lista abierta no tiene todas las paradas del sentido');
    await foto(u, 13, 'lista-abierta');
    await dedo(u, b);
    exige(!(await u.p.locator('.linea-paradas').isVisible()), 'otro toque no cierra la lista');
  },
  // Renglón 14: el aviso de datos dentro de «¿Qué lo mueve?».
  'R14 R24: el aviso de datos ya no está suelto al fondo del detalle y sí en «¿Qué lo mueve?»; ESTIMADO sigue a la vista con su detalle': async (u) => {
    await rutaEnRutas(u, 'R24');
    const j = junta();
    const det = await u.p.locator('#ruta-elegida').innerText();
    j.nota(!/Paradas oficiales por sentido/i.test(det), 'el aviso «Paradas oficiales por sentido…» sigue suelto en el detalle');
    const pie = u.p.locator('#detalle-datos .detalle-pie');
    await pie.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 14, 'fondo-del-detalle');
    const est = u.p.locator('#detalle-datos .detalle-pie .etiqueta', { hasText: /^ESTIMADO$/ }).first();
    const hayEst = await est.isVisible().catch(() => false);
    j.nota(hayEst, 'la etiqueta ESTIMADO ya no está a la vista al fondo del detalle');
    if (hayEst) {
      const k = await est.boundingBox();
      if (u.tel) await tocarXY(u, k.x + k.width / 2, k.y + k.height / 2);
      else {
        await u.p.mouse.move(k.x + k.width / 2, k.y + k.height / 2);
        await u.p.waitForTimeout(400);
      }
      await foto(u, 14, 'estimado-detalle');
      // Su detalle aparece a la vista: el texto está en pantalla y no tiene nada encima (ni lo tapa la cabecera ni queda fuera del panel).
      const visible = await u.p.evaluate(() => [...document.querySelectorAll('#ruta-elegida *')].some((e) => {
        if (!/Datos en proceso de validación/i.test(e.textContent) || e.children.length || !e.getClientRects().length) return false;
        const k = e.getBoundingClientRect();
        const t = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2);
        return !!t && (t === e || e.contains(t));
      }));
      j.nota(visible, 'al tocar (o pasar el cursor sobre) ESTIMADO no aparece a la vista su detalle («Datos en proceso de validación…»)');
      if (!u.tel) await u.p.mouse.move(5, 5); // el cursor se va, como una persona que sigue leyendo
    }
    await dedo(u, u.p.locator('#detalle-datos button', { hasText: '¿Qué lo mueve?' }));
    await quieto(u);
    await foto(u, 14, 'que-lo-mueve');
    const t = await u.p.locator('#mueve-texto').innerText();
    j.nota(/Paradas oficiales por sentido/i.test(t) && /Datos en proceso de validación/i.test(t), `«¿Qué lo mueve?» no trae el aviso de datos: ${t.replace(/\s+/g, ' ').slice(0, 160)}`);
    j.nota(/datos en proceso de validación/i.test(await u.p.locator('#pie').innerText()), 'se quitó la leyenda general del pie (D-52)');
    j.fin();
  },
  // Renglón 15: números con huecos explicados.
  'R15 R24: junto al número de paradas dice cuántas están en el mapa y cuadra con lo dibujado; el «1» de la ida se ve; la 12 de la vuelta (encimada con la 13) se ve al elegirla': async (u) => {
    await rutaEnRutas(u, 'R24');
    const j = junta();
    for (const [key, nombre] of [['IDA', 'ida'], ['REGRESO', 'vuelta']]) {
      if (key === 'REGRESO') await vuelta(u);
      const s = R24.sentidos[key];
      const n = s.paradas.length;
      const c = conPunto(s).length;
      const fila = (await u.p.locator('#detalle-datos .fila-paradas').innerText()).replace(/\s+/g, ' ').trim();
      j.nota(new RegExp(`${n} paradas · ${c} en el mapa`).test(fila), `${nombre}: el detalle dice «${fila}», no «${n} paradas · ${c} en el mapa»`);
      const dib = (await marcadores(u)).length;
      j.nota(dib === c, `${nombre}: dice ${c} en el mapa y hay ${dib} marcadores dibujados`);
      if (key === 'IDA') {
        await cerrarMenuTel(u);
        await foto(u, 15, 'ida-parada-1');
        const uno = (await marcadores(u)).find((m) => m.orden === 1);
        exige(uno, 'la parada 1 de la ida (tiene punto) no está dibujada');
        exige(uno.enVista, 'la parada 1 de la ida no queda en la parte visible del mapa');
        j.nota(uno.seVe, 'la parada 1 de la ida queda debajo de otro marcador (no se ve)');
        // Acercado junto a la 1: la 14 está a 7 m (mismo cruce); las dos se ven, cada una con su número.
        await acercarJunto(u, 1, 2);
        await foto(u, 15, 'ida-1-y-14-acercado');
        const ac = await marcadores(u);
        for (const o of [1, 14]) {
          const m = ac.find((x) => x.orden === o);
          j.nota(m && m.enVista && m.seVe && m.numVe, `acercado junto a la 1, la parada ${o} no se ve con su número (${m ? `en vista ${m.enVista}, libre ${m.seVe}, número ${m.numVe}` : 'no dibujada'})`);
        }
        const tapadas = ac.filter((m) => m.enVista && !m.numVe);
        j.nota(!tapadas.length, `acercado junto a la 1: ${tapadas.length} paradas a la vista sin su número visible (p. ej. ${tapadas[0]?.titulo})`);
        await abrirMenu(u);
      }
    }
    // La 12 y la 13 de la vuelta están en el mismo punto: al elegir la 12 en la lista, se ve la 12.
    await abrirLista(u);
    await dedo(u, '.parada-fila[data-orden="12"]');
    await quieto(u);
    await foto(u, 15, 'vuelta-parada-12');
    const doce = (await marcadores(u)).find((m) => m.orden === 12);
    j.nota(doce && doce.enVista && doce.seVe, `la parada 12 de la vuelta, elegida, no se ve (${doce ? (doce.enVista ? 'tapada por otro marcador' : 'fuera de la vista') : 'no dibujada'})`);
    j.fin();
  },
};

// ───────────── corrida ─────────────
const huella = (await import('node:crypto')).createHash('sha256').update(readFileSync(join(DIR, 'index.html'))).digest('hex').slice(0, 12);
console.log(`App: ${DIR} (index.html ${huella})${FASE ? ` · capturas «${FASE}»` : ''}`);
let pasan = 0;
let total = 0;
let noAplica = 0;
for (const equipo of EQUIPOS) {
  const perfil = PERFIL[equipo];
  for (const [nombre, paso] of Object.entries(PASOS)) {
    const clave = nombre.split(' ')[0];
    if (SOLO.length && !SOLO.some((s) => clave === s || clave.startsWith(s))) continue;
    const u = await abrir(perfil);
    try {
      await paso(u);
      exige(!u.errores.length, `errores de la página: ${u.errores.join(' | ')}`);
      total++;
      pasan++;
      console.log(`  PASA  [${equipo}] ${nombre}`);
    } catch (e) {
      if (e instanceof NoAplica) {
        noAplica++;
        console.log(`  NO APLICA [${equipo}] ${nombre}\n        → ${e.message}`);
      } else {
        total++;
        const msj = String(e.message).split('\n')[0];
        console.log(`  FALLA [${equipo}] ${nombre}\n        → ${msj}`);
      }
    } finally {
      await u.nav.close();
    }
  }
}
servidor.close();
console.log(`\nResultado: ${pasan} de ${total} pasan · ${total - pasan} fallan${noAplica ? ` · ${noAplica} no aplican (solo teléfono)` : ''}`);
process.exit(pasan === total ? 0 : 1);
