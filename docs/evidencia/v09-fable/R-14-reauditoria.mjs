// D-80 · RE-AUDITORÍA · guion R-14: lo que los guiones de la primera corrida ya no alcanzan a ver después de las correcciones.
//   CAP_DIR=capturas/R node docs/evidencia/v09-fable/R-14-reauditoria.mjs [a b c d e]
//  a) H-03: lo que SE VE con la ubicación lejos (CDMX, 0,0, Tequisquiapan) y en la orilla del tope (≈1,4 y ≈1,6 km), a 390 y 320 px.
//  b) H-12: ya acostado, tocar el camión (6 teléfonos) — y la variante de la primera auditoría (tocar parado y girar).
//  c) O-05: doble toque en los dos botones de la bienvenida a 0, 30, 60 y 150 ms.
//  d) O-01: color de «+N rutas más»; H-16: nombre completo en el tablero (6 teléfonos); marcador de la parada bajo el tablero.
//  e) H-10: el enlace del pie abre otra pestaña (no saca de la app) y la app conserva lo elegido.
import { abrir, dedo, toque, espera, visible, texto, captura, cajas, encimados, cerrar, bitacora, APP, TELEFONOS } from './lib.mjs';
const { log } = bitacora('R-14 · re-auditoría');
const cuales = process.argv.slice(2); const toca = (k) => !cuales.length || cuales.includes(k);
const centro = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; };
const sl = (d) => d.replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
async function inicio(opc = {}, cerrarB = true) {
  const T = await abrir({ dispositivo: 'iPhone 13', hora: '11:55', corre: true, ...opc });
  await T.p.goto(APP); await T.p.waitForLoadState('networkidle'); await espera(T.p, 500);
  if (cerrarB) { await dedo(T, T.p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(T.p, 600); }
  return T;
}
// texto que de verdad se ve dentro de un contenedor (hojas visibles, con tamaño y opacidad)
const seVe = (p, sel) => p.evaluate((sel) => { const out = []; const raiz = document.querySelector(sel); if (!raiz) return '(no existe)'; const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; const s = w.currentNode.textContent.trim(); if (!s) continue; let v = true; for (let c = e; c && c !== document.body; c = c.parentElement) { const cs = getComputedStyle(c); if (c.hidden || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) { v = false; break; } } const r = e.getBoundingClientRect(); if (v && r.width > 0 && r.height > 0) out.push(s); } return out.join(' · '); }, sel);

if (toca('a')) {
  log('\n== a · H-03 lejos');
  const casos = [['CDMX', { latitude: 19.4326, longitude: -99.1332 }, 'iPhone 13'], ['0,0', { latitude: 0, longitude: 0 }, 'Galaxy S24'], ['Tequisquiapan', { latitude: 20.5206, longitude: -99.8916 }, 'Galaxy S9+'], ['Querétaro', { latitude: 20.5888, longitude: -100.3899 }, 'Pixel 7'], ['Palmillas', { latitude: 20.3020, longitude: -99.9120 }, 'iPhone 17 Pro Max']];
  for (const [n, u, disp] of casos) {
    const T = await inicio({ dispositivo: disp, permiso: true, ubicacion: u }); const { p } = T;
    try { await espera(p, 1200);
      const v = await seVe(p, '#cercana'); const todo = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
      log(`  ${n} (${disp}): se ve «${v}» · km en pantalla: ${/\d+[,.]\d\s*km/.test(todo) ? 'SÍ' : 'no'} · «min» en la cápsula: ${/\d+\s*min/.test(v) ? 'SÍ' : 'no'} · pastilla ${await visible(p.locator('#cercana-pill'), 200)}`);
      const c = await cajas(p, ['#barra', '#cercana .cn-caja', '#cercana-pill', '#cercana .cn-lejos', '.leaflet-control-zoom', '#ubicame']); for (const e of encimados(c)) log(`     ENCIMADO ${e}`);
      await captura(p, `R-H-03-lejos-${sl(n)}-${sl(disp)}`);
      const cab = p.locator('#cercana button:visible, #cercana [role=button]:visible').first();
      if (await cab.count()) { await dedo(T, cab, 'lo que se ve de la cápsula', { desplazar: false }); await espera(p, 1200); log(`     tras tocarla: «${await seVe(p, '#cercana')}»`); }
    } catch (e) { log(`  ${n}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
  // orilla del tope: parada «AV. RÍO MOCTEZUMA-GRAL…» está en ≈(20.3866,-99.9666) a 150 m al norte de la ubicación de la maqueta; se prueba alejándose al sur
  for (const [n, u] of [['≈0,9 km al sur', { latitude: 20.3772, longitude: -99.96639 }], ['≈2,5 km al sur', { latitude: 20.3628, longitude: -99.96639 }]]) {
    const T = await inicio({ permiso: true, ubicacion: u }); const { p } = T;
    try { await espera(p, 1200); log(`  ${n}: se ve «${await seVe(p, '#cercana')}»`); } catch (e) { log(`  ${n}: ERROR ${e.message.split('\n')[0]}`); }
    await cerrar(T, () => {});
  }
}

if (toca('b')) {
  log('\n== b · H-12 camión y ficha, acostado');
  for (const disp of TELEFONOS) for (const modo of ['acostado y luego tocar', 'tocar parado y luego girar']) {
    const T = await inicio({ dispositivo: disp }); const { p } = T; const V0 = p.viewportSize();
    try {
      await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
      await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-011"]'), 'R11'); await espera(p, 800);
      await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 1800);
      if (modo.startsWith('acostado')) { await p.setViewportSize({ width: V0.height, height: V0.width }); await espera(p, 1500); }
      const n = await p.locator('.bus-mapa').count(); let tocado = -1;
      for (let i = 0; i < n; i++) { const b = await p.locator('.bus-mapa').nth(i).boundingBox(); const v = p.viewportSize(); if (b && b.x > 0 && b.y > 70 && b.x + b.width < v.width && b.y + b.height < v.height - 30) { const g = await dedo(T, p.locator('.bus-mapa').nth(i), 'camión', { desplazar: false }); if (g.ok) { tocado = i; break; } } }
      await espera(p, 1500);
      if (!modo.startsWith('acostado')) { await p.setViewportSize({ width: V0.height, height: V0.width }); await espera(p, 1800); }
      const abierta = await visible(p.locator('#ficha-est .cam'), 500);
      // ¿cuál camión es el de la ficha? el más cercano a la fracción de la ficha (data-pct) no es accesible como usuario: se revisa que NINGÚN camión quede bajo la ficha
      const r = await p.evaluate(() => { const f = document.querySelector('#ficha-est').getBoundingClientRect(); return [...document.querySelectorAll('.bus-mapa')].map((e) => { const b = e.getBoundingClientRect(); const dx = Math.min(b.right, f.right) - Math.max(b.left, f.left), dy = Math.min(b.bottom, f.bottom) - Math.max(b.top, f.top); return { x: Math.round(b.x), y: Math.round(b.y), bajo: dx > 4 && dy > 4 ? `${Math.round(dx)}×${Math.round(dy)}` : '', fuera: b.right < 0 || b.left > innerWidth || b.bottom < 0 || b.top > innerHeight }; }); });
      log(`  ${disp} · ${modo}: camiones ${n}, tocado ${tocado}, ficha del camión ${abierta ? 'abierta' : 'NO abierta'} · ${r.map((b, i) => `camión ${i}${i === tocado ? ' (el tocado)' : ''}: ${b.bajo ? `BAJO LA FICHA ${b.bajo}` : b.fuera ? 'fuera de la vista' : 'libre'}`).join(' · ')}`);
      await captura(p, `R-H-12-${sl(disp)}-${modo.startsWith('acostado') ? 'acostado-y-toca' : 'toca-y-gira'}`);
    } catch (e) { log(`  ${disp} · ${modo}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
}

if (toca('c')) {
  log('\n== c · O-05 doble toque en la bienvenida');
  for (const [sel, nombre] of [['#bienvenida-destino', '¿A dónde quieres ir?'], ['#bienvenida-rutas', 'Elegir ruta']]) for (const disp of ['iPhone 13', 'Pixel 7', 'Galaxy S9+']) for (const ms of [0, 30, 60, 150]) {
    let cerrado = 0; const M = 3;
    for (let i = 0; i < M; i++) { const T = await inicio({ dispositivo: disp }, false); const { p } = T; const c = await centro(p, sel); await toque(T, c.x, c.y); if (ms) await espera(p, ms); await toque(T, c.x, c.y); await espera(p, 1200); if (await p.evaluate(() => document.querySelector('#hoja').classList.contains('cerrada'))) cerrado++; await cerrar(T, () => {}); }
    log(`  «${nombre}» · ${disp} · ${ms} ms: el menú quedó CERRADO ${cerrado} de ${M}`);
  }
  // guarda: el velo sigue cerrando el menú con un toque normal
  const T = await inicio({ dispositivo: 'Pixel 7' }); const { p } = T;
  await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 800); const v = p.viewportSize(); await toque(T, v.width - 12, v.height / 2); await espera(p, 800);
  log(`  guarda · tocar fuera del menú (velo) después de 800 ms lo cierra: ${await p.evaluate(() => document.querySelector('#hoja').classList.contains('cerrada'))}`);
  await cerrar(T, () => {});
}

if (toca('d')) {
  log('\n== d · O-01, H-16 y marcador de la parada bajo el tablero');
  for (const disp of TELEFONOS) {
    const T = await inicio({ dispositivo: disp, permiso: true }); const { p } = T;
    try { await espera(p, 1000); await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1500);
      const r = await p.evaluate(() => { const n = document.querySelector('#cercana .cn-nombre'); const m = document.querySelector('#cercana .cn-mas'); const caja = document.querySelector('#cercana .cn-caja').getBoundingClientRect(); const cs = getComputedStyle(n); const marc = [...document.querySelectorAll('.leaflet-marker-pane > *')].map((e) => { const b = e.getBoundingClientRect(); return { cls: String(e.className).replace(/leaflet-[a-z-]+/g, '').trim(), tapado: Math.round(Math.min(b.bottom, caja.bottom) - Math.max(b.top, caja.top)), alto: Math.round(b.height) }; }).filter((x) => x.tapado > 0); return { nombre: n.innerText, cortado: n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1, renglones: Math.round(n.getBoundingClientRect().height / parseFloat(cs.lineHeight || 14)), colorMas: getComputedStyle(m).color, colorNombre: cs.color, decoracion: getComputedStyle(m).textDecorationLine, cursor: getComputedStyle(m).cursor, altoCaja: Math.round(caja.height), bajoCaja: Math.round(caja.bottom), marc }; });
      log(`  ${disp}: nombre «${r.nombre}» ${r.cortado ? 'CORTADO' : 'completo'} · caja ${r.altoCaja} px (hasta y ${r.bajoCaja}) · «+N rutas más» color ${r.colorMas} decoración ${r.decoracion} cursor ${r.cursor} · marcadores tapados por el tablero: ${JSON.stringify(r.marc)}`);
      const c = await cajas(p, ['#cercana .cn-caja', '.leaflet-control-zoom', '#ubicame', '#barra']); for (const e of encimados(c)) log(`     ENCIMADO ${e}`);
      await captura(p, `R-H-16-tablero-${sl(disp)}`);
    } catch (e) { log(`  ${disp}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
}

if (toca('e')) {
  log('\n== e · H-10 enlace del pie');
  for (const disp of ['iPhone 13', 'Galaxy S9+']) {
    const T = await inicio({ dispositivo: disp }); const { p } = T;
    try {
      await T.ctx.route(/leafletjs\.com|openstreetmap\.org\/copyright/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>sitio externo (simulado, sin salir a internet)</h1>' }));
      await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
      await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 800);
      const at = await p.locator('#pie a').evaluateAll((a) => a.map((e) => `${e.innerText}: target=${e.target} rel=${e.rel}`));
      const a = await centro(p, '#pie a'); const nueva = T.ctx.waitForEvent('page', { timeout: 4000 }).catch(() => null);
      await toque(T, a.x, a.y); const pag = await nueva; await espera(p, 800);
      log(`  ${disp}: ${at.join(' | ')} · tras el toque: app en ${p.url()} · pestaña nueva: ${pag ? pag.url() : 'ninguna'} · la ruta sigue elegida: ${await texto(p.locator('#encabezado-ruta'))}`);
      await captura(p, `R-H-10-enlace-${sl(disp)}`);
    } catch (e) { log(`  ${disp}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
}
