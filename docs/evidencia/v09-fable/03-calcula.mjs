// D-80 · guion 03: «Calcula tu ruta» como usuario nuevo, y textos raros en la búsqueda.
//   DISPOSITIVO="Galaxy S9+" node docs/evidencia/v09-fable/03-calcula.mjs
import { abrir, dedo, espera, visible, texto, revisar, captura, cerrar, bitacora, medir, APP } from './lib.mjs';
const DISP = process.env.DISPOSITIVO || 'iPhone 13';
const HORA = process.env.HORA || '11:55';
const { log } = bitacora(`03 · Calcula · ${DISP} · ${HORA}`);
const pre = `x03-${DISP.replace(/[^A-Za-z0-9]+/g, '').toLowerCase()}`;

async function inicio(opc = {}) {
  const T = await abrir({ dispositivo: DISP, hora: HORA, corre: false, ...opc });
  await T.p.goto(APP); await T.p.waitForLoadState('networkidle'); await espera(T.p, 400);
  await dedo(T, T.p.locator('#bienvenida-cerrar'), 'cerrar bienvenida'); await espera(T.p, 500);
  return T;
}
const calc = (p) => texto(p.locator('#modo-calcula'));

// ── A · usuario que NUNCA da ubicación: escribe un destino sin decir de dónde sale
{
  log('\n== A · sin ubicación: destino «hospital» sin elegir salida');
  const T = await inicio(); const { p } = T;
  try {
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 900);
    await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('hospital', { delay: 30 }); await espera(p, 500);
    log('  lista:', await calc(p));
    await dedo(T, p.locator('.calc-lugar').first(), 'primer lugar'); await espera(p, 900);
    log('  tras elegir destino SIN salida:', await calc(p));
    await captura(p, `${pre}-A1-destino-sin-salida`); await revisar(T, 'A1', { log });
    // toca «Usar mi ubicación» (sin permiso → denegado)
    await dedo(T, p.locator('[data-acc="gps"]'), 'Usar mi ubicación'); await espera(p, 1500);
    log('  tras «Usar mi ubicación» (negada):', await calc(p));
    await captura(p, `${pre}-A2-gps-negado`); await revisar(T, 'A2', { log });
    // «Salgo de otro lugar»
    await dedo(T, p.locator('[data-acc="otro"]'), 'Salgo de otro lugar'); await espera(p, 800);
    log('  tras «Salgo de otro lugar»:', await calc(p));
    await captura(p, `${pre}-A3-otro`);
    const campoSalida = p.locator('.calc-campo.salida input');
    if (await visible(campoSalida, 800)) {
      await dedo(T, campoSalida, 'campo salida'); await p.keyboard.type('pedregoso', { delay: 30 }); await espera(p, 500);
      log('  lista salida:', await calc(p));
      await captura(p, `${pre}-A4-salida-lista`);
      const lug = p.locator('.calc-campo.salida ~ .calc-lugares .calc-lugar, .calc-salida .calc-lugar');
      log('  lugares de salida:', await lug.count());
      if (await lug.count()) { await dedo(T, lug.first(), 'primer lugar de salida'); await espera(p, 900); }
      log('  tras elegir salida:', await calc(p));
      await captura(p, `${pre}-A5-con-salida`); await revisar(T, 'A5', { log });
      if (await visible(p.locator('.calc-parada'), 800)) {
        await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 600);
        log('  rutas de la parada:', await texto(p.locator('.calc-rutas')));
        await captura(p, `${pre}-A6-rutas`); await revisar(T, 'A6', { log });
        const rutas = p.locator('button.calc-ruta');
        const n = await rutas.count();
        for (let i = 0; i < n; i++) log(`   ruta ${i}: «${await texto(rutas.nth(i))}» clase=${await rutas.nth(i).getAttribute('class')}`);
        for (let i = 0; i < Math.min(n, 6); i++) {
          const r = p.locator('button.calc-ruta').nth(i);
          const nom = await texto(r);
          await dedo(T, r, `ruta ${i}`); await espera(p, 1100);
          log(`  ► ruta «${nom.slice(0, 30)}»:`, (await calc(p)).slice(0, 1400));
          await captura(p, `${pre}-A7-ruta-${i}`); await revisar(T, `A7-${i}`, { log });
          // «Ver en el mapa»
          if (i === 0) {
            const ver = p.locator('#modo-calcula button, #modo-calcula a', { hasText: 'Ver en el mapa' });
            if (await visible(ver, 500)) { await dedo(T, ver, 'Ver en el mapa'); await espera(p, 1500); log('  «Ver en el mapa»:', (await texto(p.locator('body'))).slice(0, 500)); await captura(p, `${pre}-A8-ver-mapa`); await revisar(T, 'A8', { log });
              // volver a Calcula: ¿sigue el resultado?
              await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 900);
              log('  al volver a Calcula:', (await calc(p)).slice(0, 500)); await captura(p, `${pre}-A9-volver`);
              if (await visible(p.locator('.calc-parada'), 500) && !(await visible(p.locator('button.calc-ruta'), 300))) { await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 500); }
            }
          }
        }
      }
    }
  } catch (e) { log('  ERROR DEL GUION:', e.message.split('\n')[0]); await captura(p, `${pre}-A-error`); }
  await cerrar(T, log);
}

// ── B · textos raros en la búsqueda
{
  log('\n== B · textos raros');
  const T = await inicio(); const { p } = T;
  const RAROS = ['   ', 'álamos', 'ALAMOS', 'alamos', 'hospital general', 'Hospital  General', 'ñ', 'a', '🚌🚌', 'zzzzqqq', '<img src=x onerror=alert(1)>', "centro'\"--", 'x'.repeat(200), 'centro '.repeat(30), '5 de mayo', 'utsjr', 'uteq', 'central', 'imss', 'plaza', 'san juan', '.*', '\\', '(('];
  try {
    await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 900);
    let k = 0;
    for (const t of RAROS) {
      k++;
      const campo = p.locator('#calc-destino');
      await dedo(T, campo, 'campo');
      await p.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A'); await p.keyboard.press('Backspace');
      await campo.evaluate((e) => { if (e.value) { e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); } }); // por si el atajo no borra en el motor
      await p.keyboard.type(t, { delay: t.length > 50 ? 0 : 15 }); await espera(p, 400);
      const n = await p.locator('.calc-lugar').count();
      const cuerpo = (await calc(p)).replace(/^.*?¿A DÓNDE QUIERES IR\?/, '').slice(0, 260);
      const m = await medir(p);
      const valor = await campo.inputValue();
      log(`  «${t.slice(0, 40)}»${t.length > 40 ? '…(' + t.length + ')' : ''} → ${n} lugares · campo ${valor.length} car. · desborde ${m.scrollLado}/${m.maxDer - m.W} · ${cuerpo}`);
      if (/^\s+$/.test(t) || t.length > 100 || /🚌|zzzz|img|\.\*|\\|\(\(/.test(t)) await captura(p, `${pre}-B-${String(k).padStart(2, '0')}`);
      await p.keyboard.press('Enter'); await espera(p, 300);
      const tras = (await calc(p)).replace(/^.*?¿A DÓNDE QUIERES IR\?/, '').slice(0, 160);
      if (tras !== cuerpo.slice(0, 160)) log(`     tras Enter: ${tras}`);
    }
    await revisar(T, 'B', { log, min44: false });
  } catch (e) { log('  ERROR DEL GUION:', e.message.split('\n')[0]); await captura(p, `${pre}-B-error`); }
  await cerrar(T, log);
}
