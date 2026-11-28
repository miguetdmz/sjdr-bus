// D-77 · Ajuste 1 · prueba de USUARIO en WebKit (motor de Safari) con devices['iPhone 13'], desde cero, solo con toques
// y teclado, como la usaría un sanjuanense la primera vez (lección 5). Abre app.html por file://. Localiza todo por su
// texto visible o su rol. El JS solo se usa para MEDIR (tamaños, desbordes, textos) y para congelar el reloj de la demo
// en los pasos de medición (e y g), nunca para avanzar por la app.
// Uso:  node docs/evidencia/d77/probar-iphone.mjs            (capturas en docs/evidencia/d77/iphone/)
//       DEFECTO=1 node docs/evidencia/d77/probar-iphone.mjs  (lección 15: inyecta «P-3107» y «EN VIVO» y exige que los
//                                                              pasos c y e pasen a FALLA; no escribe capturas ni json)
import { webkit, chromium, devices } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import vm from 'node:vm';

const DEFECTO = process.env.DEFECTO === '1';
const aqui = dirname(fileURLToPath(import.meta.url));
// D-78: el teléfono se elige con DISPOSITIVO (nombre de Playwright). Sin él: iPhone 13, capturas en iphone/ (como antes).
// Con él: motor del propio teléfono (WebKit = Safari en iPhone; Chromium = Chrome en Android) y capturas en
// dispositivos/<nombre>/. La segunda pasada sigue siendo a 320 px de ancho con el mismo motor.
const DISPOSITIVO = process.env.DISPOSITIVO || 'iPhone 13';
if (!devices[DISPOSITIVO]) { console.error('DISPOSITIVO desconocido: ' + DISPOSITIVO); process.exit(2); }
const dirCap = process.env.DISPOSITIVO ? join(aqui, 'dispositivos', DISPOSITIVO.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()) : join(aqui, 'iphone');
mkdirSync(dirCap, { recursive: true });
if (!DEFECTO) for (const f of readdirSync(dirCap)) if (/\.(jpg|json)$/.test(f)) rmSync(join(dirCap, f));   // capturas viejas: no se mezclan
const raiz = join(aqui, '..', '..', 'maquetas', 'integral');
const URL_APP = pathToFileURL(join(raiz, 'app.html')).href;
const RE_CODIGO = /P-\d{3,}/;            // código de parada a la vista (ajuste 1: no debe verse)
const RE_ENVIVO = /EN\s+VIVO/i;          // regla 2: nunca

const motor = devices[DISPOSITIVO].defaultBrowserType === 'chromium' ? chromium : webkit;
console.log(`Teléfono: ${DISPOSITIVO} · ${devices[DISPOSITIVO].viewport.width}×${devices[DISPOSITIVO].viewport.height} · motor ${devices[DISPOSITIVO].defaultBrowserType}`);
const b = await motor.launch();
const IPHONE = { ...devices[DISPOSITIVO] };
const IPHONE_320 = { ...devices[DISPOSITIVO], viewport: { width: 320, height: 640 }, screen: { width: 320, height: 640 } };
const errores = [];
let p = null;
function nuevoContexto(opciones, etq) {
  return b.newContext(opciones).then(async (c) => {
    const pg = await c.newPage();
    pg.on('pageerror', (e) => errores.push(`[${etq}] ${e.message}`));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errores.push(`[${etq}] ${m.text()}`); });
    return { c, pg };
  });
}

let ETQ = '';        // '' (390) o '@320'
let nCap = 0;
async function cap(nombre) {
  if (DEFECTO) return '(sin captura en modo DEFECTO)';
  nCap++;
  const f = `${String(nCap).padStart(2, '0')}-${ETQ ? 'w320-' : ''}${nombre}.jpg`;
  await p.screenshot({ path: join(dirCap, f), type: 'jpeg', quality: 80, scale: 'css' });
  return f;
}

// El dedo: desliza hasta el elemento y toca en su centro con un toque real de pantalla. Si en ese punto hay OTRA cosa
// encima, el toque caería en ella: se reporta «tapado» y no se toca.
async function dedo(loc, desc) {
  const el = loc.first();
  await el.waitFor({ state: 'attached', timeout: 4000 });
  await el.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await p.waitForTimeout(250);
  const box = await el.boundingBox();
  if (!box || !box.width || !box.height) throw new Error(`«${desc}» no tiene tamaño visible`);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const golpe = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    const ok = !!t && (e === t || e.contains(t) || t.contains(e));
    const q = t && (t.closest('button,a,label,summary,select,input') || t);
    return { ok, quien: String(q ? (q.getAttribute('aria-label') || q.title || q.className || q.tagName) : 'nada').slice(0, 50) };
  }, [x, y]);
  if (!golpe.ok) throw new Error(`al tocar «${desc}» el dedo cae en otra cosa: «${golpe.quien}» (tapado)`);
  await p.touchscreen.tap(x, y);
  return golpe;
}

const visible = async (loc, ms = 1500) => { try { await loc.first().waitFor({ state: 'visible', timeout: ms }); return true; } catch (e) { return false; } };
const texto = async (loc) => ((await loc.first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
const pagina = () => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
// Textos que ve o lee el usuario: lo visible (innerText) y lo que lee un lector de pantalla (aria-label, title, alt).
const atributos = () => p.evaluate(() => [...document.querySelectorAll('[aria-label],[title],[alt]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => [e.getAttribute('aria-label'), e.title, e.getAttribute('alt')].filter(Boolean).join(' | ')).join(' || '));

// Defecto de la lección 15: un nodo VISIBLE con el texto prohibido, puesto desde aquí, sin tocar la maqueta.
async function inyectar(txt) {
  if (!DEFECTO) return;
  await p.evaluate((t) => { const d = document.createElement('div'); d.id = 'defecto-inyectado'; d.textContent = t; d.style.cssText = 'position:fixed;left:4px;top:120px;z-index:99999;background:#fff;padding:2px;font:12px sans-serif'; document.body.append(d); }, txt);
}
async function quitarInyectado() { if (DEFECTO) await p.evaluate(() => document.getElementById('defecto-inyectado')?.remove()); }

// Medidas: tocables ≥ 40 px, nada interactivo fuera de pantalla, sin scroll de lado, nada desborda a lo ancho.
async function medir() {
  return p.evaluate(() => {
    const W = innerWidth, H = innerHeight;
    const chicos = [], fuera = [];
    const vis = (e) => {
      const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') return null;
      if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) return null;
      const cx = Math.min(Math.max(r.left + r.width / 2, 1), W - 1), cy = Math.min(Math.max(r.top + r.height / 2, 1), H - 1);
      const t = document.elementFromPoint(cx, cy);
      if (!t || !(e === t || e.contains(t) || t.contains(e))) return null;
      return r;
    };
    for (const e of document.querySelectorAll('button, a[href], select, summary, [role=button], .leaflet-marker-icon, input:not([type=radio]):not([type=hidden]), label:has(input[type=radio])')) {
      const r = vis(e); if (!r) continue;
      if (e.closest('.pie')) continue;   // atribución legal de Leaflet/OSM (obligatoria, regla 6): no cuenta como botón
      const nombre = (e.getAttribute('aria-label') || e.title || e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      if (r.width < 40 || r.height < 40) chicos.push(`${e.tagName.toLowerCase()} «${nombre}» ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.right > W + 0.5 || r.left < -0.5) fuera.push(`${nombre} ${Math.round(r.left)}–${Math.round(r.right)}`);
    }
    // Cualquier elemento visible cuyo borde derecho pase del ancho (desborde horizontal real, no solo de lo tocable).
    let maxDer = 0, quien = '';
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('.leaflet-container') && !e.closest('.leaflet-control, .bus-mapa')) continue;   // mosaicos del mapa: recortados por el mapa
      if (e.closest('svg') && e.tagName !== 'svg') continue;
      const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      if (!r.width || !r.height || cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (e.closest('[hidden], .cerrada')) continue;
      if (r.right > maxDer) { maxDer = r.right; quien = (e.className && e.className.baseVal === undefined ? '.' + String(e.className).split(' ')[0] : e.tagName); }
    }
    const cuerpo = document.querySelector('#hoja .hoja-cuerpo');
    return { W, H, scrollLado: document.documentElement.scrollWidth - W, scrollAlto: document.documentElement.scrollHeight - H,
      bodySW: document.body.scrollWidth, cuerpoSW: cuerpo ? cuerpo.scrollWidth - cuerpo.clientWidth : 0, maxDer: Math.round(maxDer * 10) / 10, quienMaxDer: quien,
      chicos: [...new Set(chicos)], fuera: [...new Set(fuera)].slice(0, 8) };
  });
}

const resultados = [];   // { paso, titulo, ok, vio, notas[], capturas[] }
const anchos = {};       // `${etq}${paso}` → medida de ancho
async function paso(id, titulo, fn) {
  const r = { paso: id + ETQ, titulo, ok: false, vio: '', notas: [], capturas: [] };
  console.log(`\n── ${r.paso}) ${titulo}`);
  try { await fn(r); }
  catch (e) { r.ok = false; r.notas.push('ERROR: ' + String(e.message).split('\n')[0].slice(0, 240)); try { r.capturas.push(await cap(`${id}-error`)); } catch (_) { /* nada */ } }
  await quitarInyectado().catch(() => {});
  resultados.push(r);
  console.log(`${r.ok ? 'PASA ' : 'FALLA'} ${r.paso}) vio: ${r.vio}`);
  for (const n of r.notas) console.log('     · ' + n);
  for (const c of r.capturas) console.log('     foto ' + c);
}
// Captura + medida + desborde. Si hay desborde horizontal el paso FALLA (también a 390).
async function medirYCapturar(r, id, nombre) {
  const m = await medir();
  r.capturas.push(await cap(nombre));
  anchos[`${ETQ}${id}`] = anchos[`${ETQ}${id}`] || [];
  anchos[`${ETQ}${id}`].push({ vista: nombre, W: m.W, scrollLado: m.scrollLado, bodySW: m.bodySW, cuerpoSW: m.cuerpoSW, maxDer: m.maxDer, quienMaxDer: m.quienMaxDer });
  if (m.scrollLado > 0 || m.bodySW > m.W || m.cuerpoSW > 0 || m.maxDer > m.W + 0.5) { r.ok = false; r.notas.push(`[${nombre}] DESBORDE horizontal: scrollWidth-ancho=${m.scrollLado}, body=${m.bodySW}, hoja=${m.cuerpoSW}, borde derecho máx ${m.maxDer} (${m.quienMaxDer}) vs ${m.W}`); r.desborde = true; }
  if (m.fuera.length) { r.notas.push(`[${nombre}] tocables fuera de pantalla: ` + m.fuera.join(' | ')); }
  if (m.chicos.length) {
    const marc = m.chicos.filter((c) => /^div «Parada /.test(c)), resto = m.chicos.filter((c) => !/^div «Parada /.test(c));
    r.notas.push(`[${nombre}] tocables < 40 px: ` + [marc.length ? `${marc.length} marcadores de parada del mapa` : '', ...resto].filter(Boolean).join(' | '));
  }
  return m;
}
async function chequeoTextos(r, nombre) {
  const t = await pagina(), a = await atributos();
  const cod = t.match(RE_CODIGO), codA = a.match(RE_CODIGO), viv = t.match(RE_ENVIVO), vivA = a.match(RE_ENVIVO);
  if (cod || codA) r.notas.push(`[${nombre}] CÓDIGO de parada visible: ${cod ? '«' + cod[0] + '» en el texto' : ''} ${codA ? '«' + codA[0] + '» en etiquetas de accesibilidad' : ''}`);
  if (viv || vivA) r.notas.push(`[${nombre}] «EN VIVO» presente: ${viv ? 'en el texto' : ''} ${vivA ? 'en etiquetas' : ''}`);
  return { texto: t, codigo: !!(cod || codA), enVivo: !!(viv || vivA) };
}
const todosTextos = { codigo: [], enVivo: [] };   // pantallas donde apareció, para el cierre
const acumular = (nombre, ch) => { if (ch.codigo) todosTextos.codigo.push(ETQ + nombre); if (ch.enVivo) todosTextos.enVivo.push(ETQ + nombre); };


// ¿El texto recién desplegado cabe en la ficha sin tener que deslizarla por dentro? (aspereza, no veredicto)
async function cabeEnFicha(sel) {
  return p.evaluate((sel) => {
    const e = document.querySelector(sel), c = document.querySelector('#ficha-est'); if (!e || !c) return null;
    const r = e.getBoundingClientRect(), rc = c.getBoundingClientRect();
    const limite = Math.min(rc.bottom, innerHeight - 24);
    return { falta_px: Math.max(0, Math.round(r.bottom - limite)), fichaDesliza: c.scrollHeight > c.clientHeight + 1 };
  }, sel);
}

const cerrarBienvenida = async () => { const d = p.getByRole('button', { name: 'Cerrar', exact: true }); if (await visible(d, 800)) { await dedo(d, 'cerrar bienvenida'); await p.waitForTimeout(400); } };
const congelar = () => p.evaluate(() => window.SJDR_APP.RELOJ.congelar(true));
const abrirMenu = async () => { if (!(await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada')))) { await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰'); await p.waitForTimeout(700); } };

// ═════════════════════════ EL RECORRIDO DEL USUARIO ═════════════════════════
const estado = {};   // lo que un paso le pasa al siguiente
async function recorrido() {
  // ───── a) Abre la app ─────
  await paso('a', 'Al abrir: mapa completo con ☰, «¿A dónde quieres ir?» y botón de paradas, sin scroll', async (r) => {
    await p.goto(URL_APP); await p.waitForTimeout(2500);
    const hayBienvenida = await visible(p.getByRole('dialog'));
    r.notas.push('Sale «Así funciona» la primera vez: ' + (hayBienvenida ? 'sí' : 'no'));
    await medirYCapturar(r, 'a', 'a-al-abrir');
    if (hayBienvenida) await p.getByRole('button', { name: 'Cerrar', exact: true }).tap();
    await p.waitForTimeout(500);
    const mapa = p.getByRole('main', { name: /Mapa de San Juan del Río/ });
    const v = { mapa: await visible(mapa), menu: await visible(p.getByRole('button', { name: 'Menú de rutas' })), buscar: await visible(p.getByRole('button', { name: '¿A dónde quieres ir?' })), paradas: await visible(p.getByRole('button', { name: 'Ver paradas de la ruta elegida' })), dialogo: await visible(p.getByRole('dialog'), 300) };
    const ok0 = !r.desborde;
    r.ok = true;
    const m = await medirYCapturar(r, 'a', 'a-inicio-sin-bienvenida');
    const cuadro = await mapa.first().boundingBox();
    const ocupa = Math.round(100 * cuadro.width * cuadro.height / (m.W * m.H));
    const ch = await chequeoTextos(r, 'a'); acumular('a', ch);
    r.vio = `mapa ${v.mapa ? 'sí' : 'NO'} (ocupa ${ocupa} %), ☰ ${v.menu ? 'sí' : 'NO'}, «¿A dónde quieres ir?» ${v.buscar ? 'sí' : 'NO'}, botón de paradas ${v.paradas ? 'sí' : 'NO'}, bienvenida cerrada ${!v.dialogo ? 'sí' : 'NO'}; pantalla ${m.W}×${m.H}, scroll de lado ${m.scrollLado}, de alto ${m.scrollAlto}`;
    r.ok = ok0 && !r.desborde && v.mapa && v.menu && v.buscar && v.paradas && !v.dialogo && m.scrollLado <= 0 && m.scrollAlto <= 0 && ocupa >= 99;
    // Un usuario sigue con la app abierta; para que el camión exista a una hora con servicio se reabre con la hora de la demo.
    await p.goto(URL_APP + '?hora=10:15'); await p.waitForTimeout(2200); await cerrarBienvenida();
  });

  // ───── b) ☰: icono junto a «SJDR Bus» y elegir R1 ─────
  await paso('b', 'Abre ☰: icono nuevo junto a «SJDR Bus»; elige la R1', async (r) => {
    r.ok = true;
    await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰'); await p.waitForTimeout(800);
    const ico = await p.evaluate(() => {
      const img = document.querySelector('#hoja .hoja-cabeza img'), h1 = document.querySelector('#hoja h1.nombre');
      if (!img || !h1) return null;
      const a = img.getBoundingClientRect(), t = h1.getBoundingClientRect();
      return { carga: img.complete && img.naturalWidth > 0, w: Math.round(a.width), h: Math.round(a.height), izq: a.right <= t.left + 2, mismaFila: Math.abs((a.top + a.height / 2) - (t.top + t.height / 2)) < 20, titulo: h1.textContent.trim(), src: img.getAttribute('src') };
    });
    r.notas.push('Icono en el menú: ' + JSON.stringify(ico));
    await medirYCapturar(r, 'b', 'b-menu-abierto');
    const r1 = p.getByLabel('Las rutas').getByRole('button', { name: /^R1: / });
    r.notas.push('Tarjeta: ' + (await r1.first().getAttribute('aria-label')));
    await dedo(r1, 'tarjeta R1'); await p.waitForTimeout(900);
    const enc = await texto(p.locator('#encabezado-ruta'));
    await medirYCapturar(r, 'b', 'b-ruta-elegida');
    const ch = await chequeoTextos(r, 'b'); acumular('b', ch);
    r.vio = `icono ${ico ? (ico.carga ? 'cargado' : 'NO carga') + ` ${ico.w}×${ico.h}, a la izquierda de «${ico.titulo}» en la misma fila: ${ico.izq && ico.mismaFila ? 'sí' : 'NO'}` : 'NO existe'}; tras tocar R1, encabezado «${enc}»`;
    r.ok = r.ok && !!ico && ico.carga && ico.izq && ico.mismaFila && ico.titulo === 'SJDR Bus' && /R1/.test(enc) && !ch.enVivo;
  });

  // ───── c) Panel de la ruta ─────
  await paso('c', 'Panel de la ruta: paradas en línea vertical con nombre, SIN códigos P-xxxx; «¿Cómo obtenemos el trazo?» y ESTIMADO junto al trazo', async (r) => {
    r.ok = true;
    const info = await p.evaluate(() => {
      const li = [...document.querySelectorAll('#detalle-datos .linea-paradas li')];
      const nodos = li.map((x) => x.querySelector('.pf-nodo')).filter(Boolean).map((n) => n.getBoundingClientRect());
      const nombres = li.map((x) => (x.querySelector('.pf-nombre') || {}).textContent || '');
      const izq = nodos.map((n) => Math.round(n.left + n.width / 2));
      const tops = nodos.map((n) => n.top);
      return { n: li.length, conNombre: nombres.filter((t) => t.trim().length > 2).length, mismaColumna: new Set(izq).size === 1, apilados: tops.every((t, i) => i === 0 || t > tops[i - 1]), primeros: nombres.slice(0, 3), encabezadoRepetido: /Paradas en orden/i.test(document.querySelector('#detalle-datos').innerText) };
    });
    r.notas.push('Lista: ' + JSON.stringify(info));
    const cuerpo = p.locator('#hoja .hoja-cuerpo');
    await cuerpo.evaluate((e) => { e.scrollTop = 0; });
    await inyectar('P-3107');
    await medirYCapturar(r, 'c', 'c-panel-ruta-arriba');
    const ch = await chequeoTextos(r, 'c-panel'); acumular('c', ch);
    await quitarInyectado();
    // Enlace del trazo
    const enlace = p.getByRole('button', { name: '¿Cómo obtenemos el trazo?' });
    const hayEnlace = await visible(enlace, 800);
    const pillTxt = await texto(p.locator('#detalle-datos .trazo-pill'));
    let explica = '';
    if (hayEnlace) {
      await dedo(enlace, '¿Cómo obtenemos el trazo?'); await p.waitForTimeout(400);
      explica = await texto(p.locator('#trazo-texto'));
      await medirYCapturar(r, 'c', 'c-trazo-explicado');
    }
    const ch2 = await chequeoTextos(r, 'c-trazo'); acumular('c', ch2);
    await p.locator('#detalle-datos .linea-paradas').first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await medirYCapturar(r, 'c', 'c-lista-paradas');
    r.vio = `${info.n} paradas en línea vertical (misma columna ${info.mismaColumna}, apiladas ${info.apilados}, con nombre ${info.conNombre}); encabezado «Paradas en orden» ${info.encabezadoRepetido ? 'AÚN SALE' : 'ya no sale'}; códigos P-xxxx visibles: ${ch.codigo || ch2.codigo ? 'SÍ' : 'no'}; pastilla del trazo «${pillTxt}»; enlace ${hayEnlace ? 'sí' : 'NO'}; explicación: «${explica.slice(0, 160)}»`;
    r.ok = r.ok && info.n > 5 && info.conNombre === info.n && info.mismaColumna && info.apilados && !info.encabezadoRepetido && !ch.codigo && !ch2.codigo && hayEnlace && /ESTIMADO/.test(pillTxt) && /ESTIMADO/.test(explica) && explica.length > 40;
    estado.nParadas = info.n;
  });

  // ───── d) Ficha de parada ─────
  await paso('d', 'Toca una parada: ficha con mini iconos (5/N, flecha, R1), «≈ N min» grande, ESTIMADO y EJEMPLO; «¿Cómo se calcula?» → «Sale un camión cada…»', async (r) => {
    r.ok = true;
    const fila = p.locator('#detalle-datos .parada-fila[data-orden="5"]');
    r.notas.push('Parada tocada: ' + (await fila.first().getAttribute('aria-label')));
    await dedo(fila, 'Parada 5 de la lista'); await p.waitForTimeout(900);
    const ficha = p.getByRole('region', { name: 'Estimado de la parada' });
    if (!(await visible(ficha))) throw new Error('no apareció la ficha de la parada');
    await inyectar('P-3107');
    const m = await medirYCapturar(r, 'd', 'd-ficha-parada');
    const ch = await chequeoTextos(r, 'd'); acumular('d', ch);
    await quitarInyectado();
    const f = await p.evaluate(() => {
      const c = document.querySelector('#ficha-est');
      const q = (s) => c.querySelector(s);
      const num = q('.proximo-num b');
      return { orden: (q('.mini-orden b') || {}).textContent, sentido: q('.mini-sentido') ? q('.mini-sentido').dataset.sentido + (q('.mini-sentido svg') ? ' (con flecha)' : ' (sin dibujo)') : null, insignia: (q('.mini-insignia') || {}).textContent,
        numPx: num ? parseFloat(getComputedStyle(num).fontSize) : 0, minTxt: q('.proximo-num') ? q('.proximo-num').innerText.replace(/\s+/g, ' ') : null, data: (q('[data-proximo]') || {}).dataset ? q('[data-proximo]').dataset.proximo : null,
        chips: [...c.querySelectorAll('.proximo-chips .px-chip')].map((x) => x.textContent), anim: !!q('.proximo-anim .px-bus'), texto: c.innerText.replace(/\s+/g, ' '), nombre: (q('.ficha-est-titulo b') || {}).textContent };
    });
    r.notas.push('Ficha: ' + JSON.stringify({ ...f, texto: undefined }));
    // zonas táctiles de los dos enlaces
    const zona = async (id) => { const bx = await p.locator('#' + id).first().boundingBox().catch(() => null); return bx ? { w: Math.round(bx.width), h: Math.round(bx.height) } : null; };
    const zf = await zona('boton-formula'), zm = await zona('boton-mueve');
    r.notas.push(`Zona táctil «¿Cómo se calcula?»: ${JSON.stringify(zf)}; «¿Qué lo mueve?»: ${JSON.stringify(zm)}`);
    estado.data5 = f.data;
    // «¿Cómo se calcula?» → «Sale un camión cada…»
    const antes = await p.locator('#formula-texto').count();
    await dedo(p.getByRole('button', { name: '¿Cómo se calcula?' }), '¿Cómo se calcula?'); await p.waitForTimeout(500);
    const formula = await texto(p.locator('#formula-texto'));
    await medirYCapturar(r, 'd', 'd-formula');
    r.notas.push('Aspereza: «Sale un camión cada…» sin deslizar la ficha por dentro: ' + JSON.stringify(await cabeEnFicha('.formula-frec')));
    const ch2 = await chequeoTextos(r, 'd-formula'); acumular('d', ch2);
    const fuera = !/Sale un camión cada/.test(f.texto);
    r.vio = `ficha de «${f.nombre}»: ${f.orden}, sentido ${f.sentido}, ${f.insignia}; «${f.minTxt}» (${f.numPx} px); chips ${JSON.stringify(f.chips)}; «Sale un camión cada…» antes de tocar: ${fuera ? 'no (bien)' : 'SÍ (debería ir dentro)'}; dentro de «¿Cómo se calcula?»: «${formula.slice(0, 200)}»`;
    r.ok = r.ok && !!f.orden && new RegExp('^5/\\d+$').test(f.orden) && /IDA/.test(f.sentido || '') && /R1/.test(f.insignia || '') && /≈\s*\d+\s*min/.test(f.minTxt || '') && f.numPx >= 28
      && f.chips.includes('ESTIMADO') && f.chips.includes('EJEMPLO') && f.anim && antes === 0 && fuera && /Sale un camión cada/.test(formula)
      && !!zf && !!zm && zf.h >= 44 && zm.h >= 44 && !ch.codigo && !ch2.codigo
      && !/parada 5 de|\bIda\b/i.test(f.texto.replace(/Sale un camión[^.]*\./, ''));
    if (!(zf && zm && zf.h >= 44 && zm.h >= 44)) r.notas.push('FALLA zona táctil: se exigen ≥ 44 px de alto');
  });

  // ───── e) Camión del mapa ─────
  await paso('e', 'Cierra la ficha y toca el camión del mapa: ficha compacta (ajuste 4): mosaico con halo, «Próxima parada», «≈ N min» y «parada N de M · R1 → destino»; explicación solo tras «¿Qué lo mueve?»; sin «EN VIVO»', async (r) => {
    r.ok = true;
    await dedo(p.locator('#cerrar-ficha-est'), '✕ de la ficha'); await p.waitForTimeout(600);
    if (await visible(p.getByRole('region', { name: 'Estimado de la parada' }), 300)) throw new Error('la ficha no se cerró con su ✕');
    await congelar();   // medición: que el camión no se mueva entre mirar y tocar
    // Si el menú quedó abierto (teléfono), el usuario lo cierra con su ✕.
    if (await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'))) { await dedo(p.getByRole('button', { name: 'Cerrar el menú' }), '✕ del menú'); await p.waitForTimeout(1300); }
    await p.waitForTimeout(800);
    const camion = p.locator('.bus-mapa');
    const hay = await visible(camion, 3000);
    await medirYCapturar(r, 'e', 'e-mapa-con-camion');
    if (!hay) throw new Error('no se ve ningún camión en el mapa a las 10:15');
    const vis = await p.evaluate(() => { const e = document.querySelector('.bus-mapa'); const m = e.querySelector('.bus-mosaico-mapa'), ro = e.querySelector('.bus-rotulo'); return { rotulo: ro ? ro.textContent.trim() : null, fondo: m ? getComputedStyle(m).backgroundColor : null }; });
    const rgb = (vis.fondo || '').match(/\d+/g) || [];
    const verde = rgb.length >= 3 && +rgb[1] > +rgb[0] && +rgb[1] > +rgb[2];
    r.notas.push(`Camión del mapa: pastilla «${vis.rotulo}», mosaico ${vis.fondo} (${verde ? 'verde' : 'NO verde'})`);
    await dedo(camion, 'camión del mapa'); await p.waitForTimeout(900);
    const ficha = p.getByRole('region', { name: 'Estimado de la parada' });
    if (!(await visible(ficha))) throw new Error('no se abrió la ficha del camión');
    await inyectar('EN VIVO');
    await medirYCapturar(r, 'e', 'e-ficha-camion');
    const ch = await chequeoTextos(r, 'e'); acumular('e', ch);
    await quitarInyectado();
    const f = await p.evaluate(() => { const c = document.querySelector('#ficha-est'); const pr = c.querySelector('.cam'); return { pct: pr ? pr.dataset.pct : null, halo: !!c.querySelector('.cam-celda .cam-halo'), mosaico: !!c.querySelector('.cam-celda .bus-mosaico svg'), barra: !!c.querySelector('.prog, .prog-pista, .prog-num, .prog-bus'), nMGrande: [...c.querySelectorAll('*')].some((x) => !x.children.length && /^\d+\/\d+$/.test(x.textContent.trim())), pie: (c.querySelector('.cam-pie') || {}).innerText, rotulo: (c.querySelector('.cam-rotulo') || {}).textContent, nombre: (c.querySelector('.cam-nombre') || {}).textContent, parada: pr ? pr.dataset.parada : null, mueveVisible: !!c.querySelector('#mueve-texto'), chips: [...c.querySelectorAll('.cam-chips .etiqueta')].map((x) => x.textContent), alto: Math.round(c.getBoundingClientRect().height), sinScroll: c.scrollHeight <= c.clientHeight + 1 }; });
    r.notas.push('Ficha del camión (antes de «¿Qué lo mueve?»): ' + JSON.stringify(f));
    // Ajuste 4: «≈ N min» y «Próxima parada» + nombre, ESTIMADO a la vista, todo dentro de la ficha.
    const px = await p.evaluate(() => { const c = document.querySelector('#ficha-est'), x = c.querySelector('.cam-prox'); if (!x) return null; const rx = x.getBoundingClientRect(), rc = c.getBoundingClientRect(); return { txt: x.innerText.replace(/\s+/g, ' ').trim(), chips: [...x.querySelectorAll('.etiqueta')].map((e) => e.textContent), dentro: rx.left >= rc.left - 0.5 && rx.right <= rc.right + 0.5 && x.scrollWidth <= x.clientWidth + 1 }; });
    const proxOk = !!px && /^(≈ \d+ min|menos de 1 min)/.test(px.txt) && px.chips.includes('ESTIMADO') && px.dentro && !/EN VIVO/i.test(px.txt) && f.rotulo === 'Próxima parada' && !!f.nombre;
    r.notas.push('«≈ N min»: ' + (px ? '«' + px.txt + '»' : 'NO EXISTE') + (proxOk ? '' : ' (FALLA)'));
    estado.pctBus = f.pct;
    await dedo(p.getByRole('button', { name: '¿Qué lo mueve?' }), '¿Qué lo mueve?'); await p.waitForTimeout(500);
    const mueve = await texto(p.locator('#mueve-texto'));
    await medirYCapturar(r, 'e', 'e-que-lo-mueve');
    r.notas.push('Aspereza: texto de «¿Qué lo mueve?» sin deslizar la ficha por dentro: ' + JSON.stringify(await cabeEnFicha('#mueve-texto p:last-child')));
    const ch2 = await chequeoTextos(r, 'e-mueve'); acumular('e', ch2);
    r.vio = `camión con «${vis.rotulo}», mosaico ${verde ? 'verde' : 'NO verde'}; ficha de ${f.alto} px: mosaico con halo ${f.halo ? 'sí' : 'NO'}, «${f.rotulo}: ${(f.nombre || '').slice(0, 30)}», ${px ? px.txt : 'sin tiempo'}, pie «${(f.pie || '').replace(/\s+/g, ' ')}», barra ${f.barra ? 'SÍ (no debe)' : 'no (bien)'}, «N/M» grande ${f.nMGrande ? 'SÍ (no debe)' : 'no (bien)'}, sin scroll interno ${f.sinScroll}; explicación visible antes de tocar: ${f.mueveVisible ? 'SÍ' : 'no (bien)'}; tras «¿Qué lo mueve?»: «${mueve.slice(0, 140)}»; «EN VIVO»: ${ch.enVivo || ch2.enVivo ? 'APARECE' : 'no aparece'}`;
    r.ok = r.ok && hay && /R1\s*·\s*ESTIMADO/.test(vis.rotulo || '') && verde && f.halo && f.mosaico && !f.barra && !f.nMGrande && f.sinScroll && /^parada \d+ de \d+ · R1 → .+/.test((f.pie || '').replace(/\s+/g, ' ').trim()) && !f.mueveVisible && f.chips.includes('ESTIMADO') && /posición calculada/.test(mueve) && !ch.enVivo && !ch2.enVivo && proxOk;
  });

  // ───── f) Calcula tu ruta ─────
  await paso('f', '«Calcula tu ruta»: «centro» → destino de la lista → tu parada → indicaciones compactas → ruta con iconos y siguiente camión, sin scroll', async (r) => {
    r.ok = true;
    await dedo(p.locator('#cerrar-ficha-est'), '✕ de la ficha'); await p.waitForTimeout(500);
    await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir?'); await p.waitForTimeout(800);
    const campo = p.getByRole('textbox', { name: /Destino|A dónde/ });
    if (!(await visible(campo))) throw new Error('no se ve el campo de destino');
    await medirYCapturar(r, 'f', 'f-calcula-abierta');
    await dedo(campo, 'campo de destino');
    await p.keyboard.type('centro', { delay: 60 }); await p.waitForTimeout(600);
    const lugares = p.locator('#modo-calcula .calc-lugar');
    const nLug = await lugares.count();
    r.notas.push(`Lugares ofrecidos para «centro»: ${nLug}`);
    await medirYCapturar(r, 'f', 'f-escrito-centro');
    if (!nLug) throw new Error('«centro» no ofrece ningún lugar');
    const primero = await texto(lugares.first());
    await dedo(lugares.filter({ hasText: /Inicio o fin de ruta/ }).or(lugares).first(), 'lugar de la lista'); await p.waitForTimeout(800);
    await medirYCapturar(r, 'f', 'f-lugar-elegido');
    const parada = p.locator('#modo-calcula .calc-parada');
    const txtParada = await texto(parada);
    await dedo(parada, 'Tu parada'); await p.waitForTimeout(500);
    await medirYCapturar(r, 'f', 'f-parada-tocada');
    const tarjetas = p.locator('#modo-calcula button.calc-ruta:not(.no)');
    const nRutas = await tarjetas.count();
    const rutasTxt = await tarjetas.evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ')));
    r.notas.push(`Rutas que pasan por la parada: ${nRutas}: ${JSON.stringify(rutasTxt.map((t) => t.slice(0, 50)))}`);
    if (!nRutas) throw new Error('la parada no ofrece ninguna ruta directa');
    const ideal = tarjetas.filter({ hasText: /(^|\s)R1\s/ });
    const elegida = (await ideal.count()) ? ideal : tarjetas;
    const txtRuta = await texto(elegida);
    await dedo(elegida, 'ruta recomendada'); await p.waitForTimeout(1200);
    // Lo que el usuario ve justo al tocar la ruta (la maqueta la lleva al mapa con la ficha de su parada)
    const tras = await p.evaluate(() => ({ hojaAbierta: !document.querySelector('#hoja').classList.contains('cerrada'), ficha: !document.querySelector('#ficha-est').hidden, fichaProximo: (document.querySelector('#ficha-est [data-proximo]') || {}).dataset ? document.querySelector('#ficha-est [data-proximo]').dataset.proximo : null }));
    r.notas.push('Justo tras tocar la ruta: ' + JSON.stringify(tras));
    await medirYCapturar(r, 'f', 'f-tras-tocar-ruta');
    // Si la hoja se cerró, el usuario la vuelve a abrir como sabe (el botón «¿A dónde quieres ir?») para ver su resultado
    if (!tras.hojaAbierta) { await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir? (reabrir)'); await p.waitForTimeout(800); }
    // Sin scroll DEL USUARIO (ajuste 1, ronda 2): la hoja se queda abierta y se desplaza sola al resultado.
    // Ya no se fuerza scrollTop 0 (eso deshacía el desplazamiento de la app); se espera a que termine el desplazamiento suave.
    await p.waitForTimeout(900);
    const m = await medirYCapturar(r, 'f', 'f-ruta-elegida');
    const vista = await p.evaluate(() => {
      const cu = document.querySelector('#hoja .hoja-cuerpo').getBoundingClientRect(); const H = innerHeight;
      const dentro = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return { top: Math.round(r.top), bottom: Math.round(r.bottom), completo: r.top >= cu.top - 1 && r.bottom <= Math.min(cu.bottom, H) + 1 }; };
      const sig = document.querySelector('.calc-sig [data-proximo]');
      const sg = document.querySelector('.calc-sig'); const faltaScroll = sg ? Math.max(0, Math.round(sg.getBoundingClientRect().bottom - Math.min(cu.bottom, H))) : null;
      return { faltaScroll, cuerpo: { top: Math.round(cu.top), bottom: Math.round(cu.bottom) }, H, ruta: dentro('[data-r="ruta-recomendada"]'), sig: dentro('.calc-sig'), pasos: dentro('.calc-pasos'), proximo: sig ? sig.dataset.proximo : null, iconos: document.querySelectorAll('[data-r="ruta-recomendada"] .calc-iconos li').length, nPasos: document.querySelectorAll('.calc-pasos li').length, pasosAlto: (document.querySelector('.calc-pasos') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height };
    });
    r.notas.push('Vista de la hoja con la ruta elegida (sin scroll del usuario): ' + JSON.stringify(vista));
    const pag = await pagina();
    const ch = await chequeoTextos(r, 'f'); acumular('f', ch);
    const porCapturar = /Dato por capturar/i.test(await texto(p.locator('.calc-sig'))) && vista.proximo == null;
    const sigOk = vista.proximo != null || porCapturar;
    r.vio = `lugar «${primero.slice(0, 40)}» → parada «${txtParada.slice(0, 70)}» → ruta «${txtRuta.slice(0, 60)}»; indicaciones: ${vista.nPasos} pasos (${Math.round(vista.pasosAlto)} px de alto); iconos de la ruta ${vista.iconos}; siguiente camión: ${vista.proximo != null ? '≈ ' + vista.proximo + ' min (data-proximo)' : porCapturar ? '«Dato por capturar» (válido)' : 'NO aparece'}; ruta recomendada visible sin scroll: ${vista.ruta ? vista.ruta.completo : 'no existe'}; siguiente camión sin scroll: ${vista.sig ? vista.sig.completo : 'no existe'} (faltan ${vista.faltaScroll} px de scroll para verlo completo)`;
    r.ok = r.ok && sigOk && !!vista.ruta && vista.ruta.top >= vista.cuerpo.top - 1 && !!vista.sig && vista.sig.completo && vista.iconos >= 3 && !ch.codigo && !ch.enVivo;
    estado.f = { ruta: txtRuta, proximo: vista.proximo };
  });
}

// ═════════ CORRIDA 1: iPhone 13 (390 × 844) ═════════
{
  const { c, pg } = await nuevoContexto(IPHONE, '390'); p = pg; ETQ = '';
  await recorrido();
  await c.close();
}

if (DEFECTO) {
  console.log('\n════════ MODO DEFECTO (lección 15) ════════');
  const get = (id) => resultados.find((x) => x.paso === id);
  const c = get('c'), e = get('e');
  console.log(`Paso c con «P-3107» inyectado: ${c.ok ? 'PASA (MAL: la prueba no mide nada)' : 'FALLA (bien)'}; notas con CÓDIGO: ${c.notas.filter((n) => /CÓDIGO/.test(n)).length}`);
  console.log(`Paso e con «EN VIVO» inyectado: ${e.ok ? 'PASA (MAL: la prueba no mide nada)' : 'FALLA (bien)'}; notas con «EN VIVO»: ${e.notas.filter((n) => /EN VIVO/.test(n)).length}`);
  const bien = !c.ok && !e.ok;
  console.log(bien ? 'DEFECTO DETECTADO: las dos comprobaciones fallan con el defecto puesto.' : 'DEFECTO NO DETECTADO.');
  await b.close();
  process.exit(bien ? 0 : 1);
}

// ═════════ g) CONSISTENCIA (lección 3): el mismo dato se ve igual en todas partes ═════════
const cargarVm = (rel, nombre) => { const w = {}; vm.runInNewContext(readFileSync(join(raiz, rel), 'utf8'), { window: w }); return w[nombre]; };
const DATOS = cargarVm('datos/rutas-trazos.js', 'SJDR_RUTAS');
const sinAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const C = { filas: [], diferencias: [], datos: {} };
const nu = (x) => (x == null || x === '' ? null : Number(x));
// Compara NÚMEROS, no cadenas («0 a 31» vs «0–31» daba falsos positivos); tol = diferencia permitida.
const fila = (tema, a, b, nota = '', tol = 0) => {
  const na = nu(a), nb = nu(b);
  const ok = na != null && nb != null && Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= tol;
  C.filas.push({ tema, a, b, tol, igual: ok, nota }); if (!ok) C.diferencias.push(`${tema}: ${a} ≠ ${b}`);
  console.log(`${ok ? '=' : '≠'} ${tema}: ${a} | ${b}${tol ? ` (tol ${tol})` : ''}${nota ? '  — ' + nota : ''}`);
  return ok;
};

await paso('g', 'CONSISTENCIA (lección 3): data-proximo de la ficha = el de Calcula (misma ruta, sentido, parada, hora); % de la barra = posición del camión en el mapa', async (r) => {
  r.ok = true;
  const { c, pg } = await nuevoContexto(IPHONE, 'g'); p = pg;
  try {
    await p.goto(URL_APP + '?hora=10:15'); await p.waitForTimeout(2200); await cerrarBienvenida(); await congelar();
    // Camino del usuario por Calcula hasta una ruta
    await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir?'); await p.waitForTimeout(700);
    await dedo(p.getByRole('textbox', { name: /Destino|A dónde/ }), 'destino'); await p.keyboard.type('centro', { delay: 50 }); await p.waitForTimeout(500);
    await dedo(p.locator('#modo-calcula .calc-lugar').filter({ hasText: /Inicio o fin de ruta/ }).or(p.locator('#modo-calcula .calc-lugar')).first(), 'lugar'); await p.waitForTimeout(700);
    const nombreParada = await texto(p.locator('#modo-calcula .calc-parada b'));
    await dedo(p.locator('#modo-calcula .calc-parada'), 'Tu parada'); await p.waitForTimeout(400);
    const tarjetas = p.locator('#modo-calcula button.calc-ruta:not(.no)');
    const ideal = tarjetas.filter({ hasText: /(^|\s)R1\s/ });
    const tarj = (await ideal.count()) ? ideal : tarjetas;
    const insignia = ((await texto(tarj)).match(/^([A-Z]+\d+)/) || [])[1];
    await dedo(tarj, 'ruta'); await p.waitForTimeout(1000);
    C.datos.fichaAlTocarRuta = await p.locator('#ficha-est [data-proximo]').first().getAttribute('data-proximo').catch(() => null);
    if (await p.evaluate(() => document.querySelector('#hoja').classList.contains('cerrada'))) { await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir? (reabrir)'); await p.waitForTimeout(800); }
    const calcSig = await p.locator('.calc-sig [data-proximo]').first().getAttribute('data-proximo').catch(() => null);
    const fichaTxt = await texto(p.locator('.calc-ficha'));
    const sentidoCalc = (fichaTxt.match(/Sentido\s*(IDA|REGRESO)/) || [])[1];
    const calcRango = await p.locator('.calc-sig .proximo').first().evaluate((e) => 'Puede variar de ' + e.dataset.rangoMin + ' a ' + e.dataset.rangoMax + ' min');
    await cap('g-calcula-ruta');
    C.datos.calcula = { insignia, sentido: sentidoCalc, parada: nombreParada, data_proximo: calcSig, rango: calcRango };
    console.log('Calcula dice:', JSON.stringify(C.datos.calcula));
    // Qué parada es (orden) en los datos de ese sentido, por nombre
    const ruta = DATOS.rutas.find((x) => x.insignia === insignia);
    const par = ruta.sentidos[sentidoCalc].paradas;
    const objetivo = sinAcento(nombreParada);
    const hallada = par.find((x) => sinAcento(x.nombre) === objetivo) || par.find((x) => objetivo.includes(sinAcento(x.nombre)) || sinAcento(x.nombre).includes(objetivo));
    if (!hallada) throw new Error(`no se encontró la parada «${nombreParada}» en ${insignia} ${sentidoCalc}`);
    C.datos.orden = hallada.orden;
    // La ficha de esa MISMA parada, por los toques del usuario: pestaña Rutas → (ruta ya elegida) → sentido → fila
    await dedo(p.locator('#pestana-rutas'), 'pestaña Rutas'); await p.waitForTimeout(500);
    if (await visible(p.locator('#selector-visual'), 300)) await dedo(p.getByLabel('Las rutas').getByRole('button', { name: new RegExp('^' + insignia + ': ') }), 'tarjeta de la ruta');
    await p.waitForTimeout(600);
    const marcado = await p.evaluate(() => (document.querySelector('input[name=sentido]:checked') || {}).value);
    if ((marcado === 'vuelta') !== (sentidoCalc === 'REGRESO')) { await dedo(p.locator(`#segmento label:has(input[value="${sentidoCalc === 'REGRESO' ? 'vuelta' : 'ida'}"])`), 'sentido'); await p.waitForTimeout(600); }
    await dedo(p.locator(`#detalle-datos .parada-fila[data-orden="${hallada.orden}"]`), 'fila de la parada'); await p.waitForTimeout(800);
    const fichaData = await p.locator('#ficha-est [data-proximo]').first().getAttribute('data-proximo');
    const fichaCab = await texto(p.locator('#ficha-est .ficha-minis')); const fichaNom = await texto(p.locator('#ficha-est .ficha-est-titulo b'));
    const fichaRango = await p.locator('#ficha-est .proximo').first().evaluate((e) => 'Puede variar de ' + e.dataset.rangoMin + ' a ' + e.dataset.rangoMax + ' min');
    const horaApp = await p.evaluate(() => window.SJDR_APP.RELOJ.hhmm());
    await cap('g-ficha-misma-parada');
    C.datos.ficha = { nombre: fichaNom, cab: fichaCab, data_proximo: fichaData, rango: fichaRango, hora_app: horaApp };
    console.log('La ficha dice:', JSON.stringify(C.datos.ficha));
    fila(`${insignia} ${sentidoCalc} parada ${hallada.orden} («${fichaNom}») a las ${horaApp}: data-proximo de la ficha vs de Calcula`, fichaData, calcSig, 'mismo componente SJDR_PROXIMO; reloj de la demo en los dos');
    // Desde el ajuste 1 (ronda 2), elegir ruta ya no abre la ficha sola (la hoja se queda); solo se compara si se abrió.
    if (C.datos.fichaAlTocarRuta != null) fila('data-proximo: ficha que se abre sola al tocar la ruta en Calcula vs el de Calcula', C.datos.fichaAlTocarRuta, calcSig);
    else console.log('Elegir ruta ya no abre la ficha sola: comparación «ficha que se abre sola» no aplica.');
    const rg = (t) => (t.match(/(\d+)\D+(\d+)\s*min/) || []).slice(1).map(Number);
    const [f1, f2] = rg(fichaRango), [c1, c2] = rg(calcRango);
    fila('Rango «Puede variar de A a B min»: mínimo ficha vs Calcula', f1, c1);
    fila('Rango «Puede variar de A a B min»: máximo ficha vs Calcula', f2, c2);
    fila('Nombre de la parada: Calcula vs ficha (comparado sin acentos ni mayúsculas, 1 = igual)', sinAcento(nombreParada) === sinAcento(fichaNom) || sinAcento(fichaNom).includes(sinAcento(nombreParada)) ? 1 : 0, 1);

    // % de la barra del camión vs posición del camión en el mapa (reloj congelado)
    await dedo(p.locator('#cerrar-ficha-est'), '✕ ficha'); await p.waitForTimeout(400);
    if (await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'))) { await dedo(p.getByRole('button', { name: 'Cerrar el menú' }), '✕ menú'); await p.waitForTimeout(1300); }
    await p.waitForTimeout(800);
    const nCam = await p.locator('.bus-mapa').count();
    C.datos.camiones = nCam;
    if (!nCam) throw new Error('no hay camión en el mapa para comparar');
    await dedo(p.locator('.bus-mapa').first(), 'camión'); await p.waitForTimeout(900);
    const pct = await p.locator('#ficha-est .cam').first().getAttribute('data-pct');
    const pctTxt = (((await texto(p.locator('#ficha-est .cam-pie'))).match(/parada (\d+) de (\d+)/) || [])).slice(1, 3).join('/');
    const paradaBarra = await p.locator('#ficha-est .cam').first().getAttribute('data-parada');
    const medida = await p.evaluate((pct) => {
      const A = window.SJDR_APP, f = Number(pct) / 100;
      const infos = A.bus.infos();
      const todos = A.bus.estado();
      // Posición del marcador que tocó el usuario: el más cercano a la fracción de la barra
      const esperado = A.bus.posicion(f); const pe = A.mapa.latLngToContainerPoint(esperado);
      const marcadores = [...document.querySelectorAll('.bus-mapa')].map((e) => { const r = e.getBoundingClientRect(), m = document.querySelector('#mapa').getBoundingClientRect(); return { x: r.left + r.width / 2 - m.left, y: r.top + r.height / 2 - m.top }; });
      const dist = marcadores.map((m) => Math.hypot(m.x - pe.x, m.y - pe.y));
      return { fracciones: todos.map((t) => Math.round(t.fraccion * 1000) / 10), infoPct: infos.map((i) => Math.round(i.fraccion * 100)), siguiente: infos.map((i) => i.siguiente), distMinPx: Math.round(Math.min(...dist) * 10) / 10, n: infos.length };
    }, pct);
    C.datos.camion = { pct, pctTxt, paradaBarra, ...medida };
    console.log('Camión:', JSON.stringify(C.datos.camion));
    fila('Parada de la ficha (data-parada) vs la que se lee en la línea «parada N de M»', Number(paradaBarra), Number(String(pctTxt).split('/')[0]));
    fila('% de la barra vs % del camión según bus.infos() (el mismo que mueve el marcador), tolerancia 1', pct, medida.infoPct.find((x) => Math.abs(x - Number(pct)) <= 1) ?? medida.infoPct[0], '', 1);
    fila('Distancia en px entre el camión dibujado en el mapa y el punto del trazo al % de la barra', medida.distMinPx, 0, 'tolerancia 3 px', 3);
    const sigInfo = medida.siguiente[medida.infoPct.indexOf(medida.infoPct.find((x) => Math.abs(x - Number(pct)) <= 1))] ?? medida.siguiente[0];
    fila('«Va en la parada N»: N de la barra vs la última que pasó según bus.infos() (siguiente − 1)', Number(paradaBarra), Math.max(1, sigInfo - 1));
    r.vio = `${insignia} ${sentidoCalc} parada ${hallada.orden}: ficha ≈ ${fichaData} min vs Calcula ≈ ${calcSig} min; camión: barra ${pct} %, a ${medida.distMinPx} px del punto del trazo al ${pct} %; ${C.filas.filter((x) => x.igual).length} iguales, ${C.diferencias.length} diferencias`;
    r.ok = C.diferencias.length === 0;
  } finally { await c.close(); }
});

// Barrido de las 84 ruta-sentidos: conteo de paradas del detalle y de la lista vs datos; tarjeta, chip y encabezado vs datos
await paso('g2', 'CONSISTENCIA (datos): conteo de paradas por sentido (detalle y lista del menú), tarjetas, chip y encabezado de las 42 rutas vs datos/rutas-trazos.js', async (r) => {
  r.ok = true;
  const { c, pg } = await nuevoContexto(IPHONE, 'g2'); p = pg;
  try {
    await p.goto(URL_APP); await p.waitForTimeout(2200); await cerrarBienvenida();
    const barrido = await p.evaluate(async (DATOS) => {
      const salida = { dif: [], n: 0, tarjetas: { n: 0, dif: [] } };
      for (const r of DATOS.rutas) {
        const tarj = document.querySelector(`#tarjetas [data-ruta="${r.route_id}"]`);
        salida.tarjetas.n++;
        if (!tarj || !(tarj.getAttribute('aria-label') || '').startsWith(`${r.insignia}: ${r.nombre}`)) salida.tarjetas.dif.push(`${r.route_id}: «${tarj && tarj.getAttribute('aria-label')}» vs «${r.insignia}: ${r.nombre}»`);
        for (const k of ['IDA', 'REGRESO']) {
          window.SJDR_APP.elegirRuta(r.route_id, k);
          await new Promise((ok) => setTimeout(ok, 20));
          const det = document.querySelector('#detalle-datos').innerText.replace(/\s+/g, ' ');
          const m = det.match(/(\d+)\s*paradas/);
          const ui = m ? Number(m[1]) : 0;
          const filas = document.querySelectorAll('#detalle-datos .parada-fila').length;
          const dato = (r.sentidos[k].paradas || []).length;
          const chip = document.querySelector('.chip-ruta').innerText.replace(/\s+/g, ' ');
          const enc = document.querySelector('#encabezado-ruta').innerText.replace(/\s+/g, ' ');
          const codigoVisible = /P-\d{3,}/.test(document.querySelector('#detalle-datos').innerText);
          salida.n++;
          if (ui !== dato || filas !== dato) salida.dif.push(`${r.insignia} ${k}: datos ${dato} | detalle ${ui} | filas ${filas}`);
          if (!chip.includes(r.insignia) || !chip.includes(r.nombre) || !enc.includes(r.insignia) || !enc.includes(r.nombre)) salida.dif.push(`${r.insignia} ${k}: chip/encabezado ≠ datos`);
          if (codigoVisible) salida.dif.push(`${r.insignia} ${k}: código P-xxxx visible en el detalle`);
        }
      }
      return salida;
    }, DATOS);
    C.barrido = barrido;
    const dif = barrido.dif.length + barrido.tarjetas.dif.length;
    barrido.dif.slice(0, 8).forEach((d) => console.log('   ≠ ' + d)); barrido.tarjetas.dif.slice(0, 8).forEach((d) => console.log('   ≠ ' + d));
    fila(`Conteo de paradas, chip, encabezado y sin códigos, ${barrido.n} ruta-sentidos y ${barrido.tarjetas.n} tarjetas: diferencias`, dif, 0);
    r.vio = `${barrido.n} ruta-sentidos y ${barrido.tarjetas.n} tarjetas revisados: ${dif} diferencias`;
    r.ok = dif === 0;
  } finally { await c.close(); }
});

// ═════════ CORRIDA 2: 320 × 640 (h) ═════════
{
  const { c, pg } = await nuevoContexto(IPHONE_320, '320'); p = pg; ETQ = '@320';
  nCap = 100;
  await recorrido();
  await c.close();
}
await paso('h', 'Ancho 320 px: sin desborde horizontal (scrollWidth ≤ 320) en las vistas de los pasos a, c, d, e y f', async (r) => {
  r.ok = true;
  for (const id of ['a', 'c', 'd', 'e', 'f']) {
    const ms = anchos[`@320${id}`] || [];
    if (!ms.length) { r.ok = false; r.notas.push(`${id}: sin medida (el paso no llegó a medirse a 320)`); continue; }
    const mal = ms.filter((m) => m.scrollLado > 0 || m.bodySW > 320 || m.cuerpoSW > 0 || m.maxDer > 320.5);
    r.notas.push(`${id}: ${ms.length} vistas (${ms.map((m) => `${m.vista}: sw ${m.W + m.scrollLado}, der ${m.maxDer}`).join('; ')})${mal.length ? ' → DESBORDE en ' + mal.map((m) => m.vista).join(', ') : ''}`);
    if (mal.length) r.ok = false;
  }
  const w = resultados.filter((x) => /@320$/.test(x.paso)).map((x) => `${x.paso} ${x.ok ? 'PASA' : 'FALLA'}`);
  r.vio = 'ancho de la ventana ' + (await Promise.resolve(320)) + ' px; los pasos repetidos a 320: ' + w.join(', ');
});

// ═════════ Cierre ═════════
writeFileSync(join(dirCap, 'consistencia.json'), JSON.stringify(C, null, 1));
console.log(`\nConsistencia: ${C.filas.filter((x) => x.igual).length} iguales, ${C.diferencias.length} diferencias`);
console.log(`Pantallas con código P-xxxx visible: ${todosTextos.codigo.length ? todosTextos.codigo.join(', ') : 'ninguna'}; con «EN VIVO»: ${todosTextos.enVivo.length ? todosTextos.enVivo.join(', ') : 'ninguna'}`);
const sinErr = errores.length === 0;
console.log('\n════════ RESUMEN ════════');
for (const r of resultados) console.log(`${r.ok ? 'PASA ' : 'FALLA'}  ${r.paso}) ${r.titulo}`);
console.log(`Errores de página/consola: ${errores.length}${errores.length ? ' → ' + errores.join(' / ') : ''}`);
const fallas = resultados.filter((r) => !r.ok).length + (sinErr ? 0 : 1) + (todosTextos.codigo.length || todosTextos.enVivo.length ? 1 : 0);
writeFileSync(join(dirCap, 'resultados.json'), JSON.stringify({ resultados, errores, anchos, todosTextos, estado }, null, 1));
console.log(fallas ? `FALLAN ${fallas}` : 'TODO PASÓ en WebKit con iPhone 13');
await b.close();
process.exit(fallas ? 1 : 0);
