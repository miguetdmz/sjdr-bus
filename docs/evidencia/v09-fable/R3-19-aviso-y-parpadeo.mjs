// D-80 · TERCERA CONFIRMACIÓN · guion R3-19: (1) con una ruta elegida, ¿el aviso «Ver detalle» sigue a la vista y se puede tocar con el tablero
// plegado y abierto? (2) `setInterval(acomodarEncimados, 250)`: ¿algo salta o parpadea sin tocar nada? Se mide de dos formas durante 3 s:
// posición/visibilidad de cada pieza en CADA cuadro, y 12 capturas seguidas comparadas byte a byte (hora fija y ruta R2, sin camión ni animación).
//   CAP_DIR=capturas/R3 node docs/evidencia/v09-fable/R3-19-aviso-y-parpadeo.mjs
import { abrir, dedo, espera, visible, texto, captura, cajas, encimados, cerrar, bitacora, APP, TELEFONOS } from './lib.mjs';
import { createHash } from 'node:crypto';
const { log } = bitacora('R3-19 · aviso «Ver detalle» y parpadeo');
const sl = (d) => d.replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
const PIEZAS = ['#barra', '#cercana .cn-caja', '.leaflet-control-zoom', '#ubicame', '#chip-ruta', '#pie'];
const serie = (p, ms) => p.evaluate(([sels, ms]) => new Promise((res) => { const firmas = new Map(); let n = 0; const t0 = performance.now(); const f = () => { n++; const s = sels.map((q) => { const e = document.querySelector(q); if (!e) return `${q}:-`; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return `${q}:${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)},${cs.visibility},${cs.opacity},${e.hidden}`; }).join(' | '); firmas.set(s, (firmas.get(s) || 0) + 1); if (performance.now() - t0 < ms) requestAnimationFrame(f); else res({ cuadros: n, distintos: firmas.size, lista: [...firmas.entries()].slice(0, 3) }); }; requestAnimationFrame(f); }), [PIEZAS, ms]);
async function capturasSeguidas(p) { const h = new Set(); for (let i = 0; i < 12; i++) { h.add(createHash('sha256').update(await p.screenshot({ scale: 'css' })).digest('hex')); await espera(p, 220); } return h.size; }
async function estado(T, etq) {
  const { p } = T;
  const c = await cajas(p, PIEZAS); const enc = encimados(c).filter((e) => !/#pie/.test(e));
  const chip = c['#chip-ruta']; let tocable = false;
  if (chip) tocable = await p.evaluate(() => { const b = document.querySelector('#chip-ruta .ver'); if (!b) return false; const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (b.contains(t) || t.contains(b)) && getComputedStyle(document.querySelector('#chip-ruta')).visibility !== 'hidden'; });
  const controles = `${c['.leaflet-control-zoom'] ? 'zoom sí' : 'zoom NO'}, ${c['#ubicame'] ? '«mi ubicación» sí' : '«mi ubicación» NO'}`;
  const s = await serie(p, 3000); const fotos = await capturasSeguidas(p);
  log(`  ${etq}: aviso ${chip ? (tocable ? 'A LA VISTA y «Ver detalle» tocable' : 'visible pero «Ver detalle» TAPADO') : 'ESCONDIDO'} · ${controles} · encimados: ${enc.length ? enc.join('; ') : 'ninguno'} · 3 s: ${s.cuadros} cuadros, ${s.distintos} disposición(es) distinta(s) · 12 capturas seguidas: ${fotos} distinta(s)`);
  if (s.distintos > 1) log(`     disposiciones: ${JSON.stringify(s.lista).slice(0, 500)}`);
  return { chip: !!chip && tocable, enc: enc.length, saltos: s.distintos > 1 || fotos > 1 };
}
const casos = [...TELEFONOS.map((d) => [d, undefined]), ['iPhone 13', { width: 260, height: 443 }], ['iPhone 13', { width: 320, height: 460 }], ['Galaxy S24', { width: 240, height: 520 }], ['Galaxy S24', { width: 280, height: 560 }]];
for (const [disp, vista] of casos) {
  const T = await abrir({ dispositivo: disp, vista, hora: '11:55', corre: false, permiso: true }); const { p } = T; const n = `${disp}${vista ? ` ${vista.width}×${vista.height}` : ''}`; const s = `${sl(disp)}${vista ? `-${vista.width}x${vista.height}` : ''}`;
  await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 600);
  try {
    log(`${n}`);
    await dedo(T, p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(p, 900);
    await estado(T, 'primera pantalla con cápsula');
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-002"]'), 'R2'); await espera(p, 800);
    await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 1800);
    await estado(T, 'ruta R2 + tablero plegado'); await captura(p, `R3-${s}-plegado`);
    await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1800);
    await estado(T, 'ruta R2 + tablero abierto'); await captura(p, `R3-${s}-abierto`);
    await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1800);
    const r = await estado(T, 'plegado otra vez');
    if (r.chip) { await dedo(T, p.locator('#chip-ruta .ver'), 'Ver detalle', { desplazar: false }); await espera(p, 800); log(`  «Ver detalle» abre el detalle: ${await visible(p.locator('#ruta-elegida'), 500)} · ${(await texto(p.locator('#encabezado-ruta'))).slice(0, 30)}`); }
    else { await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700); log(`  sin aviso: por ☰ se llega al detalle: ${await visible(p.locator('#ruta-elegida'), 500)} · ${(await texto(p.locator('#encabezado-ruta'))).slice(0, 30)}`); }
  } catch (e) { log(`  ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 180)}`); }
  await cerrar(T, () => {});
}
