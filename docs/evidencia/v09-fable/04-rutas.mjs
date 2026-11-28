// D-80 · guion 04: las 42 rutas, una por una, los dos sentidos, como usuario (Pixel 7, Chromium, 11:55 fija).
// Por cada ruta-sentido: detalle (texto), reglas, líneas del mapa (¿alguna continua?), paradas con punto, camiones,
// y la ficha de la primera parada de la lista. Busca: número para una ruta sin dato, sentido copiado, trazo continuo, «Ruta 001».
//   node docs/evidencia/v09-fable/04-rutas.mjs            (SOLO="I-062,I-023" para unas cuantas)
import { abrir, dedo, espera, visible, texto, reglas, tiemposSinEstimado, medir, captura, cerrar, bitacora, APP } from './lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { aqui } from './lib.mjs';
const DISP = process.env.DISPOSITIVO || 'Pixel 7';
const HORA = process.env.HORA || '11:55';
const SOLO = process.env.SOLO ? process.env.SOLO.split(',') : null;
const { log } = bitacora(`04 · 42 rutas · ${DISP} · ${HORA}`);
const T = await abrir({ dispositivo: DISP, hora: HORA, corre: false });
const { p } = T;
await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 400);
await dedo(T, p.locator('#bienvenida-rutas'), 'Elegir ruta'); await espera(p, 700);
const ids = await p.locator('#tarjetas .tarjeta-ruta').evaluateAll((a) => a.map((e) => ({ id: e.dataset.ruta, txt: e.innerText.replace(/\s+/g, ' ').trim(), aria: e.getAttribute('aria-label') })));
log(`tarjetas: ${ids.length}: ${ids.map((x) => x.txt.split(' ')[0]).join(' ')}`);
const malas = ids.filter((x) => /Ruta\s*0\d\d/i.test(x.txt + x.aria));
if (malas.length) log('  «Ruta 0xx» en tarjetas:', JSON.stringify(malas));
const tabla = [];
for (const r of ids) {
  if (SOLO && !SOLO.includes(r.id)) continue;
  try {
    if (await visible(p.locator('#cambiar-ruta'), 200)) { await dedo(T, p.locator('#cambiar-ruta'), 'Cambiar ruta'); await espera(p, 350); }
    await dedo(T, p.locator(`#tarjetas .tarjeta-ruta[data-ruta="${r.id}"]`), r.id); await espera(p, 700);
    const fila = { id: r.id, tarjeta: r.txt };
    const listas = {};
    for (const [i, s] of [[0, 'ida'], [1, 'vuelta']]) {
      await dedo(T, p.locator('#segmento label').nth(i), s); await espera(p, 650);
      const marcado = await p.locator('#segmento input:checked').getAttribute('value');
      const det = await texto(p.locator('#detalle-datos'));
      const enc = await texto(p.locator('#encabezado-ruta'));
      const sub = await texto(p.locator('#segmento label').nth(i));
      const filas = await p.locator('.linea-paradas .parada-fila').evaluateAll((a) => a.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
      listas[s] = filas;
      const mapa = await p.evaluate(() => ({
        lineas: [...document.querySelectorAll('.leaflet-overlay-pane path')].map((e) => ({ d: getComputedStyle(e).strokeDasharray, w: getComputedStyle(e).strokeWidth, fill: getComputedStyle(e).fillOpacity, cls: e.getAttribute('class') })),
        paradas: document.querySelectorAll('.parada-num').length, buses: document.querySelectorAll('.bus-mapa').length,
        otros: [...document.querySelectorAll('.leaflet-marker-pane > *')].filter((e) => !/parada-num|bus-mapa/.test(e.className)).map((e) => (e.className + ' «' + e.innerText.replace(/\s+/g, ' ').slice(0, 40) + '»').replace('leaflet-marker-icon', '').replace(/leaflet-[a-z-]+/g, '').trim()).slice(0, 6),
      }));
      const continuas = mapa.lineas.filter((l) => (!l.d || l.d === 'none') && parseFloat(l.w) > 0 && !/zona|area|circ/i.test(l.cls || ''));
      const m = det.match(/Paradas (\d+) paradas/);
      const nDecl = m ? +m[1] : null;
      const tiempos = det.match(/\d+\s*min[^.]{0,25}/g) || [];
      const rg = await reglas(p), ts = await tiemposSinEstimado(p), md = await medir(p);
      const o = { sentido: s, marcado, sub, nDecl, nFilas: filas.length, lineas: mapa.lineas.length, continuas: continuas.length, conPunto: mapa.paradas, buses: mapa.buses, otros: mapa.otros, tiempos, det: det.slice(0, 220), cola: det.slice(-230) };
      fila[s] = o;
      const prob = [];
      if (marcado !== s) prob.push(`el sentido marcado es ${marcado}, se tocó ${s}`);
      if (nDecl != null && nDecl !== filas.length) prob.push(`dice ${nDecl} paradas y lista ${filas.length}`);
      if (continuas.length) prob.push(`${continuas.length} LÍNEA(S) CONTINUA(S): ${JSON.stringify(continuas).slice(0, 200)}`);
      if (rg.length) prob.push(...rg);
      if (ts.length) prob.push(...ts.map((x) => `TIEMPO SIN ESTIMADO «${x}»`));
      if (md.scrollLado > 0 || md.maxDer > md.W + 1) prob.push(`DESBORDE ${md.scrollLado}/${md.maxDer} ${md.quien}`);
      if (/por capturar/i.test(det) && tiempos.length) prob.push(`ruta con «por capturar» y a la vez tiempos: ${tiempos.join(' | ')}`);
      // ficha de la primera parada de la lista
      let ficha = '';
      if (filas.length) {
        await dedo(T, p.locator('.linea-paradas .parada-fila').first(), 'parada 1 de la lista'); await espera(p, 800);
        ficha = await texto(p.locator('#ficha-est'));
        const rg2 = await reglas(p);
        if (rg2.length) prob.push(...rg2.map((x) => `FICHA: ${x}`));
        o.ficha = ficha.slice(0, 200);
        o.menuTrasFila = await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'));
        if (r.id === 'U-002' || /^I-/.test(r.id)) await captura(p, `x04-${r.id}-${s}-ficha`);
        if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 300); }
        if (!o.menuTrasFila) { await dedo(T, p.locator('#chip-ruta .ver').or(p.locator('#boton-menu')).first(), 'Ver detalle', { desplazar: false }); await espera(p, 600); }
      }
      log(`${r.id} ${s}: «${enc}» sub «${sub}» · ${nDecl} par. (${filas.length} filas) · líneas ${mapa.lineas.length} (cont. ${continuas.length}) · con punto ${mapa.paradas} · buses ${mapa.buses} · otros ${JSON.stringify(mapa.otros)} · tiempos [${tiempos.join(' | ')}] · ficha «${ficha.slice(0, 110)}»`);
      for (const x of prob) log(`    !! ${x}`);
      if (/^I-/.test(r.id)) { log(`    detalle completo: ${det}`); }
    }
    if (listas.ida.length && JSON.stringify(listas.ida) === JSON.stringify(listas.vuelta)) log(`    !! ${r.id}: la lista de la VUELTA es idéntica a la de la IDA`);
    if (listas.ida.length && listas.vuelta.length && JSON.stringify(listas.ida.map((x) => x.replace(/^Parada \d+: /, '')).reverse()) === JSON.stringify(listas.vuelta.map((x) => x.replace(/^Parada \d+: /, '')))) log(`    !! ${r.id}: la VUELTA es la IDA al revés, exacta`);
    tabla.push(fila);
  } catch (e) { log(`${r.id}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 200)}`); await captura(p, `x04-${r.id}-error`); }
}
writeFileSync(join(aqui, 'salidas', '04-rutas.json'), JSON.stringify(tabla, null, 1));
await cerrar(T, log);
