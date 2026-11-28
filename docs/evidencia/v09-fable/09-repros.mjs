// D-80 · guion 09: repeticiones (N de M) y capturas de los hallazgos.
//   node docs/evidencia/v09-fable/09-repros.mjs [a b c ...]     (sin argumentos corre todo)
import { abrir, dedo, toque, espera, visible, texto, captura, cajas, cerrar, bitacora, APP, chromium } from './lib.mjs';
const { log } = bitacora('09 · repeticiones y capturas');
const cuales = process.argv.slice(2);
const toca = (k) => !cuales.length || cuales.includes(k);
const centro = async (p, sel) => { const b = await p.locator(sel).first().boundingBox(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; };
async function inicio(opc = {}, cerrarBienvenida = true) {
  const T = await abrir({ dispositivo: 'iPhone 13', hora: '11:55', corre: false, ...opc });
  await T.p.goto(APP); await T.p.waitForLoadState('networkidle'); await espera(T.p, 500);
  if (cerrarBienvenida) { await dedo(T, T.p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(T.p, 500); }
  return T;
}
const menuAbierto = (p) => p.evaluate(() => !document.querySelector('#hoja').classList.contains('cerrada'));

// a · «≈ 0 min» en la ficha de parada y en Calcula; el tablero dice «llegando» a la misma hora (06:46, R11 ida, parada 15)
if (toca('a')) {
  log('\n== a · 06:46 · R11 ida parada 15: tablero vs ficha vs Calcula (5 de 5 teléfonos distintos)');
  for (const disp of ['iPhone 13', 'iPhone 17 Pro Max', 'Pixel 7', 'Galaxy S24', 'Galaxy S9+']) {
    const T = await inicio({ dispositivo: disp, hora: '06:46', permiso: true }); const { p } = T;
    try {
      await espera(p, 800);
      const capsula = await texto(p.locator('#cercana-cab'));
      await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400);
      const fila = await texto(p.locator('#cercana .cn-fila').first());
      if (disp === 'iPhone 13') await captura(p, 'H-01-a-tablero-llegando-0646');
      await dedo(T, p.locator('#cercana .cn-fila').first(), 'fila 1', { desplazar: false }); await espera(p, 1400);
      const ficha = await texto(p.locator('#ficha-est'));
      if (disp === 'iPhone 13' || disp === 'Galaxy S9+') await captura(p, `H-01-b-ficha-0-min-0646-${disp.replace(/[^A-Za-z0-9]+/g, '').toLowerCase()}`);
      log(`  ${disp}: cápsula «${capsula.slice(-50)}» · fila «${fila}» · ficha «${ficha.slice(0, 90)}» → ${/≈\s*0\s*min/.test(ficha) ? 'SALE «≈ 0 min»' : 'no sale'}`);
      if (disp === 'iPhone 13') {
        await dedo(T, p.locator('#cerrar-ficha-est'), '✕ ficha', { desplazar: false }); await espera(p, 400);
        await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 800);
        await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('central', { delay: 20 }); await espera(p, 400);
        await dedo(T, p.locator('.calc-lugar').first(), 'Central de Autobuses'); await espera(p, 900);
        await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 600);
        const r11 = p.locator('button.calc-ruta', { hasText: /R11\s/ });
        log('   rutas en Calcula:', await texto(p.locator('.calc-rutas')));
        if (await r11.count()) { await dedo(T, r11, 'R11'); await espera(p, 1100); log('   Calcula R11:', (await texto(p.locator('.calc-ruta-ficha'))).slice(0, 200)); await p.locator('.calc-ruta-ficha .proximo').evaluate((e) => e.scrollIntoView({ block: 'center' })); await espera(p, 300); await captura(p, 'H-01-c-calcula-0-min-0646'); }
      }
    } catch (e) { log(`  ${disp}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
}

// b · doble toque en los botones de la bienvenida (adulto mayor con costumbre de doble clic; estudiante con prisa)
if (toca('b')) {
  log('\n== b · doble toque en «Elegir ruta» y en «¿A dónde quieres ir?» de la bienvenida');
  for (const [sel, nombre] of [['#bienvenida-rutas', 'Elegir ruta'], ['#bienvenida-destino', '¿A dónde quieres ir?']]) for (const disp of ['iPhone 13', 'Pixel 7', 'Galaxy S9+']) for (const ms of [60, 150, 300]) {
    let cerrado = 0; const M = 3;
    for (let i = 0; i < M; i++) {
      const T = await inicio({ dispositivo: disp }, false); const { p } = T;
      const c = await centro(p, sel); await toque(T, c.x, c.y); await espera(p, ms); await toque(T, c.x, c.y); await espera(p, 1200);
      if (!(await menuAbierto(p))) { cerrado++; if (i === 0 && ms === 150 && disp === 'iPhone 13') await captura(p, `H-doble-toque-${sel.replace('#', '')}`); }
      await cerrar(T, () => {});
    }
    log(`  «${nombre}» · ${disp} · ${ms} ms entre toques: el menú quedó CERRADO ${cerrado} de ${M}`);
  }
}

// c · el pie legal (enlaces a leafletjs.com y openstreetmap.org) queda ENCIMA del menú: ¿un toque ahí saca de la app?
if (toca('c')) {
  log('\n== c · toque en el pie legal con el menú abierto');
  for (const disp of ['iPhone 13', 'Galaxy S9+']) {
    const T = await inicio({ dispositivo: disp }); const { p } = T;
    try {
      await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700);
      const z = await p.evaluate(() => { const pie = document.querySelector('#pie'), h = document.querySelector('#hoja'); return { piZ: getComputedStyle(pie).zIndex, hojaZ: getComputedStyle(h).zIndex, pie: pie.getBoundingClientRect().toJSON(), hoja: h.getBoundingClientRect().toJSON(), pe: getComputedStyle(pie).pointerEvents }; });
      log(`  ${disp}: z del pie ${z.piZ} · z del menú ${z.hojaZ} · pointer-events del pie ${z.pe} · pie y ${Math.round(z.pie.top)}..${Math.round(z.pie.bottom)} · menú hasta y ${Math.round(z.hoja.bottom)}`);
      const a = await centro(p, '#pie a'); const antes = p.url();
      const debajo = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? `${e.tagName.toLowerCase()} «${(e.innerText || '').slice(0, 30)}» href=${e.getAttribute('href') || ''}` : 'nada'; }, [a.x, a.y]);
      log(`     en el punto del enlace «Leaflet» (${Math.round(a.x)},${Math.round(a.y)}) el dedo toca: ${debajo}`);
      await captura(p, `H-pie-encima-menu-${disp.replace(/[^A-Za-z0-9]+/g, '').toLowerCase()}`);
      await T.ctx.route(/leafletjs\.com|openstreetmap\.org\/copyright/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>sitio externo (simulado, sin salir a internet)</h1>' }));
      await toque(T, a.x, a.y); await espera(p, 1200);
      log(`     tras el toque: url ${p.url()} ${p.url() !== antes ? '→ SALIÓ DE LA APP' : '(sigue en la app)'}`);
    } catch (e) { log(`  ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
}

// d · ruta sin trazo (intermunicipales) y ruta POR CAPTURAR, como las ve la persona
if (toca('d')) {
  log('\n== d · T62, T23 (sin trazo) y R2 (por capturar) en iPhone 13 y Galaxy S9+');
  for (const disp of ['iPhone 13', 'Galaxy S9+']) for (const id of ['I-062', 'I-023', 'U-002']) {
    const T = await inicio({ dispositivo: disp }); const { p } = T; const s = `${disp.replace(/[^A-Za-z0-9]+/g, '').toLowerCase()}-${id}`;
    try {
      await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700);
      await dedo(T, p.locator(`#tarjetas .tarjeta-ruta[data-ruta="${id}"]`), id); await espera(p, 900);
      await captura(p, `x09-d-${s}-detalle`);
      const enlace = p.locator('#detalle-datos button, #detalle-datos summary, #detalle-datos a', { hasText: '¿Cómo obtenemos el trazo?' });
      if (await visible(enlace, 500)) { await dedo(T, enlace, '¿Cómo obtenemos el trazo?'); await espera(p, 500); log(`  ${disp} ${id} · «¿Cómo obtenemos el trazo?»:`, (await texto(p.locator('#detalle-datos'))).match(/¿Cómo obtenemos el trazo\?(.{0,420})/)?.[1]); await captura(p, `x09-d-${s}-trazo`); }
      await dedo(T, p.locator('#cerrar-menu'), '✕', { desplazar: false }); await espera(p, 1500);
      log(`  ${disp} ${id} · mapa: chip «${await texto(p.locator('#chip-ruta'))}» · marcadores ${await p.locator('.leaflet-marker-pane > *').count()} · líneas ${await p.locator('.leaflet-overlay-pane path').count()} · textos del mapa: ${await p.evaluate(() => [...document.querySelectorAll('.leaflet-marker-pane > *, .leaflet-tooltip')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 8).join(' | '))}`);
      const c = await cajas(p, ['.leaflet-control-zoom', '#ubicame', '#cercana-pill', '#chip-ruta', '#barra']);
      const etiquetas = await p.evaluate(() => [...document.querySelectorAll('.leaflet-marker-pane > *, .leaflet-tooltip-pane > *')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 30), x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom) }; }).filter((e) => e.t));
      for (const e of etiquetas) for (const [k, b] of Object.entries(c)) { const dx = Math.min(e.r, b.r) - Math.max(e.x, b.x), dy = Math.min(e.b, b.b) - Math.max(e.y, b.y); if (dx > 1 && dy > 1) log(`     etiqueta «${e.t}» encimada con ${k}: ${dx}×${dy} px`); if (e.x < 0 || e.r > p.viewportSize().width) log(`     etiqueta «${e.t}» se sale de la pantalla: x ${e.x}..${e.r}`); }
      await captura(p, `x09-d-${s}-mapa`);
    } catch (e) { log(`  ${disp} ${id}: ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
    await cerrar(T, () => {});
  }
}

// e · camión dibujado después del cierre, con las paradas diciendo «fuera del horario» (22:03, R1 ida)
if (toca('e')) {
  log('\n== e · 22:03 · R1 ida: camión en el mapa y parada de adelante «fuera del horario»');
  const T = await inicio({ hora: '22:03' }); const { p } = T;
  try {
    await dedo(T, p.locator('#boton-menu'), '☰', { desplazar: false }); await espera(p, 700);
    await dedo(T, p.locator('#tarjetas .tarjeta-ruta[data-ruta="U-001"]'), 'R1'); await espera(p, 900);
    log('  pie del detalle:', (await texto(p.locator('#detalle-datos'))).slice(-170));
    await dedo(T, p.locator('.linea-paradas .parada-fila[data-orden="10"]'), 'parada 10'); await espera(p, 1500);
    log('  ficha parada 10:', await texto(p.locator('#ficha-est')), '| camiones en el mapa:', await p.locator('.bus-mapa').count());
    await captura(p, 'H-camion-fuera-de-horario-2203');
  } catch (e) { log(`  ERROR DEL GUION ${e.message.split('\n')[0].slice(0, 160)}`); }
  await cerrar(T, () => {});
}

// f · lejos de San Juan
if (toca('f')) {
  log('\n== f · ubicación en Ciudad de México: tablero «Tu parada más cercana»');
  const T = await inicio({ permiso: true, ubicacion: { latitude: 19.4326, longitude: -99.1332 } }); const { p } = T;
  try { await espera(p, 1000); await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400); log('  ', await texto(p.locator('#cercana'))); await captura(p, 'H-lejos-cdmx-tablero'); } catch (e) { log(`  ERROR ${e.message.split('\n')[0]}`); }
  await cerrar(T, () => {});
}

// g · madrugada: cápsula plegada «dato por capturar» cuando en realidad es fuera de horario (00:10)
if (toca('g')) {
  log('\n== g · 00:10: cápsula plegada vs tablero');
  const T = await inicio({ permiso: true, hora: '00:10' }); const { p } = T;
  try { await espera(p, 1000); log('  cápsula:', await texto(p.locator('#cercana-cab'))); await captura(p, 'H-madrugada-capsula-0010'); await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400); log('  tablero:', await texto(p.locator('#cercana'))); await captura(p, 'H-madrugada-tablero-0010');
    await dedo(T, p.locator('#cercana .cn-fila').first(), 'fila', { desplazar: false }); await espera(p, 1400); log('  ficha:', await texto(p.locator('#ficha-est'))); await captura(p, 'H-madrugada-ficha-0010');
    await dedo(T, p.locator('#boton-formula'), '¿Cómo se calcula?'); await espera(p, 500); log('  explicación:', (await texto(p.locator('#formula-texto'))).slice(0, 200)); await captura(p, 'H-madrugada-formula-0010');
  } catch (e) { log(`  ERROR ${e.message.split('\n')[0]}`); }
  await cerrar(T, () => {});
}

// h · «+10 rutas más» del tablero: ¿se puede tocar?
if (toca('h')) {
  log('\n== h · «+10 rutas más»');
  const T = await inicio({ permiso: true }); const { p } = T;
  try { await espera(p, 1000); await dedo(T, p.locator('#cercana-cab'), 'cápsula', { desplazar: false }); await espera(p, 1400);
    const antes = await texto(p.locator('#cercana')); const g = await dedo(T, p.locator('#cercana .cn-mas'), '+10 rutas más', { desplazar: false }); await espera(p, 1200);
    const despues = await texto(p.locator('#cercana'));
    log(`  es un ${await p.locator('#cercana .cn-mas').evaluate((e) => e.tagName.toLowerCase())}; tras tocarlo ${antes === despues ? 'NO pasa nada' : 'cambia'}; filas ${await p.locator('#cercana .cn-fila').count()}; menú abierto ${await menuAbierto(p)}`);
  } catch (e) { log(`  ERROR ${e.message.split('\n')[0]}`); }
  await cerrar(T, () => {});
}
