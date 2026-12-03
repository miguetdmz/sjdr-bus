// D-80 · guion 12: el mismo dato en dos lugares (lección 3). iPhone 13, 11:55 fija, ubicación de la maqueta.
//  A) «siguiente camión» de Calcula contra la ficha de la MISMA parada y ruta («Ver en el mapa»).
//  B) El tablero dice «R11 → Central de Autobuses»; ¿Calcula ofrece la R11 para ir a «Central de Autobuses»?
//  C) Número del tablero contra la ficha que abre cada fila, en 8 horas distintas.
import { abrir, dedo, espera, visible, texto, captura, cerrar, bitacora, APP } from './lib.mjs';
const { log } = bitacora('12 · consistencia');
async function inicio(hora = '11:55', opc = {}) {
  const T = await abrir({ dispositivo: 'iPhone 13', hora, corre: false, permiso: true, ...opc });
  await T.p.goto(APP); await T.p.waitForLoadState('networkidle'); await espera(T.p, 500);
  await dedo(T, T.p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(T.p, 700);
  return T;
}
// A y B
if (!process.env.SOLO_C) {
  const T = await inicio(); const { p } = T;
  try {
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 800);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('central', { delay: 20 }); await espera(p, 400);
    log('B · lugares:', await texto(p.locator('.calc-lugares')));
    await dedo(T, p.locator('.calc-lugar').first(), 'Central de Autobuses'); await espera(p, 900);
    log('B · paso 2:', (await texto(p.locator('.calc-pasos'))).slice(0, 300));
    await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 600);
    log('B · rutas directas:', await texto(p.locator('.calc-rutas')));
    const otras = p.locator('[data-acc="otras"]');
    if (await visible(otras, 500)) { await dedo(T, otras, 'Ver rutas que no te acercan'); await espera(p, 600); log('B · con las demás:', await texto(p.locator('.calc-rutas'))); await p.locator('.calc-rutas').evaluate((e) => e.scrollIntoView({ block: 'start' })); await espera(p, 300); await captura(p, 'H-calcula-r11-central-no-directa'); }
    const directa = p.locator('button.calc-ruta:not(.no)').first();
    const nombre = await texto(directa);
    await dedo(T, directa, 'ruta directa'); await espera(p, 1100);
    const sig = await p.locator('.calc-ruta-ficha .proximo').getAttribute('data-proximo');
    log(`A · Calcula, ${nombre.slice(0, 30)}: siguiente camión data-proximo=${sig} · «${(await texto(p.locator('.calc-ruta-ficha'))).slice(0, 160)}»`);
    await dedo(T, p.locator('#modo-calcula button', { hasText: 'Ver en el mapa' }), 'Ver en el mapa'); await espera(p, 1500);
    log(`A · ficha tras «Ver en el mapa»: data-proximo=${await p.locator('#ficha-est .proximo').getAttribute('data-proximo')} · «${(await texto(p.locator('#ficha-est'))).slice(0, 120)}» · chip «${await texto(p.locator('#chip-ruta'))}»`);
  } catch (e) { log('ERROR DEL GUION', e.message.split('\n')[0]); }
  await cerrar(T, () => {});
}
// C
for (const hora of (process.env.HORAS || '05:45,06:46,08:10,10:02,13:20,17:33,20:58,21:40').split(',')) {
  const T = await inicio(hora); const { p } = T;
  try {
    await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400);
    const n = await p.locator('#cercana .cn-fila').count(); const out = [];
    for (let i = 0; i < n; i++) {
      if ((await p.locator('#cercana').getAttribute('data-abierto')) !== 'true') { await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1300); }
      const fila = await texto(p.locator('#cercana .cn-fila').nth(i));
      await dedo(T, p.locator('#cercana .cn-fila').nth(i), `fila ${i + 1}`, { desplazar: false }); await espera(p, 1300);
      const ficha = await texto(p.locator('#ficha-est .proximo'));
      const a = (fila.match(/≈\s*(\d+)\s*min|llegando|Fuera[^+]*|dato por capturar|Ya no hay[^+]*/i) || [''])[0], b = (ficha.match(/≈\s*(\d+)\s*min|llegando|Fuera.*|Dato por capturar.*|Ya no hay.*/i) || [''])[0];
      out.push(`fila ${i + 1} «${fila.slice(0, 6).trim()} ${a}» ↔ ficha «${b.slice(0, 40)}» ${a.replace(/\s/g, '').toLowerCase() === b.replace(/\s/g, '').toLowerCase().slice(0, a.replace(/\s/g, '').length) ? 'igual' : 'DISTINTO'}`);
      await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 500);
    }
    log(`C · ${hora}: ${out.join(' · ')}`);
  } catch (e) { log(`C · ${hora}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 150)}`); await captura(p, `x12-error-${hora.replace(':', '')}`); }
  await cerrar(T, () => {});
}
