// D-80 · guion 07: computadora (Chromium) a 1280×800 y 1024×700, con ratón; después solo con teclado; y cambiando el tamaño de la ventana.
//   node docs/evidencia/v09-fable/07-compu.mjs
import { abrir, dedo, espera, visible, texto, revisar, cajas, encimados, captura, cerrar, bitacora, APP, chromium } from './lib.mjs';
const { log } = bitacora('07 · computadora');
const FLOT = ['#barra', '#cercana .cn-caja', '#cercana-pill', '.leaflet-control-zoom', '#ubicame', '#chip-ruta', '#ficha-est', '#aviso-ubicacion', '#aviso-paradas', '#hoja'];
const paso = async (T, titulo, fn) => { try { log(`-- ${titulo}`); await fn(); } catch (e) { log(`   ERROR DEL GUION: ${e.message.split('\n')[0].slice(0, 220)}`); await captura(T.p, `x07-error-${Date.now() % 100000}`); } };
async function estado(T, nombre, pre) {
  const { p } = T;
  await revisar(T, nombre, { log, min44: false });
  const c = await cajas(p, FLOT); const v = p.viewportSize();
  for (const e of encimados(c)) log(`   [${nombre}] ENCIMADO ${e}`);
  for (const [k, b] of Object.entries(c)) if (b.x < -1 || b.y < -1 || b.r > v.width + 1 || b.b > v.height + 1) log(`   [${nombre}] FUERA DE PANTALLA ${k}: x ${b.x}..${b.r}, y ${b.y}..${b.b}`);
  await captura(p, `${pre}-${nombre}`);
}
for (const vista of [{ width: 1280, height: 800 }, { width: 1024, height: 700 }]) {
  const pre = `x07-${vista.width}`;
  const T = await abrir({ dispositivo: 'Desktop Chrome', vista, hora: '11:55', corre: true, motor: chromium }); const { p } = T;
  log(`\n== ${vista.width}×${vista.height}`);
  await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 500);
  await paso(T, 'bienvenida y primera', async () => {
    await estado(T, 'bienvenida', pre);
    await dedo(T, p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(p, 500);
    log('   primera:', await texto(p.locator('body')));
    await estado(T, 'primera', pre);
  });
  await paso(T, 'pastilla → tablero; menú con el tablero abierto', async () => {
    await T.ctx.grantPermissions(['geolocation']);
    await dedo(T, p.locator('#cercana-pill'), 'pastilla', { desplazar: false }); await espera(p, 1500);
    await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1500);
    await estado(T, 'tablero', pre);
    await dedo(T, p.locator('#cercana .cn-fila').first(), 'fila 1', { desplazar: false }); await espera(p, 1500);
    await estado(T, 'fila-ficha', pre);
    log('   tras la fila:', (await texto(p.locator('#ficha-est'))).slice(0, 80), '| menú abierto:', await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada')));
    await dedo(T, p.locator('#boton-formula'), '¿Cómo se calcula?'); await espera(p, 400);
    await dedo(T, p.locator('#boton-mueve'), '¿Qué lo mueve?'); await espera(p, 400);
    await estado(T, 'ficha-explicaciones', pre);
    await p.locator('#ficha-est').evaluate((e) => { e.scrollTop = 0; });
    await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 400);
  });
  await paso(T, 'menú flotante: detalle, camión, Calcula', async () => {
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700);
    await estado(T, 'menu-detalle', pre);
    if (await visible(p.locator('.bus-mapa'), 800)) {
      const g = await dedo(T, p.locator('.bus-mapa'), 'camión', { desplazar: false }); await espera(p, 800);
      log('   clic al camión cae en:', g.ok ? 'el camión' : `OTRA COSA: ${g.quien}`, '|', (await texto(p.locator('#ficha-est'))).slice(0, 90));
      await estado(T, 'menu-y-ficha-camion', pre);
    }
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 800);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('hospital general', { delay: 20 }); await espera(p, 400);
    await dedo(T, p.locator('.calc-lugar').first(), 'lugar'); await espera(p, 900);
    if (await visible(p.locator('.calc-parada'), 600)) { await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 500); const r = p.locator('button.calc-ruta:not(.no)'); if (await r.count()) { await dedo(T, r.first(), 'ruta'); await espera(p, 1000); } }
    log('   Calcula:', (await texto(p.locator('#modo-calcula'))).slice(0, 500));
    await estado(T, 'calcula', pre);
  });
  await paso(T, 'cambiar el tamaño de la ventana a mitad de uso', async () => {
    for (const v of [{ width: 760, height: 700 }, { width: 1024, height: 480 }, { width: 500, height: 400 }, vista]) {
      await p.setViewportSize(v); await espera(p, 900);
      await estado(T, `ventana-${v.width}x${v.height}`, pre);
    }
  });
  await cerrar(T, log);
}

// Solo teclado (1280×800): Tab, Enter, Escape
{
  const T = await abrir({ dispositivo: 'Desktop Chrome', vista: { width: 1280, height: 800 }, hora: '11:55', corre: true, motor: chromium }); const { p } = T;
  log('\n== solo teclado, 1280×800');
  await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 500);
  const foco = () => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'BODY'; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const dentroDe = e.closest('#bienvenida') ? 'bienvenida' : e.closest('#hoja') ? 'menú' : e.closest('#barra') ? 'barra' : e.closest('.leaflet-container') ? 'mapa' : e.closest('#ficha-est') ? 'ficha' : e.closest('#cercana') ? 'cercana' : e.closest('#pie') ? 'pie' : '?'; return `${dentroDe}: ${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''} «${(e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').slice(0, 30)}» ${r.width ? '' : '(SIN TAMAÑO)'} contorno:${cs.outlineStyle}/${cs.outlineWidth}${cs.boxShadow !== 'none' ? '+sombra' : ''} visible:${r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth}`; });
  await paso(T, 'bienvenida abierta: ¿a dónde va el Tab? (el foco debería quedarse en el diálogo)', async () => {
    log('   foco al cargar:', await foco());
    const visto = [];
    for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); visto.push(await foco()); }
    visto.forEach((v, i) => log(`   Tab ${i + 1}: ${v}`));
    await p.keyboard.press('Escape'); await espera(p, 400);
    log('   Escape cierra la bienvenida:', !(await visible(p.locator('#bienvenida'), 300)));
    if (await visible(p.locator('#bienvenida'), 300)) { await p.locator('#bienvenida-cerrar').focus(); await p.keyboard.press('Enter'); await espera(p, 400); log('   Enter en ✕ cierra la bienvenida:', !(await visible(p.locator('#bienvenida'), 300))); }
  });
  await paso(T, 'elegir la R1 solo con teclado, abrir una parada y cerrar', async () => {
    await p.locator('#boton-menu').focus(); await p.keyboard.press('Enter'); await espera(p, 700);
    log('   menú abierto con Enter:', await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada')), '| foco:', await foco());
    const visto = [];
    for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); visto.push(await foco()); }
    visto.forEach((v, i) => log(`   Tab ${i + 1}: ${v}`));
    await p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]').focus(); await p.keyboard.press('Enter'); await espera(p, 900);
    log('   R1 con Enter:', await texto(p.locator('#encabezado-ruta')), '| foco:', await foco());
    await captura(p, 'x07-teclado-r1');
    await p.locator('#segmento input[value="vuelta"]').focus().catch(() => {}); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Space'); await espera(p, 700);
    log('   sentido con teclado:', await p.locator('#segmento input:checked').getAttribute('value'), '| foco:', await foco());
    await p.locator('.linea-paradas .parada-fila').nth(2).focus(); await p.keyboard.press('Enter'); await espera(p, 900);
    log('   parada 3 con Enter → ficha:', (await texto(p.locator('#ficha-est'))).slice(0, 70), '| foco:', await foco());
    await p.keyboard.press('Escape'); await espera(p, 400);
    log('   Escape: ficha abierta', await visible(p.locator('#ficha-est'), 200), '| menú abierto', await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada')));
    await p.keyboard.press('Escape'); await espera(p, 400);
    log('   2.º Escape: ficha abierta', await visible(p.locator('#ficha-est'), 200), '| menú abierto', await p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada')));
    // paradas del mapa y camión con teclado
    const enMapa = await p.evaluate(() => ({ paradasTab: [...document.querySelectorAll('.parada-num')].filter((e) => e.tabIndex >= 0).length, paradas: document.querySelectorAll('.parada-num').length, busTab: [...document.querySelectorAll('.bus-mapa')].filter((e) => e.tabIndex >= 0).length, buses: document.querySelectorAll('.bus-mapa').length }));
    log('   en el mapa, alcanzables con Tab:', JSON.stringify(enMapa));
  });
  await cerrar(T, log);
}
