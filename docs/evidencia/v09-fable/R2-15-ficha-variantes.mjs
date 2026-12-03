// D-80 · SEGUNDA CONFIRMACIÓN · guion R2-15: R-02 a 260×443 en WebKit y Chromium, con y sin ubicación, llegando por la lista o por el tablero.
import { abrir, dedo, espera, captura, cerrar, bitacora, APP } from './lib.mjs';
const { log } = bitacora('R2-15 · ¿ESTIMADO a la vista en la ficha?');
const medir = (p) => p.evaluate(() => { const f = document.querySelector('#ficha-est'); const fr = f.getBoundingClientRect(); const q = (s) => { const e = f.querySelector(s); if (!e) return 'no existe'; const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); const ve = b.bottom <= Math.min(fr.bottom, innerHeight) + 1 && b.top >= fr.top - 1 && !!t && (e.contains(t) || t.contains(e)); return `${Math.round(b.top)}..${Math.round(b.bottom)} ${ve ? 'A LA VISTA' : 'NO SE VE'}`; }; return `ficha ${Math.round(fr.top)}..${Math.round(fr.bottom)} de ${innerHeight} · número ${q('.proximo-num')} · ESTIMADO ${q('.px-estimado')} · EJEMPLO ${q('.px-ejemplo')} · ✕ ${q('#cerrar-ficha-est')}`; });
for (const [disp, vista] of [['iPhone 13', { width: 260, height: 443 }], ['Galaxy S24', { width: 260, height: 443 }], ['Galaxy S24', { width: 240, height: 520 }], ['iPhone 13', { width: 320, height: 460 }]]) for (const modo of ['sin ubicación, por la lista', 'con ubicación, por la lista', 'con ubicación, por el tablero']) {
  const T = await abrir({ dispositivo: disp, vista, hora: '11:55', corre: false, permiso: !modo.startsWith('sin') }); const { p } = T;
  await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 600);
  try {
    if (modo.endsWith('tablero')) { await dedo(T, p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(p, 800); await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400); await dedo(T, p.locator('#cercana .cn-fila').first(), 'fila 1', { desplazar: false }); await espera(p, 1400); }
    else { await dedo(T, p.locator('#bienvenida-rutas'), 'Elegir ruta'); await espera(p, 600); await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-011"]'), 'R11'); await espera(p, 800); await dedo(T, p.locator('.linea-paradas .parada-fila[data-orden="15"]'), 'parada 15'); await espera(p, 1300); }
    const m = await medir(p); log(`${T.perfil.defaultBrowserType} ${vista.width}×${vista.height} · ${modo}: ${m}`);
    if (/NO SE VE/.test(m.split('✕')[0])) await captura(p, `R2-R02-${T.perfil.defaultBrowserType}-${vista.width}x${vista.height}-${modo.replace(/[^a-z]+/g, '-')}`);
  } catch (e) { log(`${disp} ${vista.width} ${modo}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
  await cerrar(T, () => {});
}
