// D-79 · prueba de USUARIO de «Tu parada más cercana», solo con toques, en WebKit (iPhone 13) o Chromium (Pixel 7, etc.).
// Abre app.html por file://, cierra la bienvenida, toca «Activa tu ubicación», abre la cápsula, mira las 2 filas, espera
// más de 15 s (se actualiza sola), toca una fila (llega a la ficha de esa parada), gira a horizontal (el tablero no tapa la
// ruta) y repite lo esencial a 320 px. El JS solo MIDE (cajas, textos) y acelera el reloj de la demo en un paso.
// Uso:  DISPOSITIVO="iPhone 13" node docs/evidencia/d79/probar-cercana.mjs      (por omisión iPhone 13)
//       DEFECTO=cero|sin-dato-numero node docs/evidencia/d79/probar-cercana.mjs  (lecciones 15 y 17: pone un defecto a propósito
//                                                                                   y los pasos de abajo deben pasar a FALLA)
import { webkit, chromium, devices } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';

const DEFECTO = process.env.DEFECTO || '';
const DISPOSITIVO = process.env.DISPOSITIVO || 'iPhone 13';
if (!devices[DISPOSITIVO]) { console.error('DISPOSITIVO desconocido: ' + DISPOSITIVO); process.exit(2); }
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..', 'maquetas', 'integral');
const URL_APP = pathToFileURL(join(raiz, 'app.html')).href;
const motor = devices[DISPOSITIVO].defaultBrowserType === 'chromium' ? chromium : webkit;
console.log(`Teléfono: ${DISPOSITIVO} · ${devices[DISPOSITIVO].viewport.width}×${devices[DISPOSITIVO].viewport.height} · motor ${devices[DISPOSITIVO].defaultBrowserType}${DEFECTO ? ' · DEFECTO=' + DEFECTO : ''}`);

let pasan = 0, fallan = 0;
const paso = (ok, nombre, detalle = '') => { ok ? pasan++ : fallan++; console.log(`${ok ? 'PASA ' : 'FALLA'} ${nombre}${detalle ? ' · ' + detalle : ''}`); return ok; };
const RE_CODIGO = /P-\d{3,}/, RE_VIVO = /EN\s+VIVO|tiempo\s+real/i, RE_CERO = /≈\s*0\s*min/i;

const b = await motor.launch();
const errores = [];
async function abrir(opciones, qs) {
  const ctx = await b.newContext(opciones);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errores.push(m.text()); });
  if (DEFECTO) {
    // Defecto a propósito: se sirve una copia de cercana.js con el error puesto (el archivo real no se toca).
    let src = readFileSync(join(raiz, 'modulos', 'cercana.js'), 'utf8');
    const antes = src;
    if (DEFECTO === 'cero') {
      src = src.replace("const valorTexto = (n) => (n >= 1 ? String(n) : 'llegando');", 'const valorTexto = (n) => String(n);')
        .replace("p1.n >= 1 ? `≈ ${p1.n} min` : 'llegando'", '`≈ ${p1.n} min`')
        .replace('const e = est.estimar({', 'const e0 = est.estimar({').replace("const m = menu.get(x.route_id) ||", 'const e = e0 && e0.mostrable ? { ...e0, proximo_min: 0 } : e0; const m = menu.get(x.route_id) ||');
    } else if (DEFECTO === 'sin-dato-numero') {
      src = src.replace('const conNumero = !!(e && e.mostrable && e.proximo_min != null);', 'const conNumero = true;')
        .replace('n: conNumero ? e.proximo_min : null', 'n: conNumero ? (e.proximo_min ?? 7) : null')
        .replace('e: e, conNumero', 'e: e, conNumero');
      src = src.replace('items.push({ k, route_id', 'const ee = e && e.mostrable ? e : { tipo: "EJEMPLO", mostrable: true, proximo_min: 7 }; items.push({ k, route_id').replace(' e, conNumero, n:', ' e: ee, conNumero, n:');
    }
    if (src === antes) throw new Error('el defecto no se pudo poner');
    await p.route('**/modulos/cercana.js', (r) => r.fulfill({ contentType: 'text/javascript', body: src }));
  }
  await p.goto(URL_APP + qs);
  await p.waitForFunction(() => document.body.dataset.listo === '1', null, { timeout: 15000 });
  return { ctx, p };
}
const textoVisible = (p) => p.evaluate(() => document.body.innerText);

// El dedo: toque real de pantalla en el centro del elemento; si en ese punto hay OTRA cosa, no se toca y se reporta.
async function dedo(p, loc, desc) {
  const e = loc.first();
  await e.waitFor({ state: 'visible', timeout: 5000 });
  const box = await e.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const ok = await e.evaluate((n, [x, y]) => { const t = document.elementFromPoint(x, y); return !!t && (n === t || n.contains(t) || t.contains(n)); }, [x, y]);
  if (!ok) throw new Error(`«${desc}» está tapado en (${Math.round(x)}, ${Math.round(y)})`);
  await p.touchscreen.tap(x, y);
}
const quietas = (p) => p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0))).then(() => true));
// Mide que nada del módulo se salga de la pantalla ni haga scroll horizontal.
async function dentro(p) {
  return p.evaluate(() => {
    const W = innerWidth, H = innerHeight, malos = [];
    for (const e of document.querySelectorAll('#cercana, #cercana *')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (e.closest('[hidden]')) continue;
      const cs = getComputedStyle(e);
      if (cs.visibility === 'hidden') continue;
      if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) malos.push((e.className || e.tagName) + ` [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
    }
    return { malos: malos.slice(0, 4), scroll: document.documentElement.scrollWidth - W, scrollV: document.documentElement.scrollHeight - H };
  });
}
// Dentro de cada fila, ninguna pieza se sale de la fila.
const filasLimpias = (p) => p.evaluate(() => [...document.querySelectorAll('.cn-fila')].flatMap((f) => {
  const R = f.getBoundingClientRect();
  return [...f.children].filter((c) => { const r = c.getBoundingClientRect(); return r.right > R.right + 0.5 || r.left < R.left - 0.5; }).map((c) => c.className);
}));
const filasInfo = (p) => p.evaluate(() => [...document.querySelectorAll('#cercana-lista .cn-fila')].map((f) => ({
  texto: f.innerText.replace(/\s+/g, ' ').trim(), proximo: f.dataset.proximo, key: f.dataset.key, num: f.querySelector('.cn-num') ? f.querySelector('.cn-num').innerText : null,
})));

try {
  // ═══ 1. Teléfono parado, desde cero ═══
  const { ctx, p } = await abrir({ ...devices[DISPOSITIVO] }, '?hora=11:55');
  await p.waitForTimeout(600);
  paso(true, '1 abre la app (mapa listo)');
  const sinPill = await p.locator('#cercana-pill').count();
  paso(await p.locator('#bienvenida').isVisible(), '2 sale «Así funciona» la primera vez');
  await dedo(p, p.getByRole('button', { name: 'Cerrar', exact: true }), 'Cerrar bienvenida');
  await p.waitForTimeout(300);
  paso(!(await p.locator('#bienvenida').isVisible()), '3 cierra la bienvenida');
  paso(sinPill === 1 && (await p.locator('#cercana-pill').isVisible()) && (await p.locator('#cercana-pill').innerText()).includes('Activa tu ubicación'), '4 sin ubicación solo hay la pill «Activa tu ubicación»');
  paso(!(await p.locator('#cercana-cab').isVisible()), '5 sin ubicación no hay cápsula ni se pregunta la ubicación sola');

  await dedo(p, p.locator('#cercana-pill'), 'Activa tu ubicación');
  await p.waitForTimeout(700);
  const cab = p.locator('#cercana-cab');
  paso(await cab.isVisible(), '6 aparece la cápsula con la parada más cercana');
  const textoCab = (await cab.innerText()).replace(/\s+/g, ' ');
  paso(/\d+ m · \d+ min/.test(textoCab) && /≈ \d+ min/.test(textoCab) && /ESTIMADO/.test(textoCab), '7 la cápsula dice metros, minutos a pie y «≈ N min» con ESTIMADO', textoCab);
  paso(!(await p.locator('#cercana-pill').isVisible()), '8 la pill desaparece al dar la ubicación');
  paso((await p.locator('.cn-yo-leyenda').innerText()).includes('ubicación de EJEMPLO'), '9 el punto azul lleva «ubicación de EJEMPLO»');

  await dedo(p, cab, 'cápsula');
  await p.waitForTimeout(150);
  paso((await cab.getAttribute('aria-expanded')) === 'true', '10 al tocar la cápsula se abre el tablero');
  await quietas(p); await p.waitForTimeout(200);
  let filas = await filasInfo(p);
  paso(filas.length === 2, '11 el tablero tiene 2 filas', `filas=${filas.length}`);
  paso(filas.every((f) => /≈\s*\d+\s*min|llegando/.test(f.texto) && /ESTIMADO/.test(f.texto)), '12 cada fila dice «≈ N min» (o llegando) con ESTIMADO', filas.map((f) => f.texto).join(' | '));
  paso(filas.every((f) => /^R\d+|^T\d+|^[A-Z]\d+/.test(f.texto) && /→/.test(f.texto)), '13 cada fila trae su insignia y el sentido con flecha');
  paso(/\+\d+ rutas? más/.test(await p.locator('#cercana-mas').innerText()), '14 si pasan más de 2 rutas dice «+N rutas más»');
  let d = await dentro(p);
  paso(d.malos.length === 0 && d.scroll <= 0, '15 nada del tablero se sale de la pantalla (390 px)', JSON.stringify(d));
  paso((await filasLimpias(p)).length === 0, '16 dentro de cada fila nada se desborda');
  let t = await textoVisible(p);
  paso(!RE_VIVO.test(t), '17 nunca dice EN VIVO ni «tiempo real»');
  paso(!RE_CERO.test(t) && !filas.some((f) => /(^|\s)0(\s|$)/.test(f.texto.replace(/^\S+\s/, ''))), '18 nunca dice «≈ 0 min» (ni un «0» suelto en una fila)');
  paso(!RE_CODIGO.test(t), '19 ningún código de parada a la vista');
  paso(filas.every((f) => f.proximo !== 'sin-dato' || (f.num === null && !/≈|\d+\s*min/.test(f.texto.replace(/^\S+\s/, '')))), '20 ninguna fila sin dato trae número');

  // ── >15 s: se actualiza sola ──
  const ciclo0 = Number(await p.locator('#cercana').getAttribute('data-ciclo'));
  await p.waitForTimeout(16500);
  const ciclo1 = Number(await p.locator('#cercana').getAttribute('data-ciclo'));
  paso(ciclo1 > ciclo0, '21 pasados 15 s el tablero se recalculó solo', `ciclo ${ciclo0} → ${ciclo1}`);
  d = await dentro(p);
  paso(d.malos.length === 0 && d.scroll <= 0, '22 tras actualizarse nada se sale de la pantalla', JSON.stringify(d));
  // El reloj de la demo se acelera (solo para MEDIR) para ver el cambio de número en una sola espera.
  const antes = (await filasInfo(p)).map((f) => f.proximo).join(',');
  await p.evaluate(() => window.SJDR_APP.RELOJ.velocidad(120));
  await p.waitForTimeout(16500);
  await quietas(p); await p.waitForTimeout(150);
  await p.evaluate(() => window.SJDR_APP.RELOJ.velocidad(1));
  const despues = (await filasInfo(p)).map((f) => f.proximo).join(',');
  paso(antes !== despues, '23 con el reloj adelantado los números cambiaron (se reacomodan o ruedan)', `${antes} → ${despues}`);
  d = await dentro(p);
  paso(d.malos.length === 0 && d.scroll <= 0, '24 tras el cambio nada se sale de la pantalla', JSON.stringify(d));
  t = await textoVisible(p);
  paso(!RE_VIVO.test(t) && !RE_CERO.test(t) && !RE_CODIGO.test(t), '25 tras actualizar: sin EN VIVO, sin «≈ 0», sin código de parada');

  // ── Tocar una fila: llega a esa ruta y a esa parada ──
  filas = await filasInfo(p);
  const clave = filas[0].key;                    // «U-0xx|IDA»
  const [rid, sen] = clave.split('|');
  const nombreParada = await p.locator('.cn-nombre').innerText();
  await dedo(p, p.locator('#cercana-lista .cn-fila').first(), 'primera fila');
  await p.waitForTimeout(1200);
  const ficha = p.locator('#ficha-est');
  paso(await ficha.isVisible(), '26 al tocar la fila se abre la ficha de la parada');
  const estadoApp = await p.evaluate(() => ({ r: window.SJDR_APP.estado.entrada && window.SJDR_APP.estado.entrada.route_id, s: window.SJDR_APP.estado.sentido }));
  paso(estadoApp.r === rid && estadoApp.s === (sen === 'IDA' ? 'ida' : 'vuelta'), '27 es esa ruta y ese sentido', JSON.stringify(estadoApp) + ' vs ' + clave);
  const fichaTxt = (await ficha.innerText()).replace(/\s+/g, ' ');
  paso(/ESTIMADO/.test(fichaTxt) && !RE_CODIGO.test(fichaTxt), '28 la ficha dice ESTIMADO y no muestra código de parada', fichaTxt.slice(0, 90));
  paso((await cab.getAttribute('aria-expanded')) === 'false', '29 el tablero se pliega al irse a la ficha');
  d = await dentro(p);
  paso(d.malos.length === 0, '30 con la ficha abierta, la cápsula sigue dentro de la pantalla', JSON.stringify(d));

  // ── Girar a horizontal: el tablero no tapa la ruta ──
  await dedo(p, ficha.locator('.cerrar'), 'cerrar ficha').catch(() => {});
  await p.waitForTimeout(500);
  const v = p.viewportSize();
  await p.setViewportSize({ width: Math.max(v.width, v.height) > 800 ? 844 : 844, height: 390 });
  await p.waitForTimeout(900);
  d = await dentro(p);
  paso(d.malos.length === 0 && d.scroll <= 0, '31 en horizontal (844×390) la cápsula está dentro de la pantalla', JSON.stringify(d));
  await dedo(p, p.locator('#cercana-cab'), 'cápsula (horizontal)');
  await quietas(p); await p.waitForTimeout(1800);   // re-encuadre de la ruta fuera del tablero
  const med = await p.evaluate(() => {
    const cajaT = document.querySelector('.cn-caja').getBoundingClientRect();
    const W = innerWidth, H = innerHeight;
    // «Trazo visible»: la caja del camino más largo de la ruta, recortada a la pantalla.
    const caminos = [...document.querySelectorAll('.leaflet-overlay-pane path')].map((n) => ({ n, r: n.getBoundingClientRect() })).filter((x) => x.r.width > 40 || x.r.height > 40);
    const traz = caminos.sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    if (!traz) return { sinTrazo: true };
    const r = traz.r;
    const rec = { l: Math.max(r.left, 0), t: Math.max(r.top, 0), r: Math.min(r.right, W), b: Math.min(r.bottom, H) };
    const ox = Math.min(rec.r, cajaT.right) - Math.max(rec.l, cajaT.left), oy = Math.min(rec.b, cajaT.bottom) - Math.max(rec.t, cajaT.top);
    const z = document.querySelector('.leaflet-control-zoom').getBoundingClientRect();
    const zx = Math.min(z.right, cajaT.right) - Math.max(z.left, cajaT.left), zy = Math.min(z.bottom, cajaT.bottom) - Math.max(z.top, cajaT.top);
    return { solape: ox > 0 && oy > 0 ? Math.round(ox * oy) : 0, tablero: [cajaT.left, cajaT.top, cajaT.right, cajaT.bottom].map(Math.round), trazo: [rec.l, rec.t, rec.r, rec.b].map(Math.round), zoomSolape: zx > 0 && zy > 0 };
  });
  paso(!med.sinTrazo, '32 hay un trazo de ruta visible en el mapa');
  paso(!med.sinTrazo && med.solape === 0, '33 el tablero abierto no tapa la caja del trazo visible (844×390)', JSON.stringify(med));
  paso(!med.zoomSolape, '34 el tablero no tapa los controles de zoom y ubicación');
  d = await dentro(p);
  paso(d.malos.length === 0 && d.scroll <= 0, '35 en horizontal el tablero abierto está dentro de la pantalla', JSON.stringify(d));
  t = await textoVisible(p);
  paso(!RE_VIVO.test(t) && !RE_CERO.test(t) && !RE_CODIGO.test(t), '36 en horizontal: sin EN VIVO, sin «≈ 0», sin código de parada');
  await ctx.close();

  // ═══ 2. Recarga: la ubicación ya dada se recuerda ═══
  {
    const { ctx: c2, p: p2 } = await abrir({ ...devices[DISPOSITIVO] }, '?hora=11:55');
    await dedo(p2, p2.getByRole('button', { name: 'Cerrar', exact: true }), 'Cerrar bienvenida');
    await dedo(p2, p2.locator('#cercana-pill'), 'Activa tu ubicación');
    await p2.waitForTimeout(500);
    await p2.reload(); await p2.waitForFunction(() => document.body.dataset.listo === '1'); await p2.waitForTimeout(500);
    paso((await p2.locator('#cercana-cab').isVisible()) && !(await p2.locator('#cercana-pill').isVisible()), '37 al recargar la cápsula aparece directo (ubicación ya dada, sin pill)');
    await c2.close();
  }

  // ═══ 3. Ruta sin dato: «dato por capturar» sin número ═══
  {
    const { ctx: c3, p: p3 } = await abrir({ ...devices[DISPOSITIVO] }, '?vista=cercana-sin-dato');
    await p3.waitForTimeout(1500);
    const f3 = await filasInfo(p3);
    paso(f3.length === 2 && f3.every((f) => f.proximo === 'sin-dato' && f.num === null && /dato por capturar/.test(f.texto) && !/≈|\bmin\b/.test(f.texto)), '38 con las rutas POR CAPTURAR las filas dicen «dato por capturar» y no traen número', f3.map((f) => f.texto).join(' | '));
    const cap = await p3.locator('.cn-primera').textContent();
    paso(/dato por capturar/.test(cap) && !/≈/.test(cap), '39 la cápsula tampoco trae número');
    await c3.close();
  }

  // ═══ 4. A 320 px ═══
  {
    const o320 = { ...devices[DISPOSITIVO], viewport: { width: 320, height: 658 }, screen: { width: 320, height: 658 } };
    const { ctx: c4, p: p4 } = await abrir(o320, '?hora=11:55');
    await dedo(p4, p4.getByRole('button', { name: 'Cerrar', exact: true }), 'Cerrar bienvenida');
    await dedo(p4, p4.locator('#cercana-pill'), 'Activa tu ubicación (320)');
    await p4.waitForTimeout(600);
    let d4 = await dentro(p4);
    paso(d4.malos.length === 0 && d4.scroll <= 0, '40 a 320 px la cápsula no se desborda', JSON.stringify(d4));
    await dedo(p4, p4.locator('#cercana-cab'), 'cápsula (320)');
    await quietas(p4); await p4.waitForTimeout(300);
    d4 = await dentro(p4);
    paso(d4.malos.length === 0 && d4.scroll <= 0, '41 a 320 px el tablero abierto no se desborda', JSON.stringify(d4));
    paso((await filasLimpias(p4)).length === 0, '42 a 320 px dentro de cada fila nada se desborda');
    const f4 = await filasInfo(p4);
    paso(f4.length === 2 && f4.every((f) => /ESTIMADO/.test(f.texto)), '43 a 320 px siguen las 2 filas con ESTIMADO');
    const t4 = await textoVisible(p4);
    paso(!RE_VIVO.test(t4) && !RE_CERO.test(t4) && !RE_CODIGO.test(t4), '44 a 320 px: sin EN VIVO, sin «≈ 0», sin código de parada');
    await c4.close();
  }
} catch (e) {
  paso(false, 'la prueba se detuvo', String(e.message).split('\n')[0]);
}
paso(errores.length === 0, 'sin errores de página', errores.slice(0, 2).join(' | '));
await b.close();
console.log(`\n${DISPOSITIVO}: pasan ${pasan}, fallan ${fallan}${DEFECTO ? ' (con DEFECTO=' + DEFECTO + ')' : ''}`);
process.exit(fallan ? 1 : 0);
