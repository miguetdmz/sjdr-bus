// D-80 · guion 06: ubicación. Quien la niega, quien nunca la da, quien está lejos de San Juan, GPS sin señal y quien se mueve.
//   DISPOSITIVO="Galaxy S24" node docs/evidencia/v09-fable/06-ubicacion.mjs
import { abrir, dedo, espera, visible, texto, revisar, cajas, encimados, captura, cerrar, bitacora, APP } from './lib.mjs';
const DISP = process.env.DISPOSITIVO || 'Galaxy S24';
const slug = DISP.replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
const { log } = bitacora(`06 · ubicación · ${DISP}`);
const FLOT = ['#barra', '#cercana .cn-caja', '#cercana-pill', '.leaflet-control-zoom', '#ubicame', '#chip-ruta', '#ficha-est', '#aviso-ubicacion', '#aviso-paradas'];
async function inicio(opc) {
  const T = await abrir({ dispositivo: DISP, hora: '11:55', corre: true, ...opc });
  await T.p.goto(APP); await T.p.waitForLoadState('networkidle'); await espera(T.p, 500);
  await dedo(T, T.p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(T.p, 500);
  return T;
}
const paso = async (T, titulo, fn) => { try { log(`-- ${titulo}`); await fn(); } catch (e) { log(`   ERROR DEL GUION: ${e.message.split('\n')[0].slice(0, 220)}`); await captura(T.p, `x06-${slug}-error-${Date.now() % 100000}`); } };

// A · niega el permiso
{
  const T = await inicio({ permiso: false }); const { p } = T;
  await paso(T, 'A · niega: pastilla, luego círculo «mi ubicación», luego Calcula', async () => {
    await dedo(T, p.locator('#cercana-pill'), 'pastilla', { desplazar: false }); await espera(p, 1200);
    log('   aviso:', await texto(p.locator('#aviso-ubicacion')), '| pastilla sigue:', await visible(p.locator('#cercana-pill'), 300));
    const c = await cajas(p, FLOT); log('   cajas:', JSON.stringify(c)); for (const e of encimados(c)) log('   ENCIMADO', e);
    await captura(p, `x06-${slug}-A1-negado`); await revisar(T, 'A1', { log, min44: false });
    await espera(p, 6000); log('   6 s después, aviso:', JSON.stringify(await texto(p.locator('#aviso-ubicacion'))), 'visible:', await visible(p.locator('#aviso-ubicacion'), 200));
    await dedo(T, p.locator('#ubicame'), 'mi ubicación', { desplazar: false }); await espera(p, 1000);
    log('   círculo → aviso:', await texto(p.locator('#aviso-ubicacion')));
    // con una ruta elegida y la ficha abierta, ¿dónde cae el aviso?
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 800);
    await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 1200);
    await dedo(T, p.locator('#cercana-pill'), 'pastilla', { desplazar: false }); await espera(p, 900);
    const c2 = await cajas(p, FLOT); for (const e of encimados(c2)) log('   con ruta: ENCIMADO', e);
    await captura(p, `x06-${slug}-A2-negado-con-ruta`);
    await dedo(T, p.locator('.parada-num').first(), 'una parada', { desplazar: false }); await espera(p, 700);
    await dedo(T, p.locator('#ubicame'), 'mi ubicación', { desplazar: false }); await espera(p, 900);
    const c3 = await cajas(p, FLOT); for (const e of encimados(c3)) log('   con ficha: ENCIMADO', e);
    log('   con ficha, aviso:', await texto(p.locator('#aviso-ubicacion')));
    await captura(p, `x06-${slug}-A3-negado-con-ficha`);
  });
  await cerrar(T, log);
}

// C · lejos de San Juan
for (const [nombre, ubic] of [['Querétaro capital (~50 km)', { latitude: 20.5888, longitude: -100.3899 }], ['Ciudad de México (~130 km)', { latitude: 19.4326, longitude: -99.1332 }], ['Tequisquiapan (~18 km)', { latitude: 20.5206, longitude: -99.8916 }], ['coordenada 0,0', { latitude: 0, longitude: 0 }], ['orilla: Palmillas (~12 km)', { latitude: 20.3020, longitude: -99.9120 }]]) {
  const T = await inicio({ permiso: true, ubicacion: ubic }); const { p } = T;
  const k = nombre.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
  await paso(T, `C · lejos: ${nombre}`, async () => {
    await espera(p, 1200);
    log('   cápsula:', await texto(p.locator('#cercana-cab')), '| pastilla:', await visible(p.locator('#cercana-pill'), 200));
    if (await visible(p.locator('#cercana-cab'), 500)) { await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400); log('   tablero:', await texto(p.locator('#cercana'))); }
    await captura(p, `x06-${slug}-C-${k}-tablero`); await revisar(T, `C-${k}`, { log, min44: false });
    await dedo(T, p.locator('#ubicame'), 'mi ubicación', { desplazar: false }); await espera(p, 1800);
    log('   círculo «mi ubicación» → aviso:', JSON.stringify(await texto(p.locator('#aviso-ubicacion'))), '| marcadores en el mapa a la vista:', await p.evaluate(() => [...document.querySelectorAll('.leaflet-marker-pane > *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; }).length));
    await captura(p, `x06-${slug}-C-${k}-mapa`);
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 800);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('centro', { delay: 20 }); await espera(p, 400);
    await dedo(T, p.locator('.calc-lugar').first(), 'Centro'); await espera(p, 1000);
    log('   Calcula desde ahí:', (await texto(p.locator('#modo-calcula'))).slice(0, 600));
    await captura(p, `x06-${slug}-C-${k}-calcula`); await revisar(T, `C-${k}-calcula`, { log, min44: false });
  });
  await cerrar(T, log);
}

// D · se mueve: cambia la ubicación a mitad de uso (del río al Centro)
{
  const T = await inicio({ permiso: true }); const { p } = T;
  await paso(T, 'D · se mueve 1,5 km con el tablero abierto', async () => {
    await espera(p, 1000);
    await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400);
    log('   antes:', await texto(p.locator('#cercana')));
    await T.ctx.setGeolocation({ latitude: 20.3889, longitude: -99.9960 });
    for (const s of [3, 8, 17]) { await espera(p, (s === 3 ? 3 : s === 8 ? 5 : 9) * 1000); log(`   +${s} s:`, (await texto(p.locator('#cercana'))).slice(0, 170)); }
    await captura(p, `x06-${slug}-D-movido`);
    await dedo(T, p.locator('#ubicame'), 'mi ubicación', { desplazar: false }); await espera(p, 2000);
    log('   tras tocar «mi ubicación»:', (await texto(p.locator('#cercana'))).slice(0, 170));
  });
  await cerrar(T, log);
}
