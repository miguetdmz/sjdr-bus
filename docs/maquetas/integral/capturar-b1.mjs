// D-77 · B1 (interfaz de ruta): capturas, medidas y pruebas de comportamiento de app.html, sin servidor (file://).
// Uso: node docs/maquetas/integral/capturar-b1.mjs
// - Capturas de cada vista a 390×844 y 1280×800 en capturas/b1-<vista>-<ancho>x<alto>.jpg
// - Medida a 320×640 (sin desborde horizontal, ningún texto cortado, ningún error de página) con captura.
// - Comparación contra la app real v0.8 (web/dist servido un momento con `vite preview`, y apagado al terminar).
// - Pruebas de comportamiento: trazo punteado, EJEMPLO pegado, sentido sin restos, el número y el camión
//   cuadran, casillas editables, 39 rutas «en verificación», 42 tarjetas en orden, sin «en vivo», animación.
import { chromium, webkit, devices } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..', '..');
const url = pathToFileURL(join(aqui, 'app.html')).href;
const cap = (n) => join(aqui, 'capturas', n);
// Ajuste 1: 'formula' = «¿Cómo se calcula?» abierto; 'autobus-mueve' = ficha del camión con «¿Qué lo mueve?» abierto;
// 'ruta-trazo' = ruta con «¿Cómo obtenemos el trazo?» abierto.
const VISTAS = ['inicio', 'bienvenida', 'menu', 'ruta', 'ruta-mapa', 'ruta-regreso', 'regreso-mapa', 'parada', 'formula', 'config', 'autobus', 'autobus-mueve', 'ruta-trazo', 'calcula', 'verificacion', 'sin-trazo', 'sin-dato'];
const TAMANOS = [[390, 844], [1280, 800], [320, 640]];

let fallas = 0;
setTimeout(() => { console.log('TIEMPO AGOTADO: la corrida pasó de 8 min'); process.exit(2); }, 8 * 60 * 1000).unref();
const servidor = spawn('npx', ['vite', 'preview', '--port', '4317', '--strictPort'], { cwd: raiz, stdio: 'ignore' });
process.on('exit', () => servidor.kill('SIGTERM'));
const dicen = (ok, nombre, detalle = '') => { if (!ok) fallas++; console.log(`${ok ? 'ok   ' : 'FALLA'} ${nombre}${detalle ? ' · ' + detalle : ''}`); };

const navegador = await chromium.launch();
const esperarMapa = async (p, extra = 700) => {
  await p.waitForFunction(() => document.body.dataset.listo === '1', null, { timeout: 15000 });
  await p.waitForFunction(() => ![...document.querySelectorAll('.leaflet-tile')].some((t) => !t.classList.contains('leaflet-tile-loaded')), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(extra);
};
// Capturas: la mini animación del próximo camión se congela al 70 % del ciclo (2800 ms), cuando el camión ya se ve.
// Se fija con un estilo (no con pausa): si la ficha se vuelve a pintar, la pausa se pierde (pasó en «formula»).
const congelar = (p) => p.addStyleTag({ content: '.px-bus{animation:none!important;transform:translateX(22px)!important;opacity:1!important}' });
async function pagina(w, h, vista, extra = '') {
  const ctx = await navegador.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  const errores = [], recursos = [];
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') (/Failed to load resource|net::ERR/.test(m.text()) ? recursos : errores).push(m.text()); });
  const qs = [vista ? 'vista=' + vista : '', extra].filter(Boolean).join('&');
  await p.goto(url + (qs ? '?' + qs : ''));
  return { p, ctx, errores, recursos };
}

// Línea base: tarjetas con la letra al piso (7.5 px) en la app real v0.8 al abrir el menú, por ancho.
// Es lo heredado: la maqueta no puede tener más que la app publicada (lección 14).
const baseTarjetas = {};
{
  let arriba = false;
  for (let i = 0; i < 40 && !arriba; i++) {
    arriba = await fetch('http://localhost:4317/').then((r) => r.ok).catch(() => false);
    if (!arriba) await new Promise((r) => setTimeout(r, 500));
  }
  dicen(arriba, 'servidor de la app real (vite preview de web/dist)');
  for (const [w, h] of TAMANOS) {
    const c = await navegador.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    const r = await c.newPage();
    await r.addInitScript(() => localStorage.setItem('sjdrbus.bienvenida', '1'));
    await r.goto('http://localhost:4317/');
    await r.waitForSelector('.tarjeta-ruta', { state: 'attached', timeout: 15000 });
    await r.click('#boton-menu'); await r.waitForTimeout(1200);
    baseTarjetas[w] = await r.evaluate(() => [...document.querySelectorAll('.tarjeta-nombre')].filter((n) => n.getClientRects().length)
      .filter((n) => n.firstElementChild && (n.firstElementChild.scrollWidth > n.clientWidth + 1 || n.firstElementChild.getBoundingClientRect().height > n.clientHeight + 1)).length);
    await c.close();
  }
  console.log('línea base v0.8 (tarjetas con letra al piso al abrir el menú):', JSON.stringify(baseTarjetas));
}

// ── 1. Capturas y medidas por vista y tamaño ────────────────────────────────────────────────
console.log('── Vistas: capturas y medidas ──');
for (const [w, h] of TAMANOS) {
  for (const v of VISTAS) {
    const { p, ctx, errores } = await pagina(w, h, v);
    await esperarMapa(p, /^autobus/.test(v) ? 1500 : 800);
    const m = await p.evaluate(() => {
      const dePagina = document.documentElement.scrollWidth - innerWidth;
      const cuerpo = document.getElementById('cuerpo');
      const deCuerpo = cuerpo ? cuerpo.scrollWidth - cuerpo.clientWidth : 0;
      const visible = (e) => e.getClientRects().length > 0;
      // Texto cortado: la caja es más angosta que su contenido, o el contenido se sale del alto de una caja fija.
      const sel = '.parada-fila, .pf-nombre, .enlace, .prog-extremos span, .mini-orden, .ficha-minis, .ficha-bus-id, .proximo, .cfg-fila, .cfg-campos, .detalle-filas .fila dd, .trazo-info, .trazo-etiquetas, .bus-estado, .chip-ruta, .chip-ruta .nombre-chip, .ficha-est, .ficha-est *, .enc-nombre, .enc-ruta, .segmento span, .en-verificacion, .config .nota, .etiqueta';
      const cortados = [...document.querySelectorAll(sel)].filter(visible).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' || (e.classList.contains('etiqueta') && e.scrollWidth > e.clientWidth + 1))
        .map((e) => e.className || e.tagName);
      cortados.push(...[...document.querySelectorAll('.cfg-campos input, .cfg-campos select')].filter(visible).filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => 'casilla ' + e.id));
      const tarjetas = [...document.querySelectorAll('.tarjeta-nombre')].filter(visible)
        .filter((n) => n.firstElementChild && (n.firstElementChild.scrollWidth > n.clientWidth + 1 || n.firstElementChild.getBoundingClientRect().height > n.clientHeight + 1)).length;
      // Ficha y chip no se salen de la pantalla.
      const fuera = [...document.querySelectorAll('.ficha-est:not([hidden]), .chip-ruta:not([hidden]), .barra, .marca-barra, .bienvenida:not([hidden])')].filter(visible)
        .filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1; }).map((e) => e.className);
      // Ajuste 1: el código de parada (P-3107) no se ve en la ficha ni en la lista (solo en data-*), y todo lo
      // que se toca en la ficha y en la lista mide 44 px de alto o más.
      const visibleTxt = [...document.querySelectorAll('#ficha-est, #detalle-datos')].filter(visible).map((e) => e.innerText).join(' ');
      const codigos = (visibleTxt.match(/\bP-\d{3,}/g) || []).length;
      const chicos = [...document.querySelectorAll('.ficha-est button, .ficha-est .enlace, #detalle-datos .enlace')].filter(visible)
        .filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => (e.id || e.className) + ' ' + Math.round(e.getBoundingClientRect().height));
      // Cabecera de computadora: sin barra verde a todo lo ancho (la barra es transparente y no ocupa de lado a lado).
      const b = document.getElementById('barra'); const cb = getComputedStyle(b);
      // Ajuste 2: las filas de la lista miden ≥ 36 px (no bajan de ahí).
      chicos.push(...[...document.querySelectorAll('#detalle-datos .parada-fila')].filter(visible).filter((e) => e.getBoundingClientRect().height < 35.5).map((e) => 'fila ' + Math.round(e.getBoundingClientRect().height)));
      const barraVerde = innerWidth >= 768 && innerHeight > 500 && (cb.backgroundColor !== 'rgba(0, 0, 0, 0)' || b.getBoundingClientRect().width > innerWidth * 0.9);
      return { dePagina, deCuerpo, cortados, tarjetas, fuera, codigos, chicos, barraVerde };
    });
    const ok = m.dePagina <= 0 && m.deCuerpo <= 0 && !m.cortados.length && m.tarjetas <= baseTarjetas[w] && !m.fuera.length && !errores.length && !m.codigos && !m.chicos.length && !m.barraVerde;
    dicen(ok, `${v} ${w}x${h}`, ok ? (m.tarjetas ? `tarjetas con letra al piso: ${m.tarjetas} (v0.8: ${baseTarjetas[w]})` : '') : JSON.stringify({ ...m, errores }));
    await congelar(p);
    await p.screenshot({ path: cap(`b1-${v}-${w}x${h}.jpg`), type: 'jpeg', quality: 82 });
    await ctx.close();
  }
}
// Desktop con el menú abierto y la ficha de una parada tocada en la lista.
{
  const { p, ctx, errores } = await pagina(1280, 800, 'ruta');
  await esperarMapa(p, 600);
  await p.locator('.parada-fila[data-orden="5"]').click();
  await p.waitForTimeout(900);
  await congelar(p);
  await p.screenshot({ path: cap('b1-parada-lista-1280x800.jpg'), type: 'jpeg', quality: 82 });
  dicen(!errores.length, 'parada-lista 1280x800 (menú abierto + ficha)', errores.join('|'));
  await ctx.close();
}

// ── 2. Primera pantalla y menú contra la app real v0.8 ────────────────────────────────────────
console.log('── Comparación con la app v0.8 (web/dist) ──');
try {
  {
    const buf = {};
    for (const [w, h] of [[390, 844], [1280, 800]]) {
      for (const que of ['inicio', 'bienvenida', 'menu']) {
        // Real
        const c1 = await navegador.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: 'block' });
        const r = await c1.newPage();
        if (que !== 'bienvenida') await r.addInitScript(() => localStorage.setItem('sjdrbus.bienvenida', '1'));
        await r.goto('http://localhost:4317/');
        await esperarMapaReal(r);
        if (que === 'menu') { await r.click('#boton-menu'); await r.waitForTimeout(700); }
        buf[`real-${que}-${w}`] = await r.screenshot({ type: 'png' });
        await r.screenshot({ path: cap(`b1-real-${que}-${w}x${h}.jpg`), type: 'jpeg', quality: 82 });
        await c1.close();
        // Maqueta
        const { p, ctx } = await pagina(w, h, que);
        await esperarMapa(p, 800);
        buf[`maq-${que}-${w}`] = await p.screenshot({ type: 'png' });
        await ctx.close();
        // Diferencia de píxeles con un lienzo
        const hoja = await navegador.newPage();
        const d = await hoja.evaluate(async ([a, b]) => {
          const carga = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
          const [ia, ib] = await Promise.all([carga(a), carga(b)]);
          const dat = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
          const da = dat(ia), db = dat(ib);
          let n = 0; const filas = new Set();
          for (let k = 0; k < da.length; k += 4) if (Math.abs(da[k] - db[k]) + Math.abs(da[k + 1] - db[k + 1]) + Math.abs(da[k + 2] - db[k + 2]) > 24) { n++; filas.add(Math.floor(k / 4 / ia.width)); }
          return { total: da.length / 4, n, filaMin: filas.size ? Math.min(...filas) : null, filaMax: filas.size ? Math.max(...filas) : null };
        }, [buf[`real-${que}-${w}`].toString('base64'), buf[`maq-${que}-${w}`].toString('base64')]);
        await hoja.close();
        console.log(`diff ${que} ${w}x${h}: ${d.n} px distintos de ${d.total} (${(100 * d.n / d.total).toFixed(3)} %)` + (d.n ? ` · filas ${d.filaMin}–${d.filaMax} (px a escala 2)` : ' · idéntica'));
        // D-53: la primera pantalla en teléfono (390 px) no cambia con el ajuste 1 (lección 14).
        if (que === 'inicio' && w === 390) dicen(d.n === 0, 'primera pantalla en teléfono (390×844) idéntica a la app v0.8 (D-53)', d.n + ' px distintos');
      }
    }
  }
} finally { servidor.kill('SIGTERM'); }
async function esperarMapaReal(p) {
  await p.waitForSelector('.tarjeta-ruta', { state: 'attached', timeout: 15000 });
  await p.waitForFunction(() => ![...document.querySelectorAll('.leaflet-tile')].some((t) => !t.classList.contains('leaflet-tile-loaded')), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(900);
}

// ── 3. Pruebas de comportamiento ───────────────────────────────────────────────────────────────
console.log('── Comportamiento ──');
const idsOficiales = readFileSync(join(raiz, 'datos/gtfs-sjr/routes.txt'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')[0]);
const hoy = (p) => p.evaluate(() => {
  const t = [...document.querySelectorAll('path.trazo-punteado, path.trazo-borde')];
  return {
    trazos: t.length, discontinuos: t.every((x) => { const d = getComputedStyle(x).strokeDasharray; return d && d !== 'none'; }),
    verde: t.length ? getComputedStyle(document.querySelector('path.trazo-punteado')).stroke : '', paradasMapa: document.querySelectorAll('.parada-num').length,
    lista: document.querySelectorAll('.parada-fila').length, txt: document.getElementById('detalle-datos').textContent,
  };
});
const fuenteDatos = async (p) => p.evaluate(() => window.SJDR_FUENTE_DATOS);

// 3.A · Datos en uso (rutas-trazos.js si existe; si no, piloto.js)
{
  const { p, ctx, errores } = await pagina(390, 844, '');
  await p.addInitScript(() => localStorage.setItem('sjdrbus.maqueta.bienvenida', '1'));
  await p.goto(`${url}?vista=inicio`);
  await esperarMapa(p, 400);
  const fuente = await fuenteDatos(p);
  console.log('datos en uso:', fuente);
  const osrm = fuente === 'rutas-trazos.js';

  // 42 tarjetas en el orden de routes.txt, con insignia y nombre, sin «Ruta 001».
  await p.click('#boton-menu'); await p.waitForTimeout(500);
  const tarj = await p.$$eval('#tarjetas .tarjeta-ruta', (b) => b.map((x) => ({ id: x.dataset.ruta, aria: x.getAttribute('aria-label') })));
  dicen(tarj.length === 42 && tarj.every((t, i) => t.id === idsOficiales[i]), '42 tarjetas en el orden de routes.txt', `${tarj.length} tarjetas`);
  dicen(tarj.every((t) => /^[RT]\d+[A-Z]?:/.test(t.aria)) && !(await p.evaluate(() => /Ruta 0\d\d/.test(document.getElementById('tarjetas').textContent))), 'tarjetas con insignia (R1, T62) y nombre, sin «Ruta 001»');

  // Ruta 001: trazo punteado, nunca continuo.
  await p.click('.tarjeta-ruta[data-ruta="U-001"]'); await p.waitForTimeout(700);
  const ida = await hoy(p);
  dicen(ida.trazos === 2 && ida.discontinuos && ida.verde === 'rgb(13, 122, 114)', 'trazo de 001 IDA punteado (verde azulado y borde blanco), nunca continuo', JSON.stringify({ trazos: ida.trazos, verde: ida.verde }));
  dicen(/ESTIMADO · Nivel C/.test(ida.txt) && (osrm ? /calles OSM \(OSRM\)/ : /ESQUEMÁTICO/).test(ida.txt), `trazo con «ESTIMADO · Nivel C» y su origen dicho (${osrm ? 'OSRM' : 'ESQUEMÁTICO'}) a la vista`);
  {
    const t = await p.evaluate(() => {
      const pill = document.querySelector('.trazo-pill'); const ex = document.getElementById('trazo-texto'); const b = document.getElementById('boton-trazo');
      const visible = (e) => e.getClientRects().length > 0;
      return { pill: pill && visible(pill) && pill.textContent, cerrado: ex.hidden, aria: b.getAttribute('aria-expanded'), txt: b.textContent, alto: Math.round(b.getBoundingClientRect().height), fuente: parseFloat(getComputedStyle(b).fontSize), cajaVisible: visible(ex) };
    });
    dicen(t.pill === 'Trazo ESTIMADO' || t.pill === 'Trazo ESQUEMÁTICO', 'junto al trazo siempre se ve la palabra ESTIMADO/ESQUEMÁTICO en chico (reglas 2 y 8)', t.pill);
    dicen(t.cerrado && !t.cajaVisible && t.aria === 'false' && t.txt === '¿Cómo obtenemos el trazo?' && t.alto >= 44 && t.fuente <= 13.5, 'la explicación del trazo va tras el enlace «¿Cómo obtenemos el trazo?» (13 px, 44 px de alto)', JSON.stringify(t));
    await p.click('#boton-trazo');
    const t2 = await p.evaluate(() => { const ex = document.getElementById('trazo-texto'); return { vis: ex.getClientRects().length > 0, txt: ex.textContent }; });
    dicen(t2.vis && /ESTIMADO · Nivel C/.test(t2.txt) && /calles OSM \(OSRM\)|ESQUEMÁTICO/.test(t2.txt) && /Trazo punteado/.test(t2.txt), 'al tocar el enlace se despliega el mismo texto de antes (Nivel C, origen y explicación)', t2.txt.slice(0, 90));
    await p.click('#boton-trazo');
  }
  dicen(ida.lista === 29 && /29 paradas/.test(ida.txt) && /20 min/.test(ida.txt) && /EJEMPLO/.test(ida.txt), 'IDA: 29 paradas y 20 min (EJEMPLO)', `lista ${ida.lista}`);
  const trazoIda = await p.evaluate(() => document.querySelector('path.trazo-punteado').getAttribute('d'));
  const conPuntoIda = await p.evaluate(() => window.SJDR_APP.rutasUI.sentido('U-001', 'IDA').paradas.filter((x) => x.lat != null).length);
  const conPuntoReg = await p.evaluate(() => window.SJDR_APP.rutasUI.sentido('U-001', 'REGRESO').paradas.filter((x) => x.lat != null).length);

  // Cambiar de sentido: todo cambia y no quedan restos (regla 10).
  await p.click('.segmento label:nth-child(2)'); await p.waitForTimeout(700);
  const reg = await hoy(p);
  const trazoReg = await p.evaluate(() => document.querySelector('path.trazo-punteado').getAttribute('d'));
  dicen(reg.lista === 21 && /21 paradas/.test(reg.txt) && /18 min/.test(reg.txt) && !/29 paradas/.test(reg.txt) && !/ 20 min/.test(reg.txt), 'REGRESO: 21 paradas y 18 min, sin restos de la IDA', `lista ${reg.lista}`);
  dicen(reg.trazos === 2 && trazoReg !== trazoIda && reg.paradasMapa === conPuntoReg && ida.paradasMapa === conPuntoIda, 'cambiar de sentido cambia trazo y marcadores (sin duplicar)', `marcadores IDA ${ida.paradasMapa}/${conPuntoIda} · REGRESO ${reg.paradasMapa}/${conPuntoReg}`);
  await p.click('.segmento label:nth-child(1)'); await p.waitForTimeout(500);

  // Estimador: tocar una parada → ficha con el componente compartido (SJDR_PROXIMO.crear).
  await p.locator('.parada-fila[data-orden="5"]').click(); await p.waitForTimeout(700);
  const f = await p.evaluate(() => {
    const fe = document.getElementById('ficha-est'); const pr = fe.querySelector('.proximo');
    const visible = (e) => e && e.getClientRects().length > 0;
    return {
      visible: !fe.hidden, texto: fe.innerText, ruta: fe.textContent,
      proximo: pr && pr.getAttribute('data-proximo'), aria: pr && pr.getAttribute('aria-label'),
      ejemploEnChips: !!fe.querySelector('.proximo-chips .px-ejemplo'), estimadoEnChips: !!fe.querySelector('.proximo-chips .px-estimado'),
      componenteIgual: !!pr && !!pr.querySelector('.proximo-anim') && !!pr.querySelector('.proximo-num'),
      min: pr && Number(pr.getAttribute('data-proximo')), menu: !document.getElementById('hoja').classList.contains('cerrada'),
      codigoVisible: /P-\d{3,}/.test(fe.innerText), codigoData: fe.dataset.codigo,
      mini: { orden: !!fe.querySelector('.mini-orden') && fe.querySelector('.mini-orden').textContent.trim(), sentido: fe.querySelector('.mini-sentido') && fe.querySelector('.mini-sentido').getAttribute('aria-label'), flechaSVG: !!fe.querySelector('.mini-sentido svg'), insignia: fe.querySelector('.mini-insignia') && fe.querySelector('.mini-insignia').textContent },
      palabras: { parada5de29: /parada 5 de 29/.test(fe.innerText), ida: /\bIda\b/.test(fe.innerText), proximoRot: /PRÓXIMO CAMIÓN/i.test(fe.innerText), cadaMin: /Sale un camión cada/.test(fe.innerText) },
      enlaces: [...fe.querySelectorAll('.ficha-enlaces .enlace')].map((e) => ({ t: e.textContent, h: Math.round(e.getBoundingClientRect().height), fs: parseFloat(getComputedStyle(e).fontSize), sub: getComputedStyle(e).textDecorationLine, borde: getComputedStyle(e).borderTopWidth, bg: getComputedStyle(e).backgroundColor, linea: e.getBoundingClientRect().top })),
      botonesSec: fe.querySelectorAll('button.sec').length,
    };
  });
  dicen(f.visible && f.componenteIgual && f.proximo && /^\d+$/.test(f.proximo) && /ESTIMADO/.test(f.aria) && f.estimadoEnChips && /≈\s*\d+\s*min/.test(f.ruta), 'ficha: componente compartido «≈ N min» con ESTIMADO a la vista', `data-proximo=${f.proximo} · ${f.aria}`);
  dicen(f.ejemploEnChips && !/Puede variar/.test(f.texto), 'ajuste 2: junto al número solo ESTIMADO y EJEMPLO; «Puede variar de 0 a N min» ya no está a la vista', f.texto.replace(/\n+/g, ' | ').slice(0, 140));
  dicen(!f.codigoVisible && f.codigoData === 'P-3107', 'ficha sin código de parada a la vista (queda en data-codigo para pruebas)', 'data-codigo=' + f.codigoData);
  dicen(f.mini.orden === '5/29' && f.mini.sentido === 'Ida' && f.mini.flechaSVG && f.mini.insignia === 'R1' && !f.palabras.parada5de29 && !f.palabras.ida && !f.palabras.proximoRot, 'mini iconos: «5/29», flecha de sentido (aria «Ida») y mini insignia R1; sin «parada 5 de 29», «Ida» ni «PRÓXIMO CAMIÓN» escritos', JSON.stringify(f.mini));
  dicen(!f.palabras.cadaMin, '«Sale un camión cada…» no está a la vista (va dentro de «¿Cómo se calcula?»)');
  dicen(f.enlaces.length === 2 && f.enlaces.every((e) => e.h >= 44 && e.fs <= 13.5 && /underline/.test(e.sub) && e.borde === '0px' && e.bg === 'rgba(0, 0, 0, 0)') && f.enlaces[0].t === '¿Cómo se calcula?' && f.enlaces[1].t === '¿Qué lo mueve?' && f.enlaces[0].linea === f.enlaces[1].linea && f.botonesSec === 0, '«¿Cómo se calcula?» y «¿Qué lo mueve?»: enlaces chicos subrayados, en una línea, de 44 px de alto', JSON.stringify(f.enlaces));
  dicen(!f.menu, 'en teléfono la ficha cierra el menú para ver el mapa');

  // «¿Cómo se calcula?» a un toque: la fórmula y, dentro, «Sale un camión cada…».
  await p.click('#boton-formula'); await p.waitForTimeout(200);
  const form = await p.evaluate(() => ({ li: [...document.querySelectorAll('#formula-texto ol li')].map((x) => x.textContent), frec: document.getElementById('formula-texto').textContent }));
  dicen(/Puede variar de \d+ a \d+ min: sin GPS no se sabe en qué punto va el camión/.test(form.frec), 'ajuste 2: «Puede variar de 0 a N min…» está dentro de «¿Cómo se calcula?»', form.frec.slice(0, 160));
  dicen(form.li.length === 5 && /frecuencia = 990 min de servicio ÷ \(4 unidades × 8 vueltas\)/.test(form.li[0]) && /Sale un camión cada \d+ min; sin GPS/.test(form.frec), 'fórmula a un toque (5 renglones de SJDR_EST) con «Sale un camión cada…» dentro', form.li[0]);

  // El número y el camión cuadran: a la hora del «próximo» el camión dibujado está en esa parada.
  const cuadra = await p.evaluate(() => {
    const A = window.SJDR_APP, EST = window.SJDR_EST, CFG = window.SJDR_CONFIG, R = A.RELOJ;
    const d = A.rutasUI.sentido('U-001', 'IDA'); const n = d.paradas.length; const orden = 5;
    const e0 = EST.estimar({ config: CFG, route_id: 'U-001', sentido: 'IDA', paradasTotal: n, ordenMiParada: orden, ahora: R.ahora() });
    const t0 = R.ahora(); const objetivo = (orden - 1) / (n - 1);
    let hallado = null;
    for (let s = 0; s <= 60 * 120; s += 5) {
      const fs = EST.posicionesBuses({ config: CFG, route_id: 'U-001', sentido: 'IDA', ahora: new Date(t0.getTime() + s * 1000) });
      if (fs.some((x) => Math.abs(x - objetivo) < 0.004)) { hallado = s / 60; break; }
    }
    const m = (a, b) => { const r = Math.PI / 180, dla = (b[0] - a[0]) * r, dlo = (b[1] - a[1]) * r; const h = Math.sin(dla / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dlo / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); };
    const pt = A.bus.posicion(objetivo); const ll = A.rutasUI.puntoParada(orden);
    // El camión va sobre el trazo: el punto del trazo más cercano a la parada es donde debe estar.
    const cerca = d.trazo.reduce((b, v) => (m(v, [ll.lat, ll.lng]) < m(b, [ll.lat, ll.lng]) ? v : b));
    return { proximo: e0.proximo_min, hallado, metros: m(pt, cerca), alTrazo: m(cerca, [ll.lat, ll.lng]) };
  });
  dicen(cuadra.hallado != null && Math.abs(cuadra.hallado - cuadra.proximo) <= 0.6 && cuadra.metros <= 1, 'el número y el camión cuadran (mismo supuesto)', `próximo = ${cuadra.proximo} min; el camión pasa por la parada en ${cuadra.hallado && cuadra.hallado.toFixed(2)} min; el dibujo cae a ${cuadra.metros.toFixed(2)} m del punto del trazo junto a la parada (el trazo queda a ${cuadra.alTrazo.toFixed(1)} m de la parada)`);

  // Casillas: editar recalcula al momento; vaciar da «dato por capturar» y sin número.
  await p.click('#cerrar-ficha-est'); await p.click('#boton-menu'); await p.waitForTimeout(400);
  await p.fill('#cfg-unidades', '2'); await p.waitForTimeout(200);
  const tras = await p.evaluate(() => document.querySelector('#cfg-unidades').closest('.cfg-fila').querySelector('.etiqueta').textContent);
  dicen(tras === 'EJEMPLO', 'casilla editada queda como EJEMPLO (nunca DATO)', tras);
  await p.locator('.parada-fila[data-orden="5"]').click(); await p.waitForTimeout(500);
  const min2 = await p.evaluate(() => { const x = document.querySelector('#ficha-est .proximo'); return x ? Number(x.getAttribute('data-proximo')) : NaN; });
  dicen(Number.isFinite(min2) && min2 !== f.min, 'con 2 unidades el número se recalcula al momento', `≈ ${min2} min (antes ${f.min})`);
  await p.click('#cerrar-ficha-est'); await p.click('#boton-menu'); await p.waitForTimeout(400);
  await p.fill('#cfg-unidades', ''); await p.waitForTimeout(200);
  dicen((await p.evaluate(() => document.querySelector('#cfg-unidades').closest('.cfg-fila').querySelector('.etiqueta').textContent)) === 'POR CAPTURAR', 'casilla vacía = POR CAPTURAR');
  await p.locator('.parada-fila[data-orden="5"]').click(); await p.waitForTimeout(500);
  const sin = await p.evaluate(() => ({ t: document.getElementById('ficha-est').textContent, marca: (document.querySelector('#ficha-est .proximo') || {}).dataset && document.querySelector('#ficha-est .proximo').dataset.proximo, hayNum: !!document.querySelector('#ficha-est .proximo-num'), buses: window.SJDR_APP.bus.infos().length }));
  dicen(!sin.hayNum && sin.marca === 'sin-dato' && /ato por capturar: unidades/.test(sin.t) && sin.buses === 0, 'sin dato: no hay número, dice el motivo y no hay camión', sin.t.slice(0, 110));
  await p.click('#cerrar-ficha-est'); await p.click('#boton-menu'); await p.waitForTimeout(300);
  await p.fill('#cfg-unidades', '0');
  const inval = await p.evaluate(() => ({ a: document.querySelector('#cfg-unidades').getAttribute('aria-invalid'), cfg: JSON.stringify(window.SJDR_CONFIG['U-001'].unidades) }));
  dicen(inval.a === 'true' && /POR CAPTURAR/.test(inval.cfg), 'valor 0 se rechaza (aria-invalid) y no se guarda', inval.cfg);
  await p.fill('#cfg-unidades', '5');
  dicen(/"valor":5/.test((await p.evaluate(() => localStorage.getItem('sjdrbus.maqueta.config'))) || ''), 'la demo guarda en localStorage');
  await p.click('#cfg-restablecer'); await p.waitForTimeout(200);
  dicen((await p.evaluate(() => localStorage.getItem('sjdrbus.maqueta.config'))) === null && (await p.inputValue('#cfg-unidades')) === '4', 'restablecer vuelve al valor EJEMPLO original (4) y limpia lo guardado');

  // Una ruta con paradas y trazo pero sin configuración (todas menos las 3 piloto): trazo sí, número y camión no.
  await p.click('#cambiar-ruta'); await p.waitForTimeout(300);
  await p.click('.tarjeta-ruta[data-ruta="U-002"]'); await p.waitForTimeout(600);
  const dos = await p.evaluate(() => ({ t: document.getElementById('detalle-datos').textContent, trazos: document.querySelectorAll('path.trazo-punteado').length, buses: window.SJDR_APP.bus.infos().length, cfg: !!document.getElementById('cfg-unidades') }));
  dicen(/Duración: dato por capturar/.test(dos.t) && dos.cfg && dos.buses === 0 && (osrm ? dos.trazos === 1 : dos.trazos === 0), 'ruta sin configuración: «dato por capturar», casillas, sin camión' + (osrm ? ' (el trazo sí se dibuja)' : ' (sin trazo: en verificación)'), `trazos ${dos.trazos}`);

  const enVivo = await p.evaluate(() => { const m = document.body.innerText.match(/.{30}en vivo.{20}/i); return m ? m[0] : ''; });
  dicen(!enVivo, 'ninguna pantalla dice «en vivo»', enVivo);
  dicen(!errores.length, 'sin errores de página en las pruebas', errores.join('|'));
  await ctx.close();
}

// 3.B · Las 84 ruta-sentidos de los datos en uso: ninguno continuo, sin restos al cambiar (regla 8 y 10)
{
  const { p, ctx, errores } = await pagina(390, 844, 'inicio');
  await esperarMapa(p, 300);
  const r = await p.evaluate((ids) => {
    const A = window.SJDR_APP; const malos = []; let conTrazo = 0, sinTrazo = 0, n = 0;
    for (const id of ids) for (const k of ['IDA', 'REGRESO']) {
      A.elegirRuta(id, k); A.ponerPanel(false, false); n++;
      const d = A.rutasUI.sentido(id, k);
      const t = [...document.querySelectorAll('path.trazo-punteado, path.trazo-borde')];
      const conPunto = d ? d.paradas.filter((x) => x.lat != null).length : 0;
      const marc = document.querySelectorAll('.parada-num').length;
      const lista = document.querySelectorAll('.parada-fila').length;
      const dash = t.every((x) => { const s = getComputedStyle(x).strokeDasharray; return s && s !== 'none'; });
      if (d && d.estado === 'con trazo') { conTrazo++; if (!(t.length === 2 && dash && marc === conPunto && lista === d.paradas.length && /ESTIMADO · Nivel C/.test(document.getElementById('detalle-datos').textContent))) malos.push(id + ' ' + k + ' trazos ' + t.length + ' marc ' + marc + '/' + conPunto + ' lista ' + lista + '/' + d.paradas.length); }
      else { sinTrazo++; if (t.length || marc || document.querySelectorAll('.bus-mapa').length) malos.push(id + ' ' + k + ' sin trazo pero dibuja'); }
    }
    return { n, conTrazo, sinTrazo, malos };
  }, idsOficiales);
  dicen(r.n === 84 && !r.malos.length, `84 ruta-sentidos: trazo punteado con ESTIMADO · Nivel C, marcadores y lista exactos, sin restos (${r.conTrazo} con trazo, ${r.sinTrazo} sin trazo)`, r.malos.slice(0, 4).join(' | '));
  dicen(!errores.length, 'sin errores de página en las 84', errores.join('|'));
  await ctx.close();
}

// 3.C · Solo las 3 piloto (?datos=piloto): trazo ESQUEMÁTICO y las otras 39 «en verificación»
{
  const { p, ctx, errores } = await pagina(390, 844, 'inicio', 'datos=piloto');
  await esperarMapa(p, 300);
  dicen((await fuenteDatos(p)) === 'piloto.js', 'datos=piloto usa piloto.js');
  const r = await p.evaluate((ids) => {
    const A = window.SJDR_APP; const piloto = ['U-001', 'U-011', 'U-014']; const malos = []; let verif = 0;
    for (const id of ids) {
      A.elegirRuta(id, 'IDA'); A.ponerPanel(false, false);
      const txt = document.getElementById('detalle-datos').textContent;
      const trazos = document.querySelectorAll('path.trazo-punteado').length;
      if (piloto.includes(id)) { if (!(trazos === 1 && /ESQUEMÁTICO/.test(txt))) malos.push(id + ' piloto sin trazo ESQUEMÁTICO'); }
      else { verif++; if (!(/Recorrido en verificación/.test(txt) && trazos === 0 && !document.querySelector('.parada-num') && !document.querySelector('.bus-mapa'))) malos.push(id); }
    }
    return { verif, malos };
  }, idsOficiales);
  dicen(r.verif === 39 && !r.malos.length, 'piloto: 39 rutas dicen «recorrido en verificación» sin dibujar nada; las 3 piloto, trazo ESQUEMÁTICO', r.malos.slice(0, 4).join(' | '));
  dicen(!errores.length, 'sin errores de página con el piloto', errores.join('|'));
  await ctx.close();
}

// 3.D · Autobús: mosaico verde con el camión blanco (ajuste 1), ESTIMADO; animación sin saltos, sin pasarse del final.
{
  const { p, ctx, errores } = await pagina(1280, 800, 'ruta-mapa', 'hora=11:55');
  await esperarMapa(p, 1200);
  const a = await p.evaluate(() => {
    const m = document.querySelector('.bus-mapa'); const mo = m.querySelector('.bus-mosaico'); const cs = getComputedStyle(mo); const sv = mo.querySelector('svg');
    const r = m.querySelector('.bus-rotulo').getBoundingClientRect(), rm = mo.getBoundingClientRect();
    return { hay: !!m, txt: m.textContent, bg: cs.backgroundColor, radio: parseFloat(cs.borderTopLeftRadius), sombra: cs.boxShadow !== 'none', color: cs.color, trazo: getComputedStyle(sv).stroke,
      igual: sv.outerHTML === window.SJDR_PROXIMO.ICONO_BUS.replace(/^<svg /, '<svg ').trim() || sv.innerHTML === new DOMParser().parseFromString(window.SJDR_PROXIMO.ICONO_BUS, 'text/html').body.firstChild.innerHTML,
      ancho: Math.round(rm.width), pegada: r.top <= rm.bottom + 1 && r.top >= rm.top, rotuloAlto: Math.round(r.height), rotuloFuente: parseFloat(getComputedStyle(m.querySelector('.bus-rotulo')).fontSize) };
  });
  dicen(a.hay && /R1 · ESTIMADO/.test(a.txt) && a.bg === 'rgb(13, 122, 114)' && a.radio >= 12 && a.sombra && a.color === 'rgb(255, 255, 255)' && a.trazo === 'rgb(255, 255, 255)' && a.igual, 'autobús del mapa: el camión del botón de paradas en BLANCO dentro de un mosaico redondeado verde (#0d7a72) con sombra, con «R1 · ESTIMADO»', JSON.stringify(a));
  dicen(a.pegada && a.rotuloFuente <= 9 && a.ancho >= 38, 'la pastilla ESTIMADO va pegada al mosaico y chica', `fuente ${a.rotuloFuente} px, mosaico ${a.ancho} px`);
  // ×300 durante 3.6 s (≈ 18 min de la demostración).
  const mov = await p.evaluate(async () => {
    const A = window.SJDR_APP; A.RELOJ.fijar('11:55'); A.RELOJ.congelar(false); A.RELOJ.velocidad(300);
    let prev = A.bus.estado().map((e) => e.fraccion);
    let max = 0, saltoMax = 0, retro = 0, salieronAntes = 0, entraronTarde = 0, salidas = 0, entradas = 0, cuadros = 0;
    const t0 = performance.now();
    await new Promise((ok) => { const f = () => {
      const act = A.bus.estado().map((e) => e.fraccion); cuadros++;
      const usado = new Set();
      for (const x of act) {
        max = Math.max(max, x);
        let k = -1, md = 0.06; prev.forEach((y, i) => { if (!usado.has(i) && Math.abs(x - y) < md) { md = Math.abs(x - y); k = i; } });
        if (k < 0) { entradas++; if (x > 0.08) entraronTarde++; } else { usado.add(k); if (x < prev[k] - 1e-9) retro++; saltoMax = Math.max(saltoMax, x - prev[k]); }
      }
      prev.forEach((y, i) => { if (!usado.has(i)) { salidas++; if (y < 0.9) salieronAntes++; } });
      prev = act;
      if (performance.now() - t0 > 3600) ok(); else requestAnimationFrame(f); }; f(); });
    A.RELOJ.velocidad(1); A.RELOJ.congelar(true);
    return { cuadros, entradas, salidas, max: +max.toFixed(4), saltoMax: +saltoMax.toFixed(4), retro, salieronAntes, entraronTarde };
  });
  dicen(mov.salidas >= 1 && mov.entradas >= 1 && mov.retro === 0 && mov.max <= 1 && mov.saltoMax < 0.02 && !mov.salieronAntes && !mov.entraronTarde, 'animación ×300: sin saltos ni retrocesos, no pasa de 1, sale por el final y entra por el inicio', JSON.stringify(mov));
  dicen(!errores.length, 'sin errores en la animación', errores.join('|'));
  await ctx.close();
}

// 3.E · Ficha del camión (ajuste 1): iconos, barra de progreso con el MISMO porcentaje del camión del mapa, explicación tras el enlace.
{
  const { p, ctx, errores } = await pagina(390, 844, 'ruta-mapa', 'hora=11:55');
  await esperarMapa(p, 1200);
  await p.evaluate(() => document.querySelector('.bus-mapa').click()); await p.waitForTimeout(500);
  const e = await p.evaluate(() => {
    const A = window.SJDR_APP; const fe = document.getElementById('ficha-est'); const inf = A.bus.infos()[0];
    const pr = fe.querySelector('.prog'); const pista = fe.querySelector('.prog-pista');
    const d = A.rutasUI.sentido('U-001', 'IDA'); const ext = [...fe.querySelectorAll('.prog-extremos span')].map((x) => x.textContent);
    const bus = fe.querySelector('.prog-bus'); const rp = pista.getBoundingClientRect(), rb = bus.getBoundingClientRect(), rf = fe.getBoundingClientRect();
    return {
      visible: !fe.hidden, texto: fe.innerText,
      cab: { mosaico: !!fe.querySelector('.ficha-bus-id .bus-mosaico svg'), insignia: (fe.querySelector('.ficha-bus-id .mini-insignia') || {}).textContent, sentido: (fe.querySelector('.ficha-bus-id .mini-sentido') || {}).ariaLabel, chips: [...fe.querySelectorAll('.ficha-bus-id .etiqueta')].map((x) => x.textContent) },
      pct: Number(pr.dataset.pct), fraccion: inf.fraccion, siguiente: inf.siguiente, n: inf.nParadas,
      busLeft: parseFloat(bus.style.left), pctVisible: fe.querySelector('.prog-num').textContent,
      busDentro: rb.left >= rp.left - 20 && rb.right <= rp.right + 20 && rb.left >= rf.left && rb.right <= rf.right,
      marcas: fe.querySelectorAll('.prog-marca').length, sigMarca: fe.querySelector('.prog-marca.sig').style.left, ext, primera: d.paradas[0].nombre, ultima: d.paradas[d.paradas.length - 1].nombre,
      anchoRel: fe.querySelector('.prog').getBoundingClientRect().width / (rf.width - 28),
      mueveEnDom: !!document.getElementById('mueve-texto'), enlace: (fe.querySelector('#boton-mueve') || {}).textContent, enlaceAlto: Math.round(fe.querySelector('#boton-mueve').getBoundingClientRect().height),
      aria: fe.querySelector('.prog').getAttribute('aria-label'),
    };
  });
  dicen(e.visible && e.cab.mosaico && e.cab.insignia === 'R1' && e.cab.sentido === 'Ida' && e.cab.chips.includes('ESTIMADO') && !/Autobús R1|Ida · ESTIMADO/.test(e.texto), 'ficha del camión: título en iconos (mosaico, insignia R1, flecha «Ida», chip ESTIMADO) y sin «Autobús R1» escrito', JSON.stringify(e.cab));
  dicen(e.pct === Math.round(e.fraccion * 100) && Math.abs(e.busLeft - e.fraccion * 100) < 0.01 && e.pctVisible === Math.max(1, e.siguiente - 1) + '/' + e.n && e.aria === 'Va en la parada ' + Math.max(1, e.siguiente - 1) + ' de ' + e.n + ', ESTIMADO' && e.busDentro, 'visual «va en la parada N de M» (N = siguiente − 1) y posición del camión salen del MISMO dato del camión del mapa (bus.infos)', `visual ${e.pctVisible} · aria «${e.aria}» · camión del mapa ${(e.fraccion * 100).toFixed(2)} % · siguiente ${e.siguiente}`);
  dicen(e.marcas === 3 && e.ext[0] === 'Inicio' && e.ext[1] === 'Fin' && e.anchoRel > 0.9 && !/%|recorrido|Rumbo|Va al/.test(e.texto), 'la barra lleva 3 marcas, «Inicio» y «Fin» en los extremos, ocupa casi todo el ancho y no hay %, «del recorrido» ni «Rumbo a»', `${e.marcas} marcas · ${JSON.stringify(e.ext)} · ancho ${(e.anchoRel * 100).toFixed(0)} %`);
  dicen(!e.mueveEnDom && !/no hay GPS|GPS/.test(e.texto) && e.enlace === '¿Qué lo mueve?' && e.enlaceAlto >= 44, 'la explicación («no hay GPS…») solo aparece tras el enlace «¿Qué lo mueve?»');
  await p.click('#boton-mueve'); await p.waitForTimeout(200);
  const m1 = await p.evaluate(() => { const x = document.getElementById('mueve-texto'); return x && x.innerText; });
  dicen(m1 && /Es una posición calculada, no medida: no hay GPS en el camión/.test(m1) && /ESTIMADA/.test(m1), 'al tocar el enlace se abre la explicación completa', (m1 || '').slice(0, 80));
  // En vivo (reloj de la demostración a ×60): el porcentaje de la barra sigue al camión del mapa.
  await p.click('#boton-mueve');
  const vivo = await p.evaluate(async () => {
    const A = window.SJDR_APP; A.RELOJ.congelar(false); A.RELOJ.velocidad(60);
    const lec = []; const t0 = performance.now();
    await new Promise((ok) => { const f = () => { const fe = document.querySelector('.prog'); const inf = A.bus.infos(); const prev = lec.length ? lec[lec.length - 1].f : 0; const cerca = inf.reduce((b, x) => (Math.abs(x.fraccion - prev) < Math.abs(b.fraccion - prev) ? x : b), inf[0]); lec.push({ pct: Number(fe.dataset.pct), f: cerca.fraccion }); if (performance.now() - t0 > 3200) ok(); else setTimeout(f, 100); }; f(); });
    A.RELOJ.velocidad(1); A.RELOJ.congelar(true);
    return { n: lec.length, maxDif: Math.max(...lec.map((x) => Math.abs(x.pct - x.f * 100))), sube: lec[lec.length - 1].pct > lec[0].pct, retro: lec.some((x, i) => i && x.pct < lec[i - 1].pct) };
  });
  dicen(vivo.sube && !vivo.retro && vivo.maxDif <= 3.5, 'en vivo (×60): el porcentaje de la barra avanza con el camión del mapa, sin retroceder', JSON.stringify(vivo));
  dicen(!errores.length, 'sin errores en la ficha del camión', errores.join('|'));
  await ctx.close();
}

// 3.E2 · Ajuste 3: «Próxima parada: <nombre> · en ≈ N min» + ESTIMADO en la ficha del camión (lección 3: el número y el camión cuadran).
// Se fija el reloj, se lee N, se avanza el reloj N min y el MISMO camión debe estar ya en (o pasando) esa parada, ±1 min.
// Validada con el defecto puesto (lección 15): con N × 2 en estimador-ui.js esta prueba falla (ver el reporte del ajuste 3).
{
  const { p, ctx, errores } = await pagina(390, 844, 'ruta-mapa', 'hora=07:59');   // a las 7:59 un camión va a ~40 % del recorrido (con 140 min de duración): lejos del final, que se va al llegar
  await esperarMapa(p, 1200);
  // Con la duración EJEMPLO de la R1 (20 min en 28 tramos) cada tramo dura 0.7 min y N nunca llega a 2: para que un defecto
  // de ×2 se note, esta prueba pone en la casilla EJEMPLO una duración de 140 min (5 min por tramo), como lo haría Miguel.
  await p.evaluate(() => { const A = window.SJDR_APP; window.SJDR_CONFIG['U-001'].IDA.duracion_min = { valor: 140, tipo: 'EJEMPLO' }; A.cambioConfig && A.cambioConfig(); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('.bus-mapa').click()); await p.waitForTimeout(500);
  const lee = () => p.evaluate(() => {
    const A = window.SJDR_APP, fe = document.getElementById('ficha-est'), px = fe.querySelector('.prog-prox'), inf = A.bus.infos()[0];
    return { txt: px.innerText.replace(/\s+/g, ' '), min: Number(px.dataset.min), sig: Number(px.dataset.siguiente), chips: [...px.querySelectorAll('.etiqueta')].map((x) => x.textContent), alto: px.getBoundingClientRect().height, dentro: px.getBoundingClientRect().right <= fe.getBoundingClientRect().right + 0.5, fraccion: inf.fraccion, infoSig: inf.siguiente, n: inf.nParadas, nombre: A.rutasUI.sentido('U-001', 'IDA').paradas.find((x) => x.orden === inf.siguiente).nombre };
  });
  const a = await lee();
  dicen(/^Próxima parada: .+ · en (≈ \d+ min|menos de 1 min) ESTIMADO( EJEMPLO)?$/.test(a.txt) && a.chips.includes('ESTIMADO') && a.chips.includes('EJEMPLO') && a.txt.includes(a.nombre) && a.sig === a.infoSig && a.dentro, 'ficha del camión: «Próxima parada: <nombre de la siguiente> · en ≈ N min» con chips ESTIMADO y EJEMPLO (config EJEMPLO), dentro de la ficha', a.txt);
  // Hora con N ≥ 2 (para que un defecto de ×2 o ÷2 se note): se busca avanzando de a 20 s el reloj congelado.
  let b = a;
  for (let i = 0; i < 8 && b.min < 2; i++) { await p.evaluate(() => { window.SJDR_APP.RELOJ._virtual += 60000; }); await p.waitForTimeout(1300); b = await lee(); }
  const prueba = await p.evaluate(async ({ N, sig, f0, n }) => {
    const A = window.SJDR_APP, EST = window.SJDR_EST, CFG = window.SJDR_CONFIG, R = A.RELOJ;
    const dur = EST.insumos(CFG, 'U-001', 'IDA').dato.dur_ida;
    const objetivo = (sig - 1) / (n - 1);
    R._virtual += N * 60000;                       // el reloj congelado avanza N min
    const fs = EST.posicionesBuses({ config: CFG, route_id: 'U-001', sentido: 'IDA', ahora: R.ahora() });
    // El MISMO camión: el que estaba en f0 y avanzó N min de recorrido.
    const esperado = f0 + N / dur;
    const f1 = fs.reduce((m, x) => (Math.abs(x - esperado) < Math.abs(m - esperado) ? x : m), fs[0]);
    return { f1, objetivo, dur, difMin: (f1 - objetivo) * dur };
  }, { N: b.min, sig: b.sig, f0: b.fraccion, n: b.n });
  dicen(b.min >= 2 && Math.abs(prueba.difMin) <= 1, 'el número y el camión cuadran: tras avanzar el reloj N min el camión ya llegó a esa parada (±1 min)', `N = ${b.min} min → parada ${b.sig} «${b.nombre.slice(0, 40)}»; camión a ${prueba.difMin.toFixed(2)} min de esa parada (0 = justo en ella; > 0 ya pasó)`);
  dicen(!errores.length, 'sin errores en la línea «Próxima parada»', errores.join('|'));
  await ctx.close();
}

// 3.E3 · Ajuste 3: «¿A dónde quieres ir?» se lee completa a 320, 360 y 390 px, y la primera pantalla a 390 no cambia (la mide el «diff»).
{
  const anchosTxt = {};
  for (const w of [320, 360, 390]) {
    const { p, ctx } = await pagina(w, 844, 'inicio');
    await esperarMapa(p, 400);
    const m = await p.evaluate(() => { const b = document.getElementById('boton-destino'), s = b.querySelector('span'); const rb = b.getBoundingClientRect(), rs = s.getBoundingClientRect(); return { texto: s.textContent, ancho: rs.width, cajaUtil: rb.width, corta: b.scrollWidth > b.clientWidth + 0.5 || rs.right > rb.right - 8, fuente: getComputedStyle(b).fontSize }; });
    anchosTxt[w] = m;
    dicen(m.texto === '¿A dónde quieres ir?' && !m.corta, `«¿A dónde quieres ir?» se lee completa a ${w} px`, `texto ${m.ancho.toFixed(1)} px de ${m.cajaUtil.toFixed(1)} px de la barra, letra ${m.fuente}`);
    await ctx.close();
  }
  dicen(anchosTxt[390].fuente === '16px', 'a 390 px la letra de la barra no cambia (16 px)', anchosTxt[390].fuente);
}

// 3.F · Lista de paradas (ajuste 1): línea de tiempo, estado en el círculo, sin códigos ni encabezado repetido.
{
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const { p, ctx, errores } = await pagina(w, h, 'ruta');
    await esperarMapa(p, 500);
    const r = await p.evaluate(() => {
      const A = window.SJDR_APP; const d = A.rutasUI.sentido('U-001', 'IDA');
      const filas = [...document.querySelectorAll('.linea-paradas .parada-fila')];
      const nodos = filas.map((f) => f.querySelector('.pf-nodo'));
      const rn = nodos.map((n) => n.getBoundingClientRect());
      const li = document.querySelector('.linea-paradas li:nth-child(5)'); const bef = getComputedStyle(li, '::before');
      const txt = document.querySelector('.linea-paradas').innerText + ' ' + document.querySelector('.lp-leyenda').innerText;
      return {
        n: filas.length, esperadas: d.paradas.length, resumen: !!document.querySelector('.paradas-lista, summary'), encabezado: /Paradas en orden/.test(document.getElementById('detalle-datos').innerText),
        codigos: /P-\d{3,}/.test(document.getElementById('detalle-datos').innerText), estadoEnTexto: /UBICADO|APROXIMADO|SIN PUNTO/.test(txt),
        misma_x: Math.max(...rn.map((x) => x.left + x.width / 2)) - Math.min(...rn.map((x) => x.left + x.width / 2)) < 1,
        extremos: rn[0].width > rn[1].width && rn[rn.length - 1].width > rn[1].width, linea: bef.content !== 'none' && parseFloat(bef.width) === 2,
        altos: Math.min(...filas.map((f) => f.getBoundingClientRect().height)), leyenda: [...document.querySelectorAll('.lp-ley-item')].map((x) => x.textContent),
        nombres: filas.every((f, i) => f.querySelector('.pf-nombre').textContent === d.paradas[i].nombre), aria: filas[3].getAttribute('aria-label'),
        paradasTit: /29 paradas/.test(document.getElementById('detalle-datos').textContent),
      };
    });
    dicen(r.n === r.esperadas && !r.resumen && !r.encabezado && r.paradasTit && !r.codigos && !r.estadoEnTexto, `${w}x${h} lista: sin «Paradas en orden · 29», sin códigos P-xxxx y sin el estado escrito (queda «29 paradas» arriba)`, JSON.stringify({ n: r.n, resumen: r.resumen, encabezado: r.encabezado, codigos: r.codigos, estadoEnTexto: r.estadoEnTexto }));
    dicen(r.misma_x && r.extremos && r.linea && r.nombres && r.altos >= 36 && r.leyenda.length === 3, `${w}x${h} lista: círculos alineados y unidos por una línea, primera y última más marcadas, nombre a la derecha, filas de ≥ 36 px, leyenda de 3`, JSON.stringify({ misma_x: r.misma_x, extremos: r.extremos, linea: r.linea, altos: r.altos, leyenda: r.leyenda, aria: r.aria }));
    await p.locator('.parada-fila[data-orden="5"]').click(); await p.waitForTimeout(500);
    dicen(await p.evaluate(() => !document.getElementById('ficha-est').hidden && document.getElementById('ficha-est').dataset.codigo === 'P-3107'), `${w}x${h} tocar una parada de la lista abre su ficha`);
    dicen(!errores.length, `${w}x${h} lista sin errores`, errores.join('|'));
    await ctx.close();
  }
  // Los 3 estados en el círculo, contra el dato de cada parada, en las 84 ruta-sentidos.
  const { p, ctx, errores } = await pagina(390, 844, 'inicio');
  await esperarMapa(p, 300);
  const r = await p.evaluate((ids) => {
    const A = window.SJDR_APP; const malos = []; let n = 0; const tot = { UBICADO: 0, APROXIMADO: 0, 'SIN PUNTO': 0 };
    const clase = { UBICADO: 'ubicado', APROXIMADO: 'aprox', 'SIN PUNTO': 'sinpunto' };
    for (const id of ids) for (const k of ['IDA', 'REGRESO']) {
      A.elegirRuta(id, k); A.ponerPanel(false, false);
      const d = A.rutasUI.sentido(id, k); if (!d) continue; n++;
      const filas = [...document.querySelectorAll('.linea-paradas .parada-fila')];
      if (filas.length !== d.paradas.length) { malos.push(id + ' ' + k + ' filas'); continue; }
      filas.forEach((f, i) => { const e = d.paradas[i].estado; tot[e]++; if (!f.querySelector('.pf-nodo').classList.contains(clase[e]) || f.dataset.estado !== e) malos.push(id + ' ' + k + ' #' + (i + 1)); });
      if (/P-\d{3,}/.test(document.getElementById('detalle-datos').innerText)) malos.push(id + ' ' + k + ' código visible');
    }
    return { n, malos, tot };
  }, idsOficiales);
  dicen(r.n > 0 && !r.malos.length && r.tot.UBICADO > 0 && r.tot.APROXIMADO > 0 && r.tot['SIN PUNTO'] > 0, 'estado de cada parada en el círculo (lleno / punteado / hueco gris) en todas las ruta-sentidos con paradas', `${r.n} ruta-sentidos · ${JSON.stringify(r.tot)} ${r.malos.slice(0, 3).join('|')}`);
  dicen(!errores.length, 'sin errores de página al recorrer las listas', errores.join('|'));
  await ctx.close();
}

// 3.G · Cabecera de computadora (ajuste 1): sin barra verde, mapa hasta arriba, cápsula con el icono nuevo, panel flotante.
{
  const { p, ctx, errores } = await pagina(1280, 800, 'ruta');
  await esperarMapa(p, 700);
  const c = await p.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect(); const cs = (s) => getComputedStyle(document.querySelector(s));
    const img = document.querySelector('.marca-barra img'); const logo = document.querySelector('.logo img');
    return {
      barraBg: cs('#barra').backgroundColor, barraAncho: Math.round(r('#barra').width), mapaTop: Math.round(r('#mapa').top), mapaAlto: Math.round(r('#mapa').height), mapaLeft: Math.round(r('#mapa').left),
      capsula: { bg: cs('.marca-barra').backgroundColor, texto: document.querySelector('.marca-barra').textContent.trim(), img: img.naturalWidth > 0, w: Math.round(img.getBoundingClientRect().width), radio: parseFloat(cs('.marca-barra').borderTopLeftRadius), sombra: cs('.marca-barra').boxShadow !== 'none' },
      buscar: document.getElementById('boton-destino').textContent.trim(), buscarAncho: document.getElementById('boton-destino').getBoundingClientRect().width, paradas: cs('#boton-paradas').backgroundColor,
      hoja: { top: Math.round(r('#hoja').top), left: Math.round(r('#hoja').left), radio: parseFloat(cs('#hoja').borderTopLeftRadius), barraBottom: Math.round(r('#barra').bottom), sombra: cs('#hoja').boxShadow !== 'none' },
      logoOk: logo.naturalWidth > 0 && /icono-sjdr-bus/.test(logo.src), logoViejo: !!document.querySelector('.logo svg'),
      orden: ['#boton-menu', '.marca-barra', '#boton-destino', '#boton-paradas'].map((s) => Math.round(r(s).left)),
    };
  });
  dicen(c.barraBg === 'rgba(0, 0, 0, 0)' && c.barraAncho < 900 && c.mapaTop === 0 && c.mapaAlto === 800 && c.mapaLeft === 0, 'computadora: ya no hay barra verde de lado a lado; el mapa llega hasta arriba y no se recorre con el panel abierto', JSON.stringify({ bg: c.barraBg, ancho: c.barraAncho, mapaTop: c.mapaTop, mapaAlto: c.mapaAlto, mapaLeft: c.mapaLeft }));
  dicen(c.capsula.bg === 'rgb(255, 255, 255)' && c.capsula.texto === 'SJDR Bus' && c.capsula.img && c.capsula.w === 32 && c.capsula.radio >= 20 && c.capsula.sombra && c.buscar === '¿A dónde quieres ir?' && c.paradas === 'rgb(240, 160, 50)' && c.orden.every((x, i, a) => !i || x > a[i - 1]), 'cápsula blanca con el icono nuevo (32 px) y «SJDR Bus», búsqueda y botón de paradas mostaza, en ese orden', JSON.stringify(c.capsula) + ' paradas ' + c.paradas);
  dicen(Math.abs(c.buscarAncho - 208.14 * 1.25) <= 1.5, 'computadora: la barra «¿A dónde quieres ir?» mide 25 % más (208 → 260 px a 1280)', c.buscarAncho.toFixed(1) + ' px');
  dicen(c.hoja.left === 16 && c.hoja.top >= c.hoja.barraBottom && c.hoja.radio >= 20 && c.hoja.sombra && c.logoOk && !c.logoViejo, 'panel lateral: tarjeta flotante a la izquierda bajo la cápsula; el logo del menú es el icono nuevo', JSON.stringify(c.hoja));
  await ctx.close();
}

// 3.H · Explicaciones abiertas (ronda 3): el primer párrafo de «¿Cómo se calcula?» y de «¿Qué lo mueve?» queda DENTRO de la
// ficha visible, en WebKit con iPhone 13 (390×664) y a 320×640. Validada con el defecto puesto (lección 15): con el tope
// de alto de antes y sin desplazar, el párrafo queda fuera.
{
  const medir = async (p, caso, defecto) => {
    await p.goto(url + '?vista=' + (caso === 'formula' ? 'parada' : 'autobus'));
    await p.waitForFunction(() => document.body.dataset.listo === '1');
    await p.waitForTimeout(caso === 'formula' ? 900 : 1800);
    // Defecto puesto: sin crecer (tope bajo, 230 px; era 260 hasta el ajuste 3, que achicó el título de la ficha de parada y dejó el párrafo justo a 0 px) y sin desplazar el contenido.
    if (defecto) await p.addStyleTag({ content: '.ficha-est.expl{max-height:230px!important}' });
    const antes = await p.evaluate(() => Math.round(document.getElementById('ficha-est').getBoundingClientRect().height));
    await p.click(caso === 'formula' ? '#boton-formula' : '#boton-mueve');
    await p.waitForTimeout(250);
    if (defecto) await p.evaluate(() => { const f = document.getElementById('ficha-est'); f.scrollTop = 0; });
    const r = await p.evaluate((c) => {
      const f = document.getElementById('ficha-est'); const rf = f.getBoundingClientRect();
      const par = document.querySelector(c === 'formula' ? '#formula-texto .formula-frec' : '#mueve-texto p');
      const rp = par.getBoundingClientRect();
      return { alto: Math.round(rf.height), vh: innerHeight, pctAlto: Math.round(100 * rf.height / innerHeight), top: Math.round(rf.top), expl: f.classList.contains('expl'),
        faltaAbajo: Math.round(rp.bottom - rf.bottom), faltaArriba: Math.round(rf.top - rp.top), dentro: rp.top >= rf.top - 1 && rp.bottom <= rf.bottom + 1, texto: par.textContent.slice(0, 30) };
    }, caso);
    await p.click(caso === 'formula' ? '#boton-formula' : '#boton-mueve'); await p.waitForTimeout(250);
    const cerrado = await p.evaluate(() => { const f = document.getElementById('ficha-est'); return { alto: Math.round(f.getBoundingClientRect().height), expl: f.classList.contains('expl'), scroll: f.scrollTop }; });
    return { antes, ...r, cerrado };
  };
  const wk = await webkit.launch();
  const sitios = [['WebKit iPhone 13 390×664', () => wk.newContext({ ...devices['iPhone 13'] })], ['Chromium 320×640', () => navegador.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2 })]];
  for (const [nombre, abrir] of sitios) {
    for (const caso of ['formula', 'mueve']) {
      for (const defecto of [false, true]) {
        const ctx = await abrir(); const p = await ctx.newPage(); p.setDefaultTimeout(12000);
        const errores = []; p.on('pageerror', (e) => errores.push(e.message));
        const m = await medir(p, caso, defecto);
        const bien = m.dentro && m.expl && m.pctAlto <= 86 && m.top >= 64 && !m.cerrado.expl && Math.abs(m.cerrado.alto - m.antes) <= 1 && m.cerrado.scroll === 0 && !errores.length;
        if (defecto) dicen(!m.dentro, `${nombre} · ${caso}: con el defecto puesto la medida FALLA (el párrafo queda fuera: ficha sin crecer ni desplazar)`, `el párrafo queda ${m.faltaAbajo} px bajo el borde de la ficha`);
        else dicen(bien, `${nombre} · ${caso}: primer párrafo («${m.texto}…») dentro de la ficha, ficha ≤ 85 % del alto, y al cerrar vuelve a su tamaño`, JSON.stringify(m) + errores.join('|'));
        await ctx.close();
      }
    }
  }
  await wk.close();
}

await navegador.close();
console.log(fallas ? `fail ${fallas}` : 'fail 0');
process.exitCode = fallas ? 1 : 0;
