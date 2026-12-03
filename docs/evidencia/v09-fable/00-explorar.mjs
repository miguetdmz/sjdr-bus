// D-80 · guion 00: primer recorrido, a la hora REAL (madrugada), iPhone 13, usuario nuevo que nunca da ubicación.
// Sirve para conocer la app como la ve alguien que la abre por primera vez a deshoras.
import { abrir, dedo, espera, visible, texto, pagina, revisar, captura, cerrar, bitacora, APP } from './lib.mjs';
const { log } = bitacora('00 · explorar · iPhone 13 · hora real · sin ubicación');
const T = await abrir({ dispositivo: process.env.DISPOSITIVO || 'iPhone 13', hora: process.env.HORA || undefined });
const { p } = T;
const pre = process.env.PRE || 'x00';
let n = 0;
const foto = async (nombre) => { n++; await captura(p, `${pre}-${String(n).padStart(2, '0')}-${nombre}`); };
try {
  await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 600);
  log('hora de la app:', await p.evaluate(() => new Date().toString()));
  await foto('bienvenida'); await revisar(T, 'bienvenida', { log });
  log('BIENVENIDA:', await texto(p.locator('#bienvenida')));
  await dedo(T, p.locator('#bienvenida-cerrar'), 'cerrar bienvenida'); await espera(p, 500);
  await foto('primera'); await revisar(T, 'primera', { log });
  log('PRIMERA:', await pagina(p));
  // pastilla sin permiso (prompt → en Playwright sin permiso = denegado)
  await dedo(T, p.locator('#cercana-pill'), 'pastilla'); await espera(p, 1500);
  await foto('pastilla-sin-permiso'); await revisar(T, 'pastilla-sin-permiso', { log });
  log('TRAS PASTILLA:', await pagina(p));
  // menú
  await dedo(T, p.locator('#boton-menu'), 'menú'); await espera(p, 700);
  await foto('menu'); await revisar(T, 'menu', { log });
  log('MENU:', (await pagina(p)).slice(0, 1500));
  await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 1000);
  await foto('detalle-r1'); await revisar(T, 'detalle-r1', { log });
  log('DETALLE R1:', (await texto(p.locator('#ruta-elegida'))).slice(0, 2500));
  await dedo(T, p.locator('#cerrar-menu'), 'cerrar menú'); await espera(p, 1500);
  await foto('mapa-r1'); await revisar(T, 'mapa-r1', { log });
  log('MAPA R1:', await pagina(p));
  const hayIni = await visible(p.locator('.parada-num.inicio'), 1000);
  if (hayIni) { await dedo(T, p.locator('.parada-num.inicio'), 'parada inicio', { desplazar: false }); await espera(p, 800); await foto('ficha-parada'); await revisar(T, 'ficha-parada', { log }); log('FICHA:', await texto(p.locator('#ficha-est')));
    if (await visible(p.locator('#boton-formula'), 500)) { await dedo(T, p.locator('#boton-formula'), 'formula', { desplazar: false }); await espera(p, 500); await foto('ficha-formula'); log('FORMULA:', await texto(p.locator('#ficha-est'))); await revisar(T, 'ficha-formula', { log }); }
    if (await visible(p.locator('#boton-mueve'), 500)) { await dedo(T, p.locator('#boton-mueve'), 'mueve'); await espera(p, 500); await foto('ficha-mueve'); log('MUEVE:', await texto(p.locator('#ficha-est'))); await revisar(T, 'ficha-mueve', { log }); }
  }
  log('camiones en mapa:', await p.locator('.bus-mapa').count());
  // Calcula
  if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), 'cerrar ficha', { desplazar: false }); await espera(p, 400); }
  await dedo(T, p.locator('#boton-destino'), 'destino'); await espera(p, 900);
  await foto('calcula'); await revisar(T, 'calcula', { log });
  log('CALCULA:', await texto(p.locator('#modo-calcula')));
  await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('centro', { delay: 40 }); await espera(p, 600);
  await foto('calcula-centro'); await revisar(T, 'calcula-centro', { log });
  log('CALCULA centro:', await texto(p.locator('#modo-calcula')));
  log('HTML calcula:', (await p.locator('#calcula-contenedor').innerHTML()).replace(/<svg.*?<\/svg>/g, '<svg/>').slice(0, 5000));
} catch (e) { log('ERROR DEL GUION:', e.message.split('\n')[0]); await foto('error'); }
await cerrar(T, log);
