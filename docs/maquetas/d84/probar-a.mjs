// D-84 · parte A (Calcula tu ruta) · prueba de usuario de la maqueta: renglones 1, 2, 3, 4, 5, 8 y 9 de ESPEC.md.
// Solo toques (dedo en iPhone, clic en computadora) y escribir; lo que se mide, se mide en la pantalla (cajas y lo que hay encima).
// Mismo escenario que Miguel y Fable: ubicación de ejemplo (Pedregoso), R1 en Rutas, Pedregoso → Centro y Pedregoso → Galerías San
// Juan del Río con la R2. Hora de la app: 10:00 am del 27 nov 2026 (México), con el reloj andando (D-83: con la hora congelada
// Leaflet no anima el mapa). La R1 tiene servicio de 05:30 a 22:00 (EJEMPLO): 10:00 queda dentro.
//
// Uso: node docs/maquetas/d84/probar-a.mjs <carpeta compilada> [capturas antes|despues] [solo=R1,R3] [equipos=iphone,pc,320]
//   Contra v0.9 (npm run build → web/dist) los pasos deben FALLAR (lección 15); contra la maqueta, pasar.
//   Antes de cada corrida, la compilación debe haber salido con código 0 (lección 17): el guion lo revisa con la huella de
//   index.html y lo dice, pero quien compila es quien llama (ver el reporte).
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
const r2Ida = TRAZOS.rutas.find((r) => r.insignia === 'R2').sentidos.IDA.paradas;

const PERFIL = {
  iphone: { motor: webkit, ancho: '390', ctx: { ...devices['iPhone 13'] }, tel: true },
  pc: { motor: chromium, ancho: '1280', ctx: { viewport: { width: 1280, height: 800 } }, tel: false },
  320: { motor: chromium, ancho: '320', ctx: { viewport: { width: 320, height: 658 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, tel: true },
};

// ───────────── ayudas de usuario ─────────────
const exige = (c, m) => {
  if (!c) throw new Error(m);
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
  return { nav, p, errores, tel: perfil.tel, ancho: perfil.ancho };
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
  await u.p.screenshot({ path: `${CAP}A${renglon}-${FASE}-${u.ancho}-${que}.jpg`, quality: 80 });
}

// ───────────── el escenario ─────────────
async function rutasR1(u) {
  await abrirMenu(u);
  await dedo(u, '#pestana-rutas');
  if (await u.p.locator('#ruta-elegida').isVisible()) {
    await u.p.locator('#cambiar-ruta').evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await dedo(u, '#cambiar-ruta');
  }
  await dedo(u, '#tarjetas .tarjeta-ruta[data-ruta="U-001"]');
  await quieto(u);
}
async function aCalcula(u) {
  await abrirMenu(u);
  await dedo(u, '#pestana-calcula');
  await u.p.waitForSelector('#calc-destino');
}
async function pedregosoCentro(u) {
  await aCalcula(u);
  await dedo(u, u.p.locator('[data-ej]', { hasText: 'Pedregoso → Centro' }));
  await quieto(u);
}
async function aGalerias(u) {
  // De Pedregoso → Centro (ubicación de ejemplo) se borra el destino y se escribe Galerías, como Fable.
  await pedregosoCentro(u);
  await dedo(u, '[data-acc="quitar"]');
  await dedo(u, '#calc-destino');
  await u.p.keyboard.type('Galerías', { delay: 30 });
  await u.p.waitForTimeout(300);
  await dedo(u, u.p.locator('.calc-lugar', { hasText: 'Plaza comercial' }).filter({ hasText: /Galerías San Juan del Río/ }));
  await quieto(u);
}
const tarjetaDe = (u, ins) => u.p.locator('.calc-ruta', { has: u.p.locator('strong', { hasText: new RegExp(`^${ins}$`) }) }).first();
async function elegirEnCalcula(u, ins) {
  // En v0.9 hay que tocar «Tu parada» para ver las rutas; en la maqueta ya se ven. Se toca solo si no se ven.
  if (!(await tarjetaDe(u, ins).isVisible().catch(() => false))) await dedo(u, '.calc-parada');
  await dedo(u, tarjetaDe(u, ins));
  await quieto(u);
}
async function galeriasR2(u) {
  await rutasR1(u);
  await cerrarMenuTel(u);
  await aGalerias(u);
  await elegirEnCalcula(u, 'R2');
}

// ───────────── medidas en la pantalla ─────────────
// Etiquetas del mapa (v0.9: .calc-pin span; maqueta: .calc-pin84 .calc-et): texto, caja y punto (el ancla del marcador).
const etiquetas = (u) =>
  u.p.evaluate(() =>
    [...document.querySelectorAll('.leaflet-marker-pane .calc-pin, .leaflet-marker-pane .calc-pin84')].map((m) => {
      const caja = m.querySelector('.calc-et') || m.querySelector('span');
      const a = m.getBoundingClientRect();
      const k = caja.getBoundingClientRect();
      return { texto: caja.innerText.replace(/\s+/g, ' ').trim(), x: a.left, y: a.top, caja: { l: k.left, t: k.top, r: k.right, b: k.bottom } };
    }),
  );
const etiquetaCon = (lista, re) => lista.find((e) => re.test(e.texto));
// ¿Se ve ese punto del mapa? Dentro de la pantalla y lo de encima es parte del mapa (no el menú, la barra ni la barra de abajo).
const seVe = (u, x, y) =>
  u.p.evaluate(([x, y]) => {
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const t = document.elementFromPoint(x, y);
    return !!t && !!t.closest('#mapa');
  }, [x, y]);
const cajaSeVe = async (u, c) => (await seVe(u, c.l + 2, c.t + 2)) && (await seVe(u, c.r - 2, c.b - 2)) && (await seVe(u, (c.l + c.r) / 2, (c.t + c.b) / 2));
const paradasEnMapa = (u) =>
  u.p.evaluate(() =>
    [...document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon.parada-num')].map((m) => {
      const k = (m.firstElementChild || m).getBoundingClientRect();
      return { titulo: m.getAttribute('title') || '', caja: { l: k.left, t: k.top, r: k.right, b: k.bottom } };
    }),
  );
const trazos = (u) => u.p.locator('.leaflet-overlay-pane path').count();
const encima = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
async function traslapes(u) {
  const et = await etiquetas(u);
  const pa = await paradasEnMapa(u);
  const v = await u.p.evaluate(() => ({ w: innerWidth, h: innerHeight }));
  const enPantalla = (c) => c.r > 0 && c.b > 0 && c.l < v.w && c.t < v.h;
  const malos = [];
  // Lo que se ve encima del número de cada parada (el centro de su dibujo): si es una etiqueta o el punto de una etiqueta, la tapa.
  // (Una caja que no se mide así: el punto rojo de «Destino» encima del 26 pasó la medida de cajas; visto en la captura.)
  const tapadas = await u.p.evaluate(() =>
    [...document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon.parada-num')].flatMap((m) => {
      const k = (m.firstElementChild || m).getBoundingClientRect();
      const cx = k.left + k.width / 2;
      const cy = k.top + k.height / 2;
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return [];
      // 9 puntos sobre el dibujo de la parada (donde va el número): centro y a ±30 % del ancho y del alto.
      for (const dx of [-0.3, 0, 0.3]) {
        for (const dy of [-0.3, 0, 0.3]) {
          const t = document.elementFromPoint(cx + dx * k.width, cy + dy * k.height);
          const et = t && t.closest('.calc-pin, .calc-pin84, .calc-pin84-punto');
          if (et) return [`${(et.innerText || '').replace(/\s+/g, ' ').trim() || 'el punto de una etiqueta'} tapa ${m.getAttribute('title')}`];
        }
      }
      return [];
    }),
  );
  malos.push(...tapadas);
  for (const e of et) {
    if (!enPantalla(e.caja)) continue;
    for (const p of pa) if (enPantalla(p.caja) && encima(e.caja, p.caja) > 0.5) malos.push(`«${e.texto}» tapa ${p.titulo}`);
    for (const o of et) if (o !== e && o.texto < e.texto && encima(e.caja, o.caja) > 0.5) malos.push(`«${e.texto}» encima de «${o.texto}»`);
  }
  return { malos, etiquetas: et.length, paradas: pa.length };
}
const norm = (t) => String(t).toLocaleLowerCase('es').replace(/\s+/g, ' ').trim();
// La ficha de la parada se ve completa: 9 puntos de su caja, dentro de la pantalla y sin nada encima (ni el menú ancho de Calcula).
async function fichaCompleta(u) {
  const r = await u.p.locator('#ficha-est').evaluate((f) => {
    const k = f.getBoundingClientRect();
    const malos = [];
    for (const fx of [0.04, 0.5, 0.96]) {
      for (const fy of [0.06, 0.5, 0.94]) {
        const x = k.left + fx * k.width;
        const y = k.top + fy * k.height;
        const t = document.elementFromPoint(x, y);
        if (x < 0 || y < 0 || x > innerWidth || y > innerHeight || !t || !f.contains(t)) malos.push(`${Math.round(x)},${Math.round(y)} ${t ? t.id || t.className : 'fuera'}`);
      }
    }
    return malos;
  });
  exige(!r.length, `la ficha no se ve completa: ${r.slice(0, 3).join(' | ')}`);
}
async function nombreFicha(u) {
  const a = await u.p.locator('#ficha-est .ficha-est-cab').first().getAttribute('aria-label');
  const m = /^Parada \d+ de \d+: (.*), (Ida|Vuelta), ruta/.exec(a || '');
  return m ? m[1] : null;
}

// ───────────── los pasos (cada uno, un criterio de ESPEC.md) ─────────────
const PASOS = {
  // Renglón 1: la R2 elegida se dibuja (40 paradas de su ida, nada de la R1) y tu parada, Bájate y Destino quedan a la vista sin tocar el mapa.
  'R1 viniendo de la R1 en Rutas, Galerías + R2: el trazo es el de la R2, nada de la R1, y tu parada, Bájate y Destino se ven sin tocar el mapa': async (u) => {
    await rutasR1(u);
    await cerrarMenuTel(u);
    await foto(u, 1, 'r1-en-rutas');
    await aGalerias(u);
    await elegirEnCalcula(u, 'R2');
    await foto(u, 1, 'r2-elegida');
    await cerrarMenuTel(u); // en teléfono, para ver el mapa se cierra el menú (sin tocar el mapa)
    await foto(u, 1, 'r2-mapa');
    const pa = await paradasEnMapa(u);
    const esperadas = new Set(r2Ida.filter((p) => p.lat != null).map((p) => `Parada ${p.orden}: ${p.nombre}`));
    const ajenas = pa.filter((p) => !esperadas.has(p.titulo));
    exige(pa.length > 0, 'no hay paradas de ninguna ruta en el mapa');
    exige(!ajenas.length, `${ajenas.length} paradas que no son de la R2 ida (p. ej. ${ajenas[0]?.titulo})`);
    exige(pa.length === esperadas.size, `paradas de la R2 dibujadas: ${pa.length} de ${esperadas.size} con punto (40 en la lista)`);
    const et = await etiquetas(u);
    for (const [re, que] of [[/tu parada/i, 'tu parada'], [/b[aá]jate/i, 'Bájate'], [/destino/i, 'Destino']]) {
      const e = etiquetaCon(et, re);
      exige(e, `no hay etiqueta «${que}» en el mapa`);
      exige(await seVe(u, e.x, e.y), `el punto de «${que}» no se ve (fuera o bajo el menú/la barra)`);
      exige(await cajaSeVe(u, e.caja), `la etiqueta «${que}» no se ve completa`);
    }
  },
  // Renglón 1 (y regla 10, lo que vigilaba p5-h): se dibuja el sentido que se toma, no el otro.
  'R1b Pedregoso → Loma Alta, R11 en vuelta: se dibujan las paradas de la vuelta de la R11 y la ficha de tu parada dice Vuelta': async (u) => {
    await aCalcula(u);
    await dedo(u, '[data-acc="otro"]');
    await dedo(u, '#calc-origen');
    await u.p.keyboard.type('pedregoso', { delay: 30 });
    await dedo(u, u.p.locator('[data-o]', { hasText: 'Pedregoso' }));
    await dedo(u, '#calc-destino');
    await u.p.keyboard.type('loma alta', { delay: 30 });
    await dedo(u, u.p.locator('.calc-lugar', { hasText: 'Loma Alta' }));
    await quieto(u);
    await elegirEnCalcula(u, 'R11');
    exige(/Vuelta/.test(await u.p.locator('[data-r="ic-sentido"]').innerText()), 'la R11 recomendada no va en vuelta');
    const vuelta = TRAZOS.rutas.find((r) => r.insignia === 'R11').sentidos.REGRESO.paradas.filter((p) => p.lat != null).map((p) => `Parada ${p.orden}: ${p.nombre}`);
    await cerrarMenuTel(u);
    const pa = await paradasEnMapa(u);
    const ajenas = pa.filter((p) => !vuelta.includes(p.titulo));
    exige(pa.length === vuelta.length && !ajenas.length, `paradas dibujadas ${pa.length} (vuelta con punto: ${vuelta.length}); ajenas: ${ajenas.length}`);
    const e = etiquetaCon(await etiquetas(u), /tu parada/i);
    exige(e, 'no hay etiqueta de tu parada');
    await tocarXY(u, (e.caja.l + e.caja.r) / 2, (e.caja.t + e.caja.b) / 2);
    await quieto(u);
    const cab = await u.p.locator('#ficha-est .ficha-est-cab').first().getAttribute('aria-label').catch(() => null);
    exige(/Vuelta, ruta R11/.test(cab || ''), `la ficha no es de la vuelta de la R11: ${cab}`);
  },
  // Renglón 2: un solo nombre para tu parada (tarjeta, indicación, etiqueta del mapa y ficha que abre el mapa).
  'R2 Galerías + R2: el nombre de tu parada es el mismo en la tarjeta, la indicación 1, la etiqueta del mapa y la ficha': async (u) => {
    await galeriasR2(u);
    const tarjeta = (await u.p.locator('.calc-parada b').first().innerText()).trim();
    const paso1 = await u.p.locator('.calc-pasos li').first().innerText();
    const numCalcula = await u.p.locator('.calc-sig .proximo').first().getAttribute('data-proximo');
    await foto(u, 2, 'tarjeta-e-indicacion');
    // La ficha que abre el mapa: «Ver en el mapa» (v0.9 la abría así); si no abre ficha, se toca la etiqueta de tu parada en el mapa.
    await dedo(u, '.calc-enlace-mapa');
    await quieto(u);
    if (!(await u.p.locator('#ficha-est').isVisible())) {
      await cerrarMenuTel(u);
      const e = etiquetaCon(await etiquetas(u), /tu parada/i);
      exige(e, 'no hay etiqueta de tu parada en el mapa');
      await tocarXY(u, (e.caja.l + e.caja.r) / 2, (e.caja.t + e.caja.b) / 2);
      await quieto(u);
    }
    await foto(u, 2, 'ficha');
    exige(await u.p.locator('#ficha-est').isVisible(), 'el mapa no abre la ficha de tu parada');
    await fichaCompleta(u);
    const ficha = await nombreFicha(u);
    const et = etiquetaCon(await etiquetas(u), /tu parada/i);
    const nombres = { tarjeta, indicacion: paso1, etiqueta: et?.texto ?? '(sin etiqueta)', ficha: ficha ?? '(sin ficha)' };
    exige(norm(paso1).includes(norm(tarjeta)), `la indicación 1 no dice «${tarjeta}»: ${JSON.stringify(nombres)}`);
    exige(et && norm(et.texto).includes(norm(tarjeta)), `la etiqueta del mapa no dice «${tarjeta}»: ${JSON.stringify(nombres)}`);
    exige(ficha && norm(ficha) === norm(tarjeta), `la ficha dice otro nombre: ${JSON.stringify(nombres)}`);
    // Lección 3: la ficha da el mismo «próximo camión» que Calcula (era lo que vigilaba p5-b con «Ver en el mapa»).
    const numFicha = await u.p.locator('#ficha-est .proximo').first().getAttribute('data-proximo');
    exige(numFicha === numCalcula, `próximo camión: Calcula ${numCalcula}, ficha ${numFicha}`);
  },
  // Renglón 3: borrar la consulta borra todo (Calcula), y en Rutas no quedan marcas de la consulta; botón con icono para quitar la ruta.
  'R3a Calcula: el botón con icono borra destino, ruta, tu parada, Bájate y Destino del mapa; la salida se queda': async (u) => {
    await galeriasR2(u);
    const boton = u.p.locator('[data-acc="quitar"]');
    exige(await boton.locator('svg').count(), 'el botón de borrar no es un icono');
    exige(!(await boton.innerText()).trim(), 'el botón de borrar lleva palabra');
    await cerrarMenuTel(u);
    await foto(u, 3, 'calcula-antes-de-borrar');
    await abrirMenu(u);
    await dedo(u, boton);
    await cerrarMenuTel(u);
    await foto(u, 3, 'calcula-borrada');
    const et = await etiquetas(u);
    const pa = await paradasEnMapa(u);
    const lineas = await trazos(u);
    exige(!et.length && !pa.length && !lineas, `después de borrar quedan ${et.length} etiquetas, ${pa.length} paradas y ${lineas} trazos`);
    await abrirMenu(u);
    exige((await u.p.locator('.calc-salida-texto b').innerText()).trim() === 'Pedregoso', 'la salida no se quedó');
  },
  'R3b Rutas: después de Galerías + R2, al elegir la R1 en Rutas no hay Bájate ni Destino (ni tu parada)': async (u) => {
    await galeriasR2(u);
    await rutasR1(u);
    await cerrarMenuTel(u);
    await foto(u, 3, 'rutas-r1-despues-de-consulta');
    const et = await etiquetas(u);
    exige(!et.length, `en Rutas con la R1 quedan etiquetas de la consulta: ${et.map((e) => e.texto).join(' | ')}`);
  },
  'R3c Rutas: junto a la ruta elegida hay un botón con icono que la quita del mapa y regresa a las tarjetas; «Cambiar ruta» se queda': async (u) => {
    await rutasR1(u);
    await abrirMenu(u);
    exige(await u.p.locator('#cambiar-ruta').isVisible(), 'no está «Cambiar ruta»');
    const icono = u.p.locator('#ruta-elegida button:not(#cambiar-ruta)').filter({ has: u.p.locator('svg') }).filter({ hasNotText: /\S/ });
    await foto(u, 3, 'rutas-boton-quitar');
    exige(await icono.count(), 'no hay botón con icono junto a la ruta elegida');
    await dedo(u, icono);
    await quieto(u);
    exige(await u.p.locator('#tarjetas').isVisible(), 'no regresó a las tarjetas');
    exige(!(await paradasEnMapa(u)).length && !(await trazos(u)), 'la ruta sigue en el mapa');
  },
  // Renglón 4: «Ver en el mapa» no te saca de Calcula.
  'R4 «Ver en el mapa»: la pestaña sigue en Calcula y Bájate se ve; en teléfono la barra de abajo regresa a las indicaciones': async (u) => {
    await galeriasR2(u);
    await dedo(u, '.calc-enlace-mapa');
    await quieto(u);
    await foto(u, 4, 'despues-de-ver-en-mapa');
    exige((await u.p.locator('#pestana-calcula').getAttribute('aria-pressed')) === 'true', 'la pestaña activa ya no es Calcula');
    const baja = etiquetaCon(await etiquetas(u), /b[aá]jate/i);
    exige(baja && (await seVe(u, baja.x, baja.y)), '«Bájate» no se ve');
    if (!u.tel) {
      exige(await u.p.locator('.calc-pasos').isVisible(), 'en computadora las indicaciones no siguen a la vista');
    } else {
      const ver = u.p.locator('#chip-ruta button', { hasText: 'Ver indicaciones' });
      exige(await ver.isVisible(), 'en teléfono no hay «Ver indicaciones» en la barra de abajo');
      await dedo(u, ver);
      await u.p.waitForTimeout(400);
      exige(await u.p.locator('.calc-pasos').isVisible(), 'un toque no regresa a las indicaciones');
      await foto(u, 4, 'ver-indicaciones');
    }
  },
  // Renglón 5: etiquetas legibles: nombre + papel, y 0 traslapes con marcadores de parada y entre etiquetas.
  'R5a Galerías + R2 en Calcula: tu parada y Bájate dicen el nombre y su papel; 0 traslapes': async (u) => {
    await galeriasR2(u);
    const nombre = (await u.p.locator('.calc-parada b').first().innerText()).trim();
    const bajada = /Bájate en (.+?) ·/.exec(await u.p.locator('.calc-pasos').innerText())?.[1] ?? '';
    await cerrarMenuTel(u);
    await foto(u, 5, 'galerias-r2');
    const et = await etiquetas(u);
    const tp = etiquetaCon(et, /tu parada/i);
    const bj = etiquetaCon(et, /b[aá]jate/i);
    exige(tp && norm(tp.texto).includes(norm(nombre)), `la etiqueta de tu parada no dice «${nombre}»: ${tp?.texto}`);
    exige(bj && bajada && norm(bj.texto).includes(norm(bajada)), `la etiqueta de la bajada no dice «${bajada}»: ${bj?.texto}`);
    const t = await traslapes(u);
    exige(!t.malos.length, `${t.malos.length} traslapes: ${t.malos.slice(0, 3).join('; ')}`);
  },
  'R5b Pedregoso → Centro + R1 en Calcula: 0 traslapes; la ficha de tu parada da el mismo próximo camión (lección 3)': async (u) => {
    await pedregosoCentro(u);
    await elegirEnCalcula(u, 'R1');
    const numCalcula = await u.p.locator('.calc-sig .proximo').first().getAttribute('data-proximo');
    await cerrarMenuTel(u);
    await foto(u, 5, 'centro-r1');
    const t = await traslapes(u);
    exige(t.etiquetas >= 2, `solo ${t.etiquetas} etiquetas`);
    exige(!t.malos.length, `${t.malos.length} traslapes: ${t.malos.slice(0, 3).join('; ')}`);
    const e = etiquetaCon(await etiquetas(u), /tu parada/i);
    await tocarXY(u, (e.caja.l + e.caja.r) / 2, (e.caja.t + e.caja.b) / 2);
    await quieto(u);
    exige(await u.p.locator('#ficha-est').isVisible(), 'tocar tu parada en el mapa no abre su ficha');
    await fichaCompleta(u);
    const numFicha = await u.p.locator('#ficha-est .proximo').first().getAttribute('data-proximo');
    exige(numFicha === numCalcula && /^\d+$/.test(numFicha), `próximo camión: Calcula ${numCalcula}, ficha ${numFicha}`);
  },
  'R5c R1 ida en Rutas (después de una consulta): 0 traslapes de etiquetas con paradas': async (u) => {
    await pedregosoCentro(u);
    await elegirEnCalcula(u, 'R1');
    await rutasR1(u);
    await cerrarMenuTel(u);
    await foto(u, 5, 'rutas-r1');
    const t = await traslapes(u);
    exige(t.paradas > 0, 'la R1 no está en el mapa');
    exige(!t.malos.length, `${t.malos.length} traslapes: ${t.malos.slice(0, 3).join('; ')}`);
  },
  // Renglón 8: de un vistazo.
  'R8a Galerías: las rutas de tu parada se ven sin tocar «Tu parada»': async (u) => {
    await rutasR1(u);
    await cerrarMenuTel(u);
    await aGalerias(u);
    await foto(u, 8, 'rutas-sin-tocar');
    const n = await u.p.locator('.calc-ruta').evaluateAll((es) => es.filter((e) => e.getClientRects().length).length);
    exige(n > 0, 'no se ve ninguna ruta sin tocar «Tu parada»');
  },
  'R8b Galerías + R2: en computadora las 4 indicaciones y la tarjeta de la R2 completas sin desplazar; en teléfono primero las indicaciones': async (u) => {
    await galeriasR2(u);
    await foto(u, 8, 'r2-de-un-vistazo');
    const m = await u.p.evaluate(() => {
      const cu = document.querySelector('#hoja .hoja-cuerpo').getBoundingClientRect();
      const tope = { t: Math.max(cu.top, 0), b: Math.min(cu.bottom, innerHeight), l: cu.left, r: cu.right };
      const dentro = (e) => {
        if (!e) return false;
        const k = e.getBoundingClientRect();
        return k.width > 0 && k.top >= tope.t - 1 && k.bottom <= tope.b + 1 && k.left >= tope.l - 1 && k.right <= tope.r + 1;
      };
      const pasos = [...document.querySelectorAll('.calc-pasos li')];
      const sel = document.querySelector('.calc-ruta.sel');
      const ficha = document.querySelector('[data-r="ruta-recomendada"]');
      const primera = document.querySelector('.calc-ruta');
      const ind = document.querySelector('.calc-pasos');
      return {
        n: pasos.length, pasos: pasos.filter(dentro).length, sel: dentro(sel), ficha: dentro(ficha),
        primeroIndicaciones: !!(ind && primera && (ind.compareDocumentPosition(primera) & Node.DOCUMENT_POSITION_FOLLOWING) && ind.getBoundingClientRect().top < primera.getBoundingClientRect().top),
      };
    });
    if (!u.tel) {
      exige(m.n === 4 && m.pasos === 4, `indicaciones completas a la vista: ${m.pasos} de ${m.n}`);
      exige(m.sel, 'la tarjeta de la R2 (opción elegida) no está completa a la vista');
      exige(m.ficha, 'la tarjeta de la R2 (insignia y próximo camión) no está completa a la vista');
    } else exige(m.primeroIndicaciones, 'en teléfono las indicaciones no van antes que las opciones');
  },
  // Renglón 9: la misma tarjeta que Rutas.
  'R9 las tarjetas de Calcula usan el mismo componente y estilo base que las de Rutas, en grupos de 3, con «te deja a N m» y la recomendada': async (u) => {
    await rutasR1(u);
    await abrirMenu(u);
    await dedo(u, '#cambiar-ruta');
    const firma = (loc) =>
      loc.first().evaluate((b) => {
        const cs = (e, ps) => (e ? ps.map((p) => getComputedStyle(e)[p]).join('|') : 'falta');
        const ins = b.querySelector('.insignia');
        const nom = b.querySelector('.tarjeta-nombre');
        const svg = b.querySelector('.lado svg');
        const estructura = [...b.querySelectorAll(':scope > *')].filter((e) => !e.classList.contains('calc-tr-pie')).map((e) => `${e.tagName}.${[...e.classList].sort().join('.')}`).join(' ');
        return {
          estructura,
          tarjeta: cs(b, ['backgroundColor', 'color', 'borderTopLeftRadius', 'fontFamily']),
          insignia: cs(ins, ['fontSize', 'fontWeight', 'backgroundColor', 'color', 'borderTopLeftRadius']),
          nombre: cs(nom, ['fontFamily', 'lineHeight']),
          camion: svg ? `${svg.getBoundingClientRect().width}x${svg.getBoundingClientRect().height}` : 'falta',
          columnas: getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length,
          nombreCortado: !!nom && (nom.scrollWidth > nom.clientWidth + 1 || nom.firstElementChild.getBoundingClientRect().height > nom.clientHeight + 0.5),
        };
      });
    const enRutas = await firma(u.p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-002"]'));
    await aGalerias(u);
    const r2 = tarjetaDe(u, 'R2');
    // Como la persona: en teléfono baja (desliza) hasta las tarjetas para verlas.
    if (await r2.isVisible().catch(() => false)) await r2.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 9, 'tarjetas-calcula');
    exige(await r2.isVisible().catch(() => false) || (await u.p.locator('.calc-parada').count()), 'no hay ruta R2');
    if (!(await r2.isVisible().catch(() => false))) await dedo(u, '.calc-parada');
    const enCalcula = await firma(r2).catch(() => null);
    const r2f = await r2.evaluate((b) => ({ clases: b.className, texto: b.innerText })).catch(() => ({ clases: '', texto: '' }));
    exige(/\btarjeta-ruta\b/.test(r2f.clases) && /\bpartida\b/.test(r2f.clases), `la R2 de Calcula no es la tarjeta de Rutas: «${r2f.clases}»`);
    for (const k of ['estructura', 'tarjeta', 'insignia', 'nombre', 'camion']) exige(enCalcula && enCalcula[k] === enRutas[k], `${k} distinto: Rutas ${enRutas[k]} · Calcula ${enCalcula?.[k]}`);
    exige(enCalcula.columnas === 3, `grupos de ${enCalcula.columnas}, no de 3`);
    exige(/Te deja a \d/.test(r2f.texto) && /Recomendada/i.test(r2f.texto), `abajo falta «te deja a N m» o la recomendada: ${r2f.texto.replace(/\s+/g, ' ')}`);
    // Nada se corta: lo que la maqueta agrega abajo de la tarjeta («te deja a N m», la recomendada) queda dentro (se vio «Recomendad»
    // cortado en el iPhone). El nombre se compara con la misma tarjeta en Rutas al mismo ancho: a 320 px v0.9 ya corta 25 nombres en
    // Rutas (letra mínima de 7.5 px); Calcula no debe cortar donde Rutas no corta.
    exige(!enCalcula.nombreCortado || enRutas.nombreCortado, 'el nombre de la R2 se corta en Calcula y no en Rutas');
    const cortes = await u.p.locator('.calc .calc-ruta').evaluateAll((ts) =>
      ts.flatMap((t) => {
        const k = t.getBoundingClientRect();
        return [...t.querySelectorAll('.calc-tr-pie, .calc-tr-pie *, .lado, .lado *')].filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width && (r.right > k.right + 0.5 || r.left < k.left - 0.5 || e.scrollWidth > e.clientWidth + 1);
        }).map((e) => `${t.querySelector('.insignia')?.textContent}: «${e.textContent.trim().slice(0, 30)}»`);
      }),
    );
    exige(!cortes.length, `texto cortado en las tarjetas: ${[...new Set(cortes)].slice(0, 4).join(' | ')}`);
  },
};

// ───────────── corrida ─────────────
const huella = (await import('node:crypto')).createHash('sha256').update(readFileSync(join(DIR, 'index.html'))).digest('hex').slice(0, 12);
console.log(`App: ${DIR} (index.html ${huella})${FASE ? ` · capturas «${FASE}»` : ''}`);
let pasan = 0;
let total = 0;
const fallas = [];
for (const equipo of EQUIPOS) {
  const perfil = PERFIL[equipo];
  for (const [nombre, paso] of Object.entries(PASOS)) {
    const clave = nombre.split(' ')[0];
    if (SOLO.length && !SOLO.some((s) => clave === s || clave.startsWith(s))) continue;
    // 320 px: lo que cambia de posición o tamaño (lección 5); el renglón 8b es de computadora y teléfono parado normal.
    total++;
    const u = await abrir(perfil);
    try {
      await paso(u);
      exige(!u.errores.length, `errores de la página: ${u.errores.join(' | ')}`);
      pasan++;
      console.log(`  PASA  [${equipo}] ${nombre}`);
    } catch (e) {
      const msj = String(e.message).split('\n')[0];
      fallas.push(`[${equipo}] ${clave}: ${msj}`);
      console.log(`  FALLA [${equipo}] ${nombre}\n        → ${msj}`);
    } finally {
      await u.nav.close();
    }
  }
}
servidor.close();
console.log(`\nResultado: ${pasan} de ${total} pasan · ${total - pasan} fallan`);
process.exit(pasan === total ? 0 : 1);
