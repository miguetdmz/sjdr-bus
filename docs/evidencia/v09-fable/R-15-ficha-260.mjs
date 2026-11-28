// D-80 · RE-AUDITORÍA · guion R-15: a 260×443 (iPhone 13 con zoom 150 %) ¿la palabra ESTIMADO de la ficha queda a la vista sin deslizar?
import { abrir, dedo, espera, captura, cerrar, bitacora, APP } from './lib.mjs';
const { log } = bitacora('R-15 · ficha a 260×443 y 288×624');
for (const [disp, vista] of [['iPhone 13', { width: 260, height: 443 }], ['Galaxy S24', { width: 288, height: 624 }], ['Galaxy S24', { width: 240, height: 520 }], ['iPhone 13', { width: 320, height: 460 }]]) {
  const T = await abrir({ dispositivo: disp, vista, hora: '11:55', corre: false }); const { p } = T;
  await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 500);
  try {
    await dedo(T, p.locator('#bienvenida-rutas'), 'Elegir ruta'); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-011"]'), 'R11'); await espera(p, 800);
    await dedo(T, p.locator('.linea-paradas .parada-fila[data-orden="15"]'), 'parada 15'); await espera(p, 1200);
    const r = await p.evaluate(() => { const f = document.querySelector('#ficha-est'); const fr = f.getBoundingClientRect(); const q = (s) => { const e = f.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { y: Math.round(b.top), b: Math.round(b.bottom), aLaVista: b.bottom <= Math.min(fr.bottom, innerHeight) + 1 && b.top >= fr.top - 1 && b.right <= innerWidth + 1 }; }; const sc = [...f.querySelectorAll('*'), f].filter((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => `${e.className.split(' ')[0]} ${e.scrollHeight}/${e.clientHeight}`); return { ficha: { y: Math.round(fr.top), b: Math.round(fr.bottom), x: Math.round(fr.left), r: Math.round(fr.right) }, numero: q('.proximo-num'), estimado: q('.px-estimado'), ejemplo: q('.px-ejemplo'), cerrar: q('#cerrar-ficha-est'), enlaces: q('.ficha-enlaces'), conScroll: sc, alto: innerHeight, ancho: innerWidth }; });
    log(`${disp} ${vista.width}×${vista.height}: ${JSON.stringify(r)}`);
    await captura(p, `R-ficha-${vista.width}x${vista.height}`);
  } catch (e) { log(`${disp} ${vista.width}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 200)}`); }
  await cerrar(T, () => {});
}
