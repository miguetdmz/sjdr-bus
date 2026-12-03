// D-78 · prueba de USUARIO de la app construida (v0.9), en un teléfono de la matriz, desde cero y solo con toques (lección 5).
// Corre contra la app COMPILADA servida con `vite preview` (APP_URL; probar-telefonos.sh la levanta). Cada paso imprime «PASA» o
// «FALLA»; la segunda pasada (etiqueta @320) repite todo a 320 px de ancho con el mismo motor.
//   Recorrido: bienvenida · elegir R1 · ruta punteada · abrir una parada · tocar el camión · lista de paradas ·
//   activar ubicación (emulada) y tablero de D-79 · Calcula tu ruta · girar a horizontal.
// Uso: DISPOSITIVO="Pixel 7" APP_URL=http://localhost:4320/ node docs/evidencia/v09/probar-app-telefono.mjs
//      DEFECTO=1 ...  (lección 15: pone a propósito un texto prohibido y un código de parada a la vista; los pasos deben FALLAR)
import { webkit, chromium, devices } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fijarHora } from '../../../pruebas-navegador/v09-ayuda.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const DEFECTO = process.env.DEFECTO === '1';
const APP = process.env.APP_URL ?? 'http://localhost:4320/';
const DISPOSITIVO = process.env.DISPOSITIVO || 'iPhone 13';
if (!devices[DISPOSITIVO]) {
  console.error(`DISPOSITIVO desconocido: ${DISPOSITIVO}`);
  process.exit(2);
}
const perfil = devices[DISPOSITIVO];
const motor = perfil.defaultBrowserType === 'chromium' ? chromium : webkit;
const dirCap = join(aqui, 'telefonos', DISPOSITIVO.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase());
mkdirSync(dirCap, { recursive: true });
if (!DEFECTO) for (const f of readdirSync(dirCap)) if (/\.jpg$/.test(f)) rmSync(join(dirCap, f));
const UBICACION = { latitude: 20.38529, longitude: -99.96639 }; // la de la maqueta de D-79 (a 150 m de una parada de R1, R11 y R14)
const RE_CODIGO = /P-\d{3,}/;
const RE_ENVIVO = /EN\s+VIVO/i;

console.log(`Teléfono: ${DISPOSITIVO} · ${perfil.viewport.width}×${perfil.viewport.height} · motor ${perfil.defaultBrowserType}`);
const navegador = await motor.launch();
const errores = [];
let ctx, p, ETQ = '', nCap = 0, paraGirar = null;

async function nuevoTelefono(ancho) {
  const opciones = { ...perfil, ...(ancho ? { viewport: { width: ancho, height: 640 }, screen: { width: ancho, height: 640 } } : {}), locale: 'es-MX', timezoneId: 'America/Mexico_City', geolocation: UBICACION, serviceWorkers: 'block' };
  ctx = await navegador.newContext(opciones);
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  p = await ctx.newPage();
  // «ResizeObserver loop completed with undelivered notifications» es un aviso inofensivo de WebKit que también da v0.8 (el
  // observador del aviso de la ruta, de D-58): no es una falla de la app; se deja fuera a propósito y se dice en el reporte.
  const inofensivo = (t) => /ResizeObserver loop/.test(t);
  p.on('pageerror', (e) => { if (!inofensivo(e.message)) errores.push(`[${ETQ || '390'}] ${e.message}`); });
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text()) && !inofensivo(m.text())) errores.push(`[${ETQ || '390'}] ${m.text()}`); });
  paraGirar = { ancho: p.viewportSize().width, alto: p.viewportSize().height };
  await fijarHora(p, '11:55', { corre: false }); // la hora de la app queda en un momento con servicio (5:30 a 22:00)
}

async function cap(nombre) {
  if (DEFECTO) return;
  nCap++;
  await p.screenshot({ path: join(dirCap, `${String(nCap).padStart(2, '0')}-${ETQ ? 'w320-' : ''}${nombre}.jpg`), type: 'jpeg', quality: 78, scale: 'css' });
}

// El dedo: lleva el elemento a la vista y toca su centro con un toque de pantalla. Si en ese punto hay OTRA cosa encima,
// el toque caería en ella: se reporta «tapado» y no se toca.
async function dedo(loc, desc) {
  const el = loc.first();
  await el.waitFor({ state: 'attached', timeout: 5000 });
  await el.evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'nearest' }));
  await p.waitForTimeout(250);
  const box = await el.boundingBox();
  if (!box || !box.width || !box.height) throw new Error(`«${desc}» no tiene tamaño visible`);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const golpe = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    const ok = !!t && (e === t || e.contains(t) || t.contains(e));
    const q = t && (t.closest('button,a,label,summary,select,input') || t);
    return { ok, quien: String(q ? q.getAttribute('aria-label') || q.title || q.className || q.tagName : 'nada').slice(0, 50) };
  }, [x, y]);
  if (!golpe.ok) throw new Error(`al tocar «${desc}» el dedo cae en otra cosa: «${golpe.quien}» (tapado)`);
  await p.touchscreen.tap(x, y);
}
const visible = async (loc, ms = 2500) => { try { await loc.first().waitFor({ state: 'visible', timeout: ms }); return true; } catch { return false; } };
const texto = async (loc) => (((await loc.first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim());
const pagina = () => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));

// Medida de la pantalla: sin scroll de lado, nada visible pasa del ancho, ningún código de parada ni «EN VIVO».
async function revisar(r, nombre) {
  const m = await p.evaluate(() => {
    const W = innerWidth;
    let maxDer = 0, quien = '';
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('.leaflet-container') && !e.closest('.leaflet-control')) continue; // lo que el mapa recorta (camiones y paradas fuera de la vista) no desborda
      if (e.closest('svg') && e.tagName !== 'svg') continue;
      const rc = e.getBoundingClientRect(), cs = getComputedStyle(e);
      if (!rc.width || !rc.height || cs.display === 'none' || cs.visibility === 'hidden' || e.closest('[hidden], .cerrada, .cn-primera, .cn-chev')) continue;
      if (rc.right > maxDer) { maxDer = rc.right; quien = typeof e.className === 'string' ? `.${e.className.split(' ')[0]}` : e.tagName; }
    }
    const atributos = [...document.querySelectorAll('[aria-label],[title]')].filter((e) => e.getBoundingClientRect().width).map((e) => `${e.getAttribute('aria-label') || ''} ${e.title || ''}`).join(' || ');
    return { W, scrollLado: document.documentElement.scrollWidth - W, maxDer: Math.round(maxDer), quien, atributos };
  });
  const t = await pagina();
  if (m.scrollLado > 0 || m.maxDer > m.W + 1) { r.ok = false; r.notas.push(`[${nombre}] DESBORDE: scroll de lado ${m.scrollLado}, borde derecho ${m.maxDer} (${m.quien}) contra ${m.W}`); }
  if (RE_CODIGO.test(t) || RE_CODIGO.test(m.atributos)) { r.ok = false; r.notas.push(`[${nombre}] código de parada a la vista`); }
  if (RE_ENVIVO.test(t) || RE_ENVIVO.test(m.atributos)) { r.ok = false; r.notas.push(`[${nombre}] «EN VIVO» presente`); }
  return m;
}
async function inyectar() {
  if (!DEFECTO) return;
  await p.evaluate(() => { const d = document.createElement('div'); d.textContent = 'P-3107 EN VIVO'; d.style.cssText = 'position:fixed;left:4px;top:120px;z-index:99999;background:#fff;padding:2px;font:12px sans-serif'; document.body.append(d); });
}

let pasan = 0, fallan = 0;
async function paso(id, titulo, fn) {
  const r = { ok: true, vio: '', notas: [] };
  const nombre = `${id}${ETQ}`;
  try { await fn(r); } catch (e) { r.ok = false; r.notas.push(`ERROR: ${String(e.message).split('\n')[0].slice(0, 220)}`); try { await cap(`${id}-error`); } catch { /* nada */ } }
  if (r.ok) pasan++; else fallan++;
  console.log(`${r.ok ? 'PASA ' : 'FALLA'} ${nombre}) ${titulo} — ${r.vio}`);
  for (const n of r.notas) console.log(`     · ${n}`);
}

// Cierra lo que haya abierto (ficha de parada o del camión, menú) como lo haría la persona.
async function despejar() {
  if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(p.locator('#cerrar-ficha-est'), '✕ de la ficha'); await p.waitForTimeout(400); }
  if (await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'))) { await dedo(p.getByRole('button', { name: 'Cerrar el menú' }), '✕ del menú'); await p.waitForTimeout(500); }
}

async function recorrido() {
  await paso('a', 'abrir la app por primera vez: sale «Así funciona» con sus 3 pasos', async (r) => {
    await p.goto(APP);
    await p.waitForLoadState('networkidle');
    const dialogo = p.getByRole('dialog');
    if (!(await visible(dialogo))) throw new Error('no sale «Así funciona»');
    const pasos = await p.locator('#bienvenida .pasos li').count();
    await inyectar();
    await revisar(r, 'a');
    await cap('a-bienvenida');
    r.ok = r.ok && pasos === 3;
    r.vio = `${pasos} pasos; «Elegir ruta» ${(await visible(p.getByRole('button', { name: 'Elegir ruta' }))) ? 'sí' : 'NO'}`;
  });

  await paso('b', 'tocar «Elegir ruta» y la tarjeta de la R1: sale su detalle (Pedregoso – Centro, Ida)', async (r) => {
    await dedo(p.getByRole('button', { name: 'Elegir ruta' }), 'Elegir ruta');
    await p.waitForTimeout(700);
    if (!(await visible(p.locator('#tarjetas .tarjeta-ruta').first()))) throw new Error('no salen las tarjetas de rutas');
    const n = await p.locator('#tarjetas .tarjeta-ruta').count();
    await dedo(p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'tarjeta R1');
    await p.waitForTimeout(900);
    const enc = await texto(p.locator('#encabezado-ruta'));
    const sent = await p.locator('#segmento input:checked').getAttribute('value');
    await inyectar();
    await revisar(r, 'b');
    await cap('b-detalle');
    r.vio = `${n} tarjetas; encabezado «${enc}»; sentido ${sent}`;
    r.ok = r.ok && /R1/.test(enc) && /Pedregoso/.test(enc) && sent === 'ida' && n >= 40;
  });

  await paso('c', 'cerrar el menú: la ruta se ve PUNTEADA con «Ida · ESTIMADO», sin línea continua', async (r) => {
    await dedo(p.getByRole('button', { name: 'Cerrar el menú' }), '✕ del menú');
    await p.waitForTimeout(1500);
    const lineas = await p.evaluate(() => [...document.querySelectorAll('.leaflet-overlay-pane path')].map((e) => getComputedStyle(e).strokeDasharray));
    const chip = await texto(p.locator('#chip-ruta'));
    const paradas = await p.locator('.parada-num').count();
    await revisar(r, 'c');
    await cap('c-ruta');
    r.vio = `${lineas.length} líneas (${lineas.filter((d) => d === 'none' || d === '').length} continuas); ${paradas} paradas con punto; aviso «${chip.slice(0, 60)}»`;
    r.ok = r.ok && lineas.length >= 1 && lineas.every((d) => d && d !== 'none') && /ESTIMADO/.test(chip) && paradas >= 10;
  });

  await paso('d', 'tocar una parada en el mapa: ficha con «≈ N min», ESTIMADO y sin código de parada', async (r) => {
    await dedo(p.locator('.parada-num.inicio'), 'parada de inicio');
    if (!(await visible(p.locator('#ficha-est .proximo')))) throw new Error('no salió la ficha de la parada');
    await p.waitForTimeout(500);
    const f = await texto(p.locator('#ficha-est'));
    await inyectar();
    await revisar(r, 'd');
    await cap('d-parada');
    r.vio = `«${f.slice(0, 120)}»`;
    r.ok = r.ok && /≈\s*\d+\s*min/.test(f) && /ESTIMADO/.test(f) && /EJEMPLO/.test(f) && /¿Qué lo mueve\?/.test(f);
  });

  await paso('e', 'tocar el camión del mapa: ficha del camión con «Próxima parada», ESTIMADO', async (r) => {
    await despejar();
    const hay = await visible(p.locator('.bus-mapa'));
    if (!hay) throw new Error('no hay camión en el mapa (a las 11:55 debería haber uno)');
    await dedo(p.locator('.bus-mapa'), 'camión');
    if (!(await visible(p.locator('#ficha-est .cam')))) throw new Error('no salió la ficha del camión');
    await p.waitForTimeout(500);
    const f = await texto(p.locator('#ficha-est'));
    await revisar(r, 'e');
    await cap('e-camion');
    r.vio = `«${f.slice(0, 130)}»`;
    r.ok = r.ok && /Próxima parada/.test(f) && /ESTIMADO/.test(f);
  });

  await paso('f', 'lista de paradas del detalle: tocar una fila abre la ficha de ESA parada', async (r) => {
    await despejar();
    await dedo(p.locator('#chip-ruta .ver'), 'Ver detalle');
    await p.waitForTimeout(800);
    const filas = await p.locator('.linea-paradas .parada-fila').count();
    await dedo(p.locator('.linea-paradas .parada-fila[data-orden="3"]'), 'parada 3 de la lista');
    if (!(await visible(p.locator('#ficha-est .proximo')))) throw new Error('no salió la ficha');
    await p.waitForTimeout(500);
    const cab = await p.locator('#ficha-est .ficha-est-cab').getAttribute('aria-label');
    await revisar(r, 'f');
    await cap('f-lista');
    r.vio = `${filas} filas; ficha «${cab}»`;
    r.ok = r.ok && filas === 29 && /Parada 3 de 29/.test(cab);
  });

  await paso('g', 'activar la ubicación (emulada): «Activa tu ubicación» → cápsula de la parada más cercana → tablero con 2 rutas', async (r) => {
    await despejar();
    if (!(await visible(p.locator('#cercana-pill')))) throw new Error('no se ve la pastilla «Activa tu ubicación»');
    await ctx.grantPermissions(['geolocation']); // la persona toca «Permitir» en el aviso del teléfono
    await dedo(p.locator('#cercana-pill'), 'Activa tu ubicación');
    if (!(await visible(p.locator('#cercana .cn-caja')))) throw new Error('no salió la cápsula');
    await p.waitForTimeout(500);
    const cap1 = await texto(p.locator('#cercana-cab'));
    await dedo(p.locator('#cercana-cab'), 'cápsula');
    await p.waitForTimeout(1300);
    const nFilas = await p.locator('#cercana .cn-fila').count();
    const tab = await texto(p.locator('#cercana'));
    // el zoom y «mi ubicación» no quedan bajo el tablero (teléfono parado)
    const [c, z] = await Promise.all([p.locator('#cercana .cn-caja').boundingBox(), p.locator('.leaflet-control-zoom').boundingBox()]);
    await inyectar();
    await revisar(r, 'g');
    await cap('g-tablero');
    const sinEncima = !(z && c) || z.y >= c.y + c.height - 1 || z.x >= c.x + c.width - 1;
    r.vio = `cápsula «${cap1.slice(0, 80)}»; ${nFilas} filas; zoom ${sinEncima ? 'sin encimarse' : 'ENCIMADO'}`;
    r.ok = r.ok && nFilas === 2 && /ESTIMADO/.test(tab) && !/en vivo/i.test(tab) && /\+\d+ rutas? más/.test(tab) && sinEncima;
  });

  await paso('g2', 'tocar una fila del tablero abre esa ruta, su sentido y esa parada', async (r) => {
    const insFila = await texto(p.locator('#cercana .cn-fila .cn-ins'));
    await dedo(p.locator('#cercana .cn-fila').first(), 'primera fila del tablero');
    if (!(await visible(p.locator('#ficha-est .proximo')))) throw new Error('no salió la ficha de la parada');
    await p.waitForTimeout(700);
    const cab = await p.locator('#ficha-est .ficha-est-cab').getAttribute('aria-label');
    await revisar(r, 'g2');
    await cap('g2-fila');
    r.vio = `fila ${insFila} → ficha «${cab}»`;
    r.ok = r.ok && cab.includes(`ruta ${insFila}`);
  });

  await paso('h', '«Calcula tu ruta»: «centro» → lugar → «Tu parada» → una ruta → indicaciones y siguiente camión', async (r) => {
    await despejar();
    await dedo(p.getByRole('button', { name: '¿A dónde quieres ir?' }), '¿A dónde quieres ir?');
    await p.waitForTimeout(800);
    const campo = p.locator('#calc-destino');
    if (!(await visible(campo))) throw new Error('no se ve el campo de destino');
    const salida = await texto(p.locator('.calc-salida-texto'));
    await dedo(campo, 'campo de destino');
    await p.keyboard.type('centro', { delay: 50 });
    await p.waitForTimeout(500);
    const nLug = await p.locator('.calc-lugar').count();
    if (!nLug) throw new Error('«centro» no ofrece ningún lugar');
    await dedo(p.locator('.calc-lugar', { hasText: /Inicio o fin de ruta/ }).or(p.locator('.calc-lugar')).first(), 'lugar de la lista');
    await p.waitForTimeout(700);
    if (!(await visible(p.locator('.calc-parada')))) throw new Error('no salió «Tu parada»');
    await dedo(p.locator('.calc-parada'), 'Tu parada');
    await p.waitForTimeout(400);
    const rutas = p.locator('button.calc-ruta:not(.no)');
    if (!(await rutas.count())) throw new Error('la parada no ofrece una ruta directa');
    // se prefiere una ruta con valores (R1, R11 o R14) para ver un número; si no hay, la primera (puede decir «dato por capturar»)
    const conValores = rutas.filter({ hasText: /(^|\s)(R1|R11|R14)\s/ });
    await dedo((await conValores.count()) ? conValores : rutas, 'una ruta');
    await p.waitForTimeout(1200);
    const pasos = await p.locator('.calc-pasos li').count();
    const sig = await texto(p.locator('.calc-sig .proximo'));
    // el siguiente camión del bloque de la ruta queda a la vista sin que la persona deslice (D-78)
    const m = await p.evaluate(() => { const cu = document.querySelector('#hoja .hoja-cuerpo').getBoundingClientRect(); const px = document.querySelector('.calc-ruta-ficha .proximo').getBoundingClientRect(); return { falta: Math.max(0, Math.round(px.bottom - Math.min(cu.bottom, innerHeight))) }; });
    await inyectar();
    await revisar(r, 'h');
    await cap('h-calcula');
    r.vio = `sales de «${salida.slice(0, 40)}»; ${nLug} lugares; ${pasos} pasos; siguiente camión «${sig.slice(0, 60)}»; faltan ${m.falta} px para verlo`;
    r.ok = r.ok && pasos === 4 && /(≈\s*\d+\s*min|Dato por capturar|Fuera del horario|Ya no hay)/i.test(sig) && /ESTIMADO|Dato por capturar|Fuera del horario|Ya no hay/i.test(sig) && m.falta <= 0;
  });

  await paso('i', 'girar a horizontal: nada se sale, la barra y el mapa siguen y la tarjeta de «tu parada» no tapa el zoom', async (r) => {
    await despejar();
    const { ancho, alto } = paraGirar;
    await p.setViewportSize({ width: alto, height: ancho });
    await p.waitForTimeout(900);
    await revisar(r, 'i');
    const v = {
      barra: await visible(p.locator('#barra')), zoom: await visible(p.locator('.leaflet-control-zoom')), ubicame: await visible(p.locator('#ubicame')),
      caps: await visible(p.locator('#cercana .cn-caja')),
    };
    const [c, z] = await Promise.all([p.locator('#cercana .cn-caja').boundingBox(), p.locator('.leaflet-control-zoom').boundingBox()]);
    const sinEncima = !c || !z || z.x >= c.x + c.width - 1 || z.y >= c.y + c.height - 1;
    await cap('i-horizontal');
    r.vio = `${alto}×${ancho}: barra ${v.barra ? 'sí' : 'NO'}, zoom ${v.zoom ? 'sí' : 'NO'}, «mi ubicación» ${v.ubicame ? 'sí' : 'NO'}, tarjeta ${v.caps ? 'sí' : 'NO'}, ${sinEncima ? 'nada se encima' : 'ENCIMADO'}`;
    r.ok = r.ok && v.barra && v.zoom && v.ubicame && v.caps && sinEncima;
    await p.setViewportSize({ width: ancho, height: alto });
    await p.waitForTimeout(500);
  });
}

try {
  await nuevoTelefono();
  await recorrido();
  await ctx.close();
  ETQ = '@320';
  await nuevoTelefono(320);
  await recorrido();
  await ctx.close();
} finally {
  await navegador.close();
}
if (errores.length) {
  fallan++;
  console.log(`FALLA errores de página — ${errores.length}`);
  for (const e of errores.slice(0, 5)) console.log(`     · ${e.slice(0, 200)}`);
}
console.log(`\n${DISPOSITIVO}: pasan ${pasan}, fallan ${fallan}`);
process.exit(fallan ? 1 : 0);
