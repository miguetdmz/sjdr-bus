// D-80 · guion 11: animaciones (lección 5: sin salto al final y sin rebote), parpadeos (cosas que se rehacen solas) y lector de pantalla.
//   DISPOSITIVO="iPhone 13" node docs/evidencia/v09-fable/11-animacion-a11y.mjs
import { abrir, dedo, toque, espera, visible, texto, cerrar, bitacora, APP } from './lib.mjs';
const DISP = process.env.DISPOSITIVO || 'iPhone 13';
const { log } = bitacora(`11 · animaciones, parpadeos y lector de pantalla · ${DISP}`);
const T = await abrir({ dispositivo: DISP, hora: '11:55', corre: true, permiso: true }); const { p } = T;
await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 600);
const paso = async (titulo, fn) => { try { log(`-- ${titulo}`); await fn(); } catch (e) { log(`   ERROR DEL GUION: ${e.message.split('\n')[0].slice(0, 220)}`); } };
// Muestrea en cada cuadro una medida de un elemento durante ms; devuelve la serie.
const muestrear = (sel, que, ms) => p.evaluate(([sel, que, ms]) => new Promise((res) => {
  const serie = []; const t0 = performance.now();
  const f = () => { const e = document.querySelector(sel); if (e) { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); serie.push(+({ alto: r.height, x: r.x, y: r.y, opacidad: +cs.opacity, bajo: r.bottom }[que]).toFixed(2)); } else serie.push(null); if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(serie); };
  requestAnimationFrame(f);
}), [sel, que, ms]);
// ¿la serie va de inicio a fin sin pasarse (rebote) y termina en el reposo?
function juzgar(serie, reposo) {
  const s = serie.filter((x) => x != null); if (s.length < 3) return 'sin datos';
  const ini = s[0], fin = s[s.length - 1]; const lo = Math.min(ini, fin) - 0.6, hi = Math.max(ini, fin) + 0.6;
  const fuera = s.filter((x) => x < lo || x > hi);
  let vueltas = 0; const dir = Math.sign(fin - ini); for (let i = 1; i < s.length; i++) if (dir && Math.sign(s[i] - s[i - 1]) === -dir && Math.abs(s[i] - s[i - 1]) > 0.6) vueltas++;
  let saltoFinal = 0; for (let i = Math.max(1, s.length - 4); i < s.length; i++) saltoFinal = Math.max(saltoFinal, Math.abs(s[i] - s[i - 1]));
  let saltoMax = 0; for (let i = 1; i < s.length; i++) saltoMax = Math.max(saltoMax, Math.abs(s[i] - s[i - 1]));
  return `de ${ini} a ${fin}${reposo != null ? ` (reposo ${reposo})` : ''} en ${s.length} cuadros · se pasa del destino: ${fuera.length ? `SÍ (${Math.min(...fuera)}..${Math.max(...fuera)})` : 'no'} · retrocesos: ${vueltas} · mayor salto entre cuadros: ${saltoMax.toFixed(1)} · salto en los últimos cuadros: ${saltoFinal.toFixed(1)}${reposo != null && Math.abs(fin - reposo) > 0.6 ? ' · ¡EL FINAL NO ES EL REPOSO!' : ''}`;
}
const medida = (sel, que) => p.evaluate(([sel, que]) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return +({ alto: r.height, x: r.x, y: r.y, opacidad: +getComputedStyle(e).opacity, bajo: r.bottom }[que]).toFixed(2); }, [sel, que]);
const centro = async (sel) => { const b = await p.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

await paso('bienvenida: al cerrar', async () => {
  const c = await centro('#bienvenida-cerrar'); const m = muestrear('#bienvenida', 'opacidad', 700); await toque(T, c.x, c.y); log('   opacidad:', juzgar(await m)); await espera(p, 500);
});
await paso('tablero: abrir y cerrar (alto de la caja, y posición del zoom que baja con ella)', async () => {
  await espera(p, 800);
  const c = await centro('#cercana-cab');
  for (const que of ['abrir', 'cerrar', 'abrir']) {
    const m1 = muestrear('#cercana .cn-caja', 'alto', 1500), m2 = muestrear('.leaflet-control-zoom', 'y', 1500);
    await toque(T, c.x, c.y); const [s1, s2] = await Promise.all([m1, m2]); await espera(p, 1500);
    log(`   ${que} · caja:`, juzgar(s1, await medida('#cercana .cn-caja', 'alto'))); log(`   ${que} · zoom:`, juzgar(s2, await medida('.leaflet-control-zoom', 'y')));
  }
  // filas escalonadas: opacidad y posición de cada fila al abrir
  await toque(T, c.x, c.y); await espera(p, 1200);
  const f1 = muestrear('#cercana .cn-fila:nth-of-type(1)', 'y', 1500), f2 = muestrear('#cercana .cn-fila:nth-of-type(2)', 'y', 1500), o2 = muestrear('#cercana .cn-fila:nth-of-type(2)', 'opacidad', 1500);
  await toque(T, c.x, c.y); const [a, b, o] = await Promise.all([f1, f2, o2]); await espera(p, 1200);
  log('   fila 1 (y):', juzgar(a, await medida('#cercana .cn-fila:nth-of-type(1)', 'y'))); log('   fila 2 (y):', juzgar(b, await medida('#cercana .cn-fila:nth-of-type(2)', 'y'))); log('   fila 2 (opacidad):', juzgar(o, await medida('#cercana .cn-fila:nth-of-type(2)', 'opacidad')));
});
await paso('menú: abrir y cerrar (posición de la hoja)', async () => {
  const c = await centro('#boton-menu'); let m = muestrear('#hoja', 'x', 900); await toque(T, c.x, c.y); log('   abrir:', juzgar(await m, await medida('#hoja', 'x'))); await espera(p, 600);
  const x = await centro('#cerrar-menu'); m = muestrear('#hoja', 'x', 900); await toque(T, x.x, x.y); log('   cerrar:', juzgar(await m)); await espera(p, 600);
});
await paso('ruta R1 + ficha: aparición de la ficha y camión del mapa (¿avanza a brincos?)', async () => {
  await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
  await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-011"]'), 'R11'); await espera(p, 900);
  await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 2000);
  const par = await centro('.parada-num'); const m = muestrear('#ficha-est', 'y', 800); await toque(T, par.x, par.y); log('   ficha al abrir (y):', juzgar(await m, await medida('#ficha-est', 'y'))); await espera(p, 600);
  await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 500);
  if (await visible(p.locator('.bus-mapa'), 800)) {
    const sx = await muestrear('.bus-mapa', 'x', 12000), sy = await muestrear('.bus-mapa', 'y', 100);
    const s = sx.filter((v) => v != null); const pasos = []; for (let i = 1; i < s.length; i++) pasos.push(Math.abs(s[i] - s[i - 1]));
    const mov = pasos.filter((d) => d > 0.01);
    log(`   camión en 12 s: ${s.length} cuadros, se movió en ${mov.length}; recorrido total ${(Math.abs(s[s.length - 1] - s[0])).toFixed(1)} px en x; mayor paso ${Math.max(0, ...pasos).toFixed(2)} px; pasos > 3 px: ${pasos.filter((d) => d > 3).length}`);
  } else log('   (sin camión a la vista)');
});
await paso('parpadeos: ¿algo se rehace solo mientras nadie toca? (20 s con el reloj corriendo)', async () => {
  const par = await centro('.parada-num'); await toque(T, par.x, par.y); await espera(p, 800);
  const r = await p.evaluate(() => new Promise((res) => {
    const cuenta = {}; const obs = [];
    for (const sel of ['#ficha-est', '#cercana', '#chip-ruta', '#detalle-datos', '#encabezado-ruta', '#tarjetas', '#barra', '#pie', '.leaflet-marker-pane']) { const e = document.querySelector(sel); if (!e) continue; cuenta[sel] = { hijos: 0, texto: 0, atributos: 0 }; const o = new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'childList') cuenta[sel].hijos += m.addedNodes.length + m.removedNodes.length; else if (m.type === 'characterData') cuenta[sel].texto++; else cuenta[sel].atributos++; } }); o.observe(e, { childList: true, subtree: true, characterData: true, attributes: true }); obs.push(o); }
    setTimeout(() => { obs.forEach((o) => o.disconnect()); res(cuenta); }, 20000);
  }));
  for (const [k, v] of Object.entries(r)) log(`   ${k}: nodos puestos o quitados ${v.hijos}, textos cambiados ${v.texto}, atributos cambiados ${v.atributos}`);
});
await paso('lector de pantalla: nombres, regiones vivas, diálogo', async () => {
  const a = await p.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]'); };
    const nombre = (e) => (e.getAttribute('aria-label') || e.getAttribute('title') || e.innerText || e.getAttribute('alt') || '').trim();
    const sinNombre = [...document.querySelectorAll('button, a, input, [role=button], [tabindex]')].filter((e) => vis(e) && !nombre(e) && !(e.labels && e.labels.length)).map((e) => `${e.tagName.toLowerCase()}#${e.id}.${String(e.className).slice(0, 40)}`);
    const vivas = [...document.querySelectorAll('[aria-live], [role=status], [role=alert]')].map((e) => `${e.tagName.toLowerCase()}#${e.id}.${String(e.className).split(' ')[0]}(${e.getAttribute('aria-live') || e.getAttribute('role')})`);
    const dlg = document.querySelector('#bienvenida'); const hoja = document.querySelector('#hoja');
    const marc = [...document.querySelectorAll('.parada-num')].slice(0, 3).map((e) => `rol=${e.getAttribute('role')} nombre=«${nombre(e)}» title=«${e.title}»`);
    const bus = [...document.querySelectorAll('.bus-mapa')].slice(0, 1).map((e) => `rol=${e.getAttribute('role')} nombre=«${nombre(e)}»`);
    return { lang: document.documentElement.lang, viewport: document.querySelector('meta[name=viewport]').content, sinNombre: [...new Set(sinNombre)].slice(0, 12), vivas, dialogo: { modal: dlg.getAttribute('aria-modal'), rol: dlg.getAttribute('role') }, hoja: { rol: hoja.getAttribute('role'), tag: hoja.tagName, inertFondo: document.querySelector('#mapa').hasAttribute('inert') }, marc, bus, h1: document.querySelectorAll('h1').length, titulos: [...document.querySelectorAll('h1,h2,h3')].filter(vis).map((e) => `${e.tagName}:${e.innerText.trim().slice(0, 24)}`) };
  });
  for (const [k, v] of Object.entries(a)) log(`   ${k}: ${JSON.stringify(v)}`);
  log('   mapa con menú abierto, ¿el foco puede irse detrás?: se revisó en el guion 07 (Tab pasa por la barra y el pie antes del menú)');
});
await cerrar(T, log);
