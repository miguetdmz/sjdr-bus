// D-80 · guion 02: estudiante con prisa (toques rápidos y dobles), botón «atrás», recargar a mitad de flujo y sin red.
//   DISPOSITIVO="Pixel 7" node docs/evidencia/v09-fable/02-prisa-atras-red.mjs
import { abrir, dedo, toque, espera, visible, texto, revisar, cajas, captura, cerrar, bitacora, APP } from './lib.mjs';
const DISP = process.env.DISPOSITIVO || 'Pixel 7';
const slug = DISP.replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
const { log } = bitacora(`02 · prisa, atrás, recargar, sin red · ${DISP}`);
const centro = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; };
const estadoApp = (p) => p.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const vis = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 0;
  return {
    menu: !q('#hoja').classList.contains('cerrada'), ariaMenu: q('#boton-menu').getAttribute('aria-expanded'), velo: vis(q('#velo')),
    bienvenida: vis(q('#bienvenida')), chip: vis(q('#chip-ruta')) ? q('#chip-ruta').innerText.replace(/\s+/g, ' ') : '', ficha: vis(q('#ficha-est')) ? q('#ficha-est').innerText.replace(/\s+/g, ' ').slice(0, 70) : '',
    sentido: q('#segmento input:checked')?.value, rutaElegida: vis(q('#ruta-elegida')), enc: q('#encabezado-ruta')?.innerText.replace(/\s+/g, ' '),
    lineas: document.querySelectorAll('.leaflet-overlay-pane path').length, paradas: document.querySelectorAll('.parada-num').length, buses: document.querySelectorAll('.bus-mapa').length,
    capsula: vis(q('#cercana .cn-caja')), pastilla: vis(q('#cercana-pill')), abierto: q('#cercana')?.dataset.abierto, filas: document.querySelectorAll('#cercana .cn-fila').length,
    paradasOSM: q('#boton-paradas').getAttribute('aria-pressed'), animando: document.getAnimations().filter((a) => a.playState === 'running' && !(a.effect?.getComputedTiming?.().iterations === Infinity)).length,
    url: location.href,
  };
});
async function inicio(opc = {}) {
  const T = await abrir({ dispositivo: DISP, hora: '11:55', corre: true, ...opc });
  await T.p.goto(APP); await T.p.waitForLoadState('networkidle'); await espera(T.p, 500);
  return T;
}
const paso = async (T, titulo, fn) => { try { log(`-- ${titulo}`); await fn(); } catch (e) { log(`   ERROR DEL GUION: ${e.message.split('\n')[0].slice(0, 220)}`); await captura(T.p, `x02-${slug}-error-${Date.now() % 100000}`); } };

// ── P1 · prisa
{
  const T = await inicio({ permiso: true }); const { p } = T;
  await paso(T, 'doble toque en «Elegir ruta» de la bienvenida', async () => {
    const c = await centro(p, '#bienvenida-rutas'); await toque(T, c.x, c.y); await toque(T, c.x, c.y); await espera(p, 900);
    log('   ', JSON.stringify(await estadoApp(p))); await captura(p, `x02-${slug}-p1-doble-elegir`);
  });
  await paso(T, 'doble toque en la tarjeta R1', async () => {
    const e = await estadoApp(p);
    if (!e.menu) { await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600); }
    if (e.rutaElegida) { await dedo(T, p.locator('#cambiar-ruta'), 'Cambiar ruta'); await espera(p, 400); }
    const c = await centro(p, '#tarjetas .tarjeta-ruta[data-ruta="U-001"]'); await toque(T, c.x, c.y); await espera(p, 60); await toque(T, c.x, c.y); await espera(p, 1200);
    log('   ', JSON.stringify(await estadoApp(p))); await captura(p, `x02-${slug}-p1-doble-tarjeta`);
  });
  await paso(T, 'ida/vuelta 11 toques seguidos (termina en vuelta)', async () => {
    const a = await centro(p, '#segmento label:nth-child(1)'), b = await centro(p, '#segmento label:nth-child(2)');
    for (let i = 0; i < 11; i++) { const c = i % 2 === 0 ? b : a; await toque(T, c.x, c.y); await espera(p, 40); }
    await espera(p, 1500);
    const e = await estadoApp(p); log('   ', JSON.stringify(e));
    log('   detalle:', (await texto(p.locator('#detalle-datos'))).slice(0, 120));
    await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 1200);
    const e2 = await estadoApp(p); log('   mapa:', JSON.stringify({ chip: e2.chip, sentido: e2.sentido, lineas: e2.lineas, paradas: e2.paradas, buses: e2.buses }));
    await captura(p, `x02-${slug}-p1-sentido-rapido`);
    if (e2.sentido === 'vuelta' && !/Vuelta/.test(e2.chip)) log('   !! el aviso del mapa no dice Vuelta');
  });
  await paso(T, 'abrir/cerrar el menú 12 veces seguidas', async () => {
    const a = await centro(p, '#boton-menu');
    for (let i = 0; i < 12; i++) { const e = await estadoApp(p); if (e.menu) { const c = await centro(p, '#cerrar-menu'); await toque(T, c.x, c.y); } else await toque(T, a.x, a.y); await espera(p, 50); }
    await espera(p, 1200);
    const e = await estadoApp(p); log('   ', JSON.stringify({ menu: e.menu, aria: e.ariaMenu, velo: e.velo, chip: e.chip }));
    if (String(e.menu) !== e.ariaMenu || e.velo !== e.menu) log('   !! estado del menú inconsistente');
    if (e.menu) { await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 700); }
  });
  await paso(T, 'cápsula: 7 toques seguidos mientras se reacomoda', async () => {
    const e0 = await estadoApp(p); log('   antes:', JSON.stringify({ capsula: e0.capsula, pastilla: e0.pastilla }));
    const c = await centro(p, '#cercana-cab');
    for (let i = 0; i < 7; i++) { await toque(T, c.x, c.y); await espera(p, 90); }
    await espera(p, 2500);
    const e = await estadoApp(p); log('   después:', JSON.stringify({ abierto: e.abierto, filas: e.filas, animando: e.animando }), '|', await texto(p.locator('#cercana')));
    await captura(p, `x02-${slug}-p1-capsula-rapida`);
    const cj = await cajas(p, ['#cercana .cn-caja', '.leaflet-control-zoom', '#ubicame']); log('   cajas:', JSON.stringify(cj));
    // tocar una fila justo al abrir (durante la entrada escalonada)
    if (e.abierto !== 'true') { await toque(T, c.x, c.y); } else { await toque(T, c.x, c.y); await espera(p, 700); await toque(T, c.x, c.y); }
    await espera(p, 120);
    const f = await centro(p, '#cercana .cn-fila');
    if (f) { await toque(T, f.x, f.y); await espera(p, 1500); const e3 = await estadoApp(p); log('   toque a la fila durante la entrada:', JSON.stringify({ chip: e3.chip, ficha: e3.ficha, abierto: e3.abierto })); await captura(p, `x02-${slug}-p1-fila-durante-entrada`); }
  });
  await paso(T, 'parada y camión, uno tras otro sin esperar', async () => {
    const e = await estadoApp(p);
    if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 400); }
    if (e.abierto === 'true') { await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 800); }
    const bus = await centro(p, '.bus-mapa'), par = await centro(p, '.parada-num');
    log('   camión en', JSON.stringify(bus), 'parada en', JSON.stringify(par));
    if (par) { await toque(T, par.x, par.y); await espera(p, 80); }
    if (bus) { await toque(T, bus.x, bus.y); await espera(p, 80); }
    if (par) { await toque(T, par.x, par.y); }
    await espera(p, 1200);
    log('   ', JSON.stringify(await estadoApp(p))); await captura(p, `x02-${slug}-p1-parada-camion`);
    await revisar(T, 'p1-parada-camion', { log, min44: false });
  });
  await paso(T, 'botón de paradas: 5 toques seguidos (termina encendido)', async () => {
    if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 400); }
    const c = await centro(p, '#boton-paradas');
    for (let i = 0; i < 5; i++) { await toque(T, c.x, c.y); await espera(p, 60); }
    await espera(p, 1500);
    const e = await estadoApp(p);
    log('   ', JSON.stringify({ paradasOSM: e.paradasOSM, chip: e.chip, aviso: await texto(p.locator('#aviso-paradas')), marcadoresOSM: await p.locator('.parada-toque').count() }));
    await captura(p, `x02-${slug}-p1-paradas-rapido`);
    if (e.paradasOSM === 'true') { await toque(T, c.x, c.y); await espera(p, 500); }
  });
  await paso(T, 'doble toque sobre el mapa (¿se acerca?) y sobre «mi ubicación» ×4', async () => {
    const z0 = await p.evaluate(() => document.querySelector('.leaflet-proxy')?.style.transform || '');
    const v = p.viewportSize(); await toque(T, v.width / 2, v.height * 0.6); await espera(p, 70); await toque(T, v.width / 2, v.height * 0.6); await espera(p, 900);
    const z1 = await p.evaluate(() => document.querySelector('.leaflet-proxy')?.style.transform || '');
    log('   doble toque en el mapa cambia el zoom:', z0 !== z1, '| ficha:', (await estadoApp(p)).ficha);
    const c = await centro(p, '#ubicame'); for (let i = 0; i < 4; i++) { await toque(T, c.x, c.y); await espera(p, 80); }
    await espera(p, 1500); log('   ', JSON.stringify(await estadoApp(p)), '| aviso:', await texto(p.locator('#aviso-ubicacion')));
  });
  await paso(T, 'Calcula con prisa: escribir y tocar de inmediato; parada ×5; ruta ×2', async () => {
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 500);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('cen', { delay: 5 });
    await espera(p, 150);
    const l = await centro(p, '.calc-lugar'); if (l) { await toque(T, l.x, l.y); await toque(T, l.x, l.y); }
    await espera(p, 900);
    log('   tras doble toque al lugar:', (await texto(p.locator('#modo-calcula'))).slice(0, 300));
    if (await visible(p.locator('.calc-parada'), 800)) {
      const c = await centro(p, '.calc-parada'); for (let i = 0; i < 5; i++) { await toque(T, c.x, c.y); await espera(p, 70); } await espera(p, 800);
      log('   parada ×5 → rutas a la vista:', await p.locator('button.calc-ruta').count(), '| clase:', await p.locator('.calc-parada').getAttribute('class'));
      const r = await centro(p, 'button.calc-ruta'); if (r) { await toque(T, r.x, r.y); await espera(p, 60); await toque(T, r.x, r.y); await espera(p, 1200); }
      log('   ruta ×2:', (await texto(p.locator('#modo-calcula'))).slice(0, 500)); await captura(p, `x02-${slug}-p1-calcula-rapido`);
      await revisar(T, 'p1-calcula', { log, min44: false });
    }
  });
  await cerrar(T, log);
}

// ── P2 · atrás y P3 · recargar
{
  const T = await inicio({ permiso: true }); const { p } = T;
  await paso(T, 'elegir R1 vuelta, abrir una parada y RECARGAR', async () => {
    await dedo(T, p.locator('#bienvenida-rutas'), 'Elegir ruta'); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 800);
    await dedo(T, p.locator('#segmento label').nth(1), 'Vuelta'); await espera(p, 800);
    await dedo(T, p.locator('.linea-paradas .parada-fila').nth(4), 'parada 5'); await espera(p, 1000);
    log('   antes de recargar:', JSON.stringify(await estadoApp(p)));
    await p.reload(); await p.waitForLoadState('networkidle'); await espera(p, 1200);
    const e = await estadoApp(p); log('   después de recargar:', JSON.stringify(e)); await captura(p, `x02-${slug}-p3-recargado`);
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
    log('   menú tras recargar:', (await texto(p.locator('#modo-rutas'))).slice(0, 160)); await captura(p, `x02-${slug}-p3-menu-recargado`);
    await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 500);
  });
  await paso(T, 'Calcula con resultado y RECARGAR', async () => {
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 700);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('centro', { delay: 20 }); await espera(p, 400);
    await dedo(T, p.locator('.calc-lugar').first(), 'Centro'); await espera(p, 800);
    log('   con ubicación concedida, resultado:', (await texto(p.locator('#modo-calcula'))).slice(0, 400));
    await p.reload(); await p.waitForLoadState('networkidle'); await espera(p, 1000);
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 700);
    log('   Calcula tras recargar:', (await texto(p.locator('#modo-calcula'))).slice(0, 200));
  });
  await paso(T, 'botón «atrás» del navegador con una ruta y una ficha abiertas', async () => {
    await p.locator('#cerrar-menu').click().catch(() => {});
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
    const card = p.locator('#lista-recientes .tarjeta-ruta, #tarjetas .tarjeta-ruta[data-ruta="U-001"]').first();
    await dedo(T, card, 'R1'); await espera(p, 800);
    const antes = await estadoApp(p); log('   antes:', antes.url, '| historial:', await p.evaluate(() => history.length));
    const r = await p.goBack({ timeout: 4000 }).catch((e) => `error: ${e.message.split('\n')[0]}`);
    await espera(p, 800);
    log('   después de «atrás»: url =', p.url(), '| respuesta:', r === null ? 'null (no hay página anterior)' : typeof r === 'string' ? r : 'navegó');
    await captura(p, `x02-${slug}-p2-atras`).catch(() => {});
    if (/localhost/.test(p.url())) log('   estado:', JSON.stringify(await estadoApp(p)));
  });
  await cerrar(T, log);
}

// ── P4 · sin red a mitad de uso (modo avión después de cargar), con el service worker permitido
{
  const T = await inicio({ permiso: true, extra: { serviceWorkers: 'allow' } }); const { p } = T;
  await paso(T, 'cargar, esperar al service worker, cortar la red y seguir usando', async () => {
    await dedo(T, p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(p, 2500);
    log('   service worker:', await p.evaluate(async () => { const r = await navigator.serviceWorker?.getRegistration(); return r ? `registrado (${r.active ? 'activo' : 'sin activar'})` : 'NO registrado'; }));
    await T.ctx.setOffline(true);
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-014"]'), 'R14'); await espera(p, 1000);
    log('   sin red, R14:', (await texto(p.locator('#detalle-datos'))).slice(0, 160));
    await dedo(T, p.locator('.linea-paradas .parada-fila').nth(2), 'parada 3'); await espera(p, 900);
    log('   sin red, ficha:', await texto(p.locator('#ficha-est')));
    if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 300); }
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 700);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('central', { delay: 20 }); await espera(p, 400);
    await dedo(T, p.locator('.calc-lugar').first(), 'Central'); await espera(p, 900);
    log('   sin red, Calcula:', (await texto(p.locator('#modo-calcula'))).slice(0, 300));
    await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 400);
    await dedo(T, p.locator('#boton-paradas'), 'paradas', { desplazar: false }); await espera(p, 1200);
    log('   sin red, paradas OSM:', await texto(p.locator('#aviso-paradas')), '| marcadores', await p.locator('.parada-toque').count());
    await captura(p, `x02-${slug}-p4-sin-red`); await revisar(T, 'p4-sin-red', { log, min44: false });
    const r = await p.reload({ timeout: 8000 }).then(() => 'recargó').catch((e) => `NO recarga: ${e.message.split('\n')[0].slice(0, 120)}`);
    await espera(p, 1500);
    log('   recargar SIN red:', r, '|', (await p.evaluate(() => document.body?.innerText.replace(/\s+/g, ' ').slice(0, 200)).catch(() => 'sin página')));
    await captura(p, `x02-${slug}-p4-recarga-sin-red`).catch(() => {});
    if (r === 'recargó') { const e = await estadoApp(p).catch(() => null); log('   estado:', JSON.stringify(e)); if (e && !e.menu) { await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }).catch(() => {}); await espera(p, 600); log('   tarjetas tras recargar sin red:', await p.locator('#tarjetas .tarjeta-ruta').count()); } }
    await T.ctx.setOffline(false);
  });
  await cerrar(T, log);
}
