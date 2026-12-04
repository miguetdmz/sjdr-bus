// D-86 · prueba de usuario de la maqueta: un caso por cada criterio de docs/maquetas/d86/ESPEC.md (renglones 1 a 6, criterio común
// de A con A1 y A2, B1 y B2). WebKit con el iPhone 13 de Playwright (390 px de ancho; su ventana útil mide 390 × 664 porque descuenta
// la barra de Safari). Para el renglón 5 («a 320, 390 y 1280») también WebKit a 320 × 658 y 1280 × 800.
// Solo toques y deslizar, como la persona; lo que se mide, se mide en la pantalla (cajas, colores calculados, lo que hay encima).
// Excepciones declaradas:
//   (1) Deslizar: Playwright no desliza con el dedo en WebKit; el deslizamiento es un arrastre con el puntero (mouse down → move →
//       up) sobre la fila, la tarjeta o la manija, que es lo que la app escucha (eventos de puntero).
//   (2) «Bajar la lista hasta el fondo»: se desplaza la lista (scroll), como en probar-b.mjs de D-84.
//   (3) El criterio común «sin ubicación, idéntica a v0.10» compara píxel por píxel contra la primera pantalla de la compilación de
//       referencia v0.10 (argumento ref=<carpeta>); se cuentan las llamadas a la ubicación con un contador puesto antes de cargar
//       (solo cuenta, no cambia nada).
// Escenario: ubicación de PRUEBA de D-79 (20.38529, -99.96639; Pedregoso, no es la de nadie), permiso de ubicación ya dado (la app
// se ubica sola al abrir, como cuando la persona ya lo dio antes). Hora de la app: 10:10 del 27 nov 2026 (México), reloj andando
// (fijarHora de pruebas-navegador/v09-ayuda.mjs). Los minutos del estimador cambian al minuto: cada caso abre la página a las 10:10:00
// y termina antes de las 10:11 (el guion avisa si un caso tardó más).
// Los datos (trazos, estimador) se leen de la compilación servida (lección 5).
//
// Uso: node docs/maquetas/d86/probar.mjs <carpeta compilada> ref=<carpeta compilada v0.10> [solo=R1,A1]
//   Contra v0.10 (npm run build → web/dist) los casos deben FALLAR (lección 15); contra la maqueta, pasar.
//   Antes de cada corrida, la compilación debe haber salido con código 0 (lección 17): el guion dice la huella de index.html.
import { webkit, devices } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { fijarHora } from '../../../pruebas-navegador/v09-ayuda.mjs';

const args = process.argv.slice(2);
const DIR = resolve(args[0] || 'web/dist');
const REF = (args.find((a) => a.startsWith('ref=')) || '').slice(4);
const SOLO = (args.find((a) => a.startsWith('solo=')) || '').slice(5).split(',').filter(Boolean);
for (const d of [DIR, REF && resolve(REF)].filter(Boolean)) {
  if (!existsSync(join(d, 'index.html'))) {
    console.error(`No hay app compilada en ${d}`);
    process.exit(2);
  }
}

const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const servir = (dir) =>
  new Promise((ok) => {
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
const servidor = await servir(DIR);
const servidorRef = REF ? await servir(resolve(REF)) : null;
const URL_APP = `http://localhost:${servidor.address().port}/`;
const URL_REF = servidorRef ? `http://localhost:${servidorRef.address().port}/` : null;

// ───────────── datos de la compilación servida (oráculo independiente de la pantalla) ─────────────
const TRAZOS = JSON.parse(readFileSync(join(DIR, 'datos/trazos.json'), 'utf8'));
const ESTIM = JSON.parse(readFileSync(join(DIR, 'datos/estimador.json'), 'utf8'));
const rutaDe = (ins) => TRAZOS.rutas.find((r) => r.insignia === ins);
const porId = (id) => TRAZOS.rutas.find((r) => r.route_id === id);
const UBIC = { lat: 20.38529, lon: -99.96639 };
const rad = Math.PI / 180;
const metros = (a, b) => {
  const dLa = (b.lat - a.lat) * rad;
  const dLo = (b.lon - a.lon) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLo / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
};
const ENTRADAS = [];
for (const r of TRAZOS.rutas)
  for (const key of ['IDA', 'REGRESO']) {
    const d = r.sentidos?.[key];
    for (const p of d?.paradas ?? []) if (p.lat != null && p.lon != null && (p.estado === 'UBICADO' || p.estado === 'APROXIMADO')) ENTRADAS.push({ ...p, route_id: r.route_id, key, total: d.paradas.length });
  }
// La parada más cercana (D-79) y las rutas que pasan por ella (mismo número o mismo punto), como el tablero de D-79.
const P79 = ENTRADAS.reduce((m, x) => (!m || metros(UBIC, x) < metros(UBIC, m) ? x : m), null);
const PASAN = ENTRADAS.filter((x) => x.numero === P79.numero || (x.lat === P79.lat && x.lon === P79.lon));
const RUTAS_CERCA = [...new Set(PASAN.map((x) => x.route_id))];
// Tu parada en un sentido (ESPEC renglón 3: «la del sentido más cercana a tu ubicación»; la de D-79 si ese sentido pasa por ella).
function tuParada(route_id, key) {
  const it = PASAN.find((x) => x.route_id === route_id && x.key === key);
  if (it) return it;
  return ENTRADAS.filter((x) => x.route_id === route_id && x.key === key).reduce((m, x) => (!m || metros(UBIC, x) < metros(UBIC, m) ? x : m), null);
}
const minAPie = (m) => Math.max(1, Math.round(m / 80));
// El estimador de v0.10 (web/src/estimador.ts) con la hora entera (10:10): próximo camión en tu parada y frecuencia.
const hm = (s) => s.split(':').map(Number).reduce((h, m) => h * 60 + m);
function estimar(route_id, key, total, orden, t = 10 * 60 + 10) {
  const c = ESTIM.rutas[route_id];
  const v = (x) => x?.valor;
  if (!c || [v(c.unidades), v(c.vueltas_dia), v(c.horario), v(c.IDA?.duracion_min), v(c.REGRESO?.duracion_min)].some((x) => x == null)) return null;
  const ini = hm(c.horario.valor.inicio);
  const fin = hm(c.horario.valor.fin);
  const frecuencia = (fin - ini) / (c.unidades.valor * c.vueltas_dia.valor);
  const dur = c[key].duracion_min.valor;
  const porTramo_s = (dur * 60) / Math.max(1, total - 1);
  const enRuta = (porTramo_s * Math.max(0, orden - 1)) / 60;
  const desde = t - ini;
  const k = Math.max(0, Math.ceil((desde - enRuta) / frecuencia));
  return { frecuencia, porTramo_s, proximo: k * frecuencia <= fin - ini ? Math.round(k * frecuencia + enRuta - desde) : null };
}
const destinoDe = (r, key) => {
  const ex = r.nombre.split(' – ');
  return ex.length === 2 ? (key === 'IDA' ? ex[1] : ex[0]) : key === 'IDA' ? 'Ida' : 'Vuelta';
};
const conDato = (route_id) => !!estimar(route_id, 'IDA', 10, 1);

// ───────────── colores (WCAG 2.1) ─────────────
const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
const lum = ([r, g, b]) => {
  const c = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
};
const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const tono = ([r, g, b]) => {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  if (mx === mn) return 0;
  const d = mx - mn;
  const h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return (h * 60 + 360) % 360;
};
const difTono = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const igualColor = (a, b) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= 1);
const TINTA = [18, 38, 45];

// ───────────── equipos ─────────────
const PERFIL = {
  iphone: { ancho: '390', ctx: { ...devices['iPhone 13'] }, tel: true },
  320: { ancho: '320', ctx: { viewport: { width: 320, height: 658 }, screen: { width: 320, height: 658 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, tel: true },
  pc: { ancho: '1280', ctx: { viewport: { width: 1280, height: 800 } }, tel: false },
};

const exige = (c, m) => {
  if (!c) throw new Error(m);
};
class NoAplica extends Error {}
const junta = () => {
  const f = [];
  return { nota: (c, m) => (c ? undefined : f.push(m)), fin: () => exige(!f.length, `${f[0]}${f.length > 1 ? ` (y ${f.length - 1} criterio(s) más: ${f.slice(1).join(' · ')})` : ''}`) };
};

async function abrir(equipo = 'iphone', { ubic = true, q = '?a=1&b=1', base = URL_APP } = {}) {
  const perfil = PERFIL[equipo];
  const nav = await webkit.launch();
  const ctx = await nav.newContext({
    ...perfil.ctx, locale: 'es-MX', timezoneId: 'America/Mexico_City', serviceWorkers: 'block',
    ...(ubic ? { geolocation: { latitude: UBIC.lat, longitude: UBIC.lon }, permissions: ['geolocation'] } : {}),
    storageState: { cookies: [], origins: [{ origin: new URL(base).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] },
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(6000);
  const errores = [];
  p.on('pageerror', (e) => {
    if (!/ResizeObserver loop/.test(e.message)) errores.push(e.message);
  });
  // Excepción (3): cuenta las llamadas a la ubicación (D-79: nunca pregunta sola).
  await p.addInitScript(() => {
    window.__ubic = 0;
    const g = navigator.geolocation;
    if (!g) return;
    for (const f of ['getCurrentPosition', 'watchPosition']) {
      const orig = g[f].bind(g);
      g[f] = (...a) => {
        window.__ubic++;
        return orig(...a);
      };
    }
  });
  await fijarHora(p, '10:10');
  await p.goto(base + q);
  await p.waitForLoadState('networkidle');
  await p.waitForTimeout(500);
  if (ubic) await p.waitForFunction(() => document.querySelector('#cercana')?.dataset.estado && document.querySelector('#cercana').dataset.estado !== 'sin', null, { timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(400);
  return { nav, ctx, p, errores, tel: perfil.tel, ancho: perfil.ancho, t0: Date.now() };
}

async function sinMovimiento(u, el) {
  await u.p.waitForFunction((e) => new Promise((ok) => {
    let antes = '';
    let iguales = 0;
    const mira = () => {
      const r = e.getBoundingClientRect();
      const ahora = `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`;
      iguales = ahora === antes ? iguales + 1 : 0;
      antes = ahora;
      if (iguales >= 6) ok(true);
      else requestAnimationFrame(mira);
    };
    requestAnimationFrame(mira);
  }), await el.elementHandle(), { timeout: 8000 });
}
// El dedo: toca el centro de lo que se ve; si en el centro hay otra cosa encima, es falla.
async function dedo(u, sel) {
  const el = typeof sel === 'string' ? u.p.locator(sel).first() : sel.first();
  await el.waitFor({ state: 'visible' });
  await sinMovimiento(u, el);
  await el.evaluate((e) => e.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  await u.p.waitForTimeout(150);
  await sinMovimiento(u, el);
  const b = await el.boundingBox();
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  const [libre, encima] = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    const quien = t ? `${t.tagName.toLowerCase()}${t.id ? '#' + t.id : ''}${typeof t.className === 'string' && t.className ? '.' + t.className.trim().split(/\s+/).join('.') : ''}` : 'nada';
    return [!!t && (e === t || e.contains(t)), quien];
  }, [x, y]);
  exige(libre, `tapado: ${typeof sel === 'string' ? sel : 'elemento'} (en el centro está encima: ${encima})`);
  if (u.tel) await u.p.touchscreen.tap(x, y);
  else await u.p.mouse.click(x, y);
  await u.p.waitForTimeout(350);
}
// Excepción (1): deslizar = arrastre con el puntero, en pasos, como el dedo.
async function deslizar(u, el, dx, dy = 0) {
  const b = await el.boundingBox();
  const x = b.x + b.width * 0.55;
  const y = b.y + b.height / 2;
  await u.p.mouse.move(x, y);
  await u.p.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await u.p.mouse.move(x + (dx * i) / 10, y + (dy * i) / 10);
    await u.p.waitForTimeout(16);
  }
  await u.p.mouse.up();
  await u.p.waitForTimeout(700);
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
async function rutaEnRutas(u, ins) {
  await abrirMenu(u);
  await dedo(u, '#pestana-rutas');
  if (await u.p.locator('#ruta-elegida').isVisible()) await dedo(u, '#cambiar-ruta');
  await dedo(u, `#tarjetas .tarjeta-ruta[data-ruta="${rutaDe(ins).route_id}"]`);
  await quieto(u);
}
async function verMapa(u) {
  if (u.tel && (await menuAbierto(u))) await dedo(u, '#ver-mapa');
  await quieto(u);
}

// ── «Cerca de ti» ──
// La lista es .cerca-lista: en A1 se llama #cerca-lista (dentro de la hoja #cerca) y en A2 es #cerca (dentro del tablero de D-79).
const fila = (u, ins) => u.p.locator(`.cerca-lista .fila-cerca[data-ruta="${rutaDe(ins).route_id}"]`);
async function abrirCerca(u) {
  exige(await u.p.locator('.cerca-lista').count(), 'no hay lista «Cerca de ti» (.cerca-lista)');
  const man = u.p.locator('#cerca-manija');
  if (await man.isVisible().catch(() => false)) {
    if ((await man.getAttribute('aria-expanded')) !== 'true') await dedo(u, man);
  } else {
    const cab = u.p.locator('#cercana-cab');
    if ((await cab.getAttribute('aria-expanded')) !== 'true') await dedo(u, cab);
  }
  await u.p.waitForTimeout(500);
}
// Lo que dice una fila en la pantalla.
const leerFila = (u, ins) =>
  fila(u, ins).first().evaluate((f) => {
    const t = (s) => f.querySelector(s)?.textContent.trim() ?? null;
    const num = f.querySelector('.fc-num');
    return {
      sentido: f.dataset.sentido, destino: t('.fc-destino'), parada: t('.fc-parada'), num: num ? num.textContent.trim() : null, numPx: num ? parseFloat(getComputedStyle(num).fontSize) : 0,
      tiempo: t('.fc-tiempo'), puntos: !!f.querySelector('.puntos-sentido'), texto: f.innerText.replace(/\s+/g, ' '),
    };
  });
async function filaADetalle(u, ins) {
  await abrirCerca(u);
  const f = fila(u, ins).first();
  exige(await f.count(), `«Cerca de ti» no tiene la fila de la ${ins}`);
  await dedo(u, f.locator('.fc-abrir'));
  await quieto(u);
}
const leerDetalle = (u) =>
  u.p.evaluate(() => {
    const d = document.querySelector('#det86');
    if (!d) return null;
    const cards = [...d.querySelectorAll('#proximos .prox86')].map((c) => {
      const k = c.getBoundingClientRect();
      return { min: c.querySelector('.prox86-min')?.textContent.trim() ?? null, hora: c.querySelector('.prox86-hora')?.textContent.trim() ?? null, texto: c.innerText.replace(/\s+/g, ' '), area: k.width * k.height, alto: k.height, uno: c.classList.contains('prox86-1') };
    });
    const ins = d.querySelector('.ins86');
    return {
      sentido: d.dataset.sentido, orden: d.dataset.orden ? Number(d.dataset.orden) : null, destino: d.querySelector('.det86-destino')?.textContent.trim(), texto: d.innerText.replace(/\s+/g, ' '),
      cards, insAlto: ins ? ins.getBoundingClientRect().height : 0, insLogo: !!ins?.querySelector('svg'), apie: d.querySelector('.det86-apie')?.textContent.trim() ?? null,
      segmento: document.querySelector('#segmento input:checked')?.value ?? null,
    };
  });
const numDe = (s) => (s && /\d/.test(s) ? Number(s.match(/\d+/)[0]) : null);

// ── el mapa ──
const marcadores = (u) =>
  u.p.evaluate(() => {
    const mapa = document.querySelector('#mapa').getBoundingClientRect();
    return [...document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon.parada-num')].map((m) => {
      const dib = (m.firstElementChild || m).getBoundingClientRect();
      const cx = dib.left + dib.width / 2;
      const cy = dib.top + dib.height / 2;
      const dentro = cx > Math.max(0, mapa.left) && cx < Math.min(innerWidth, mapa.right) && cy > Math.max(0, mapa.top) && cy < Math.min(innerHeight, mapa.bottom);
      const t = dentro ? document.elementFromPoint(cx, cy) : null;
      return { orden: Number((/^Parada (\d+):/.exec(m.getAttribute('title') || '') || [])[1]), x: cx, y: cy, dentro, libre: !!t && !!t.closest('#mapa') && !t.closest('.leaflet-control') , encima: t ? (t.id || t.className?.baseVal || t.className || t.tagName) : 'fuera' };
    });
  });
// Escala del mapa (px por metro) con las dos paradas más separadas de lo dibujado: sale de la pantalla, no del zoom interno.
function escala(ms, paradas) {
  let mejor = null;
  const con = ms.map((m) => ({ ...m, p: paradas.find((x) => x.orden === m.orden) })).filter((m) => m.p && m.p.lat != null);
  for (let i = 0; i < con.length; i++)
    for (let j = i + 1; j < con.length; j++) {
      const dm = metros(con[i].p, con[j].p);
      if (dm > 150 && (!mejor || dm > mejor.dm)) mejor = { dm, dpx: Math.hypot(con[i].x - con[j].x, con[i].y - con[j].y) };
    }
  return mejor ? mejor.dpx / mejor.dm : null;
}
const choca = (a, b) => a && b && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
const caja = (u, sel) => u.p.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null;
  const k = e.getBoundingClientRect();
  return k.width && k.height ? { left: k.left, right: k.right, top: k.top, bottom: k.bottom, width: k.width, height: k.height } : null;
}, sel);

// ── renglón 6: áreas tocables y contraste en la pantalla ──
// Devuelve, dentro de `raiz`, cada control visible (botón, enlace, etiqueta, rol botón) con su tamaño y si es de lo que agrega la
// maqueta (`nuevo`: dentro de un selector de `nuevos`), y cada texto visible con su contraste contra el fondo que se ve detrás.
const medir6 = (u, raiz, nuevos) =>
  u.p.evaluate(([raiz, nuevos]) => {
    const R = document.querySelector(raiz);
    if (!R) return null;
    const visible = (e) => {
      const k = e.getBoundingClientRect();
      if (k.width < 2 || k.height < 2) return false;
      for (let x = e; x && x !== document.body; x = x.parentElement) {
        const cs = getComputedStyle(x);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      }
      return true;
    };
    const esNuevo = (e) => nuevos.some((s) => e.closest(s) || e.matches(s));
    const nombre = (e) => `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} «${(e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40)}»`;
    const toques = [...R.querySelectorAll('button, a[href], label, [role="button"], select, summary')].filter(visible).map((e) => {
      const k = e.getBoundingClientRect();
      return { n: nombre(e), w: Math.round(k.width * 10) / 10, h: Math.round(k.height * 10) / 10, nuevo: esNuevo(e) };
    });
    const capas = (e) => {
      const out = [];
      for (let x = e; x; x = x.parentElement) {
        const cs = getComputedStyle(x);
        if (cs.backgroundImage && cs.backgroundImage !== 'none') out.push({ imagen: true });
        const c = (cs.backgroundColor.match(/[\d.]+/g) || []).map(Number);
        const a = c.length === 4 ? c[3] : c.length === 3 ? 1 : 0;
        if (a > 0) out.push({ c: c.slice(0, 3), a });
        if (a >= 1) break;
      }
      return out;
    };
    const textos = [];
    const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim()) continue;
      const e = n.parentElement;
      if (!visible(e) || !esNuevo(e)) continue;
      const cs = getComputedStyle(e);
      const fg = (cs.color.match(/[\d.]+/g) || []).map(Number);
      textos.push({ n: nombre(e), t: n.textContent.trim().slice(0, 30), fg, capas: capas(e), px: parseFloat(cs.fontSize), peso: Number(cs.fontWeight) || 400, opac: (() => { let o = 1; for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; })() });
    }
    return { toques, textos };
  }, [raiz, nuevos]);
// Fondo efectivo (capas de color de abajo hacia arriba sobre blanco) y contraste del texto (con su opacidad).
function contrasteTexto(t) {
  if (t.capas.some((c) => c.imagen)) return { medible: false };
  let fondo = [255, 255, 255];
  for (const c of [...t.capas].reverse()) fondo = fondo.map((v, i) => c.c[i] * c.a + v * (1 - c.a));
  const a = (t.fg.length === 4 ? t.fg[3] : 1) * t.opac;
  const fg = t.fg.slice(0, 3).map((v, i) => v * a + fondo[i] * (1 - a));
  const grande = t.px >= 24 || (t.px >= 18.66 && t.peso >= 700);
  return { medible: true, c: contraste(fg, fondo), min: grande ? 3 : 4.5, grande };
}

// ───────────── los casos (cada uno, un criterio de ESPEC.md) ─────────────
const PASOS = {
  // ── Criterio común de A ──
  'A0 sin ubicación (A1 y A2): la primera pantalla es idéntica a v0.10 (píxel por píxel), con la pastilla «Activa tu ubicación», y la app no pide la ubicación sola': async () => {
    exige(URL_REF, 'falta ref=<carpeta compilada de v0.10> para comparar');
    const j = junta();
    const ref = await abrir('iphone', { ubic: false, q: '', base: URL_REF });
    const imgRef = await ref.p.screenshot({ type: 'png' });
    await ref.nav.close();
    for (const q of ['?a=1&b=1', '?a=2&b=1']) {
      const u = await abrir('iphone', { ubic: false, q });
      const pill = u.p.locator('#cercana-pill');
      j.nota(await pill.isVisible().catch(() => false), `${q}: no se ve la pastilla «Activa tu ubicación»`);
      j.nota(/Activa tu ubicación/.test((await pill.innerText().catch(() => '')) || ''), `${q}: la pastilla no dice «Activa tu ubicación»`);
      j.nota((await u.p.evaluate(() => window.__ubic)) === 0, `${q}: la app pidió la ubicación sola`);
      const img = await u.p.screenshot({ type: 'png' });
      const dif = await u.p.evaluate(async ([a, b]) => {
        const carga = (s) => new Promise((ok) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.src = 'data:image/png;base64,' + s;
        });
        const [A, B] = await Promise.all([carga(a), carga(b)]);
        if (A.width !== B.width || A.height !== B.height) return -1;
        const px = (I) => {
          const c = document.createElement('canvas');
          c.width = I.width;
          c.height = I.height;
          const x = c.getContext('2d');
          x.drawImage(I, 0, 0);
          return x.getImageData(0, 0, I.width, I.height).data;
        };
        const [da, db] = [px(A), px(B)];
        let n = 0;
        for (let i = 0; i < da.length; i += 4) if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2]) n++;
        return n;
      }, [imgRef.toString('base64'), img.toString('base64')]);
      j.nota(dif === 0, `${q}: la primera pantalla sin ubicación difiere de v0.10 en ${dif} píxeles`);
      await u.nav.close();
    }
    j.fin();
  },
  'A1 (?a=1) con ubicación: hoja abajo con la primera fila entera, el mapa visible en ≥ 70 % del alto sin scroll, nada encima de la leyenda; un toque la sube a ≈ 60 % con todas las filas; deslizar hacia arriba también': async (u) => {
    const j = junta();
    const h = await caja(u, '#cerca.hoja-cerca');
    exige(h, 'con ubicación no hay hoja «Cerca de ti» abajo (#cerca.hoja-cerca)');
    const vh = await u.p.evaluate(() => innerHeight);
    j.nota(h.top / vh >= 0.7, `la hoja empieza al ${Math.round((h.top / vh) * 100)} % del alto: el mapa se ve en menos del 70 %`);
    j.nota(!(await caja(u, '#cercana .cn-caja')), 'la cápsula de D-79 sigue arriba (A1 la reemplaza)');
    const sc = await u.p.evaluate(() => [document.scrollingElement.scrollHeight, innerHeight]);
    j.nota(sc[0] <= sc[1] + 1, `la página tiene scroll (${sc[0]} > ${sc[1]})`);
    const f1 = await u.p.evaluate(() => {
      const f = document.querySelector('#cerca-lista .fila-cerca');
      const h = document.querySelector('#cerca').getBoundingClientRect();
      if (!f) return null;
      const fuera = [...f.querySelectorAll('*')].filter((e) => e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => [e, e.getBoundingClientRect()]).filter(([, k]) => k.bottom > Math.min(h.bottom, f.getBoundingClientRect().bottom) + 1 || k.top < h.top).map(([e]) => e.textContent.trim().slice(0, 25));
      return { fuera };
    });
    j.nota(f1 && !f1.fuera.length, `la primera fila no se ve entera en la hoja plegada: ${f1 ? f1.fuera.join(' | ') : 'sin filas'}`);
    const pie = await caja(u, '#pie');
    j.nota(pie && !choca(pie, h), 'la leyenda de iniciativa independiente se encima con la hoja');
    const enc = await u.p.evaluate(() => {
      const n = [];
      for (let y = 4; y < innerHeight; y += 16)
        for (let x = 4; x < innerWidth; x += 16) {
          const t = document.elementFromPoint(x, y);
          if (t && !t.closest('#mapa, #barra, #cerca, #pie')) n.push(`${t.tagName.toLowerCase()}${t.id ? '#' + t.id : ''}.${typeof t.className === 'string' ? t.className.split(' ')[0] : ''}`);
        }
      return [...new Set(n)];
    });
    j.nota(!enc.length, `hay otra cosa encima del mapa: ${enc.join(', ')}`);
    await dedo(u, '#cerca-manija');
    await u.p.waitForTimeout(500);
    const h2 = await caja(u, '#cerca');
    j.nota(h2 && h2.height / vh >= 0.55 && h2.height / vh <= 0.65, `un toque a la manija deja la hoja al ${h2 ? Math.round((h2.height / vh) * 100) : 0} % del alto (≈ 60 %)`);
    const todas = await u.p.locator('#cerca-lista').evaluate(async (l) => {
      l.scrollTop = l.scrollHeight;
      await new Promise((r) => setTimeout(r, 300));
      const f = [...l.querySelectorAll('.fila-cerca')];
      const k = l.getBoundingClientRect();
      const ult = f.at(-1)?.getBoundingClientRect();
      const ver = !!ult && ult.bottom <= k.bottom + 1 && ult.top >= k.top - 1;
      l.scrollTop = 0;
      return { n: f.length, ids: f.map((x) => x.dataset.ruta), ver };
    });
    j.nota(todas.ver, 'bajando la lista abierta, la última fila no queda a la vista');
    const faltan = RUTAS_CERCA.filter((id) => !todas.ids.includes(id));
    j.nota(!faltan.length, `la lista abierta no tiene todas las rutas de la parada cercana (faltan ${faltan.map((x) => porId(x).insignia).join(', ')})`);
    await dedo(u, '#cerca-manija');
    await u.p.waitForTimeout(500);
    const h3 = await caja(u, '#cerca');
    j.nota(h3 && Math.abs(h3.height - h.height) <= 2, 'otro toque a la manija no la regresa a como asomaba');
    await deslizar(u, u.p.locator('#cerca-manija'), 0, -120);
    const h4 = await caja(u, '#cerca');
    j.nota(h4 && h4.height / vh >= 0.55, `deslizar la manija hacia arriba no sube la hoja (${h4 ? Math.round((h4.height / vh) * 100) : 0} %)`);
    j.fin();
  },
  'A2 (?a=2) con ubicación: la cápsula de D-79 se queda bajo «¿A dónde quieres ir?»; al abrirla el tablero trae las filas grandes; el mapa sin scroll y nada encima': async () => {
    const u = await abrir('iphone', { q: '?a=2&b=1' });
    try {
      const j = junta();
      const cab = await caja(u, '#cercana-cab');
      const barra = await caja(u, '#barra');
      exige(cab, 'con ubicación no se ve la cápsula de D-79');
      j.nota(barra && cab.top >= barra.bottom - 1, 'la cápsula no está bajo la barra de «¿A dónde quieres ir?»');
      j.nota(!(await caja(u, '#cerca.hoja-cerca')), 'en A2 aparece la hoja de abajo de A1');
      const sc = await u.p.evaluate(() => [document.scrollingElement.scrollHeight, innerHeight]);
      j.nota(sc[0] <= sc[1] + 1, 'la página tiene scroll');
      const enc = await u.p.evaluate(() => {
        const n = [];
        for (let y = 4; y < innerHeight; y += 16)
          for (let x = 4; x < innerWidth; x += 16) {
            const t = document.elementFromPoint(x, y);
            if (t && !t.closest('#mapa, #barra, #cercana, #pie')) n.push(`${t.tagName.toLowerCase()}${t.id ? '#' + t.id : ''}`);
          }
        return [...new Set(n)];
      });
      j.nota(!enc.length, `hay otra cosa encima del mapa: ${enc.join(', ')}`);
      await dedo(u, '#cercana-cab');
      await u.p.waitForTimeout(500);
      const filas = await u.p.evaluate(() => [...document.querySelectorAll('#cercana .cerca-lista .fila-cerca')].filter((f) => f.getClientRects().length).map((f) => ({ alto: f.getBoundingClientRect().height, num: parseFloat(getComputedStyle(f.querySelector('.fc-num:not(.fc-llegando)') || f).fontSize), conNum: !!f.querySelector('.fc-num:not(.fc-llegando)') })));
      j.nota(filas.length >= 2, `el tablero abierto no trae las filas grandes (${filas.length})`);
      j.nota(filas.every((f) => f.alto >= 64), 'alguna fila del tablero mide menos de 64 px de alto');
      j.nota(filas.filter((f) => f.conNum).every((f) => f.num >= 32), 'algún número del tablero mide menos de 32 px');
      j.fin();
    } finally {
      await u.nav.close();
    }
  },

  // ── Renglón 1 ──
  'R1 «Cerca de ti» a las 10:10: filas de R1 y R14 con número (≥ 32 px) y ESTIMADO/EJEMPLO; ninguna ruta sin dato con número; cada fila con su destino y su parada; tocar la R1 abre su detalle con el mismo sentido y los mismos minutos': async (u) => {
    const j = junta();
    await abrirCerca(u);
    for (const ins of ['R1', 'R14']) {
      exige(await fila(u, ins).count(), `«Cerca de ti» no tiene la fila de la ${ins}`);
      const f = await leerFila(u, ins);
      j.nota(f.num && /^\d+$/.test(f.num), `la fila de la ${ins} no muestra los minutos con número («${f.tiempo}»)`);
      j.nota(f.numPx >= 32, `el número de la ${ins} mide ${f.numPx} px (≥ 32)`);
      j.nota(/ESTIMADO|EJEMPLO/.test(f.tiempo), `la fila de la ${ins} no dice ESTIMADO/EJEMPLO junto al número`);
      const r = rutaDe(ins);
      const tp = tuParada(r.route_id, f.sentido);
      j.nota(f.destino === `→ ${destinoDe(r, f.sentido)}`, `la ${ins} dice «${f.destino}» y su sentido ${f.sentido} va a ${destinoDe(r, f.sentido)}`);
      j.nota(tp && f.parada === tp.nombre, `la ${ins} dice la parada «${f.parada}», no la de ese sentido «${tp?.nombre}»`);
      const e = estimar(r.route_id, f.sentido, tp.total, tp.orden);
      j.nota(e && Number(f.num) === e.proximo, `la ${ins} dice ${f.num} min y el estimador da ${e?.proximo} para ese sentido y esa parada`);
    }
    const sin = await u.p.evaluate(() => [...document.querySelectorAll('#cerca-lista .fila-cerca')].map((f) => ({ id: f.dataset.ruta, tiempo: f.querySelector('.fc-tiempo')?.textContent.trim() ?? '', numPx: f.querySelector('.fc-sin') ? parseFloat(getComputedStyle(f.querySelector('.fc-sin')).fontSize) : 0 })));
    const malas = sin.filter((x) => !conDato(x.id) && (/\d/.test(x.tiempo) || !/Sin tiempo estimado todavía/.test(x.tiempo)));
    j.nota(!malas.length, `rutas sin dato con número o sin «Sin tiempo estimado todavía»: ${malas.map((x) => `${porId(x.id).insignia} «${x.tiempo}»`).join(', ')}`);
    j.nota(sin.filter((x) => !conDato(x.id)).every((x) => x.numPx <= 16), '«Sin tiempo estimado todavía» no va en letra normal');
    const f1 = await leerFila(u, 'R1');
    await filaADetalle(u, 'R1');
    const d = await leerDetalle(u);
    exige(d, 'tocar la fila de la R1 no abre el detalle (#det86)');
    j.nota(/R1\b/.test(await u.p.locator('#encabezado-ruta').innerText()), 'el detalle abierto no es el de la R1');
    j.nota(d.sentido === f1.sentido, `la fila era ${f1.sentido} y el detalle abre ${d.sentido}`);
    j.nota(numDe(d.cards[0]?.min) === Number(f1.num), `la fila dice ${f1.num} min y el detalle «${d.cards[0]?.min}»`);
    j.nota(d.destino === f1.destino, `la fila dice «${f1.destino}» y el detalle «${d.destino}»`);
    j.fin();
  },

  // ── Renglón 2 ──
  'R2a detalle de la R1 (ida): un toque al control de dos puntos (área ≥ 44 × 44) cambia el destino de «Centro» al otro extremo, el segmento dice Vuelta, el mapa se acerca ≥ 1 nivel y tu parada queda en la parte visible (tras «Ver mapa»)': async (u) => {
    const j = junta();
    await filaADetalle(u, 'R1');
    const r1 = rutaDe('R1');
    let d = await leerDetalle(u);
    exige(d && d.sentido === 'IDA', `el detalle de la R1 no abre en ida (${d?.sentido})`);
    exige(d.destino === '→ Centro', `el destino de la ida dice «${d.destino}»`);
    const ctl = u.p.locator('#det86 .puntos-sentido');
    exige(await ctl.count(), 'el detalle no tiene el control de dos puntos');
    const k = await ctl.boundingBox();
    j.nota(k.width >= 44 && k.height >= 44, `el control de dos puntos mide ${k.width} × ${k.height}`);
    const antes = escala(await marcadores(u), r1.sentidos.IDA.paradas);
    await dedo(u, ctl);
    await quieto(u);
    d = await leerDetalle(u);
    j.nota(d.destino === `→ ${destinoDe(r1, 'REGRESO')}`, `tras el toque el destino dice «${d.destino}» (debía ser «→ ${destinoDe(r1, 'REGRESO')}»)`);
    j.nota(d.segmento === 'vuelta', `el segmento Ida / Vuelta quedó en «${d.segmento}»`);
    const tp = tuParada(r1.route_id, 'REGRESO');
    const e = estimar(r1.route_id, 'REGRESO', tp.total, tp.orden);
    j.nota(numDe(d.cards[0]?.min) === e.proximo, `los minutos de la vuelta dicen «${d.cards[0]?.min}» y el estimador da ${e.proximo} (regla 10)`);
    j.nota(d.orden === tp.orden, `tu parada de la vuelta es la ${d.orden}, la más cercana de ese sentido es la ${tp.orden}`);
    await verMapa(u);
    const ms = await marcadores(u);
    const despues = escala(ms, r1.sentidos.REGRESO.paradas);
    const niveles = antes && despues ? Math.log2(despues / antes) : null;
    j.nota(niveles != null && niveles >= 0.95, `el mapa subió ${niveles == null ? '¿?' : niveles.toFixed(2)} niveles de zoom (≥ 1)`);
    const tu = ms.find((m) => m.orden === tp.orden);
    j.nota(tu && tu.dentro && tu.libre, `tu parada (${tp.orden}) no queda en la parte visible del mapa (${tu ? `dentro ${tu.dentro}, encima: ${tu.encima}` : 'no dibujada'})`);
    j.fin();
  },
  'R2b «Cerca de ti»: deslizar la fila de la R1 60 px a la izquierda cambia su destino y sus minutos a los de la vuelta': async (u) => {
    await abrirCerca(u);
    exige(await fila(u, 'R1').count(), '«Cerca de ti» no tiene la fila de la R1');
    const r1 = rutaDe('R1');
    const a = await leerFila(u, 'R1');
    exige(a.sentido === 'IDA', `la fila de la R1 empieza en ${a.sentido}`);
    await deslizar(u, fila(u, 'R1').first(), -60);
    const b = await leerFila(u, 'R1');
    const tp = tuParada(r1.route_id, 'REGRESO');
    const e = estimar(r1.route_id, 'REGRESO', tp.total, tp.orden);
    const j = junta();
    j.nota(b.destino === `→ ${destinoDe(r1, 'REGRESO')}`, `tras deslizar el destino dice «${b.destino}»`);
    j.nota(Number(b.num) === e.proximo, `tras deslizar dice ${b.num} min; la vuelta da ${e.proximo} (regla 10)`);
    j.nota(b.parada === tp.nombre, `tras deslizar la parada dice «${b.parada}», la de la vuelta es «${tp.nombre}»`);
    j.nota(b.puntos, 'la fila no tiene el control de dos puntos');
    // Rutas de un solo sentido (circuito): sin control. En este escenario no hay ninguna (se dice, no se inventa).
    const unSentido = RUTAS_CERCA.filter((id) => ['IDA', 'REGRESO'].filter((k) => porId(id).sentidos?.[k]?.paradas?.length).length < 2);
    for (const id of unSentido) j.nota(!(await u.p.locator(`.fila-cerca[data-ruta="${id}"] .puntos-sentido`).count()), `${porId(id).insignia} (un sentido) muestra el control`);
    j.fin();
    if (!unSentido.length) console.log('        (nota: ninguna ruta cercana es de un solo sentido; esa parte no se pudo medir aquí)');
  },

  // ── Renglón 3 ──
  'R3a detalle R1 ida con ubicación: insignia ≥ 56 px con logo, 3 tarjetas (la primera más grande), mismos minutos que la fila, las siguientes a una frecuencia ± 1, hora «HH:MM» y ESTIMADO, «a pie N» = la cápsula de D-79': async (u) => {
    const j = junta();
    await abrirCerca(u);
    exige(await fila(u, 'R1').count(), '«Cerca de ti» no tiene la fila de la R1');
    const f1 = await leerFila(u, 'R1');
    const sub = (await u.p.locator('#cerca .cerca-sub, #cercana-cab').first().innerText().catch(() => '')) || '';
    await filaADetalle(u, 'R1');
    const d = await leerDetalle(u);
    exige(d, 'no hay detalle (#det86)');
    j.nota(d.insAlto >= 56 && d.insLogo, `la insignia mide ${d.insAlto} px de alto${d.insLogo ? '' : ' y no tiene logo'}`);
    j.nota(d.cards.length === 3, `${d.cards.length} tarjetas de próximos (3)`);
    if (d.cards.length === 3) {
      j.nota(d.cards[0].uno && d.cards[0].area > d.cards[1].area && d.cards[0].area > d.cards[2].area, 'la primera tarjeta no es la más grande');
      const m = d.cards.map((c) => numDe(c.min));
      j.nota(m[0] === Number(f1.num), `la primera dice ${m[0]} min y la fila de la R1 ${f1.num}`);
      const r1 = rutaDe('R1');
      const tp = tuParada(r1.route_id, 'IDA');
      const fr = estimar(r1.route_id, 'IDA', tp.total, tp.orden).frecuencia;
      for (const k of [1, 2]) j.nota(Math.abs(m[k] - m[0] - k * fr) <= 1, `la tarjeta ${k + 1} dice ${m[k]} min: difiere ${m[k] - m[0]} de la primera (${k} × ${fr} ± 1)`);
      d.cards.forEach((c, k) => {
        const esperada = `${String(10 + Math.floor((10 + m[k]) / 60)).padStart(2, '0')}:${String((10 + m[k]) % 60).padStart(2, '0')}`;
        j.nota(c.hora === esperada, `la tarjeta ${k + 1} dice la hora «${c.hora}» (10:10 + ${m[k]} min = ${esperada})`);
        j.nota(/ESTIMADO/.test(c.texto), `la tarjeta ${k + 1} no dice ESTIMADO`);
      });
    }
    const nCap = numDe((sub.match(/a pie (\d+) min/) || sub.match(/(\d+) min/) || [])[0]);
    j.nota(nCap != null && numDe(d.apie) === nCap, `el detalle dice «${d.apie}» y la cápsula de D-79 «${sub.replace(/\s+/g, ' ').slice(0, 80)}»`);
    const tp = tuParada(rutaDe('R1').route_id, 'IDA');
    j.nota(numDe(d.apie) === minAPie(metros(UBIC, tp)), `«${d.apie}»: de tu ubicación a la parada ${tp.orden} son ${Math.round(metros(UBIC, tp))} m = ${minAPie(metros(UBIC, tp))} min a pie`);
    j.fin();
  },
  'R3b R24 (sin dato): una sola tarjeta «Sin tiempo estimado todavía» y ningún número de minutos': async (u) => {
    await rutaEnRutas(u, 'R24');
    const d = await leerDetalle(u);
    exige(d, 'no hay detalle (#det86)');
    const prox = await u.p.locator('#proximos').innerText();
    exige(d.cards.length === 1 && /Sin tiempo estimado todavía/.test(prox), `la R24 muestra ${d.cards.length} tarjetas: «${prox.replace(/\s+/g, ' ')}»`);
    // Ningún número de minutos del camión (el «a pie N min» es la caminata a tu parada, no un tiempo del camión).
    exige(!/\d/.test(prox), `la R24 muestra un número en los próximos: «${prox.replace(/\s+/g, ' ')}»`);
    const sinApie = d.texto.replace(/a pie \d+ min/g, '');
    exige(!/\d+\s*min/.test(sinApie), `la R24 muestra minutos del camión: «${d.texto.slice(0, 120)}»`);
  },
  'R3c sin ubicación, R1: las tarjetas miden desde el inicio («desde el inicio») y en lugar de «a pie» va «Activa tu ubicación», que no pregunta sola': async () => {
    const u = await abrir('iphone', { ubic: false });
    try {
      await rutaEnRutas(u, 'R1');
      const d = await leerDetalle(u);
      exige(d, 'no hay detalle (#det86)');
      const j = junta();
      j.nota(d.cards.length >= 1 && d.cards.every((c) => /desde el inicio/.test(c.texto)), 'las tarjetas no dicen «desde el inicio»');
      const r1 = rutaDe('R1');
      const e = estimar(r1.route_id, 'IDA', r1.sentidos.IDA.paradas.length, 1);
      j.nota(numDe(d.cards[0]?.min) === e.proximo, `sin ubicación la primera dice «${d.cards[0]?.min}»; desde el inicio el estimador da ${e.proximo}`);
      j.nota(!d.apie, 'sin ubicación dice «a pie»');
      j.nota(await u.p.locator('#det86 .det86-ubic', { hasText: 'Activa tu ubicación' }).isVisible().catch(() => false), 'no está «Activa tu ubicación» en el detalle');
      j.nota((await u.p.evaluate(() => window.__ubic)) === 0, 'la app pidió la ubicación sola');
      j.fin();
    } finally {
      await u.nav.close();
    }
  },

  // ── Renglón 4 ──
  'R4 R1 con «Paradas (N)» abierta: N filas por sentido (ida y vuelta), horas que crecen hacia el final, tu parada marcada, conexiones con una parada a ≤ 20 m (o el mismo número); R24 sin horas': async (u) => {
    const j = junta();
    await filaADetalle(u, 'R1');
    const r1 = rutaDe('R1');
    for (const [key, nom] of [['IDA', 'ida'], ['REGRESO', 'vuelta']]) {
      if (key === 'REGRESO') {
        await dedo(u, u.p.locator('#segmento label').nth(1));
        await quieto(u);
      }
      const b = u.p.locator('#detalle-datos button[aria-controls="lista-paradas"]');
      if ((await b.getAttribute('aria-expanded')) !== 'true') await dedo(u, b);
      const filas = await u.p.evaluate(() => [...document.querySelectorAll('ol.linea-paradas .parada-fila')].map((f) => ({
        orden: Number(f.dataset.orden), hora: f.querySelector('.lp-hora')?.textContent.trim() ?? null, tu: f.querySelector('.lp-tu')?.textContent.trim() ?? null,
        con: [...f.querySelectorAll('.lp-con [data-ruta]')].map((x) => ({ id: x.dataset.ruta, txt: x.textContent.trim() })),
      })));
      const s = r1.sentidos[key];
      j.nota(filas.length === s.paradas.length, `${nom}: ${filas.length} filas y el sentido tiene ${s.paradas.length} paradas`);
      const conHora = filas.filter((f) => f.hora);
      j.nota(conHora.length > 0, `${nom}: ninguna parada con hora estimada`);
      const mins = conHora.map((f) => hm(f.hora.replace(/[^\d:]/g, '')));
      j.nota(mins.every((m, i) => i === 0 || m >= mins[i - 1]), `${nom}: las horas no crecen hacia el final (${conHora.map((f) => f.hora).join(', ')})`);
      const tp = tuParada(r1.route_id, key);
      const iTu = filas.findIndex((f) => f.orden === tp.orden);
      j.nota(iTu >= 0 && /tu parada/.test(filas[iTu].tu || ''), `${nom}: tu parada (${tp.orden}) no está marcada «tu parada»`);
      j.nota(iTu >= 0 && filas.slice(iTu).every((f) => f.hora), `${nom}: de tu parada al final falta alguna hora`);
      const primeraConHora = filas.findIndex((f) => f.hora);
      j.nota(filas.slice(primeraConHora).every((f) => f.hora), `${nom}: hay paradas sin hora entre paradas con hora (las ya pasadas van al principio)`);
      const conCon = filas.filter((f) => f.con.length);
      j.nota(conCon.length >= 1, `${nom}: ninguna parada muestra rutas que conectan`);
      const ajenas = [];
      for (const f of conCon) {
        const p = s.paradas.find((x) => x.orden === f.orden);
        for (const c of f.con) {
          const otra = porId(c.id);
          const ps = ['IDA', 'REGRESO'].flatMap((k) => otra?.sentidos?.[k]?.paradas ?? []);
          const ok = ps.some((q) => (p.numero && q.numero === p.numero) || (p.lat != null && q.lat != null && metros(p, q) <= 20));
          if (!ok || c.txt !== otra.insignia) ajenas.push(`${c.txt} en la parada ${f.orden}`);
        }
      }
      j.nota(!ajenas.length, `${nom}: insignias de conexión sin parada a ≤ 20 m ni el mismo número: ${ajenas.slice(0, 4).join(', ')}`);
    }
    await rutaEnRutas(u, 'R24');
    const b = u.p.locator('#detalle-datos button[aria-controls="lista-paradas"]');
    if ((await b.getAttribute('aria-expanded')) !== 'true') await dedo(u, b);
    const h24 = await u.p.locator('ol.linea-paradas .lp-hora').count();
    j.nota(h24 === 0, `la R24 (sin dato) muestra ${h24} horas`);
    j.fin();
  },

  // ── Renglón 5 ──
  'R5a R1 ida a las 10:10: ≥ 1 camión en el mapa en un círculo blanco con su icono y «ESTIMADO»; cerrar deja el mapa sin la ruta': async (u) => {
    const j = junta();
    await filaADetalle(u, 'R1');
    await verMapa(u);
    const buses = await u.p.evaluate(() => [...document.querySelectorAll('.leaflet-marker-pane .bus-mapa')].map((m) => {
      const c = m.firstElementChild;
      const k = c.getBoundingClientRect();
      const cs = getComputedStyle(c);
      return { fondo: cs.backgroundColor, radio: cs.borderRadius, w: k.width, h: k.height, svg: !!c.querySelector('svg path'), texto: m.innerText.replace(/\s+/g, ' ').trim(), enVista: k.left >= 0 && k.right <= innerWidth && k.top >= 0 && k.bottom <= innerHeight };
    }));
    j.nota(buses.length >= 1, 'no hay ningún camión ESTIMADO en el mapa');
    const bien = buses.filter((b) => igualColor(rgb(b.fondo), [255, 255, 255]) && b.svg && Math.abs(b.w - b.h) < 1 && parseFloat(b.radio) >= b.w / 2 - 1);
    j.nota(bien.length >= 1, `ningún camión es un círculo blanco con su icono (${buses.map((b) => `${b.fondo} r=${b.radio}`).join('; ')})`);
    j.nota(buses.every((b) => /ESTIMADO/.test(b.texto) && !/EN VIVO|\d+\s*s\b/.test(b.texto)), `la etiqueta del camión no dice solo ESTIMADO: «${buses.map((b) => b.texto).join(' | ')}»`);
    j.nota(buses.some((b) => b.enVista), 'ningún camión queda a la vista');
    const cerrar = u.p.locator('#acciones .btn-accion[data-accion="cerrar"]');
    exige(await cerrar.isVisible().catch(() => false), 'no hay botón redondo «cerrar» a la vista');
    await dedo(u, cerrar);
    await quieto(u);
    const quedan = await u.p.evaluate(() => [document.querySelectorAll('.leaflet-marker-pane .parada-num').length, document.querySelectorAll('.leaflet-marker-pane .bus-mapa').length, !document.querySelector('#chip-ruta').hidden]);
    j.nota(quedan[0] === 0 && quedan[1] === 0 && !quedan[2], `después de cerrar quedan ${quedan[0]} paradas, ${quedan[1]} camiones${quedan[2] ? ' y la barra de la ruta' : ''}`);
    j.fin();
  },
  'R5b fijar la R14 y recargar: la R14 sale primera en «Cerca de ti»': async (u) => {
    await filaADetalle(u, 'R14');
    await verMapa(u);
    const fijar = u.p.locator('#acciones .btn-accion[data-accion="fijar"]');
    exige(await fijar.isVisible().catch(() => false), 'no hay botón redondo «fijar» a la vista');
    await dedo(u, fijar);
    exige((await fijar.getAttribute('aria-pressed')) === 'true', 'el botón «fijar» no queda marcado');
    await u.p.reload();
    await u.p.waitForLoadState('networkidle');
    await u.p.waitForFunction(() => document.querySelectorAll('#cerca-lista .fila-cerca').length > 0, null, { timeout: 6000 });
    await u.p.waitForTimeout(500);
    const prim = await u.p.locator('#cerca-lista .fila-cerca').first().getAttribute('data-ruta');
    exige(prim === rutaDe('R14').route_id, `después de recargar la primera fila es ${porId(prim)?.insignia ?? prim}`);
    const ve = await caja(u, '#cerca-lista .fila-cerca');
    exige(ve, 'la primera fila no se ve');
  },
  'R5c a 320, 390 y 1280: cerrar, fijar y ubicarme miden ≥ 44 × 44 y no se enciman con el zoom ni con la barra de abajo': async () => {
    const j = junta();
    for (const equipo of ['320', 'iphone', 'pc']) {
      const u = await abrir(equipo);
      try {
        await rutaEnRutas(u, 'R1');
        await verMapa(u);
        const bs = await u.p.evaluate(() => [...document.querySelectorAll('#acciones .btn-accion')].filter((b) => !b.hidden && b.getClientRects().length).map((b) => {
          const k = b.getBoundingClientRect();
          return { a: b.dataset.accion, left: k.left, right: k.right, top: k.top, bottom: k.bottom, width: k.width, height: k.height };
        }));
        const ancho = PERFIL[equipo].ancho;
        j.nota(['cerrar', 'fijar', 'ubicarme'].every((a) => bs.some((b) => b.a === a)), `${ancho}: faltan botones (${bs.map((b) => b.a).join(', ')})`);
        for (const b of bs) j.nota(b.width >= 44 && b.height >= 44, `${ancho}: «${b.a}» mide ${b.width} × ${b.height}`);
        const zoom = await caja(u, '.leaflet-control-zoom');
        const chip = await caja(u, '#chip-ruta');
        for (const b of bs) {
          j.nota(!choca(b, zoom), `${ancho}: «${b.a}» se encima con el zoom`);
          j.nota(!choca(b, chip), `${ancho}: «${b.a}» se encima con la barra de abajo`);
          j.nota(b.bottom <= (await u.p.evaluate(() => innerHeight)) && b.right <= (await u.p.evaluate(() => innerWidth)), `${ancho}: «${b.a}» se sale de la pantalla`);
        }
        for (let i = 0; i < bs.length; i++) for (let k = i + 1; k < bs.length; k++) j.nota(!choca(bs[i], bs[k]), `${ancho}: «${bs[i].a}» y «${bs[k].a}» se enciman`);
      } finally {
        await u.nav.close();
      }
    }
    j.fin();
  },

  // ── Renglón 6 ──
  'R6a a 390: en «Cerca de ti», el detalle y la línea de paradas, 0 áreas tocables nuevas < 44 × 44 y 0 textos nuevos con contraste < 4,5:1 (números grandes < 3:1); una sola forma de insignia': async (u) => {
    const j = junta();
    const datos = [];
    const revisar = async (raiz, nuevos, zona) => {
      const m = await medir6(u, raiz, nuevos);
      exige(m, `no hay ${zona} (${raiz})`);
      for (const t of m.toques) {
        const ok = t.w >= 44 && t.h >= 44;
        if (!ok && t.nuevo) j.nota(false, `${zona}: ${t.n} mide ${t.w} × ${t.h}`);
        if (!ok && !t.nuevo) datos.push(`${zona}: ${t.n} ${t.w} × ${t.h}`);
      }
      for (const t of m.textos) {
        const c = contrasteTexto(t);
        if (!c.medible) j.nota(false, `${zona}: «${t.t}» sobre una imagen: contraste no medible`);
        else j.nota(c.c >= c.min, `${zona}: «${t.t}» (${t.n}) contraste ${c.c.toFixed(2)}:1 < ${c.min}:1`);
      }
      return m;
    };
    await abrirCerca(u);
    const mc = await revisar('#cerca', ['#cerca'], 'Cerca de ti');
    await filaADetalle(u, 'R1');
    const b = u.p.locator('#detalle-datos button[aria-controls="lista-paradas"]');
    if ((await b.getAttribute('aria-expanded')) !== 'true') await dedo(u, b);
    const md = await revisar('#ruta-elegida', ['#det86', '.linea86 .parada-fila', '.linea86 .lp-hora', '.linea86 .lp-tu', '.linea86 .lp-con', '.linea86 .pf-nombre'], 'detalle y línea de paradas');
    await verMapa(u);
    await revisar('#acciones', ['#acciones'], 'botones redondos');
    // Una sola forma de insignia en la lista, el detalle y las conexiones.
    const formas = await u.p.evaluate(() => [...document.querySelectorAll('#cerca-lista .ins86, #det86 .ins86, .lp-con .ins86')].map((e) => {
      const cs = getComputedStyle(e);
      return `${e.className.split(' ')[0]}|${(parseFloat(cs.borderTopLeftRadius) / e.getBoundingClientRect().height).toFixed(2)}`;
    }));
    const otras = await u.p.evaluate(() => document.querySelectorAll('#cerca-lista .fila-cerca, #det86, .lp-con').length);
    j.nota(formas.length >= 2 && formas.every((f) => f.startsWith('ins86|')), `las insignias no son todas de la misma forma (${[...new Set(formas)].join(', ') || 'ninguna'})`);
    j.nota(otras > 0, 'no hay lista, detalle ni conexiones donde revisar la insignia');
    console.log(`        (dato, no se arregla: v0.10 dentro del detalle con área < 44: ${datos.length ? datos.join(' · ') : 'ninguna'})`);
    console.log(`        (medidos: Cerca de ti ${mc.toques.length} toques y ${mc.textos.length} textos; detalle ${md.toques.length} toques y ${md.textos.length} textos nuevos)`);
    j.fin();
  },
  'R6b (revisión de capturas, añadido) el texto nuevo cabe en su caja: nada de la fila sale de la fila y los minutos de cada tarjeta no se salen de su tarjeta': async (u) => {
    const j = junta();
    await abrirCerca(u);
    const filas = await u.p.evaluate(() => [...document.querySelectorAll('#cerca-lista .fila-cerca')].map((f) => {
      const k = f.getBoundingClientRect();
      const fuera = [...f.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length).filter((e) => {
        const r = e.getBoundingClientRect();
        return r.bottom > k.bottom + 1 || r.top < k.top - 1 || r.right > k.right + 1 || r.left < k.left - 1;
      }).map((e) => e.textContent.trim().slice(0, 20));
      return { id: f.dataset.ruta, fuera };
    }));
    exige(filas.length, 'no hay filas en «Cerca de ti»');
    const malas = filas.filter((f) => f.fuera.length);
    j.nota(!malas.length, `${malas.length} filas con texto fuera de la fila (p. ej. «${malas[0]?.fuera.join(' | ')}»)`);
    await filaADetalle(u, 'R1');
    const cards = await u.p.evaluate(() => [...document.querySelectorAll('#proximos .prox86')].map((c) => {
      const k = c.getBoundingClientRect();
      const m = c.querySelector('.prox86-min');
      const r = m?.getBoundingClientRect();
      return { min: m?.textContent.trim(), sale: !!r && (r.right > k.right + 1 || m.scrollWidth > m.clientWidth + 1) };
    }));
    const salen = cards.filter((c) => c.sale);
    j.nota(cards.length && !salen.length, `los minutos se salen de su tarjeta: ${salen.map((c) => `«${c.min}»`).join(', ') || 'sin tarjetas'}`);
    j.fin();
  },

  // ── Opción B ──
  'B1 (?b=1) logo monocromo oscuro en la insignia de la fila, del detalle y en el camión del mapa (círculo blanco)': async (u) => {
    const j = junta();
    await abrirCerca(u);
    const lf = await u.p.evaluate(() => [...document.querySelectorAll('#cerca-lista .ins86 .logo86')].map((s) => getComputedStyle(s).color));
    exige(lf.length, 'no hay logos de camión en las insignias de «Cerca de ti»');
    j.nota(lf.every((c) => igualColor(rgb(c), TINTA)), `logos de la lista no oscuros: ${[...new Set(lf)].join(', ')}`);
    await filaADetalle(u, 'R1');
    const ld = await u.p.evaluate(() => getComputedStyle(document.querySelector('#det86 .ins86 .logo86')).color);
    j.nota(igualColor(rgb(ld), TINTA), `logo del detalle ${ld}`);
    await verMapa(u);
    const lm = await u.p.evaluate(() => [...document.querySelectorAll('.bus-mapa svg')].map((s) => [getComputedStyle(s).color, getComputedStyle(s.parentElement).backgroundColor]));
    j.nota(lm.length && lm.every(([c, f]) => igualColor(rgb(c), TINTA) && igualColor(rgb(f), [255, 255, 255])), `camión del mapa: ${lm.map((x) => x.join(' sobre ')).join('; ') || 'ninguno'}`);
    j.fin();
  },
  'B2 (?b=2) logo en el color de la ruta (o un tono más oscuro del mismo color si ese color no llega a 3:1 sobre la chapa blanca), en la lista, el detalle y el camión del mapa (círculo blanco)': async () => {
    const u = await abrir('iphone', { q: '?a=1&b=2' });
    try {
      const j = junta();
      await abrirCerca(u);
      const ls = await u.p.evaluate(() => [...document.querySelectorAll('#cerca-lista .fila-cerca')].map((f) => ({ id: f.dataset.ruta, fondo: getComputedStyle(f.querySelector('.ins86')).backgroundColor, logo: getComputedStyle(f.querySelector('.ins86 .logo86')).color, chapa: getComputedStyle(f.querySelector('.ins86-chapa')).backgroundColor })));
      exige(ls.length, 'no hay insignias en «Cerca de ti»');
      const revisa = (x, donde) => {
        const fondo = rgb(x.fondo);
        const logo = rgb(x.logo);
        const chapa = rgb(x.chapa);
        const cF = contraste(fondo, chapa);
        if (cF >= 3) j.nota(igualColor(logo, fondo), `${donde} ${porId(x.id)?.insignia}: logo ${x.logo}, la ruta es ${x.fondo}`);
        else j.nota(!igualColor(logo, TINTA) && contraste(logo, chapa) >= 3 && difTono(tono(logo), tono(fondo)) <= 12, `${donde} ${porId(x.id)?.insignia}: el color ${x.fondo} da ${cF.toFixed(2)}:1 sobre la chapa; el logo ${x.logo} da ${contraste(logo, chapa).toFixed(2)}:1 y ${difTono(tono(logo), tono(fondo)).toFixed(0)}° de diferencia de tono`);
      };
      ls.forEach((x) => revisa(x, 'lista'));
      const claras = ls.filter((x) => contraste(rgb(x.fondo), rgb(x.chapa)) < 3);
      console.log(`        (rutas de la lista con color claro, < 3:1 sobre blanco: ${claras.map((x) => `${porId(x.id).insignia} ${x.fondo}`).join(', ') || 'ninguna'})`);
      await filaADetalle(u, 'R1');
      const d = await u.p.evaluate(() => ({ id: 'U-001', fondo: getComputedStyle(document.querySelector('#det86 .ins86')).backgroundColor, logo: getComputedStyle(document.querySelector('#det86 .ins86 .logo86')).color, chapa: getComputedStyle(document.querySelector('#det86 .ins86-chapa')).backgroundColor }));
      revisa(d, 'detalle');
      await verMapa(u);
      const lm = await u.p.evaluate(() => [...document.querySelectorAll('.bus-mapa svg')].map((s) => ({ id: 'U-001', logo: getComputedStyle(s).color, chapa: getComputedStyle(s.parentElement).backgroundColor })));
      j.nota(lm.length > 0, 'no hay camión en el mapa');
      for (const x of lm) {
        j.nota(igualColor(rgb(x.chapa), [255, 255, 255]), `el círculo del camión no es blanco (${x.chapa})`);
        revisa({ ...x, fondo: d.fondo }, 'mapa');
      }
      j.fin();
    } finally {
      await u.nav.close();
    }
  },
};

// ───────────── corrida ─────────────
const huella = createHash('sha256').update(readFileSync(join(DIR, 'index.html'))).digest('hex').slice(0, 12);
console.log(`App: ${DIR} (index.html ${huella})${REF ? ` · referencia v0.10: ${resolve(REF)}` : ''}`);
console.log(`Escenario: ubicación de PRUEBA (D-79) → parada más cercana «${P79.nombre}» (${Math.round(metros(UBIC, P79))} m); pasan ${RUTAS_CERCA.length} rutas: ${RUTAS_CERCA.map((x) => porId(x).insignia).join(', ')}`);
let pasan = 0;
let total = 0;
let noAplica = 0;
for (const [nombre, paso] of Object.entries(PASOS)) {
  const clave = nombre.split(' ')[0];
  if (SOLO.length && !SOLO.some((s) => clave === s || clave.startsWith(s))) continue;
  // Los casos que abren su propia página (A0, A2, R3c, R5c, B2) la abren dentro; los demás usan el iPhone con a=1&b=1 y ubicación.
  const propio = paso.length === 0;
  const u = propio ? null : await abrir('iphone');
  const t0 = Date.now();
  try {
    await paso(u);
    exige(!u || !u.errores.length, `errores de la página: ${u?.errores.join(' | ')}`);
    total++;
    pasan++;
    console.log(`  PASA  ${nombre}`);
  } catch (e) {
    if (e instanceof NoAplica) {
      noAplica++;
      console.log(`  NO APLICA ${nombre}\n        → ${e.message}`);
    } else {
      total++;
      console.log(`  FALLA ${nombre}\n        → ${String(e.message).split('\n')[0]}`);
    }
  } finally {
    if (u) await u.nav.close();
    const s = (Date.now() - t0) / 1000;
    if (!propio && s > 55) console.log(`        (aviso: el caso tardó ${s.toFixed(0)} s; los minutos del estimador cambian a las 10:11)`);
  }
}
servidor.close();
servidorRef?.close();
console.log(`\nResultado: ${pasan} de ${total} pasan · ${total - pasan} fallan${noAplica ? ` · ${noAplica} no aplican` : ''}`);
process.exit(pasan === total ? 0 : 1);
