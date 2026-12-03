// D-80 · guion 05: recorrido completo en UN teléfono de la matriz D-78, girando a mitad de uso en cada estado.
// Desde cero, solo con toques. En cada estado: reglas del proyecto, desborde, cosas flotantes encimadas o fuera de la pantalla.
//   DISPOSITIVO="Galaxy S9+" node docs/evidencia/v09-fable/05-matriz.mjs        (HORA=11:55 por omisión, reloj corriendo)
import { abrir, dedo, espera, visible, texto, revisar, cajas, encimados, cerrar, bitacora, APP, CAP } from './lib.mjs';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
const DISP = process.env.DISPOSITIVO || 'iPhone 13';
const HORA = process.env.HORA || '11:55';
// VISTA=260x443 emula el ZOOM DE PÁGINA del navegador (p. ej. iPhone 13 a 150 % = 390/1.5 × 664/1.5): mismo motor, ventana más chica.
const VISTA = process.env.VISTA ? { width: +process.env.VISTA.split('x')[0], height: +process.env.VISTA.split('x')[1] } : undefined;
const slug = DISP.replace(/[^A-Za-z0-9]+/g, '').toLowerCase() + (VISTA ? `-zoom${VISTA.width}` : '');
const dir = join(CAP, 'matriz'); mkdirSync(dir, { recursive: true });
const { log } = bitacora(`05 · matriz · ${DISP} · ${HORA}`);
const T = await abrir({ dispositivo: DISP, hora: HORA, corre: true, vista: VISTA });
const { p } = T;
const V0 = p.viewportSize();
log(`vista ${V0.width}×${V0.height} · motor ${T.perfil.defaultBrowserType}`);
let n = 0;
const FLOTANTES = ['#barra', '#cercana .cn-caja', '#cercana-pill', '.leaflet-control-zoom', '#ubicame', '#chip-ruta', '#ficha-est', '#aviso-ubicacion', '#aviso-paradas', '#bienvenida'];
const menuAbierto = () => p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'));
async function estado(nombre, { min44 = false } = {}) {
  n++;
  const etq = `${String(n).padStart(2, '0')}-${nombre}`;
  const obs = await revisar(T, etq, { log, min44 });
  const v = p.viewportSize();
  if (!(await menuAbierto())) {
    const c = await cajas(p, FLOTANTES);
    for (const e of encimados(c)) { if (/#bienvenida/.test(e)) continue; obs.push(e); log(`   [${etq}] ENCIMADO ${e}`); }
    for (const [k, b] of Object.entries(c)) if (b.x < -1 || b.y < -1 || b.r > v.width + 1 || b.b > v.height + 1) { obs.push(k); log(`   [${etq}] FUERA DE PANTALLA ${k}: x ${b.x}..${b.r}, y ${b.y}..${b.b} en ${v.width}×${v.height}`); }
    // el pie legal (regla 4 y 6) debe seguir a la vista
    const pie = await cajas(p, ['#pie']);
    if (!pie['#pie']) log(`   [${etq}] PIE LEGAL no visible`);
    else for (const k of ['#ficha-est', '#chip-ruta', '#cercana .cn-caja']) if (c[k] && encimados({ a: c[k], b: pie['#pie'] }).length) log(`   [${etq}] PIE LEGAL tapado por ${k}`);
  }
  await p.screenshot({ path: join(dir, `${slug}-${etq}.jpg`), type: 'jpeg', quality: 70, scale: 'css' });
  return obs;
}
const girar = async (acostado) => { await p.setViewportSize(acostado ? { width: V0.height, height: V0.width } : V0); await espera(p, 900); };
async function conGiro(nombre, opc) {
  await estado(nombre, opc);
  await girar(true); await estado(`${nombre}-acostado`, opc);
  await girar(false); await estado(`${nombre}-de-vuelta`, opc);
}
const cerrarFicha = async () => { if (await visible(p.locator('#cerrar-ficha-est'), 300)) { const c = await cajas(p, ['#cerrar-ficha-est']); const b = c['#cerrar-ficha-est']; if (b && b.y < 0) log(`   ✕ de la ficha FUERA de la vista (y ${b.y}): la persona tiene que deslizar la ficha hacia arriba para cerrarla`); await p.locator('#ficha-est').evaluate((e) => { e.scrollTop = 0; }); await espera(p, 200); await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 400); } };
const cerrarMenu = async () => { if (await menuAbierto()) { await dedo(T, p.locator('#cerrar-menu'), '✕ menú', { desplazar: false }); await espera(p, 600); } };
const paso = async (titulo, fn) => { try { log(`-- ${titulo}`); await fn(); } catch (e) { log(`   ERROR DEL GUION en «${titulo}»: ${e.message.split('\n')[0].slice(0, 200)}`); n++; await p.screenshot({ path: join(dir, `${slug}-${String(n).padStart(2, '0')}-error.jpg`), type: 'jpeg', quality: 70, scale: 'css' }).catch(() => {}); await girar(false).catch(() => {}); } };

await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 500);
await paso('bienvenida (primera visita) y giro', async () => { await conGiro('bienvenida', { min44: true }); });
await paso('primera pantalla', async () => { await dedo(T, p.locator('#bienvenida-cerrar'), '✕ bienvenida', { desplazar: false }); await espera(p, 500); await conGiro('primera', { min44: true }); });
await paso('pastilla → cápsula → tablero', async () => {
  await T.ctx.grantPermissions(['geolocation']);
  await dedo(T, p.locator('#cercana-pill'), 'Activa tu ubicación', { desplazar: false }); await espera(p, 1500);
  log('   cápsula:', await texto(p.locator('#cercana-cab')));
  await conGiro('capsula', { min44: true });
  await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1500);
  log('   tablero:', await texto(p.locator('#cercana')));
  await conGiro('tablero', { min44: true });
});
await paso('fila del tablero → ruta + ficha de parada', async () => {
  await dedo(T, p.locator('#cercana .cn-fila').first(), 'fila 1 del tablero', { desplazar: false }); await espera(p, 1500);
  log('   ficha:', await texto(p.locator('#ficha-est')), '| chip:', await texto(p.locator('#chip-ruta')));
  await conGiro('tablero-ficha-parada', { min44: true });
  log('   tras girar, ficha:', (await texto(p.locator('#ficha-est'))).slice(0, 80), '| tablero abierto:', await p.locator('#cercana .cn-fila').count());
  await dedo(T, p.locator('#boton-formula'), '¿Cómo se calcula?'); await espera(p, 500);
  await conGiro('ficha-formula');
  await dedo(T, p.locator('#boton-mueve'), '¿Qué lo mueve?'); await espera(p, 500);
  await conGiro('ficha-formula-mueve');
  log('   ✕ de la ficha a la vista:', JSON.stringify(await cajas(p, ['#cerrar-ficha-est'])));
  await cerrarFicha();
});
await paso('camión del mapa', async () => {
  // se cierra el tablero como lo haría la persona para ver el mapa
  if (await p.locator('#cercana .cn-fila').count()) { await dedo(T, p.locator('#cercana-cab'), 'cápsula (cerrar)', { desplazar: false }); await espera(p, 900); }
  await estado('ruta-sin-ficha', { min44: true });
  if (!(await visible(p.locator('.bus-mapa'), 1500))) { log('   (no hay camión a la vista)'); return; }
  const g = await dedo(T, p.locator('.bus-mapa'), 'camión', { desplazar: false }); await espera(p, 900);
  log('   toque al camión cae en:', g.ok ? 'el camión' : `OTRA COSA: ${g.quien}`, '| ficha:', await texto(p.locator('#ficha-est')));
  await conGiro('ficha-camion', { min44: true });
  await cerrarFicha();
});
await paso('menú → detalle de la ruta, vuelta, lista', async () => {
  await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700);
  await conGiro('menu-detalle', { min44: true });
  await dedo(T, p.locator('#segmento label').nth(1), 'Vuelta'); await espera(p, 900);
  log('   vuelta:', (await texto(p.locator('#detalle-datos'))).slice(0, 200));
  await estado('menu-detalle-vuelta');
  await p.locator('#cuerpo').evaluate((e) => e.scrollTo(0, e.scrollHeight)); await espera(p, 300);
  await estado('menu-detalle-fondo', { min44: true });
  await dedo(T, p.locator('#cambiar-ruta'), 'Cambiar ruta'); await espera(p, 600);
  await conGiro('menu-tarjetas', { min44: true });
  await cerrarMenu();
});
await paso('Calcula: ejemplo → parada → ruta, con giro', async () => {
  await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 900);
  await conGiro('calcula-inicio', { min44: true });
  const ej = p.locator('#modo-calcula button', { hasText: 'Granjas Banthí → Centro' });
  await dedo(T, ej, 'ejemplo'); await espera(p, 1000);
  await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 600);
  await estado('calcula-rutas', { min44: true });
  const rutas = p.locator('button.calc-ruta:not(.no)');
  log('   rutas:', await rutas.count(), await texto(p.locator('.calc-rutas')));
  await dedo(T, rutas.first(), 'primera ruta'); await espera(p, 1200);
  log('   resultado:', (await texto(p.locator('#modo-calcula'))).slice(0, 700));
  await conGiro('calcula-resultado', { min44: true });
  // acostado: tocar el campo de destino (D-72 D: «Gira para escribir»)
  await girar(true);
  const quitar = p.locator('[data-acc="quitar"]');
  if (await visible(quitar, 500)) { await dedo(T, quitar, 'borrar destino'); await espera(p, 500); }
  await dedo(T, p.locator('#calc-destino'), 'campo destino (acostado)'); await espera(p, 700);
  log('   acostado, tras tocar el campo: foco en', await p.evaluate(() => document.activeElement?.id || document.activeElement?.tagName), '| placeholder:', await p.locator('#calc-destino').getAttribute('placeholder'), '| readonly:', await p.locator('#calc-destino').getAttribute('readonly'));
  await estado('calcula-campo-acostado', { min44: true });
  await girar(false);
  await cerrarMenu();
});
await paso('botón de paradas (OpenStreetMap)', async () => {
  await dedo(T, p.locator('#boton-paradas'), 'botón de paradas', { desplazar: false }); await espera(p, 1500);
  log('   aviso paradas:', await texto(p.locator('#aviso-paradas')), '| chip:', await texto(p.locator('#chip-ruta')));
  await conGiro('paradas-osm', { min44: true });
  await dedo(T, p.locator('#boton-paradas'), 'botón de paradas (apagar)', { desplazar: false }); await espera(p, 600);
});
await paso('círculo «mi ubicación»', async () => {
  await dedo(T, p.locator('#ubicame'), 'mi ubicación', { desplazar: false }); await espera(p, 1500);
  await estado('mi-ubicacion');
});
await cerrar(T, log);
