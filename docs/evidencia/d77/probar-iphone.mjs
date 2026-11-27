// D-77 · fase C: prueba de usuario en WebKit (motor de Safari) con devices['iPhone 13'], solo con toques y teclado,
// como la usaría un sanjuanense la primera vez. Abre app.html por file:// SIN parámetros y localiza todo por su
// texto visible o su rol. No evalúa JS para avanzar (solo para MEDIR: tamaños de toque y desbordes).
// Uso: node docs/evidencia/d77/probar-iphone.mjs        (capturas en docs/evidencia/d77/iphone/)
import { webkit, devices } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const aqui = dirname(fileURLToPath(import.meta.url));
const dirCap = join(aqui, 'iphone');
mkdirSync(dirCap, { recursive: true });
const raiz = join(aqui, '..', '..', 'maquetas', 'integral');
const URL_APP = pathToFileURL(join(raiz, 'app.html')).href;       // SIN parámetros
const URL_FICHA = pathToFileURL(join(raiz, 'ficha.html')).href;

const b = await webkit.launch();
const ctx = await b.newContext({ ...devices['iPhone 13'] });
let p = await ctx.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errores.push(m.text()); });

const resultados = [];   // { paso, ok, vio, notas[] }
let nCap = 0;
async function cap(nombre) {
  nCap++;
  const f = `${String(nCap).padStart(2, '0')}-${nombre}.jpg`;
  await p.screenshot({ path: join(dirCap, f), type: 'jpeg', quality: 80, scale: 'css' });
  return f;
}

// El dedo: desliza hasta el elemento (como lo haría el usuario) y toca en su centro con un toque real de pantalla.
// Si en ese punto hay OTRA cosa encima (por ejemplo los botones +/− del mapa), el toque caería en ella:
// se reporta como «tapado» y no se toca, salvo con { aunTapado: true } (para ver qué pasa de verdad).
async function dedo(loc, desc, { aunTapado = false } = {}) {
  const el = loc.first();
  await el.waitFor({ state: 'attached', timeout: 4000 });
  await el.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await p.waitForTimeout(300);
  const box = await el.boundingBox();
  if (!box || !box.width || !box.height) throw new Error(`«${desc}» no tiene tamaño visible`);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const golpe = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    const ok = !!t && (e === t || e.contains(t) || t.contains(e) || (!!e.closest('label') && e.closest('label').contains(t)));
    const quien = t ? ((t.closest('button,a,label,summary,select,input') || t).getAttribute('aria-label') || (t.closest('button,a,label,summary,select,input') || t).title || t.className || t.tagName) : 'nada';
    return { ok, quien: String(quien).slice(0, 50) };
  }, [x, y]);
  if (!golpe.ok && !aunTapado) throw new Error(`al tocar «${desc}» el dedo cae en otra cosa: «${golpe.quien}» (tapado)`);
  await p.touchscreen.tap(x, y);
  return golpe;
}

// Medidas: todo lo tocable y visible mide ≥ 40 px; nada interactivo se sale de la pantalla; sin scroll de lado.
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
      if (!t || !(e === t || e.contains(t) || t.contains(e))) return null;   // tapado o recortado por otro elemento
      return r;
    };
    const objetivos = document.querySelectorAll('button, a[href], select, summary, [role=button], .leaflet-marker-icon, input:not([type=radio]):not([type=hidden]), label:has(input[type=radio])');
    for (const e of objetivos) {
      const r = vis(e); if (!r) continue;
      const nombre = (e.getAttribute('aria-label') || e.title || e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      if (r.width < 40 || r.height < 40) chicos.push(`${e.tagName.toLowerCase()} «${nombre}» ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.right > W + 0.5 || r.left < -0.5) fuera.push(`${nombre} ${Math.round(r.left)}–${Math.round(r.right)}`);
    }
    // Botones de las capas flotantes que otra cosa tapa (el dedo caería en lo de encima).
    const tapados = [];
    const menuAbierto = !!document.querySelector('#hoja') && !document.querySelector('#hoja').classList.contains('cerrada');
    const bienvenidaAbierta = !!document.querySelector('#bienvenida') && !document.querySelector('#bienvenida').hidden;
    const sel = bienvenidaAbierta ? '.bienvenida button' : menuAbierto ? '' : '.ficha-est button, .chip-ruta button, .barra button';
    for (const e of (sel ? document.querySelectorAll(sel) : [])) {
      if (e.closest('[hidden]')) continue;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom <= 0 || r.top >= H) continue;
      const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (t && !(e === t || e.contains(t) || t.contains(e))) tapados.push(`«${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30)}» (${Math.round(r.width)}×${Math.round(r.height)}) tapado por «${(t.closest('button,a') || t).getAttribute('aria-label') || t.title || t.className || t.tagName}»`);
    }
    // Textos de las capas visibles (ficha, barra, chip, menú abierto, bienvenida): no se salen de su caja ni de la pantalla.
    const cajas = [...document.querySelectorAll('.barra, .chip-ruta, .ficha-est, .bienvenida, .aviso-mapa, .pie, .hoja:not(.cerrada)')].filter((c) => !c.hidden && c.getBoundingClientRect().width);
    for (const c of cajas) {
      const rc = c.getBoundingClientRect();
      if (rc.right > W + 0.5 || rc.left < -0.5) fuera.push(`caja .${c.className.split(' ')[0]} ${Math.round(rc.left)}–${Math.round(rc.right)}`);
      if (c.matches('.ficha-est, .chip-ruta') && rc.bottom > H + 0.5) fuera.push(`caja .${c.className.split(' ')[0]} baja hasta ${Math.round(rc.bottom)} (pantalla ${H})`);
      for (const e of c.querySelectorAll('*')) {
        if (e.closest('svg') && e.tagName !== 'svg') continue;
        const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
        if (e.closest('[hidden]')) continue;
        const dentroScroll = c.matches('.hoja') && (r.bottom > rc.bottom + 1 || r.top < rc.top - 1);
        if (dentroScroll) continue;
        if (r.right > rc.right + 1.5 || r.left < rc.left - 1.5) fuera.push(`${(e.className && e.className.baseVal === undefined ? '.' + e.className : e.tagName)} sale de .${c.className.split(' ')[0]} (${Math.round(r.left)}–${Math.round(r.right)} vs ${Math.round(rc.left)}–${Math.round(rc.right)})`);
      }
    }
    return { W, H, scrollLado: document.documentElement.scrollWidth - W, scrollAlto: document.documentElement.scrollHeight - H, chicos: [...new Set(chicos)], tapados, fuera: [...new Set(fuera)].slice(0, 8) };
  });
}

async function paso(id, titulo, fn) {
  const r = { paso: id, titulo, ok: false, vio: '', notas: [], capturas: [], medida: null };
  console.log(`\n── ${id}) ${titulo}`);
  try { await fn(r); }
  catch (e) { r.ok = false; r.notas.push('ERROR: ' + String(e.message).split('\n')[0].slice(0, 220)); try { r.capturas.push(await cap(`${id}-error`)); } catch (_) { /* nada */ } }
  resultados.push(r);
  console.log(`${r.ok ? 'PASA ' : 'FALLA'} ${id}) vio: ${r.vio}`);
  for (const n of r.notas) console.log('     · ' + n);
  for (const c of r.capturas) console.log('     📷 ' + c);
}
const visible = async (loc, ms = 1500) => { try { await loc.first().waitFor({ state: 'visible', timeout: ms }); return true; } catch (e) { return false; } };
const texto = async (loc) => ((await loc.first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
const pagina = () => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
async function conMedida(r, nombre) { const m = await medir(); r.medida = m; r.capturas.push(await cap(nombre)); return m; }
function anotarMedida(r, m, etq = '') {
  const pre = etq ? `[${etq}] ` : '';
  if (m.scrollLado > 0) { r.ok = false; r.notas.push(pre + `scroll de lado: ${m.scrollLado} px`); }
  if (m.fuera.length) { r.ok = false; r.notas.push(pre + 'fuera de pantalla: ' + m.fuera.join(' | ')); }
  if (m.tapados && m.tapados.length) { r.ok = false; r.notas.push(pre + 'botón TAPADO: ' + m.tapados.join(' | ')); }
  if (m.chicos.length) {
    const marc = m.chicos.filter((c) => /^div «Parada /.test(c)), resto = m.chicos.filter((c) => !/^div «Parada /.test(c));
    r.notas.push(pre + `toques < 40 px: ` + [marc.length ? `${marc.length} marcadores de parada en el mapa (24×24)` : '', ...resto].filter(Boolean).join(' | '));
  }
}
const reloj = () => p.evaluate(() => new Date().toTimeString().slice(0, 5));

let ida = {};   // datos del sentido IDA de la R1 para comparar con la vuelta

// ═════════ a) Al abrir ═════════
await paso('a', 'Al abrir: mapa completo, ☰, «¿A dónde quieres ir?» y botón de paradas, sin scroll', async (r) => {
  await p.goto(URL_APP); await p.waitForTimeout(2500);
  const hayBienvenida = await visible(p.getByRole('dialog'));
  r.notas.push('Sale «Así funciona» (bienvenida) la primera vez: ' + (hayBienvenida ? 'sí' : 'no'));
  const m0 = await conMedida(r, 'a-al-abrir');   // con la bienvenida encima, como la ve el usuario
  r.notas.push('Con la bienvenida: ' + (m0.chicos.length ? m0.chicos.length + ' toques < 40 px: ' + m0.chicos.join(' | ') : 'todos los toques ≥ 40 px') + (m0.fuera.length ? ' | FUERA: ' + m0.fuera.join(' | ') : ''));
  if (hayBienvenida) await p.getByRole('button', { name: 'Cerrar', exact: true }).tap();
  await p.waitForTimeout(500);
  const menu = p.getByRole('button', { name: 'Menú de rutas' });
  const buscar = p.getByRole('button', { name: '¿A dónde quieres ir?' });
  const paradas = p.getByRole('button', { name: 'Ver paradas de la ruta elegida' });
  const mapa = p.getByRole('main', { name: /Mapa de San Juan del Río/ });
  const v = { mapa: await visible(mapa), menu: await visible(menu), buscar: await visible(buscar), paradas: await visible(paradas), dialogo: await visible(p.getByRole('dialog'), 300) };
  const m = await conMedida(r, 'a-inicio-sin-bienvenida');
  const cuadro = await mapa.first().boundingBox();
  const ocupa = Math.round(100 * cuadro.width * cuadro.height / (m.W * m.H));
  r.vio = `mapa ${v.mapa ? 'sí' : 'NO'} (ocupa ${ocupa} % de la pantalla), ☰ ${v.menu ? 'sí' : 'NO'}, «¿A dónde quieres ir?» ${v.buscar ? 'sí' : 'NO'}, botón de paradas ${v.paradas ? 'sí' : 'NO'}, bienvenida cerrada ${!v.dialogo ? 'sí' : 'NO'}; pantalla ${m.W}×${m.H}, scroll de lado ${m.scrollLado}, de alto ${m.scrollAlto}`;
  r.ok = v.mapa && v.menu && v.buscar && v.paradas && !v.dialogo && m.scrollLado <= 0 && m.scrollAlto <= 0 && ocupa >= 99;
  anotarMedida(r, m);
});

// ═════════ b) «Quiero ver la ruta 1» ═════════
await paso('b', 'Quiero ver la ruta 1: ☰ y tarjeta R1; trazo punteado y «ESTIMADO · Nivel C»', async (r) => {
  await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰'); await p.waitForTimeout(700);
  r.notas.push(`Tarjetas de ruta con insignia R en el menú: ${await p.getByLabel('Las rutas').getByRole('button').count()} (en total, con las T)`);
  await cap('b-menu-abierto');
  const r1 = p.getByLabel('Las rutas').getByRole('button', { name: /^R1: / });
  r.notas.push('Tarjeta: ' + (await r1.first().getAttribute('aria-label')));
  await dedo(r1, 'tarjeta R1'); await p.waitForTimeout(900);
  const menuTxt = await texto(p.locator('#detalle-datos'));
  ida = { paradas: (menuTxt.match(/(\d+)\s*paradas/) || [])[1], dur: (menuTxt.match(/(\d+)\s*min/) || [])[1], texto: menuTxt };
  const estimadoMenu = /ESTIMADO · NIVEL C/i.test(menuTxt);
  const m = await conMedida(r, 'b-detalle-R1-menu');
  // Cierra el menú como lo haría un usuario (✕) para ver el mapa y el trazo.
  await dedo(p.getByRole('button', { name: 'Cerrar el menú' }), '✕ del menú'); await p.waitForTimeout(1300);
  const chipTxt = await texto(p.locator('.chip-ruta'));
  const trazo = await p.evaluate(() => { const l = [...document.querySelectorAll('path.trazo-punteado')]; return { n: l.length, dash: l[0] ? getComputedStyle(l[0]).strokeDasharray : null }; });
  const m2 = await conMedida(r, 'b-mapa-con-trazo');
  r.vio = `menú: «${menuTxt.slice(0, 150)}…»; «ESTIMADO · Nivel C» en el menú: ${estimadoMenu ? 'sí' : 'NO'}; chip: «${chipTxt}»; trazo punteado en el mapa: ${trazo.n ? 'sí (dasharray ' + trazo.dash + ')' : 'NO'}`;
  r.ok = estimadoMenu && /ESTIMADO · Nivel C/i.test(chipTxt) && trazo.n > 0 && !!trazo.dash && trazo.dash !== 'none';
  anotarMedida(r, m, 'menú'); anotarMedida(r, m2, 'mapa');
  r.notas.push(`R1 IDA: ${ida.paradas} paradas, duración ${ida.dur} min (en el menú)`);
});

// ═════════ c) ¿Cuándo pasa el camión por mi parada? ═════════
await paso('c', '¿Cuándo pasa el camión por mi parada? (R1, parada 5): próximo camión, ESTIMADO, EJEMPLO y «¿Cómo se calcula?»', async (r) => {
  // El usuario vuelve al menú (☰), baja a la lista «Paradas en orden» y toca una.
  await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰'); await p.waitForTimeout(700);
  const fila = p.getByRole('button', { name: /^Parada 5: / }).filter({ hasText: 'P-' });
  r.notas.push('Parada tocada: ' + (await fila.first().getAttribute('aria-label')));
  await fila.first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await cap('c-lista-paradas');
  await dedo(fila, 'Parada 5 de la lista'); await p.waitForTimeout(900);
  const ficha = p.getByRole('region', { name: 'Estimado de la parada' });
  if (!(await visible(ficha))) throw new Error('no apareció la ficha de la parada');
  const t = await texto(ficha);
  const m = await conMedida(r, 'c-ficha-parada');
  const min = (t.match(/≈\s*(\d+)\s*min/) || [])[1];
  const tieneEst = /ESTIMADO/i.test(t), tieneEj = /EJEMPLO/.test(t);
  ida.proximoApp = min; ida.horaApp = await reloj();
  await dedo(p.getByRole('button', { name: '¿Cómo se calcula?' }), '¿Cómo se calcula?'); await p.waitForTimeout(500);
  const formula = await texto(p.locator('#formula-texto'));
  const m2 = await conMedida(r, 'c-formula');
  r.vio = `ficha (hora ${ida.horaApp}): «${t.slice(0, 260)}»; fórmula: «${formula.slice(0, 330)}»`;
  r.ok = !!min && tieneEst && tieneEj && /Así se calcula/.test(formula) && formula.length > 60;
  r.notas.push(`próximo camión: ≈ ${min} min; ESTIMADO ${tieneEst ? 'sí' : 'NO'}; EJEMPLO ${tieneEj ? 'sí' : 'NO'}`);
  anotarMedida(r, m, 'ficha'); anotarMedida(r, m2, 'ficha con fórmula');
  // ¿Se puede cerrar la ficha con su ✕? (si otra cosa lo tapa, el toque cae en ella)
  const zoomAntes = await p.evaluate(() => window.SJDR_APP.mapa.getZoom());
  const golpe = await dedo(p.getByRole('button', { name: 'Cerrar', exact: true }), '✕ de la ficha', { aunTapado: true });
  await p.waitForTimeout(700);
  const sigue = await visible(ficha, 300);
  const zoomDespues = await p.evaluate(() => window.SJDR_APP.mapa.getZoom());
  await cap('c-tras-tocar-cerrar');
  r.notas.push(`✕ de la ficha: el dedo cae en ${golpe.ok ? 'el ✕' : '«' + golpe.quien + '»'}; la ficha ${sigue ? 'SIGUE abierta' : 'se cerró'}; zoom del mapa ${zoomAntes} → ${zoomDespues}`);
  if (!golpe.ok || sigue) { r.ok = false; r.notas.push('HALLAZGO: la ficha no se puede cerrar con su ✕ (lo tapan los botones del mapa)'); }
  ida.fichaTxt = t;
  // Para seguir con el flujo, el usuario cierra la ficha como pueda (vuelve a tocar el ☰ más adelante).
});

// ═════════ d) Cambiar el sentido a la vuelta ═════════
await paso('d', 'Cambiar a la vuelta: ¿cambian paradas, conteo y duración? (regla 10)', async (r) => {
  await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰'); await p.waitForTimeout(700);
  await p.locator('#hoja .hoja-cuerpo').evaluate((e) => { e.scrollTop = 0; });
  await p.waitForTimeout(200);
  await dedo(p.getByText('Vuelta', { exact: false }).filter({ hasText: /→/ }), 'Vuelta'); await p.waitForTimeout(900);
  const menuTxt = await texto(p.locator('#detalle-datos'));
  const vu = { paradas: (menuTxt.match(/(\d+)\s*paradas/) || [])[1], dur: (menuTxt.match(/(\d+)\s*min/) || [])[1] };
  const primeras = await p.getByRole('button', { name: /^Parada \d+: / }).filter({ hasText: 'P-' }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  const m = await conMedida(r, 'd-vuelta-menu');
  const sub = await texto(p.locator('#segmento'));
  await dedo(p.getByRole('button', { name: 'Cerrar el menú' }), '✕ del menú'); await p.waitForTimeout(1300);
  const chipTxt = await texto(p.locator('.chip-ruta'));
  const m2 = await conMedida(r, 'd-vuelta-mapa');
  r.vio = `IDA: ${ida.paradas} paradas, ${ida.dur} min. VUELTA: ${vu.paradas} paradas, ${vu.dur} min; selector «${sub}»; chip «${chipTxt}»; 1.ª parada de la vuelta: «${primeras[0]}»; última: «${primeras[primeras.length - 1]}»; lista con ${primeras.length} filas`;
  r.ok = !!vu.paradas && !!vu.dur && (vu.paradas !== ida.paradas || vu.dur !== ida.dur) && /Vuelta/.test(chipTxt) && Number(vu.paradas) === primeras.length;
  r.notas.push('Cada sentido con SU conteo y SU duración: ' + (vu.paradas !== ida.paradas ? 'conteo distinto' : 'MISMO conteo') + ', ' + (vu.dur !== ida.dur ? 'duración distinta' : 'MISMA duración'));
  anotarMedida(r, m, 'menú vuelta'); anotarMedida(r, m2, 'mapa vuelta');
  ida.vuelta = vu; ida.vueltaLista = primeras;
});

// ═════════ e) Ruta sin datos ═════════
await paso('e', 'Ruta sin datos (la segunda tarjeta): «dato por capturar» y NO minutos', async (r) => {
  await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰'); await p.waitForTimeout(700);
  await p.locator('#hoja .hoja-cuerpo').evaluate((e) => { e.scrollTop = 0; });
  await dedo(p.getByRole('button', { name: 'Cambiar de ruta: volver a las tarjetas' }), 'Cambiar ruta'); await p.waitForTimeout(700);
  const segunda = p.getByLabel('Las rutas').getByRole('button').nth(1);
  const nombre = await segunda.getAttribute('aria-label');
  r.notas.push('Segunda tarjeta del menú: ' + nombre);
  await cap('e-menu-tarjetas');
  await dedo(segunda, 'segunda tarjeta'); await p.waitForTimeout(900);
  const menuTxt = await texto(p.locator('#detalle-datos'));
  const porCapturar = /dato por capturar/i.test(menuTxt);
  const m = await conMedida(r, 'e-detalle-sin-datos');
  // Y una parada de esa ruta
  const fila = p.getByRole('button', { name: /^Parada 3: / }).filter({ hasText: 'P-' });
  let fichaTxt = '';
  if (await fila.count()) {
    await dedo(fila, 'Parada 3 de la lista'); await p.waitForTimeout(800);
    fichaTxt = await texto(p.getByRole('region', { name: 'Estimado de la parada' }));
    await conMedida(r, 'e-ficha-sin-datos');
  } else r.notas.push('La ruta no tiene lista de paradas');
  const pag = await pagina();
  const minutos = /≈\s*\d+\s*min/.test(pag);
  r.vio = `${nombre}; detalle: «${menuTxt.slice(0, 200)}»; ficha de parada: «${fichaTxt.slice(0, 220)}»; ¿«≈ N min» en pantalla?: ${minutos ? 'SÍ' : 'no'}`;
  r.ok = porCapturar && !minutos && /por capturar/i.test(fichaTxt || 'por capturar');
  anotarMedida(r, m);
});

// ═════════ f) Calcula tu ruta ═════════
await paso('f', '«Calcula tu ruta» en app.html: escribir «centro», elegir el lugar, tocar la parada, tocar la ruta, leer el siguiente camión', async (r) => {
  await p.goto(URL_APP); await p.waitForTimeout(2200);   // un usuario que vuelve a abrir la app
  await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir?'); await p.waitForTimeout(800);
  const campo = p.getByRole('textbox', { name: 'Destino' });
  if (!(await visible(campo))) throw new Error('no se ve el campo de destino');
  await cap('f-calcula-abierta');
  const abierta = await texto(p.locator('#modo-calcula'));
  r.notas.push('Panel recién abierto: «' + abierta.slice(0, 200) + '»');
  await dedo(campo, 'campo Destino');
  await p.keyboard.type('centro', { delay: 60 }); await p.waitForTimeout(600);
  const m1 = await conMedida(r, 'f-escrito-centro');
  const lugares = p.locator('#modo-calcula').getByRole('button', { name: /centro/i }).filter({ hasText: /·/ });
  const nLug = await lugares.count();
  const cuerpo = await texto(p.locator('#modo-calcula'));
  r.notas.push(`Lugares ofrecidos para «centro»: ${nLug}. Texto del panel: «${cuerpo.slice(0, 230)}»`);
  anotarMedida(r, m1);
  // ¿Otros intentos de usuario? otras palabras, y «salgo de otro lugar»
  const intentos = {};
  for (const palabra of ['hospital', 'plaza', 'pedregoso', 'terminal']) {
    await campo.fill(palabra); await p.waitForTimeout(300);
    intentos[palabra] = await p.locator('#modo-calcula .calc-lugar').count();
  }
  r.notas.push('Otras palabras (lugares ofrecidos): ' + JSON.stringify(intentos));
  await dedo(p.locator('#modo-calcula').getByRole('button', { name: 'Salgo de otro lugar' }), 'Salgo de otro lugar');
  await p.keyboard.type('pedregoso', { delay: 50 }); await p.waitForTimeout(400);
  const nOrigen = await p.locator('#modo-calcula [data-o]').count();
  r.notas.push(`«Salgo de otro lugar» + «pedregoso»: ${nOrigen} lugares ofrecidos`);
  const ejem = await p.locator('#modo-calcula [data-ej]').count();
  r.notas.push(`Botones «un resultado ya calculado» (ejemplos): ${ejem}`);
  await cap('f-sin-lugares');
  if (!nLug) { r.vio = `escribí «centro» con el teclado y no ofrece ningún lugar («${cuerpo.slice(cuerpo.indexOf('No está'), cuerpo.indexOf('No está') + 120)}»); tampoco «hospital», «plaza», «pedregoso» ni «terminal», ni «Salgo de otro lugar»; no hay forma de calcular una ruta`; r.ok = false; return; }
  // Corrección del orquestador (26 nov): la exploración de arriba dejó el campo con «terminal» y el
  // origen cambiado; un usuario vuelve a abrir la app y escribe «centro» antes de elegir.
  await p.goto(URL_APP); await p.waitForTimeout(2200);
  await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir?'); await p.waitForTimeout(800);
  await dedo(campo, 'campo Destino');
  await p.keyboard.type('centro', { delay: 60 }); await p.waitForTimeout(600);
  await dedo(lugares, 'lugar Centro'); await p.waitForTimeout(800);
  await cap('f-lugar-elegido');
  await dedo(p.locator('#modo-calcula').getByRole('button', { name: /Tu parada/ }), 'Tu parada'); await p.waitForTimeout(500);
  await cap('f-parada-tocada');
  const rutaBtn = p.locator('#modo-calcula').getByRole('button', { name: /Te deja a/ }).first();
  const rutaTxt = await texto(rutaBtn);
  await dedo(rutaBtn, 'ruta'); await p.waitForTimeout(1200);
  const pag = await pagina();
  const sig = (pag.match(/≈\s*\d+\s*min[^.]{0,60}/) || [])[0];
  const m = await conMedida(r, 'f-ruta-elegida');
  // Dos respuestas válidas (D-77 criterio 4): un número ESTIMADO, o «dato por capturar» sin número.
  const porCapturar = /Dato por capturar/i.test(pag) && !sig;
  r.vio = `ruta tocada «${rutaTxt}»; siguiente camión: ${sig ? '«' + sig + '»' : porCapturar ? 'sin número: «dato por capturar» (ruta sin datos)' : 'no aparece'}`;
  r.ok = !!sig || porCapturar;
  anotarMedida(r, m);
});

// ═════════ f2) Lo mismo en el arnés prueba-calcula.html (con el catálogo cargado) ═════════
// No es un camino del usuario (es la página de prueba de B2): sirve para saber si el resto del flujo funciona
// cuando el catálogo de lugares sí está. Se anota aparte; no cuenta como paso a–g.
const URL_ARNES = pathToFileURL(join(raiz, 'prueba-calcula.html')).href;
await paso('f2', '(arnés, no es camino del usuario) «Calcula tu ruta» con catálogo: centro → lugar → parada → ruta → siguiente camión', async (r) => {
  await p.goto(URL_ARNES + '?hora=10:00'); await p.waitForFunction('window.__listo === true', null, { timeout: 8000 });
  await cap('f2-arnes-abierto');
  await dedo(p.getByRole('textbox', { name: 'Destino' }), 'campo Destino');
  await p.keyboard.type('centro', { delay: 60 }); await p.waitForTimeout(500);
  const lug = p.getByRole('button', { name: /^Centro/ }).filter({ hasText: '·' });
  const nLug = await lug.count();
  const lista = await lug.evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ')));
  r.notas.push(`Lugares ofrecidos para «centro»: ${nLug}: ${JSON.stringify(lista.slice(0, 5))}`);
  await cap('f2-escrito-centro');
  await dedo(lug, 'lugar Centro'); await p.waitForTimeout(800);
  const par = p.getByRole('button', { name: /Tu parada/ });
  const parTxt = await texto(par);
  await cap('f2-lugar-elegido');
  await dedo(par, 'Tu parada'); await p.waitForTimeout(500);
  await cap('f2-parada-tocada');
  const rutas = p.getByRole('button', { name: /Te deja a/ });
  const rutasTxt = await rutas.evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ')));
  r.notas.push('Parada recomendada: «' + parTxt + '». Rutas que pasan: ' + JSON.stringify(rutasTxt));
  const rutaBtn = rutas.first();
  await dedo(rutaBtn, 'ruta'); await p.waitForTimeout(1000);
  const sig = await texto(p.locator('[data-r="sig-num"]'));
  const ult = await p.evaluate(() => window.__ultimaRuta);
  const m = await conMedida(r, 'f2-ruta-elegida');
  r.vio = `parada «${parTxt}»; ruta ${JSON.stringify(ult)}; siguiente camión: «${sig}»`;
  r.ok = /≈\s*\d+\s*min/.test(sig) && /ESTIMADO/i.test(sig);
  ida.calcula = { sig, ult };
  anotarMedida(r, m);
});

// ═════════ g) ficha.html ═════════
await paso('g', 'Abrir ficha.html: escribir en una casilla de la R1 y «Copiar como texto»', async (r) => {
  // Midiendo lo copiado (Safari simulado no deja leer el portapapeles): se anota lo que la página manda a copiar.
  await p.addInitScript(() => { window.__copiado = null; const c = navigator.clipboard; if (c && c.writeText) { const o = c.writeText.bind(c); c.writeText = (t) => { window.__copiado = t; return o(t).catch(() => { throw new Error('bloqueado'); }); }; } });
  await p.goto(URL_FICHA); await p.waitForTimeout(800);
  await cap('g-ficha-abierta');
  const casillas = p.getByRole('spinbutton');
  const nCas = await casillas.count();
  r.notas.push(`Casillas numéricas en la página: ${nCas}`);
  const primera = casillas.first();
  const antes = await primera.inputValue();
  await dedo(primera, 'primera casilla (R1 · Unidades)');
  for (let i = 0; i < 4; i++) await p.keyboard.press('Backspace');   // el usuario borra el 4 de ejemplo
  await p.keyboard.type('5', { delay: 60 });
  const valor = await primera.inputValue();
  const etiqueta = await texto(p.locator('article[data-ruta="U-001"] [data-tp="unidades"]'));
  await dedo(p.getByRole('button', { name: /Copiar como texto/ }), 'Copiar como texto'); await p.waitForTimeout(700);
  const aviso = await texto(p.locator('#msg'));
  const copiado = await p.evaluate(() => window.__copiado);
  const area = await p.locator('#salida-texto').inputValue();
  const m = await conMedida(r, 'g-ficha-copiada');
  const lineaR1 = (area.match(/R1 · [^\n]*\n[^\n]*\n[^\n]*/) || [''])[0].replace(/\n/g, ' ⏎ ');
  r.vio = `la casilla traía «${antes}» (EJEMPLO); la borré y escribí 5 → «${valor}», etiqueta «${etiqueta}»; «Copiar como texto» → aviso «${aviso}»; texto generado (${area.length} caracteres): «${lineaR1}»`;
  r.ok = valor === '5' && /DATO/.test(etiqueta) && /Copiado/.test(aviso) && /unidades: 5/.test(area);
  r.notas.push('Lo que se mandó al portapapeles: ' + (copiado ? copiado.length + ' caracteres (igual al texto de la página: ' + (copiado === area) + ')' : 'nada (WebKit simulado lo rechaza; el texto sí quedó en el recuadro)'));
  anotarMedida(r, m);
});

// ═════════ CONSISTENCIA (parte 2): el mismo dato se ve igual en todas partes ═════════
// Mide, no navega por el usuario: usa los mismos toques para llegar y lee los números. Salida: iphone/consistencia.json
const cargarVm = (rel, nombre) => { const w = {}; vm.runInNewContext(readFileSync(join(raiz, rel), 'utf8'), { window: w }); return w[nombre]; };
const DATOS = cargarVm('datos/rutas-trazos.js', 'SJDR_RUTAS');
const ZONAS = cargarVm('datos/prueba-calcula.js', 'SJDR_ZONAS');
const LUGARES = cargarVm('../d56f2-resultados/lugares-maqueta.js', 'LUGARES');
const num = (t, re) => { const m = (t || '').match(re); return m ? m[1] : null; };
const C = { filas: [], diferencias: [] };
const fila = (tema, a, b, nota = '', ok = String(a) === String(b)) => { C.filas.push({ tema, a: String(a), b: String(b), igual: ok, nota }); if (!ok) C.diferencias.push(`${tema}: ${a} ≠ ${b}`); console.log(`${ok ? '=' : '≠'} ${tema}: ${a} | ${b}${nota ? '  (' + nota + ')' : ''}`); };

async function nuevaPagina(opciones, url, inyectarCatalogo = false) {
  const c = await b.newContext(opciones);
  const pg = await c.newPage();
  if (inyectarCatalogo) await pg.addInitScript(([z, l]) => { window.SJDR_ZONAS = z; window.LUGARES = l; }, [ZONAS, LUGARES]);
  pg.on('pageerror', (e) => errores.push('[consistencia] ' + e.message));
  await pg.goto(url); await pg.waitForTimeout(2200);
  return { c, pg };
}
async function cerrarBienvenida() { const d = p.getByRole('button', { name: 'Cerrar', exact: true }); if (await visible(d, 800)) { await dedo(d, 'cerrar bienvenida'); await p.waitForTimeout(400); } }
async function congelar() { await p.evaluate(() => window.SJDR_APP.RELOJ.congelar(true)); }   // medición: que el reloj no avance entre dos lecturas
// Camino del usuario hasta la ficha de la parada `orden` de R1 en el sentido dado.
async function aFichaApp(sentidoVuelta, orden) {
  const abierto = await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'));
  if (!abierto) await dedo(p.getByRole('button', { name: 'Menú de rutas' }), '☰');
  await p.waitForTimeout(500);
  await dedo(p.getByLabel('Las rutas').getByRole('button', { name: /^R1: / }), 'tarjeta R1'); await p.waitForTimeout(700);
  if (sentidoVuelta) { await dedo(p.getByText('Vuelta', { exact: false }).filter({ hasText: /→/ }), 'Vuelta'); await p.waitForTimeout(600); }
  const det = await texto(p.locator('#detalle-datos'));
  const enc = await texto(p.locator('#encabezado-ruta'));   // con el menú abierto
  await dedo(p.getByRole('button', { name: new RegExp('^Parada ' + orden + ': ') }).filter({ hasText: 'P-' }), 'Parada ' + orden); await p.waitForTimeout(700);
  const ficha = await texto(p.getByRole('region', { name: 'Estimado de la parada' }));
  return { det, ficha, chip: await texto(p.locator('.chip-ruta')), enc };
}
const leerFicha = (t) => ({ min: num(t, /≈\s*(\d+)\s*min/), rango: num(t, /Rango ESTIMADO: de (\d+ a \d+ min)/), cada: num(t, /cada (\d+) min/) });
async function calculaR1(url, { catalogo = false, hora = '10:00', opciones }) {
  // Devuelve lo que dice «Calcula tu ruta» al llegar a la R1 desde «centro».
  const { c, pg } = await nuevaPagina(opciones, url + '?hora=' + hora + (url.includes('prueba-calcula') ? '&datos=trazos' : ''), catalogo);
  p = pg;
  try {
    if (url.includes('app.html')) { await cerrarBienvenida(); await congelar(); await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir?'); }
    else await p.waitForFunction('window.__listo === true', null, { timeout: 8000 });
    await p.waitForTimeout(500);
    await dedo(p.getByRole('textbox', { name: 'Destino' }), 'Destino'); await p.keyboard.type('centro', { delay: 50 }); await p.waitForTimeout(400);
    await dedo(p.getByRole('button', { name: /^Centro/ }).filter({ hasText: 'Inicio o fin de ruta' }), 'lugar Centro'); await p.waitForTimeout(700);
    await dedo(p.getByRole('button', { name: /Tu parada/ }), 'Tu parada'); await p.waitForTimeout(400);
    const tarjetas = await p.getByRole('button', { name: /Te deja a/ }).evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ')));
    const iR1 = tarjetas.findIndex((t) => /^R1 /.test(t));
    await dedo(p.getByRole('button', { name: /Te deja a/ }).filter({ hasText: /(^|\s)R1\s/ }), 'tarjeta de ruta R1'); await p.waitForTimeout(1000);
    const out = { tarjetas, iR1, sig: await texto(p.locator('[data-r="sig-num"]')), nota: await texto(p.locator('.calc-sig .calc-nota')), fichaRuta: await texto(p.locator('.calc-ficha')), cab: await texto(p.locator('.calc-h').last()), parada: await texto(p.getByRole('button', { name: /Tu parada/ })) };
    out.ultima = await p.evaluate(() => window.__ultimaRuta || null);
    if (url.includes('app.html')) {
      out.horaApp = await p.evaluate(() => window.SJDR_APP.RELOJ.hhmm());
      out.ordenApp = await p.evaluate(() => { const s = window.SJDR_APP.estUI.sesion(); return s ? { orden: s.orden, key: s.key, ruta: s.entrada.route_id } : null; });
      out.fichaApp = await texto(p.getByRole('region', { name: 'Estimado de la parada' }));
      out.chipApp = await texto(p.locator('.chip-ruta'));
    }
    return out;
  } finally { p = null; await c.close(); }
}

console.log('\n════════ CONSISTENCIA ════════');
const IPHONE = { ...devices['iPhone 13'] };
const ESCRITORIO = { viewport: { width: 1280, height: 800 }, hasTouch: true, deviceScaleFactor: 1 };
try {
  // 1) Calcula (arnés, mismos datos rutas-trazos) a las 10:00: qué parada recomienda y qué siguiente camión da
  const A = await calculaR1(URL_ARNES, { hora: '10:00', opciones: IPHONE });
  const orden = A.ultima.orden;
  const sigA = leerFicha(A.sig + ' ' + A.nota);
  console.log('Calcula (arnés, 390, 10:00): ', JSON.stringify({ parada: A.parada, ultima: A.ultima, sig: A.sig, nota: A.nota.slice(0, 120), cab: A.cab }));
  // 2) La ficha de esa misma parada en app.html a las 10:00 (390 y 1280)
  const resultadosFicha = {};
  for (const [nom, op] of [['390', IPHONE], ['1280', ESCRITORIO]]) {
    const { c, pg } = await nuevaPagina(op, URL_APP + '?hora=10:00'); p = pg;
    await cerrarBienvenida(); await congelar();
    const r1 = await aFichaApp(false, orden);
    resultadosFicha[nom] = { ...r1, ...leerFicha(r1.ficha), paradas: num(r1.det, /(\d+)\s*paradas/), dur: num(r1.det, /(\d+)\s*min/) };
    await c.close(); p = null;
  }
  const F390 = resultadosFicha['390'], F1280 = resultadosFicha['1280'];
  fila(`R1 IDA parada ${orden} a las 10:00: «Próximo camión» (ficha de parada, app) vs «Siguiente camión» (Calcula, arnés)`, '≈ ' + F390.min + ' min', A.sig.match(/≈\s*\d+\s*min/)[0]);
  fila(`R1 IDA parada ${orden} a las 10:00: «rango» de la ficha de parada (app) vs «rango» de Calcula (arnés)`, F390.rango, (A.nota.match(/Rango por frecuencia: (\d+–\d+ min)/) || [])[1], 'misma hora, misma ruta, sentido y parada');
  fila(`R1 IDA parada ${orden} a las 10:00: ficha 390 px vs 1280 px («próximo» y rango)`, `${F390.min} min · ${F390.rango}`, `${F1280.min} min · ${F1280.rango}`);
  // 3) Calcula DENTRO de app.html con el catálogo inyectado (así se vería si el catálogo estuviera cargado): ¿usa el mismo reloj?
  for (const [nom, op] of [['390', IPHONE], ['1280', ESCRITORIO]]) {
    const B = await calculaR1(URL_APP, { catalogo: true, hora: '10:00', opciones: op });
    const calc = leerFicha(B.sig + ' ' + B.nota), fic = leerFicha(B.fichaApp);
    console.log(`app.html + catálogo inyectado (${nom}, ?hora=10:00, reloj de la app ${B.horaApp}): ficha de la app «${fic.min} min»; Calcula «${B.sig}»; parada ${JSON.stringify(B.ordenApp)}`);
    fila(`En app.html (${nom} px, ?hora=10:00): ficha de parada vs Calcula, misma ruta/sentido/parada (${JSON.stringify(B.ordenApp)})`, `≈ ${fic.min} min (reloj de la app ${B.horaApp})`, B.sig.match(/≈\s*\d+\s*min/) ? B.sig.match(/≈\s*\d+\s*min/)[0] + ' (reloj real)' : B.sig, 'Calcula no recibe el reloj de la demostración');
    C['appCalcula' + nom] = { B, calc, fic };
  }
  // 4) Otra hora (06:15, a los 45 min de abrir el servicio) y sin ?hora (los dos con hora real, mismo minuto)
  for (const h of ['06:15', '']) {
    const B = await calculaR1(URL_APP, { catalogo: true, hora: h, opciones: IPHONE }).catch((e) => ({ error: String(e.message).split('\n')[0] }));
    if (B.error) { console.log('ERROR ' + (h || 'sin hora') + ': ' + B.error); continue; }
    const fic = leerFicha(B.fichaApp), calc = (B.sig.match(/≈\s*(\d+)\s*min/) || [])[1];
    fila(`En app.html (390 px, ${h ? '?hora=' + h : 'sin ?hora, hora real'}): ficha de parada vs Calcula`, `≈ ${fic.min} min (reloj de la app ${B.horaApp})`, `≈ ${calc} min`, h ? 'Calcula usa el reloj real' : 'los dos con hora real', fic.min === calc);
  }
  // 5) Conteo de paradas por sentido, todas las rutas: detalle y lista del menú vs datos/rutas-trazos.js; tarjeta y chip vs datos
  const { c: cBarrido, pg: pgB } = await nuevaPagina(IPHONE, URL_APP); p = pgB;
  await cerrarBienvenida();
  const barrido = await p.evaluate(async (DATOS) => {
    const salida = { dif: [], n: 0, tarjetas: { n: 0, dif: [] } };
    for (const r of DATOS.rutas) {
      const tarj = document.querySelector(`#tarjetas [data-ruta="${r.route_id}"]`);
      salida.tarjetas.n++;
      const esperado = `${r.insignia}: ${r.nombre}`;
      if (!tarj || !(tarj.getAttribute('aria-label') || '').startsWith(esperado)) salida.tarjetas.dif.push(`${r.route_id}: tarjeta «${tarj && tarj.getAttribute('aria-label')}» vs datos «${esperado}»`);
      for (const k of ['IDA', 'REGRESO']) {
        window.SJDR_APP.elegirRuta(r.route_id, k);
        await new Promise((ok) => setTimeout(ok, 20));
        const det = document.querySelector('#detalle-datos').innerText.replace(/\s+/g, ' ');
        const m = det.match(/(\d+)\s*paradas/);
        const ui = m ? Number(m[1]) : 0;
        const filas = document.querySelectorAll('#detalle-datos .parada-fila').length;
        const lista = ((document.querySelector('#detalle-datos summary') || {}).textContent || '').match(/(\d+)/);
        const dato = (r.sentidos[k].paradas || []).length;
        const chip = document.querySelector('.chip-ruta').innerText.replace(/\s+/g, ' ');
        const enc = document.querySelector('#encabezado-ruta').innerText.replace(/\s+/g, ' ');
        salida.n++;
        if (ui !== dato || filas !== dato || (lista && Number(lista[1]) !== dato)) salida.dif.push(`${r.insignia} ${k}: datos ${dato} | detalle ${ui} | filas ${filas} | resumen ${lista ? lista[1] : '-'}`);
        if (!chip.includes(r.insignia) || !chip.includes(r.nombre) || !enc.includes(r.insignia) || !enc.includes(r.nombre)) salida.dif.push(`${r.insignia} ${k}: chip «${chip}» / encabezado «${enc}» ≠ datos «${r.insignia} ${r.nombre}»`);
      }
    }
    return salida;
  }, DATOS);
  await cBarrido.close(); p = null;
  console.log(`Barrido ${barrido.n} ruta-sentidos (42 rutas × 2): diferencias de conteo/chip/encabezado: ${barrido.dif.length}; tarjetas revisadas ${barrido.tarjetas.n}, diferencias ${barrido.tarjetas.dif.length}`);
  barrido.dif.slice(0, 10).forEach((d) => console.log('   ≠ ' + d)); barrido.tarjetas.dif.slice(0, 10).forEach((d) => console.log('   ≠ ' + d));
  C.barrido = barrido;
  fila('Conteo de paradas por sentido (detalle, filas y resumen del menú) y chip/encabezado vs datos/rutas-trazos.js: diferencias', barrido.dif.length, 0, `de ${barrido.n} ruta-sentidos`);
  fila('Insignia + nombre de la tarjeta del menú vs datos/rutas-trazos.js: diferencias', barrido.tarjetas.dif.length, 0, `de ${barrido.tarjetas.n} rutas`);
  // 6) ficha.html: sus 42 nombres (escritos a mano en el archivo) vs datos
  const { c: cF, pg: pgF } = await nuevaPagina(IPHONE, URL_FICHA); p = pgF;
  const nombresFicha = await p.evaluate(() => [...document.querySelectorAll('#lista .fila')].map((f) => ({ id: f.dataset.ruta, ins: f.querySelector('.ins').textContent, nom: f.querySelector('.nom').textContent })));
  await cF.close(); p = null;
  const difF = DATOS.rutas.filter((r, i) => !nombresFicha[i] || nombresFicha[i].id !== r.route_id || nombresFicha[i].ins !== r.insignia || nombresFicha[i].nom !== r.nombre).map((r) => { const f = nombresFicha.find((x) => x.id === r.route_id); return `${r.route_id}: datos «${r.insignia} ${r.nombre}» | ficha.html «${f ? f.ins + ' ' + f.nom : 'falta'}»`; });
  fila('Insignia + nombre + orden de las rutas en ficha.html vs datos/rutas-trazos.js: diferencias', difF.length, 0, `de ${DATOS.rutas.length} rutas; ficha.html trae ${nombresFicha.length}`);
  difF.slice(0, 10).forEach((d) => console.log('   ≠ ' + d)); C.difFicha = difF;
  // 7) R1 en cada lugar: tarjeta, chip, encabezado, ficha de parada, Calcula y ficha.html
  const r1d = DATOS.rutas.find((x) => x.insignia === 'R1');
  fila('R1: insignia y nombre en los datos vs chip y encabezado en app.html (390)', `${r1d.insignia} · ${r1d.nombre}`, `chip «${F390.chip}» / encabezado «${F390.enc}»`, '', F390.chip.includes(r1d.insignia) && F390.chip.includes(r1d.nombre) && F390.enc.includes(r1d.insignia) && F390.enc.includes(r1d.nombre));
  fila('R1: conteo IDA en datos vs detalle de app.html (390 y 1280)', `${r1d.sentidos.IDA.paradas.length}`, `${F390.paradas} / ${F1280.paradas}`, '', String(r1d.sentidos.IDA.paradas.length) === F390.paradas && F390.paradas === F1280.paradas);
  fila('R1: duración IDA en el detalle (app.html) 390 vs 1280', `${F390.dur} min`, `${F1280.dur} min`);
  fila('R1 IDA: paradas del recorrido que dice Calcula («Paradas de este sentido») vs el detalle de app.html', num(A.fichaRuta, /Paradas de este sentido\s*(\d+)/), F390.paradas, 'Calcula en el arnés con ?datos=trazos');
  fila('R1 IDA: duración que dice Calcula (arnés) vs el detalle de app.html', num(A.fichaRuta, /Duración del recorrido\s*(\d+) min/), F390.dur);
} catch (e) { C.error = String(e.stack || e).slice(0, 600); console.log('ERROR en la consistencia: ' + C.error); }
writeFileSync(join(dirCap, 'consistencia.json'), JSON.stringify(C, null, 1));
console.log(`Consistencia: ${C.filas.filter((x) => x.igual).length} iguales, ${C.diferencias.length} diferencias${C.error ? ', con error' : ''}`);

// ═════════ Cierre ═════════
const sinErr = errores.length === 0;
console.log('\n════════ RESUMEN ════════');
for (const r of resultados) console.log(`${r.ok ? 'PASA ' : 'FALLA'}  ${r.paso}) ${r.titulo}`);
console.log(`Errores de página: ${errores.length}${errores.length ? ' → ' + errores.join(' / ') : ''}`);
const fallas = resultados.filter((r) => !r.ok && r.paso !== 'f2').length + (sinErr ? 0 : 1);
writeFileSync(join(dirCap, 'resultados.json'), JSON.stringify({ resultados, errores, ida }, null, 1));
console.log(fallas ? `FALLAN ${fallas} (sin contar f2, que es del arnés)` : 'TODO PASÓ en WebKit con iPhone 13');
await b.close();
process.exit(fallas ? 1 : 0);
