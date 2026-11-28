// D-80 · Auditoría de tercera parte (Fable) de SJDR Bus v0.9 · ayudas comunes de los guiones.
// Todo se hace como usuario: toques de pantalla (touchscreen.tap) o clics de ratón en computadora, y teclado.
// La app COMPILADA se sirve con `npx vite preview --port 4331 --strictPort` (después de `npm run build`).
//   Uso de cada guion: APP_URL=http://localhost:4331/ node docs/evidencia/v09-fable/<guion>.mjs
import { webkit, chromium, devices } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';

export const aqui = dirname(fileURLToPath(import.meta.url));
export const APP = process.env.APP_URL ?? 'http://localhost:4331/';
// CAP_DIR=capturas/R manda las capturas de una re-auditoría a otra carpeta (no pisa la evidencia de la primera corrida).
export const CAP = process.env.CAP_DIR ? join(aqui, process.env.CAP_DIR) : join(aqui, 'capturas');
mkdirSync(CAP, { recursive: true });
export const CENTRO = { latitude: 20.38529, longitude: -99.96639 }; // la de la maqueta de D-79
export const TELEFONOS = ['iPhone 13', 'iPhone 17', 'iPhone 17 Pro Max', 'Pixel 7', 'Galaxy S24', 'Galaxy S9+'];
export { devices, webkit, chromium };

// Hora de México fija o corriendo (misma idea que pruebas-navegador/v09-ayuda.mjs, copiada para no depender de ella).
export function fijarHora(page, hhmm, { corre = true, segundos = 0 } = {}) {
  const [h, m] = hhmm.split(':').map(Number);
  const ms = Date.UTC(2026, 10, 27, h + 6, m, segundos);
  return page.addInitScript(({ ms, corre }) => {
    const Real = Date;
    const desfase = ms - Real.now();
    const ahora = () => (corre ? Real.now() + desfase : ms);
    class Falsa extends Real {
      constructor(...a) { if (a.length) super(...a); else super(ahora()); }
      static now() { return ahora(); }
    }
    window.Date = Falsa;
  }, { ms, corre });
}

// Abre un «teléfono» nuevo (almacenamiento limpio). opciones: { dispositivo, vista:{width,height}, hora, corre, permiso, ubicacion, extra }
export async function abrir({ dispositivo = 'iPhone 13', vista, hora, corre = true, permiso = false, ubicacion = CENTRO, extra = {}, motor: motorForzado } = {}) {
  const perfil = devices[dispositivo] ?? {};
  const motor = motorForzado ?? (perfil.defaultBrowserType === 'webkit' ? webkit : chromium);
  const navegador = await motor.launch();
  const opciones = { ...perfil, ...(vista ? { viewport: vista, screen: vista } : {}), locale: 'es-MX', timezoneId: 'America/Mexico_City', serviceWorkers: 'block', ...(ubicacion ? { geolocation: ubicacion } : {}), ...(permiso ? { permissions: ['geolocation'] } : {}), ...extra };
  const ctx = await navegador.newContext(opciones);
  const red = { teselas: 0, externas: [], prohibidas: [], todas: [] };
  await ctx.route(/tile\.openstreetmap\.org/, (r) => { red.teselas++; return r.abort(); });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errores.push(`${m.type()}: ${m.text()}`); });
  p.on('request', (q) => {
    const u = q.url();
    red.todas.push(u);
    if (!/^(http:\/\/localhost|data:|blob:)/.test(u) && !/tile\.openstreetmap\.org/.test(u)) red.externas.push(u);
    if (/google|gstatic|googleapis|osrm|nominatim|overpass/i.test(u)) red.prohibidas.push(u);
  });
  if (hora) await fijarHora(p, hora, { corre });
  const tactil = !!perfil.hasTouch;
  const T = { navegador, ctx, p, errores, red, tactil, dispositivo, perfil };
  return T;
}

export const espera = (p, ms) => p.waitForTimeout(ms);
export const visible = async (loc, ms = 2500) => { try { await loc.first().waitFor({ state: 'visible', timeout: ms }); return true; } catch { return false; } };
export const texto = async (loc) => (((await loc.first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim());
export const pagina = (p) => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));

// El dedo: toca el centro VISIBLE del elemento. Devuelve qué había en ese punto (si otra cosa lo tapa, lo dice y NO se
// considera llegar al estado: el toque cae donde caería el dedo de la persona).
export async function dedo(T, loc, desc = '', { desplazar = true, forzarPunto = null } = {}) {
  const { p } = T;
  const el = loc.first();
  await el.waitFor({ state: 'attached', timeout: 5000 });
  if (desplazar) { await el.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'nearest' })); await p.waitForTimeout(200); }
  const box = await el.boundingBox();
  if (!box || !box.width || !box.height) throw new Error(`«${desc}» no tiene tamaño visible`);
  const x = forzarPunto ? forzarPunto.x : box.x + box.width / 2, y = forzarPunto ? forzarPunto.y : box.y + box.height / 2;
  const golpe = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    const ok = !!t && (e === t || e.contains(t) || t.contains(e));
    const q = t && (t.closest('button,a,label,summary,select,input') || t);
    return { ok, quien: String(q ? q.getAttribute('aria-label') || q.id || q.className || q.tagName : 'nada').slice(0, 60) };
  }, [x, y]);
  if (T.tactil) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
  return { ...golpe, x, y, box };
}
export async function toque(T, x, y) { if (T.tactil) await T.p.touchscreen.tap(x, y); else await T.p.mouse.click(x, y); }

// Reglas del proyecto sobre lo que se LEE en pantalla (texto visible + aria-label + title de lo visible).
export async function leer(p) {
  return p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]'); };
    const attrs = [...document.querySelectorAll('[aria-label],[title]')].filter(vis).map((e) => `${e.getAttribute('aria-label') || ''} ${e.title || ''}`).join(' || ');
    return { texto: document.body.innerText.replace(/\s+/g, ' '), attrs };
  });
}
export async function reglas(p) {
  const { texto: t, attrs } = await leer(p);
  const todo = `${t} || ${attrs}`;
  const h = [];
  if (/P-\d{3,}/.test(todo)) h.push(`código de parada visible: ${todo.match(/.{0,30}P-\d{3,}.{0,20}/)[0]}`);
  if (/EN\s+VIVO|tiempo real/i.test(todo)) h.push(`«EN VIVO»/«tiempo real»: ${todo.match(/.{0,40}(EN\s+VIVO|tiempo real).{0,30}/i)[0]}`);
  if (/≈\s*0\s*min/.test(todo) || /\b0\s*min\b/.test(t)) h.push(`«0 min»: ${todo.match(/.{0,40}\b0\s*min.{0,20}/)?.[0]}`);
  if (/qrob[uú]s/i.test(t)) h.push(`marca Qrobús en pantalla: ${t.match(/.{0,50}qrob[uú]s.{0,40}/i)[0]}`);
  if (/NaN|undefined|null|Infinity|\[object/.test(t)) h.push(`texto de programa a la vista: ${t.match(/.{0,40}(NaN|undefined|null|Infinity|\[object).{0,30}/)[0]}`);
  // cada «N min» debe tener ESTIMADO cerca (en el mismo bloque): se revisa por elemento
  return h;
}

// Tiempos sin ESTIMADO: cada elemento hoja visible con «N min» debe tener «ESTIMADO» en su contenedor cercano (≤ 4 niveles).
export async function tiemposSinEstimado(p) {
  return p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[hidden]') && r.bottom > 0 && r.top < innerHeight; };
    const malos = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode; const s = n.textContent || '';
      if (!/\bmin\b/.test(s) && !/≈/.test(s)) continue;
      const e = n.parentElement; if (!e || !vis(e)) continue;
      let c = e, ok = false, ctx = '';
      for (let i = 0; i < 5 && c; i++) { ctx = (c.innerText || '').replace(/\s+/g, ' '); if (/ESTIMAD[OA]|MEDIDO EN CAMPO/i.test(ctx)) { ok = true; break; } c = c.parentElement; }
      if (!ok && /\d/.test(ctx)) malos.push(ctx.slice(0, 140));
    }
    return [...new Set(malos)];
  });
}

// Medidas de la pantalla: desborde de lado, cosas fuera de la vista, zonas táctiles < 44 px.
export async function medir(p) {
  return p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0' && !e.closest('[hidden], .cerrada'); };
    let maxDer = 0, quien = '';
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('.leaflet-container') && !e.closest('.leaflet-control')) continue;
      if (e.closest('svg') && e.tagName !== 'svg') continue;
      if (!vis(e)) continue;
      const rc = e.getBoundingClientRect();
      if (rc.right > maxDer) { maxDer = rc.right; quien = `${e.tagName}.${typeof e.className === 'string' ? e.className : ''}#${e.id}`; }
    }
    const chicos = [];
    for (const e of document.querySelectorAll('button, a, input, label, [role=button], summary, select')) {
      if (!vis(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      // ¿de verdad se puede tocar? (no tapado)
      const t = document.elementFromPoint(Math.min(W - 1, Math.max(0, r.left + r.width / 2)), Math.min(H - 1, Math.max(0, r.top + r.height / 2)));
      const tapado = !(t && (e === t || e.contains(t) || t.contains(e)));
      if (r.width < 43.5 || r.height < 43.5 || tapado) chicos.push({ quien: `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${typeof e.className === 'string' ? e.className.split(' ').join('.') : ''}`.slice(0, 70), txt: (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), tapado, tapadoPor: tapado && t ? `${t.tagName.toLowerCase()}#${t.id}.${typeof t.className === 'string' ? t.className : ''}`.slice(0, 60) : '' });
    }
    return { W, H, scrollLado: document.documentElement.scrollWidth - W, scrollAlto: document.documentElement.scrollHeight - H, maxDer: Math.round(maxDer), quien, chicos };
  });
}

// ¿Dos cajas visibles se enciman?
export async function cajas(p, selectores) {
  return p.evaluate((sels) => {
    const out = {};
    for (const s of sels) { const e = document.querySelector(s); if (!e) continue; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none' || e.closest('[hidden]')) continue; out[s] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }
    return out;
  }, selectores);
}
export function encimados(c) {
  const k = Object.keys(c), out = [];
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    const a = c[k[i]], b = c[k[j]];
    const dx = Math.min(a.r, b.r) - Math.max(a.x, b.x), dy = Math.min(a.b, b.b) - Math.max(a.y, b.y);
    if (dx > 1 && dy > 1) out.push(`${k[i]} ∩ ${k[j]}: ${dx}×${dy} px`);
  }
  return out;
}

export async function captura(p, nombre) {
  const ruta = join(CAP, `${nombre}.png`);
  await p.screenshot({ path: ruta, scale: 'css' });
  return ruta;
}

// Bitácora simple
export function bitacora(titulo) {
  const lineas = [];
  const log = (...a) => { const s = a.join(' '); lineas.push(s); console.log(s); };
  log(`# ${titulo}`);
  return { log, lineas };
}

// Revisión general de un estado: reglas + tiempos + medida. Devuelve lista de observaciones (texto).
export async function revisar(T, etiqueta, { log = console.log, min44 = true } = {}) {
  const { p } = T;
  const obs = [];
  for (const h of await reglas(p)) obs.push(`REGLA ${h}`);
  for (const h of await tiemposSinEstimado(p)) obs.push(`TIEMPO SIN ESTIMADO «${h}»`);
  const m = await medir(p);
  if (m.scrollLado > 0 || m.maxDer > m.W + 1) obs.push(`DESBORDE scroll ${m.scrollLado}, borde ${m.maxDer} (${m.quien}) contra ${m.W}`);
  if (m.scrollAlto > 0) obs.push(`SCROLL DE PÁGINA vertical ${m.scrollAlto}px`);
  if (min44) for (const c of m.chicos.filter((c, i, a) => !/^a\.$|parada-toque|label\.calc-mini|parada-fila/.test(c.quien) && a.findIndex((x) => x.quien === c.quien && x.tapado === c.tapado) === i)) obs.push(`${c.tapado ? 'TAPADO' : 'CHICO'} ${c.quien} «${c.txt}» ${c.w}×${c.h}${c.tapado ? ' por ' + c.tapadoPor : ''}`);
  for (const o of obs) log(`   [${etiqueta}] ${o}`);
  return obs;
}

export async function cerrar(T, log = console.log) {
  if (T.red.prohibidas.length) log(`   RED PROHIBIDA: ${[...new Set(T.red.prohibidas)].join(', ')}`);
  if (T.red.externas.length) log(`   RED EXTERNA: ${[...new Set(T.red.externas)].slice(0, 8).join(', ')}`);
  const err = [...new Set(T.errores)].filter((e) => !/Failed to load resource|net::ERR|ERR_FAILED|tile\.openstreetmap/.test(e));
  if (err.length) log(`   ERRORES DE CONSOLA (${err.length}): ${err.slice(0, 6).map((e) => e.slice(0, 220)).join(' ## ')}`);
  await T.navegador.close();
  return err;
}
