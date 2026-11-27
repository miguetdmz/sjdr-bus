// D-77 · B1 (interfaz de ruta): capturas, medidas y pruebas de comportamiento de app.html, sin servidor (file://).
// Uso: node docs/maquetas/integral/capturar-b1.mjs
// - Capturas de cada vista a 390×844 y 1280×800 en capturas/b1-<vista>-<ancho>x<alto>.jpg
// - Medida a 320×640 (sin desborde horizontal, ningún texto cortado, ningún error de página) con captura.
// - Comparación contra la app real v0.8 (web/dist servido un momento con `vite preview`, y apagado al terminar).
// - Pruebas de comportamiento: trazo punteado, EJEMPLO pegado, sentido sin restos, el número y el camión
//   cuadran, casillas editables, 39 rutas «en verificación», 42 tarjetas en orden, sin «en vivo», animación.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..', '..');
const url = pathToFileURL(join(aqui, 'app.html')).href;
const cap = (n) => join(aqui, 'capturas', n);
const VISTAS = ['inicio', 'bienvenida', 'menu', 'ruta', 'ruta-mapa', 'ruta-regreso', 'regreso-mapa', 'parada', 'formula', 'config', 'autobus', 'calcula', 'verificacion', 'sin-trazo', 'sin-dato'];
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
    await esperarMapa(p, v === 'autobus' ? 1500 : 800);
    const m = await p.evaluate(() => {
      const dePagina = document.documentElement.scrollWidth - innerWidth;
      const cuerpo = document.getElementById('cuerpo');
      const deCuerpo = cuerpo ? cuerpo.scrollWidth - cuerpo.clientWidth : 0;
      const visible = (e) => e.getClientRects().length > 0;
      // Texto cortado: la caja es más angosta que su contenido, o el contenido se sale del alto de una caja fija.
      const sel = '.parada-fila, .pf-texto b, .pf-texto small, .cfg-fila, .cfg-campos, .detalle-filas .fila dd, .trazo-info, .trazo-etiquetas, .bus-estado, .chip-ruta, .chip-ruta .nombre-chip, .ficha-est, .ficha-est *, .enc-nombre, .enc-ruta, .segmento span, .en-verificacion, .config .nota, .etiqueta';
      const cortados = [...document.querySelectorAll(sel)].filter(visible).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible' || (e.classList.contains('etiqueta') && e.scrollWidth > e.clientWidth + 1))
        .map((e) => e.className || e.tagName);
      cortados.push(...[...document.querySelectorAll('.cfg-campos input, .cfg-campos select')].filter(visible).filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => 'casilla ' + e.id));
      const tarjetas = [...document.querySelectorAll('.tarjeta-nombre')].filter(visible)
        .filter((n) => n.firstElementChild && (n.firstElementChild.scrollWidth > n.clientWidth + 1 || n.firstElementChild.getBoundingClientRect().height > n.clientHeight + 1)).length;
      // Ficha y chip no se salen de la pantalla.
      const fuera = [...document.querySelectorAll('.ficha-est:not([hidden]), .chip-ruta:not([hidden]), .barra, .bienvenida:not([hidden])')].filter(visible)
        .filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1; }).map((e) => e.className);
      return { dePagina, deCuerpo, cortados, tarjetas, fuera };
    });
    const ok = m.dePagina <= 0 && m.deCuerpo <= 0 && !m.cortados.length && m.tarjetas <= baseTarjetas[w] && !m.fuera.length && !errores.length;
    dicen(ok, `${v} ${w}x${h}`, ok ? (m.tarjetas ? `tarjetas con letra al piso: ${m.tarjetas} (v0.8: ${baseTarjetas[w]})` : '') : JSON.stringify({ ...m, errores }));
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

  // Estimador: tocar una parada → ficha con «Próximo camión ESTIMADO ≈ N min» y EJEMPLO pegado.
  await p.locator('.parada-fila[data-orden="5"]').click(); await p.waitForTimeout(700);
  const f = await p.evaluate(() => {
    const nw = document.querySelector('.est-nowrap');
    return {
      visible: !document.getElementById('ficha-est').hidden, texto: document.getElementById('ficha-est').textContent,
      ultimoEsEjemplo: !!nw && nw.lastElementChild.classList.contains('ejemplo') && nw.lastElementChild.textContent === 'EJEMPLO',
      min: nw && Number(nw.querySelector('.est-min').textContent), menu: !document.getElementById('hoja').classList.contains('cerrada'),
    };
  });
  dicen(f.visible && /Próximo camión/.test(f.texto) && /ESTIMADO/.test(f.texto) && /≈\s*\d+\s*min/.test(f.texto), 'ficha: «Próximo camión ESTIMADO ≈ N min»', f.texto.slice(0, 120));
  dicen(f.ultimoEsEjemplo && /Rango ESTIMADO: de \d+ a \d+ min/.test(f.texto), 'EJEMPLO pegado al número y rango de min a max');
  dicen(!f.menu, 'en teléfono la ficha cierra el menú para ver el mapa');

  // «¿Cómo se calcula?» a un toque.
  await p.click('#boton-formula'); await p.waitForTimeout(200);
  const form = await p.evaluate(() => [...document.querySelectorAll('#formula-texto ol li')].map((x) => x.textContent));
  dicen(form.length === 5 && /frecuencia = 990 min de servicio ÷ \(4 unidades × 8 vueltas\)/.test(form[0]), 'fórmula visible a un toque (5 renglones de SJDR_EST)', form[0]);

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
  const min2 = await p.evaluate(() => Number(document.querySelector('.est-min') ? document.querySelector('.est-min').textContent : NaN));
  dicen(Number.isFinite(min2) && min2 !== f.min, 'con 2 unidades el número se recalcula al momento', `≈ ${min2} min (antes ${f.min})`);
  await p.click('#cerrar-ficha-est'); await p.click('#boton-menu'); await p.waitForTimeout(400);
  await p.fill('#cfg-unidades', ''); await p.waitForTimeout(200);
  dicen((await p.evaluate(() => document.querySelector('#cfg-unidades').closest('.cfg-fila').querySelector('.etiqueta').textContent)) === 'POR CAPTURAR', 'casilla vacía = POR CAPTURAR');
  await p.locator('.parada-fila[data-orden="5"]').click(); await p.waitForTimeout(500);
  const sin = await p.evaluate(() => ({ t: document.getElementById('ficha-est').textContent, hayNum: !!document.querySelector('.est-min'), buses: window.SJDR_APP.bus.infos().length }));
  dicen(!sin.hayNum && /Sin estimación/.test(sin.t) && /ato por capturar: unidades/.test(sin.t) && sin.buses === 0, 'sin dato: no hay número, dice el motivo y no hay camión', sin.t.slice(0, 110));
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

// 3.D · Autobús: ESTIMADO, monocromo; animación sin saltos, sin pasarse del final.
{
  const { p, ctx, errores } = await pagina(1280, 800, 'ruta-mapa', 'hora=11:55');
  await esperarMapa(p, 1200);
  const a = await p.evaluate(() => {
    const m = document.querySelector('.bus-mapa');
    return { hay: !!m, txt: m && m.textContent, rellenos: [...m.querySelectorAll('svg *')].map((x) => x.getAttribute('fill')).filter(Boolean), trazo: m.querySelector('svg').getAttribute('stroke'), grosor: m.querySelector('svg').getAttribute('stroke-width') };
  });
  dicen(a.hay && /R1 · ESTIMADO/.test(a.txt) && a.trazo === '#12262d' && Number(a.grosor) <= 1.6 && a.rellenos.every((x) => x === 'none'), 'autobús: icono de línea monocromo (#12262d, trazo fino, sin rellenos), con su insignia y «ESTIMADO»', JSON.stringify({ txt: a.txt, trazo: a.trazo, grosor: a.grosor }));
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

await navegador.close();
console.log(fallas ? `fail ${fallas}` : 'fail 0');
process.exitCode = fallas ? 1 : 0;
