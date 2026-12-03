// D-84 · v0.10: pruebas de usuario de la maqueta aprobada (docs/maquetas/d84/probar-a.mjs y probar-b.mjs) pasadas a pruebas de la app,
// con los MISMOS criterios por renglón de docs/maquetas/d84/ESPEC.md, más un caso por cada respuesta de Miguel que cambió algo
// respecto a la maqueta (3 dic 2026: respuestas 1, 3, 5, 9, 10 y 15). Las corren d84.spec.mjs (Chromium: computadora 1280 × 800 y
// teléfono 320 × 658) y d84-iphone.spec.mjs (WebKit, iPhone 13, 390 px).
// Solo toques (dedo en teléfono, clic en computadora) y escribir; lo que se mide, se mide en la pantalla (cajas y lo que hay encima).
// Excepciones declaradas (las mismas de probar-b.mjs): (1) «bajar el panel hasta el fondo» en teléfono se hace desplazando el panel
// (Playwright no desliza con el dedo); en computadora es la rueda del ratón. (2) «pasar el cursor» sobre ESTIMADO es mover el ratón.
// (3) «acercar junto a una parada» (R15): doble clic en computadora, doble toque en 320 (Chromium) y, en el iPhone (WebKit de
// Playwright entrega el toque como clic de ratón y no hace doble toque), el «dblclick» que daría el doble toque.
// Mismo escenario que Miguel y Fable: ubicación de ejemplo (Pedregoso), R24, R1, Pedregoso → Centro, Pedregoso → Galerías San Juan
// del Río con la R2. Retrabajo (H1, H4, H5): el caso H1 da permiso de ubicación y la emula (como p5-i). Hora de la app: 10:00 am del 27 nov 2026 (México), con el reloj andando (D-83: con la hora congelada Leaflet no
// anima el mapa). La R1 tiene servicio de 05:30 a 22:00 (EJEMPLO): 10:00 queda dentro.
// Los datos de las rutas se leen de la app servida (datos/trazos.json de la compilación), no de archivos ignorados por git (lección 5).
// Capturas (evidencia): D84_CAPTURAS=<carpeta> guarda JPG a 390 y 1280 (no a 320).
import { mkdirSync } from 'node:fs';
import { fijarHora } from './v09-ayuda.mjs';

const CAP = process.env.D84_CAPTURAS || '';
if (CAP) mkdirSync(CAP, { recursive: true });

export class NoAplica extends Error {}
const exige = (c, m) => {
  if (!c) throw new Error(m);
};
// Algunos pasos anotan cada criterio y fallan al final con el primero que no se cumplió (y cuántos más).
const junta = () => {
  const f = [];
  return { nota: (c, m) => (c ? undefined : f.push(m)), fin: () => exige(!f.length, `${f[0]}${f.length > 1 ? ` (y ${f.length - 1} criterio(s) más)` : ''}`) };
};

// ───────────── abrir la app como la persona ─────────────
let TRAZOS = null;
export async function abrirD84(page, { tel, ancho, webkit = false }) {
  if (!CAP) await page.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  page.setDefaultTimeout(6000);
  const errores = [];
  page.on('pageerror', (e) => {
    if (!/ResizeObserver loop/.test(e.message)) errores.push(e.message);
  });
  await fijarHora(page, '10:00');
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(400);
  if (!TRAZOS) TRAZOS = await (await page.request.get('datos/trazos.json')).json();
  return { p: page, errores, tel, ancho: String(ancho), webkit, T: TRAZOS };
}
const rutaDe = (u, ins) => u.T.rutas.find((r) => r.insignia === ins);
const conPunto = (s) => s.paradas.filter((p) => p.lat != null);

// ───────────── ayudas de usuario ─────────────
// Espera a que el elemento lleve 6 cuadros seguidos sin moverse en la pantalla (máximo 8 s).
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
// El dedo: toca el centro de lo que se ve; si en el centro hay otra cosa encima, es falla (como D-81).
async function dedo(u, sel) {
  const el = typeof sel === 'string' ? u.p.locator(sel).first() : sel.first();
  await el.waitFor({ state: 'visible' });
  // Como el ojo de la persona: busca y toca cuando lo que ve dejó de moverse. Al elegir ruta, la hoja de Calcula se desplaza con
  // animación suave; si el dedo buscaba el botón mientras la hoja seguía moviéndose, la animación lo volvía a sacar de la vista
  // (falla intermitente en Linux con WebKit, 1 de 385, 3 dic 2026). Por eso espera quieto antes y después de buscarlo.
  await sinMovimiento(u, el);
  await el.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
  await u.p.waitForTimeout(150);
  await sinMovimiento(u, el);
  const b = await el.boundingBox();
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  const [libre, encima] = await el.evaluate((e, [x, y]) => {
    const t = document.elementFromPoint(x, y);
    const quien = t ? `${t.tagName.toLowerCase()}${t.id ? '#' + t.id : ''}${t.className && typeof t.className === 'string' ? '.' + t.className.trim().split(/\s+/).join('.') : ''}` : 'nada';
    return [!!t && (e === t || e.contains(t)), quien];
  }, [x, y]);
  exige(libre, `tapado: ${sel} (en el centro, ${Math.round(x)} × ${Math.round(y)}, está encima: ${encima})`);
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
async function foto(u, clave, que) {
  if (!CAP || u.ancho === '320') return;
  await u.p.screenshot({ path: `${CAP}/${clave}-${u.ancho}-${que}.jpg`, quality: u.tel ? 60 : 70 });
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
async function rutaEnRutas(u, ins) {
  await abrirMenu(u);
  await dedo(u, '#pestana-rutas');
  if (await u.p.locator('#ruta-elegida').isVisible()) await dedo(u, '#cambiar-ruta');
  await dedo(u, `#tarjetas .tarjeta-ruta[data-ruta="${rutaDe(u, ins).route_id}"]`);
  await quieto(u);
}
async function vuelta(u) {
  await dedo(u, u.p.locator('#segmento label').nth(1));
  await quieto(u);
}
// La lista de paradas nace plegada (renglón 13) y se abre con su botón.
const botonLista = (u) => u.p.locator('#detalle-datos button[aria-controls="lista-paradas"]');
async function abrirLista(u) {
  if (await u.p.locator('.linea-paradas').isVisible()) return;
  await dedo(u, botonLista(u));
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
  // Las rutas de tu parada ya se ven (renglón 8); si no se vieran, se toca «Tu parada» (así era v0.9).
  if (!(await tarjetaDe(u, ins).isVisible().catch(() => false))) await dedo(u, '.calc-parada');
  await dedo(u, tarjetaDe(u, ins));
  await quieto(u);
}
// Viniendo de la R1 en Rutas (el recorrido de Fable).
async function galeriasR2(u) {
  await rutasR1(u);
  await cerrarMenuTel(u);
  await aGalerias(u);
  await elegirEnCalcula(u, 'R2');
}
// Directo, desde la pantalla de inicio (el escenario de la parte B).
async function galeriasR2Directo(u) {
  await aGalerias(u);
  await elegirEnCalcula(u, 'R2');
}
async function lomaAltaR11(u) {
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
}

// ───────────── medidas en la pantalla ─────────────
// Etiquetas del mapa (.calc-pin84 .calc-et): texto, caja y punto (el ancla del marcador).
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
  // Lo que se ve encima del número de cada parada (9 puntos sobre su dibujo): si es una etiqueta o el punto de una etiqueta, la tapa.
  const tapadas = await u.p.evaluate(() =>
    [...document.querySelectorAll('.leaflet-marker-pane .leaflet-marker-icon.parada-num')].flatMap((m) => {
      const k = (m.firstElementChild || m).getBoundingClientRect();
      const cx = k.left + k.width / 2;
      const cy = k.top + k.height / 2;
      if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return [];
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
// La ficha de la parada se ve completa: 9 puntos de su caja, dentro de la pantalla y sin nada encima.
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
// Cada marcador de parada de la ruta: su título, sus clases, su caja de toque (44 px, centrada en el punto), la caja del dibujo (primer
// hijo), si lleva un dibujo de camión a la vista, su número (texto) y si ese número se ve (nada encima).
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
      const t = enVista ? document.elementFromPoint(cx, cy) : null;
      const libreDeMenu = !!t && !!t.closest('#mapa');
      return {
        titulo: m.getAttribute('title') || '', orden: Number((/^Parada (\d+):/.exec(m.getAttribute('title') || '') || [])[1]), clases: m.className,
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
      // Excepción declarada: en WebKit de Playwright el toque llega como clic de ratón y no hay doble toque; se envía al mapa, en ese
      // mismo punto, el «dblclick» que daría el doble toque. En el iPhone real se acerca con dos dedos.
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
// Toca la etiqueta de tu parada en el mapa (el camino para abrir su ficha desde Calcula, renglón 4).
async function tocarTuParada(u) {
  const e = etiquetaCon(await etiquetas(u), /tu parada/i);
  exige(e, 'no hay etiqueta de tu parada en el mapa');
  await tocarXY(u, (e.caja.l + e.caja.r) / 2, (e.caja.t + e.caja.b) / 2);
  await quieto(u);
}
// Zoom del mapa medido en la pantalla: la distancia en píxeles entre dos paradas con punto conocido, contra la misma distancia en la
// proyección del mapa (Web Mercator, 256 px a zoom 0): zoom = log2(px / px a zoom 0).
function zoomMedido(ms, a, b) {
  const ma = ms.find((m) => m.orden === a.orden);
  const mb = ms.find((m) => m.orden === b.orden);
  if (!ma || !mb) return null;
  const proy = (p) => {
    const s = Math.sin((p.lat * Math.PI) / 180);
    return [(256 * (p.lon + 180)) / 360, 256 * (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI))];
  };
  const [ax, ay] = proy(a);
  const [bx, by] = proy(b);
  return Math.log2(Math.hypot(ma.caja.x - mb.caja.x, ma.caja.y - mb.caja.y) / Math.hypot(ax - bx, ay - by));
}

// ───────────── parte A (Calcula tu ruta): renglones 1, 2, 3, 4, 5, 8 y 9 ─────────────
export const PASOS_A = {
  'R1 viniendo de la R1 en Rutas, Galerías + R2: el trazo es el de la R2, nada de la R1, y tu parada, Bájate y Destino se ven sin tocar el mapa': async (u) => {
    await rutasR1(u);
    await cerrarMenuTel(u);
    await foto(u, 'A1', 'r1-en-rutas');
    await aGalerias(u);
    await elegirEnCalcula(u, 'R2');
    await foto(u, 'A1', 'r2-elegida');
    await cerrarMenuTel(u); // en teléfono, para ver el mapa se cierra el menú (sin tocar el mapa)
    await foto(u, 'A1', 'r2-mapa');
    const pa = await paradasEnMapa(u);
    const r2Ida = rutaDe(u, 'R2').sentidos.IDA.paradas;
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
  'R1b Pedregoso → Loma Alta, R11 en vuelta: se dibujan las paradas de la vuelta de la R11 y la ficha de tu parada dice Vuelta': async (u) => {
    await lomaAltaR11(u);
    exige(/Vuelta/.test(await u.p.locator('[data-r="ic-sentido"]').innerText()), 'la R11 recomendada no va en vuelta');
    const vta = rutaDe(u, 'R11').sentidos.REGRESO.paradas.filter((p) => p.lat != null).map((p) => `Parada ${p.orden}: ${p.nombre}`);
    await cerrarMenuTel(u);
    const pa = await paradasEnMapa(u);
    const ajenas = pa.filter((p) => !vta.includes(p.titulo));
    exige(pa.length === vta.length && !ajenas.length, `paradas dibujadas ${pa.length} (vuelta con punto: ${vta.length}); ajenas: ${ajenas.length}`);
    await tocarTuParada(u);
    const cab = await u.p.locator('#ficha-est .ficha-est-cab').first().getAttribute('aria-label').catch(() => null);
    exige(/Vuelta, ruta R11/.test(cab || ''), `la ficha no es de la vuelta de la R11: ${cab}`);
  },
  'R2 Galerías + R2: el nombre de tu parada es el mismo en la tarjeta, la indicación 1, la etiqueta del mapa y la ficha': async (u) => {
    await galeriasR2(u);
    const tarjeta = (await u.p.locator('.calc-parada b').first().innerText()).trim();
    const paso1 = await u.p.locator('.calc-pasos li').first().innerText();
    const numCalcula = await u.p.locator('.calc-sig .proximo').first().getAttribute('data-proximo');
    await foto(u, 'A2', 'tarjeta-e-indicacion');
    // La ficha que abre el mapa: «Ver en el mapa» (v0.9 la abría así); si no abre ficha, se toca la etiqueta de tu parada en el mapa.
    await dedo(u, '.calc-enlace-mapa');
    await quieto(u);
    if (!(await u.p.locator('#ficha-est').isVisible())) {
      await cerrarMenuTel(u);
      await tocarTuParada(u);
    }
    await foto(u, 'A2', 'ficha');
    exige(await u.p.locator('#ficha-est').isVisible(), 'el mapa no abre la ficha de tu parada');
    await fichaCompleta(u);
    const ficha = await nombreFicha(u);
    const et = etiquetaCon(await etiquetas(u), /tu parada/i);
    const nombres = { tarjeta, indicacion: paso1, etiqueta: et?.texto ?? '(sin etiqueta)', ficha: ficha ?? '(sin ficha)' };
    exige(norm(paso1).includes(norm(tarjeta)), `la indicación 1 no dice «${tarjeta}»: ${JSON.stringify(nombres)}`);
    exige(et && norm(et.texto).includes(norm(tarjeta)), `la etiqueta del mapa no dice «${tarjeta}»: ${JSON.stringify(nombres)}`);
    exige(ficha && norm(ficha) === norm(tarjeta), `la ficha dice otro nombre: ${JSON.stringify(nombres)}`);
    // Lección 3: la ficha da el mismo «próximo camión» que Calcula.
    const numFicha = await u.p.locator('#ficha-est .proximo').first().getAttribute('data-proximo');
    exige(numFicha === numCalcula, `próximo camión: Calcula ${numCalcula}, ficha ${numFicha}`);
  },
  'R3a Calcula: el botón con icono borra destino, ruta, tu parada, Bájate y Destino del mapa; la salida se queda': async (u) => {
    await galeriasR2(u);
    const boton = u.p.locator('[data-acc="quitar"]');
    exige(await boton.locator('svg').count(), 'el botón de borrar no es un icono');
    exige(!(await boton.innerText()).trim(), 'el botón de borrar lleva palabra');
    await cerrarMenuTel(u);
    await foto(u, 'A3', 'calcula-antes-de-borrar');
    await abrirMenu(u);
    await dedo(u, boton);
    await cerrarMenuTel(u);
    await foto(u, 'A3', 'calcula-borrada');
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
    await foto(u, 'A3', 'rutas-r1-despues-de-consulta');
    const et = await etiquetas(u);
    exige(!et.length, `en Rutas con la R1 quedan etiquetas de la consulta: ${et.map((e) => e.texto).join(' | ')}`);
  },
  'R3c Rutas: junto a la ruta elegida hay un botón con icono que la quita del mapa y regresa a las tarjetas; «Cambiar ruta» se queda': async (u) => {
    await rutasR1(u);
    await abrirMenu(u);
    exige(await u.p.locator('#cambiar-ruta').isVisible(), 'no está «Cambiar ruta»');
    const icono = u.p.locator('#ruta-elegida button:not(#cambiar-ruta)').filter({ has: u.p.locator('svg') }).filter({ hasNotText: /\S/ });
    await foto(u, 'A3', 'rutas-boton-quitar');
    exige(await icono.count(), 'no hay botón con icono junto a la ruta elegida');
    await dedo(u, icono);
    await quieto(u);
    exige(await u.p.locator('#tarjetas').isVisible(), 'no regresó a las tarjetas');
    exige(!(await paradasEnMapa(u)).length && !(await trazos(u)), 'la ruta sigue en el mapa');
  },
  'R4 «Ver en el mapa»: la pestaña sigue en Calcula y Bájate se ve; en teléfono la barra de abajo regresa a las indicaciones': async (u) => {
    await galeriasR2(u);
    await dedo(u, '.calc-enlace-mapa');
    await quieto(u);
    await foto(u, 'A4', 'despues-de-ver-en-mapa');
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
      await foto(u, 'A4', 'ver-indicaciones');
    }
  },
  'R5a Galerías + R2 en Calcula: tu parada y Bájate dicen el nombre y su papel; 0 traslapes': async (u) => {
    await galeriasR2(u);
    const nombre = (await u.p.locator('.calc-parada b').first().innerText()).trim();
    const bajada = /Bájate en (.+?) ·/.exec(await u.p.locator('.calc-pasos').innerText())?.[1] ?? '';
    await cerrarMenuTel(u);
    await foto(u, 'A5', 'galerias-r2');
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
    await foto(u, 'A5', 'centro-r1');
    const t = await traslapes(u);
    exige(t.etiquetas >= 2, `solo ${t.etiquetas} etiquetas`);
    exige(!t.malos.length, `${t.malos.length} traslapes: ${t.malos.slice(0, 3).join('; ')}`);
    await tocarTuParada(u);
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
    await foto(u, 'A5', 'rutas-r1');
    const t = await traslapes(u);
    exige(t.paradas > 0, 'la R1 no está en el mapa');
    exige(!t.malos.length, `${t.malos.length} traslapes: ${t.malos.slice(0, 3).join('; ')}`);
  },
  'R8a Galerías: las rutas de tu parada se ven sin tocar «Tu parada»': async (u) => {
    await rutasR1(u);
    await cerrarMenuTel(u);
    await aGalerias(u);
    await foto(u, 'A8', 'rutas-sin-tocar');
    const n = await u.p.locator('.calc-ruta').evaluateAll((es) => es.filter((e) => e.getClientRects().length).length);
    exige(n > 0, 'no se ve ninguna ruta sin tocar «Tu parada»');
  },
  'R8b Galerías + R2: en computadora las 4 indicaciones y la tarjeta de la R2 completas sin desplazar; en teléfono primero las indicaciones': async (u) => {
    await galeriasR2(u);
    await foto(u, 'A8', 'r2-de-un-vistazo');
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
    await foto(u, 'A9', 'tarjetas-calcula');
    exige(await r2.isVisible().catch(() => false) || (await u.p.locator('.calc-parada').count()), 'no hay ruta R2');
    if (!(await r2.isVisible().catch(() => false))) await dedo(u, '.calc-parada');
    const enCalcula = await firma(r2).catch(() => null);
    const r2f = await r2.evaluate((b) => ({ clases: b.className, texto: b.innerText })).catch(() => ({ clases: '', texto: '' }));
    exige(/\btarjeta-ruta\b/.test(r2f.clases) && /\bpartida\b/.test(r2f.clases), `la R2 de Calcula no es la tarjeta de Rutas: «${r2f.clases}»`);
    for (const k of ['estructura', 'tarjeta', 'insignia', 'nombre', 'camion']) exige(enCalcula && enCalcula[k] === enRutas[k], `${k} distinto: Rutas ${enRutas[k]} · Calcula ${enCalcula?.[k]}`);
    exige(enCalcula.columnas === 3, `grupos de ${enCalcula.columnas}, no de 3`);
    exige(/Te deja a \d/.test(r2f.texto) && /Recomendada/i.test(r2f.texto), `abajo falta «te deja a N m» o la recomendada: ${r2f.texto.replace(/\s+/g, ' ')}`);
    // Nada se corta; el nombre se compara con la misma tarjeta en Rutas al mismo ancho (a 320 px v0.9 ya corta nombres en Rutas).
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

// ───────────── parte B (Rutas): renglones 6, 7, 10, 11, 12, 13, 14 y 15 ─────────────
// Los pasos «solo teléfono» (R7b, R12) no aplican en computadora: ahí no se registran.
export const SOLO_TELEFONO = new Set(['R7b', 'R12', 'P10']);
export const PASOS_B = {
  'R6a R24 ida en Rutas, alejado y acercado: cada parada dibujada es un icono de camión; acercado, todas llevan número (se ve)': async (u) => {
    const R24 = rutaDe(u, 'R24');
    await rutaEnRutas(u, 'R24');
    await cerrarMenuTel(u);
    for (let i = 0; i < 3 && !(await lejos(u)); i++) await zoomTocando(u, '-', 1);
    exige(await lejos(u), 'no se pudo alejar el mapa');
    await foto(u, 'B6', 'R24-ida-alejado');
    const j = junta();
    const al = await marcadores(u);
    j.nota(al.length === conPunto(R24.sentidos.IDA).length, `alejado: ${al.length} paradas dibujadas, la ida tiene ${conPunto(R24.sentidos.IDA).length} con punto`);
    const sin = al.filter((m) => !m.camion);
    j.nota(!sin.length, `alejado: ${sin.length} de ${al.length} paradas sin icono de camión (p. ej. ${sin[0]?.titulo})`);
    // Acercado: toques al «+» hasta que el mapa deja de estar alejado (donde salen los números) y uno más.
    for (let i = 0; i < 6 && (await lejos(u)); i++) await zoomTocando(u, '+', 1);
    exige(!(await lejos(u)), 'después de 6 toques al «+» el mapa sigue alejado');
    await zoomTocando(u, '+', 1);
    await foto(u, 'B6', 'R24-ida-acercado');
    const ac = (await marcadores(u)).filter((m) => m.enVista);
    j.nota(ac.length >= 1, 'acercado: ninguna parada a la vista');
    const sinCamion = ac.filter((m) => !m.camion);
    j.nota(!sinCamion.length, `acercado: ${sinCamion.length} de ${ac.length} paradas sin icono de camión (p. ej. ${sinCamion[0]?.titulo})`);
    const sinNum = ac.filter((m) => !m.numVe || m.numero !== String(m.orden));
    j.nota(!sinNum.length, `acercado: ${sinNum.length} de ${ac.length} paradas sin su número a la vista: ${sinNum.slice(0, 3).map((m) => `${m.titulo} (número ${m.numero}, ${m.numPx}px)`).join('; ')}`);
    j.fin();
  },
  'R6b Calcula, Galerías + R2: cada parada del viaje es el mismo icono de camión': async (u) => {
    await galeriasR2Directo(u);
    await cerrarMenuTel(u);
    await foto(u, 'B6', 'calcula-galerias-r2');
    const ms = await marcadores(u);
    exige(ms.length === conPunto(rutaDe(u, 'R2').sentidos.IDA).length, `${ms.length} paradas de la R2 dibujadas`);
    const sin = ms.filter((m) => !m.camion);
    exige(!sin.length, `${sin.length} de ${ms.length} paradas del viaje sin icono de camión (p. ej. ${sin[0]?.titulo})`);
  },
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
    await foto(u, 'B7', 'panel-al-fondo');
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
    await foto(u, 'B7', 'ficha-abierta');
    const bs = (await botonesVisibles(u)).filter((b) => /detalle|ver la ruta/i.test(b.nombre));
    exige(bs.length, 'con la ficha abierta no hay ningún control a la vista para volver al detalle de la ruta');
    await dedo(u, u.p.locator(`[data-pb="${bs[0].i}"]`));
    await u.p.waitForTimeout(400);
    exige(await menuAbierto(u), 'el control no abre el menú');
    exige(await u.p.locator('#ruta-elegida').isVisible(), 'el control no lleva al detalle de la ruta');
    exige(/R24/.test(await u.p.locator('#encabezado-ruta').innerText()), 'el detalle no es el de la R24');
  },
  'R10a ficha de una parada de la R24: ningún «Dato por capturar…» con letra de más de 14 px, y el detalle de lo que falta sigue': async (u) => {
    await rutaEnRutas(u, 'R24');
    await cerrarMenuTel(u);
    await tocarParadaEnMapa(u);
    await foto(u, 'B10', 'ficha-parada-r24');
    const t = await textosDato(u, '#ficha-est');
    exige(t.length, 'la ficha ya no dice qué dato falta («Dato por capturar…»)');
    const grandes = t.filter((x) => x.px > 14);
    exige(!grandes.length, `«${grandes[0]?.texto}» con letra de ${grandes[0]?.px} px`);
  },
  'R10b Calcula, Galerías + R2: la tarjeta de la ruta no tiene «Dato por capturar…» con letra de más de 14 px': async (u) => {
    await galeriasR2Directo(u);
    const sig = u.p.locator('.calc-sig').first();
    await sig.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 'B10', 'calcula-tarjeta-r2');
    const t = await textosDato(u, '#modo-calcula');
    exige(t.length, 'Calcula ya no dice qué dato falta («Dato por capturar…»)');
    const grandes = t.filter((x) => x.px > 14);
    exige(!grandes.length, `«${grandes[0]?.texto}» con letra de ${grandes[0]?.px} px`);
  },
  'R11 R24: «¿Qué lo mueve?» no dice «El camión del mapa se mueve» y dice que falta el dato; la R11 (con camión) sigue igual y la R1 (sin camión a esa hora) lo dice': async (u) => {
    await rutaEnRutas(u, 'R24');
    await dedo(u, u.p.locator('#detalle-datos button', { hasText: '¿Qué lo mueve?' }));
    await quieto(u);
    await foto(u, 'B11', 'que-lo-mueve-r24');
    const t24 = await u.p.locator('#mueve-texto').innerText();
    exige(!(await u.p.locator('.bus-mapa').count()), 'la R24 tiene camión en el mapa: el escenario cambió');
    exige(!/El camión del mapa se mueve/i.test(t24), `la R24 dice «El camión del mapa se mueve»: ${t24.replace(/\s+/g, ' ').slice(0, 120)}`);
    exige(/falta|por capturar/i.test(t24), `la R24 no dice por qué no hay camión: ${t24.replace(/\s+/g, ' ').slice(0, 120)}`);
    // Las rutas con sus datos (EJEMPLO): a las 10:00 la R11 tiene camión (sigue el texto de v0.9) y la R1 no.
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
  'R12 (solo teléfono) recién elegida la R24 hay un control a la vista que lleva al mapa en un toque y deja «R24 · Ver detalle»': async (u) => {
    if (!u.tel) throw new NoAplica('en computadora el mapa se ve junto al menú');
    await rutaEnRutas(u, 'R24');
    await foto(u, 'B12', 'r24-recien-elegida');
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
    await foto(u, 'B12', 'despues-de-ver-mapa');
    exige(!(await menuAbierto(u)), 'el control no cerró el panel');
    const chip = u.p.locator('#chip-ruta');
    exige(await chip.isVisible(), 'no quedó la barra de abajo');
    const tc = await chip.innerText();
    exige(/R24/.test(tc) && /Ver detalle/.test(tc), `la barra de abajo no dice «R24 · Ver detalle»: ${tc.replace(/\s+/g, ' ')}`);
    exige((await marcadores(u)).some((m) => m.enVista && m.seVe), 'no se ve ninguna parada de la R24 en el mapa');
  },
  'R13 recién elegida la R24, la lista de paradas está plegada y dice «Paradas (34)»; un toque la abre y otro la cierra': async (u) => {
    await rutaEnRutas(u, 'R24');
    const n = rutaDe(u, 'R24').sentidos.IDA.paradas.length;
    await foto(u, 'B13', 'lista-plegada');
    exige(!(await u.p.locator('.linea-paradas').isVisible()), 'la lista de paradas nace abierta');
    const b = botonLista(u);
    exige(await b.isVisible().catch(() => false), 'no hay botón para desplegar la lista');
    const txt = (await b.innerText()).replace(/\s+/g, ' ').trim();
    exige(new RegExp(`Paradas \\(${n}\\)`).test(txt), `el botón no dice «Paradas (${n})»: «${txt}»`);
    exige((await b.getAttribute('aria-expanded')) === 'false', 'el botón no dice que está plegada (aria-expanded)');
    await dedo(u, b);
    exige(await u.p.locator('.linea-paradas').isVisible(), 'un toque no abre la lista');
    exige((await u.p.locator('.linea-paradas .parada-fila').count()) === n, 'la lista abierta no tiene todas las paradas del sentido');
    await foto(u, 'B13', 'lista-abierta');
    await dedo(u, b);
    exige(!(await u.p.locator('.linea-paradas').isVisible()), 'otro toque no cierra la lista');
  },
  'R14 R24: el aviso de datos ya no está suelto al fondo del detalle y sí en «¿Qué lo mueve?»; ESTIMADO sigue a la vista con su detalle': async (u) => {
    await rutaEnRutas(u, 'R24');
    const j = junta();
    const det = await u.p.locator('#ruta-elegida').innerText();
    j.nota(!/Paradas oficiales por sentido/i.test(det), 'el aviso «Paradas oficiales por sentido…» sigue suelto en el detalle');
    const pie = u.p.locator('#detalle-datos .detalle-pie');
    await pie.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 'B14', 'fondo-del-detalle');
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
      await foto(u, 'B14', 'estimado-detalle');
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
    await foto(u, 'B14', 'que-lo-mueve');
    const t = await u.p.locator('#mueve-texto').innerText();
    j.nota(/Paradas oficiales por sentido/i.test(t) && /Datos en proceso de validación/i.test(t), `«¿Qué lo mueve?» no trae el aviso de datos: ${t.replace(/\s+/g, ' ').slice(0, 160)}`);
    j.nota(/datos en proceso de validación/i.test(await u.p.locator('#pie').innerText()), 'se quitó la leyenda general del pie (D-52)');
    j.fin();
  },
  'R15 R24: junto al número de paradas dice cuántas están en el mapa y cuadra con lo dibujado; el «1» de la ida se ve; la 12 de la vuelta (encimada con la 13) se ve al elegirla': async (u) => {
    const R24 = rutaDe(u, 'R24');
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
        await foto(u, 'B15', 'ida-parada-1');
        const uno = (await marcadores(u)).find((m) => m.orden === 1);
        exige(uno, 'la parada 1 de la ida (tiene punto) no está dibujada');
        exige(uno.enVista, 'la parada 1 de la ida no queda en la parte visible del mapa');
        j.nota(uno.seVe, 'la parada 1 de la ida queda debajo de otro marcador (no se ve)');
        // Acercado junto a la 1: la 14 está a 7 m (mismo cruce); las dos se ven, cada una con su número.
        await acercarJunto(u, 1, 2);
        await foto(u, 'B15', 'ida-1-y-14-acercado');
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
    await foto(u, 'B15', 'vuelta-parada-12');
    const doce = (await marcadores(u)).find((m) => m.orden === 12);
    j.nota(doce && doce.enVista && doce.seVe, `la parada 12 de la vuelta, elegida, no se ve (${doce ? (doce.enVista ? 'tapada por otro marcador' : 'fuera de la vista') : 'no dibujada'})`);
    j.fin();
  },
};

// ───────────── respuestas de Miguel (3 dic 2026) que cambian algo respecto a la maqueta ─────────────
export const PASOS_RESPUESTAS = {
  'P1 (respuesta 1) Galerías, antes de elegir ruta: «Tu parada» ya es la parada de la ruta recomendada, con su distancia, y no cambia al elegirla; al elegir otra ruta es la de esa ruta (renglón 2)': async (u) => {
    await aGalerias(u);
    const tarjeta = async () => ({
      nombre: (await u.p.locator('.calc-parada b').first().innerText()).trim(),
      distancia: (await u.p.locator('.calc-parada small').first().innerText()).replace(/\s+/g, ' ').trim(),
    });
    const antes = await tarjeta();
    exige(/a \d[\d.,]* (m|km) de /.test(antes.distancia), `«Tu parada» no dice su distancia: «${antes.distancia}»`);
    const paso1 = await u.p.locator('.calc-pasos li').first().innerText();
    exige(norm(paso1).includes(norm(antes.nombre)), `antes de elegir, la indicación 1 no dice «${antes.nombre}»: ${paso1}`);
    const etAntes = etiquetaCon(await etiquetas(u), /tu parada/i);
    exige(etAntes && norm(etAntes.texto).includes(norm(antes.nombre)), `antes de elegir, la etiqueta del mapa no dice «${antes.nombre}»: ${etAntes?.texto}`);
    const reco = u.p.locator('.calc-ruta', { has: u.p.locator('.calc-recom') }).first();
    exige(await reco.count(), 'no hay ruta recomendada');
    const insReco = (await reco.locator('strong.insignia, .insignia').first().innerText()).trim();
    await foto(u, 'P1', 'antes-de-elegir');
    await elegirEnCalcula(u, insReco);
    const conReco = await tarjeta();
    exige(conReco.nombre === antes.nombre && conReco.distancia === antes.distancia, `al elegir la recomendada (${insReco}) «Tu parada» cambia: antes «${antes.nombre}» (${antes.distancia}), después «${conReco.nombre}» (${conReco.distancia})`);
    // Otra ruta: la parada mostrada es la de ESA ruta, la misma en la tarjeta, la indicación, la etiqueta y la ficha que abre el mapa.
    const otra = u.p.locator('.calc-ruta:not(.sel)').first();
    exige(await otra.count(), 'no hay otra ruta para elegir');
    const insOtra = (await otra.locator('.insignia').first().innerText()).trim();
    await elegirEnCalcula(u, insOtra);
    const conOtra = await tarjeta();
    const paso1b = await u.p.locator('.calc-pasos li').first().innerText();
    exige(norm(paso1b).includes(norm(conOtra.nombre)), `con la ${insOtra}, la indicación 1 no dice «${conOtra.nombre}»: ${paso1b}`);
    await cerrarMenuTel(u);
    const et = etiquetaCon(await etiquetas(u), /tu parada/i);
    exige(et && norm(et.texto).includes(norm(conOtra.nombre)), `con la ${insOtra}, la etiqueta del mapa no dice «${conOtra.nombre}»: ${et?.texto}`);
    await tocarTuParada(u);
    exige(await u.p.locator('#ficha-est').isVisible(), 'tocar tu parada en el mapa no abre su ficha');
    const cab = (await u.p.locator('#ficha-est .ficha-est-cab').first().getAttribute('aria-label')) || '';
    const ficha = await nombreFicha(u);
    exige(new RegExp(`ruta ${insOtra}\\b`).test(cab) && ficha && norm(ficha) === norm(conOtra.nombre), `con la ${insOtra}, la ficha no es de su parada «${conOtra.nombre}»: ${cab}`);
  },
  'P3 (respuesta 3) Galerías + R2: la etiqueta del destino dice el nombre del lugar y abajo, más chico, «destino»; 0 traslapes': async (u) => {
    await galeriasR2(u);
    const lugar = (await u.p.locator('.calc-destino-ok b').first().innerText()).trim();
    await cerrarMenuTel(u);
    await foto(u, 'P3', 'destino-con-nombre');
    const d = await u.p.evaluate(() => {
      const m = [...document.querySelectorAll('.leaflet-marker-pane .calc-pin84')].find((e) => /destino/i.test(e.innerText));
      if (!m) return null;
      const b = m.querySelector('.calc-et > b');
      const s = m.querySelector('.calc-et > small');
      const px = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0);
      return {
        titulo: b ? b.innerText.trim() : '', sub: s ? s.innerText.trim() : '', pxT: px(b), pxS: px(s),
        debajo: !!(b && s) && s.getBoundingClientRect().top >= b.getBoundingClientRect().bottom - 1,
      };
    });
    exige(d, 'no hay etiqueta del destino en el mapa');
    exige(norm(d.titulo) === norm(lugar), `la etiqueta del destino dice «${d.titulo}», no el lugar «${lugar}»`);
    exige(norm(d.sub) === 'destino', `abajo del nombre no dice «destino»: «${d.sub}»`);
    exige(d.pxS > 0 && d.pxS < d.pxT && d.debajo, `«destino» no va abajo y más chico (${d.pxS} px contra ${d.pxT} px)`);
    const e = etiquetaCon(await etiquetas(u), /destino/i);
    exige(await cajaSeVe(u, e.caja), 'la etiqueta del destino no se ve completa');
    const t = await traslapes(u);
    exige(!t.malos.length, `${t.malos.length} traslapes: ${t.malos.slice(0, 3).join('; ')}`);
  },
  'P5 (respuesta 5) Galerías + R2 (ida) y Pedregoso → Loma Alta + R11 (vuelta): junto al sentido dice «hacia» y el final de ESE sentido, sin salirse': async (u) => {
    const revisar = async (ins, key, txt) => {
      const s = rutaDe(u, ins).sentidos[key].paradas;
      const fin = s[s.length - 1].nombre;
      const li = u.p.locator('[data-r="ruta-recomendada"] [data-r="ic-sentido"]');
      const t = (await li.innerText()).replace(/\s+/g, ' ').trim();
      exige(new RegExp(`^${txt}\\b`).test(t), `la ${ins} no dice «${txt}»: «${t}»`);
      exige(norm(t).includes(norm(`hacia ${fin}`)), `la ${ins} (${txt}) no dice «hacia ${fin}»: «${t}»`);
      const cabe = await li.evaluate((e) => {
        const k = e.getBoundingClientRect();
        const f = e.closest('[data-r="ruta-recomendada"]').getBoundingClientRect();
        return k.width > 0 && k.right <= f.right + 0.5 && [...e.querySelectorAll('span')].every((x) => x.scrollWidth <= x.clientWidth + 1);
      });
      exige(cabe, `«hacia …» de la ${ins} se sale de la tarjeta`);
    };
    await galeriasR2Directo(u);
    await u.p.locator('[data-r="ruta-recomendada"]').evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await foto(u, 'P5', 'r2-ida-hacia');
    await revisar('R2', 'IDA', 'Ida');
    await dedo(u, '[data-acc="quitar"]'); // borra la consulta con la ×, como la persona, antes de escribir otra
    await lomaAltaR11(u);
    await u.p.locator('[data-r="ruta-recomendada"]').evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await foto(u, 'P5', 'r11-vuelta-hacia');
    await revisar('R11', 'REGRESO', 'Vuelta');
  },
  'P9 (respuesta 9) R24 ida en Rutas: a zoom 15 las paradas van sin número y desde zoom 16 todas lo llevan (zoom medido en la pantalla)': async (u) => {
    const ida = conPunto(rutaDe(u, 'R24').sentidos.IDA);
    const [a, b] = [ida[0], ida[ida.length - 1]];
    await rutaEnRutas(u, 'R24');
    await cerrarMenuTel(u);
    for (let i = 0; i < 4 && !(await lejos(u)); i++) await zoomTocando(u, '-', 1);
    exige(await lejos(u), 'no se pudo alejar el mapa');
    // De alejado a acercado, un toque al «+» a la vez, midiendo el zoom en cada paso.
    const vistos = [];
    for (let i = 0; i < 8; i++) {
      const ms = await marcadores(u);
      const z = zoomMedido(ms, a, b);
      exige(z != null, 'no se puede medir el zoom (faltan las paradas de los extremos)');
      const lj = await lejos(u);
      const normales = ms.filter((m) => m.enVista && !/\b(inicio|fin|elegida|sube|baja)\b/.test(m.clases));
      vistos.push({ z: Math.round(z * 100) / 100, lejos: lj, normales: normales.length, conNumero: normales.filter((m) => m.numVe).length });
      if (Math.round(z) === 15) await foto(u, 'P9', 'zoom-15');
      if (Math.round(z) === 16) await foto(u, 'P9', 'zoom-16');
      if (Math.round(z) >= 16) break;
      await zoomTocando(u, '+', 1);
    }
    const z15 = vistos.find((v) => Math.round(v.z) === 15);
    const z16 = vistos.find((v) => Math.round(v.z) === 16);
    const det = JSON.stringify(vistos);
    exige(z15 && z16, `el recorrido no pasó por los zooms 15 y 16: ${det}`);
    exige(z15.normales > 0 && z15.conNumero === 0, `a zoom 15 ya salen números en las paradas (${z15.conNumero} de ${z15.normales}): ${det}`);
    exige(z16.normales > 0 && z16.conNumero === z16.normales, `a zoom 16 no todas las paradas llevan número (${z16.conNumero} de ${z16.normales}): ${det}`);
    // Lo que la respuesta 7 deja igual: alejado, el inicio y el fin conservan su número.
    await zoomTocando(u, '-', 1);
    const extremos = (await marcadores(u)).filter((m) => /\b(inicio|fin)\b/.test(m.clases));
    exige(extremos.length && extremos.every((m) => m.numero && m.numPx >= 6), 'alejado, el inicio o el fin perdieron su número');
  },
  'P10 (respuesta 10, solo teléfono) Galerías + R2: la ficha de tu parada abierta desde el mapa lleva «Ver indicaciones», que regresa a Calcula': async (u) => {
    if (!u.tel) throw new NoAplica('en computadora las indicaciones siguen a la vista junto a la ficha');
    await galeriasR2(u);
    await dedo(u, '.calc-enlace-mapa');
    await quieto(u);
    await tocarTuParada(u);
    exige(await u.p.locator('#ficha-est').isVisible(), 'tocar tu parada en el mapa no abre su ficha');
    await foto(u, 'P10', 'ficha-con-ver-indicaciones');
    const bs = (await botonesVisibles(u, '#ficha-est')).filter((b) => /ver indicaciones/i.test(b.nombre));
    exige(bs.length, 'la ficha abierta desde Calcula no tiene «Ver indicaciones» a la vista');
    await dedo(u, u.p.locator(`[data-pb="${bs[0].i}"]`));
    await u.p.waitForTimeout(400);
    exige(await menuAbierto(u), '«Ver indicaciones» no abre el menú');
    exige((await u.p.locator('#pestana-calcula').getAttribute('aria-pressed')) === 'true', '«Ver indicaciones» no lleva a Calcula');
    exige(await u.p.locator('.calc-pasos').isVisible(), '«Ver indicaciones» no deja las indicaciones a la vista');
    exige(!(await u.p.locator('#ficha-est').isVisible()), 'la ficha sigue abierta encima de las indicaciones');
    await foto(u, 'P10', 'de-vuelta-en-calcula');
  },
  'P15 (respuesta 15) R24 en Rutas: el fondo del detalle dice «Sin tiempo estimado todavía» de titular, como la ficha, y qué dato falta en letra chica': async (u) => {
    await rutaEnRutas(u, 'R24');
    const bus = u.p.locator('#bus-estado');
    exige(await bus.isVisible(), 'no está el aviso del autobús al fondo del detalle');
    await bus.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 'P15', 'fondo-del-detalle-r24');
    const medir = (sel) =>
      u.p.evaluate((sel) => {
        const raiz = document.querySelector(sel);
        const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (n.textContent.trim() !== 'Sin tiempo estimado todavía') continue;
          const cs = getComputedStyle(n.parentElement);
          return { px: parseFloat(cs.fontSize), peso: cs.fontWeight, alto: n.parentElement.getBoundingClientRect().height };
        }
        return null;
      }, sel);
    const enDetalle = await medir('#bus-estado');
    exige(enDetalle && enDetalle.alto > 0, `el fondo del detalle no dice «Sin tiempo estimado todavía»: «${(await bus.innerText()).replace(/\s+/g, ' ')}»`);
    const t = await textosDato(u, '#bus-estado');
    exige(t.length, 'el fondo del detalle ya no dice qué dato falta («dato por capturar (…)»)');
    const grandes = t.filter((x) => x.px > 14);
    exige(!grandes.length, `«${grandes[0]?.texto}» con letra de ${grandes[0]?.px} px`);
    // Lección 3: el mismo titular, con la misma letra, que la ficha de una parada de la misma ruta.
    await cerrarMenuTel(u);
    await tocarParadaEnMapa(u);
    const enFicha = await medir('#ficha-est');
    exige(enFicha, 'la ficha de la parada no dice «Sin tiempo estimado todavía»');
    exige(enFicha.px === enDetalle.px && enFicha.peso === enDetalle.peso, `titular distinto: detalle ${enDetalle.px} px/${enDetalle.peso}, ficha ${enFicha.px} px/${enFicha.peso}`);
  },
};

// ───────────── retrabajo de la revisión independiente (3 dic 2026, docs/evidencia/d84-v010/retrabajo.md) ─────────────
// GPS emulado como p5-i de v09-parte5.spec.mjs: la ubicación de la maqueta (D-79) y, para «actualizar», un punto a ~45 m.
const UBICACION = { latitude: 20.38529, longitude: -99.96639 };
const UBICACION_2 = { latitude: 20.3856, longitude: -99.9661 };
export const PASOS_RETRABAJO = {
  'H1 (renglón 3 y respuesta 6) salida «Tu ubicación» + Galerías, luego la R1 en Rutas: tocar «mi ubicación» no quita la R1 ni pone marcas de la consulta; al volver a Calcula la consulta sigue': async (u) => {
    const ctx = u.p.context();
    await ctx.grantPermissions(['geolocation']);
    await ctx.setGeolocation(UBICACION);
    await aCalcula(u);
    await dedo(u, '[data-acc="gps"]');
    await u.p.waitForFunction(() => /Tu ubicación/.test(document.querySelector('.calc-salida-texto')?.textContent || ''));
    await dedo(u, '#calc-destino');
    await u.p.keyboard.type('Galerías', { delay: 30 });
    await u.p.waitForTimeout(300);
    await dedo(u, u.p.locator('.calc-lugar', { hasText: 'Plaza comercial' }).filter({ hasText: /Galerías San Juan del Río/ }));
    await quieto(u);
    exige((await etiquetas(u)).length, 'la consulta no dejó marcas en el mapa (el escenario no arrancó)');
    await rutasR1(u);
    await cerrarMenuTel(u);
    const r1Ida = new Set(conPunto(rutaDe(u, 'R1').sentidos.IDA).map((p) => `Parada ${p.orden}: ${p.nombre}`));
    const antes = await paradasEnMapa(u);
    exige(antes.length === r1Ida.size && antes.every((p) => r1Ida.has(p.titulo)), `antes de ubicarte, la R1 ida no es lo que hay en el mapa (${antes.length} de ${r1Ida.size})`);
    exige(!(await etiquetas(u)).length, 'antes de ubicarte ya hay marcas de la consulta con la R1');
    await foto(u, 'H1', 'r1-antes-de-mi-ubicacion');
    await ctx.setGeolocation(UBICACION_2);
    await dedo(u, '#ubicame');
    await quieto(u);
    await foto(u, 'H1', 'r1-despues-de-mi-ubicacion');
    const pa = await paradasEnMapa(u);
    const ajenas = pa.filter((p) => !r1Ida.has(p.titulo));
    exige(pa.length === r1Ida.size && !ajenas.length, `tocar «mi ubicación» quitó la R1 del mapa: quedan ${pa.length} de ${r1Ida.size} paradas de la R1 y ${ajenas.length} ajenas`);
    const et = await etiquetas(u);
    exige(!et.length, `tocar «mi ubicación» volvió a dibujar marcas de la consulta: ${et.map((e) => e.texto).join(' | ')}`);
    await abrirMenu(u);
    exige(await u.p.locator('#ruta-elegida').isVisible(), 'tocar «mi ubicación» quitó la ruta elegida del menú de Rutas');
    exige(/R1\b/.test(await u.p.locator('#encabezado-ruta').innerText()), 'el detalle de Rutas ya no es la R1');
    await dedo(u, '#pestana-calcula');
    await u.p.waitForTimeout(300);
    exige(/Galerías San Juan del Río/.test(await u.p.locator('.calc-destino-ok').innerText().catch(() => '')), 'al volver a Calcula la consulta ya no está');
    exige(/Tu ubicación/.test(await u.p.locator('.calc-salida-texto').innerText()), 'al volver a Calcula la salida ya no es «Tu ubicación»');
    await foto(u, 'H1', 'calcula-al-volver');
  },
  'H4 (respuesta de Miguel a H-4) Galerías sin ruta elegida: la indicación 2 dice «Ahí o muy cerca puedes tomar: …»': async (u) => {
    await aGalerias(u);
    exige(!(await u.p.locator('.calc-ruta.sel').count()), 'ya hay una ruta elegida');
    const li2 = u.p.locator('.calc-pasos li').nth(1);
    await li2.evaluate((e) => e.scrollIntoView({ block: 'nearest' }));
    await u.p.waitForTimeout(300);
    await foto(u, 'H4', 'indicacion-2');
    const t = (await li2.innerText()).replace(/\s+/g, ' ').trim();
    exige(/Ahí o muy cerca puedes tomar: R\d/.test(t), `la indicación 2 no dice «Ahí o muy cerca puedes tomar: …»: «${t}»`);
  },
  'H5 (renglón 13 y respuesta 13) R24 con la lista abierta: cambiar de sentido la deja abierta; «Cambiar ruta» y la misma R24 otra vez la dejan plegada': async (u) => {
    await rutaEnRutas(u, 'R24');
    await abrirLista(u);
    exige(await u.p.locator('.linea-paradas').isVisible(), 'la lista no se abrió');
    await vuelta(u);
    exige(await u.p.locator('.linea-paradas').isVisible(), 'al cambiar de sentido la lista se plegó (respuesta 13: se queda como está)');
    await rutaEnRutas(u, 'R24');
    exige(/R24\b/.test(await u.p.locator('#encabezado-ruta').innerText()), 'no se volvió a elegir la R24');
    exige(!(await u.p.locator('.linea-paradas').isVisible()), 'al volver a elegir la misma ruta la lista de paradas quedó abierta (renglón 13: nace plegada)');
    exige((await botonLista(u).getAttribute('aria-expanded')) === 'false', 'el botón de la lista no dice que está plegada (aria-expanded)');
  },
};

export const TODOS = { ...PASOS_A, ...PASOS_B, ...PASOS_RESPUESTAS, ...PASOS_RETRABAJO };
