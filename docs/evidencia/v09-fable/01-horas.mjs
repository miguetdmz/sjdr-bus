// D-80 · guion 01: horas límite. iPhone 13 (WebKit), con ubicación concedida (Centro de la maqueta), hora FIJA.
// En cada hora: R1 ida → parada de inicio (ficha) → camión (si hay) → tablero «Tu parada más cercana» → Calcula (ejemplo Pedregoso → Centro).
// Busca: «≈ 0 min», tiempos sin ESTIMADO, el mismo dato distinto en dos lugares, camión en el mapa con «fuera de horario».
//   HORAS="07:09,22:03" node docs/evidencia/v09-fable/01-horas.mjs
import { abrir, dedo, espera, visible, texto, revisar, captura, cerrar, bitacora, APP } from './lib.mjs';
const HORAS = (process.env.HORAS || '07:09,05:35,05:29,05:30,21:59,22:00,22:03,22:15,00:10').split(',');
const DISP = process.env.DISPOSITIVO || 'iPhone 13';
const PARADA = process.env.PARADA || '1'; // orden de la parada que se toca en la lista
const { log } = bitacora(`01 · horas límite · ${DISP}`);
for (const hora of HORAS) {
  const T = await abrir({ dispositivo: DISP, hora, corre: false, permiso: true });
  const { p } = T;
  const pre = `x01-${hora.replace(':', '')}`;
  log(`\n== ${hora}`);
  try {
    await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 500);
    await dedo(T, p.locator('#bienvenida-cerrar'), 'cerrar bienvenida'); await espera(p, 600);
    // tablero primero (primera pantalla con ubicación)
    if (await visible(p.locator('#cercana .cn-caja'), 2500)) {
      log('  cápsula:', await texto(p.locator('#cercana-cab')));
      await revisar(T, 'cápsula', { log, min44: false });
      await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400);
      log('  tablero:', await texto(p.locator('#cercana')));
      await revisar(T, 'tablero', { log, min44: false });
      await captura(p, `${pre}-tablero`);
      await dedo(T, p.locator('#cercana-cab'), 'cápsula (cerrar)', { desplazar: false }); await espera(p, 800);
    } else log('  (no salió la cápsula)');
    await dedo(T, p.locator('#boton-menu'), 'menú'); await espera(p, 600);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 900);
    log('  detalle (pie):', (await texto(p.locator('#detalle-datos'))).slice(-260));
    await dedo(T, p.locator(`.linea-paradas .parada-fila[data-orden="${PARADA}"]`), `parada ${PARADA} de la lista`); await espera(p, 1200);
    log('  ficha parada:', await texto(p.locator('#ficha-est')));
    await revisar(T, 'ficha parada', { log, min44: false });
    await captura(p, `${pre}-ficha-parada`);
    const buses = await p.locator('.bus-mapa').count();
    log('  camiones en el mapa:', buses);
    if (buses) {
      if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), 'cerrar ficha', { desplazar: false }); await espera(p, 500); }
      const g = await dedo(T, p.locator('.bus-mapa'), 'camión', { desplazar: false }); await espera(p, 800);
      log('  toque al camión cae en:', g.ok ? 'el camión' : g.quien);
      log('  ficha camión:', await texto(p.locator('#ficha-est')), '| aria:', await p.locator('#ficha-est .cam').getAttribute('aria-label').catch(() => ''));
      await revisar(T, 'ficha camión', { log, min44: false });
      await captura(p, `${pre}-ficha-camion`);
    }
    if (await visible(p.locator('#cerrar-ficha-est'), 300)) { await dedo(T, p.locator('#cerrar-ficha-est'), 'cerrar ficha', { desplazar: false }); await espera(p, 500); }
    await dedo(T, p.locator('#boton-destino'), 'destino', { desplazar: false }); await espera(p, 900);
    const ej = p.locator('#modo-calcula button', { hasText: 'Pedregoso → Centro' });
    if (await visible(ej, 1000)) {
      await dedo(T, ej, 'ejemplo Pedregoso → Centro'); await espera(p, 1200);
      log('  calcula (ejemplo):', (await texto(p.locator('#modo-calcula'))).slice(0, 900));
      await revisar(T, 'calcula ejemplo', { log, min44: false });
      await captura(p, `${pre}-calcula`);
    } else log('  (no hay ejemplo Pedregoso → Centro):', (await texto(p.locator('#modo-calcula'))).slice(0, 300));
  } catch (e) { log('  ERROR DEL GUION:', e.message.split('\n')[0]); await captura(p, `${pre}-error`); }
  await cerrar(T, log);
}
