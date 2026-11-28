// D-80 · guion 13: botón «atrás» del navegador / del teléfono (Android) con cosas abiertas. Llega a la app desde otra página (como desde un enlace).
import { abrir, dedo, espera, texto, captura, cerrar, bitacora, APP } from './lib.mjs';
const { log } = bitacora('13 · atrás');
for (const disp of ['Pixel 7', 'iPhone 13']) {
  const T = await abrir({ dispositivo: disp, hora: '11:55', corre: false }); const { p } = T;
  try {
    await p.goto('about:blank'); await p.setContent('<a href="' + APP + '" style="font-size:40px">abrir SJDR Bus</a>'); // la «página de antes» (un chat, un buscador)
    await p.locator('a').click(); await p.waitForLoadState('networkidle'); await espera(p, 500);
    await dedo(T, p.locator('#bienvenida-rutas'), 'Elegir ruta'); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 800);
    await dedo(T, p.locator('.linea-paradas .parada-fila').nth(3), 'parada 4'); await espera(p, 900);
    log(`${disp} · antes: ficha «${(await texto(p.locator('#ficha-est'))).slice(0, 50)}» · entradas de historial ${await p.evaluate(() => history.length)}`);
    await p.goBack({ timeout: 5000 }).catch(() => {}); await espera(p, 800);
    const fuera = !/localhost:4331/.test(p.url());
    log(`${disp} · después de «atrás»: ${fuera ? 'SALIÓ de la app (volvió a la página anterior); no cerró la ficha ni el menú' : 'sigue en la app'} · url ${p.url().slice(0, 40)}`);
    await captura(p, `H-atras-${disp.replace(/[^A-Za-z0-9]+/g, '').toLowerCase()}`);
    if (fuera) { await p.goForward({ timeout: 5000 }).catch(() => {}); await p.waitForLoadState('networkidle').catch(() => {}); await espera(p, 1000); log(`${disp} · «adelante»: chip «${await texto(p.locator('#chip-ruta'))}» · ficha «${(await texto(p.locator('#ficha-est'))).slice(0, 40)}» · bienvenida ${await p.locator('#bienvenida').isVisible()}`); }
  } catch (e) { log(`${disp}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 200)}`); }
  await cerrar(T, () => {});
}
