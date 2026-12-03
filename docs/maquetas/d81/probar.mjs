// D-81 · prueba de usuario de la maqueta (solo toques y escritura) en la matriz D-78 y a 320 px; y capturas antes/ahora.
// Uso: node docs/maquetas/d81/probar.mjs <carpeta v0.9 compilada> <carpeta maqueta compilada> [capturas]
// Con la carpeta de v0.9 en los DOS lugares es la corrida «con el defecto» (lección 15): los pasos deben FALLAR.
import { webkit, chromium, devices } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fijarHora } from '../../../pruebas-navegador/v09-ayuda.mjs';

const [, , V09, D81, MODO] = process.argv;
const CAP = fileURLToPath(new URL('./capturas/', import.meta.url));
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const servir = (dir) => new Promise((ok) => {
  const s = createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const f = join(dir, u === '/' ? 'index.html' : u);
    if (!existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('Content-Type', TIPO[extname(f)] ?? 'application/octet-stream');
    r.end(readFileSync(f));
  }).listen(0, () => ok({ url: `http://localhost:${s.address().port}/`, s }));
});
const PLAZA = { latitude: 20.38883, longitude: -99.99639 }; // ubicación de PRUEBA (Plaza Independencia), no es la de nadie
async function abrir(motor, url, perfil, { gps = false } = {}) {
  const nav = await motor.launch();
  const ctx = await nav.newContext({ ...perfil, locale: 'es-MX', timezoneId: 'America/Mexico_City', serviceWorkers: 'block', ...(gps ? { geolocation: PLAZA, permissions: ['geolocation'] } : {}),
    storageState: { cookies: [], origins: [{ origin: new URL(url).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } });
  if (MODO !== 'capturas') await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(4000);
  const fuera = [], errores = [];
  p.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== 'localhost' && !/tile\.openstreetmap\.org/.test(u.hostname)) fuera.push(r.url()); });
  p.on('pageerror', (e) => { if (!/ResizeObserver loop/.test(e.message)) errores.push(e.message); });
  await fijarHora(p, '11:55', { corre: MODO === 'capturas' });
  await p.goto(url); await p.waitForLoadState('networkidle');
  return { nav, p, fuera, errores };
}
// El dedo: si en el centro hay otra cosa encima, es falla.
async function dedo(p, sel) {
  const el = typeof sel === 'string' ? p.locator(sel).first() : sel.first();
  await el.waitFor({ state: 'visible' });
  await el.evaluate((e) => e.scrollIntoView({ block: 'nearest' })); await p.waitForTimeout(200);
  const b = await el.boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
  const ok = await el.evaluate((e, [x, y]) => { const t = document.elementFromPoint(x, y); return !!t && (e === t || e.contains(t)); }, [x, y]);
  if (!ok) throw new Error(`tapado: ${sel}`);
  await (p.context()._options?.hasTouch === false ? p.mouse.click(x, y) : p.touchscreen.tap(x, y).catch(() => p.mouse.click(x, y)));
  await p.waitForTimeout(250);
}
const escribir = async (p, sel, t) => { await dedo(p, sel); await p.keyboard.type(t, { delay: 15 }); await p.waitForTimeout(200); };
const calcula = async (p) => { await dedo(p, '#boton-destino'); await p.waitForSelector('#calc-destino'); await p.waitForTimeout(500); };
const exige = (c, m) => { if (!c) throw new Error(m); };
const filas = (p, zona) => p.locator(`${zona} .calc-lugar`).evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ')));
async function cabe(p) {
  const r = await p.evaluate(() => { const c = document.querySelector('#cuerpo'), k = c.getBoundingClientRect();
    return { lado: c.scrollWidth > c.clientWidth || document.documentElement.scrollWidth > innerWidth, fuera: [...c.querySelectorAll('button,.calc-campo')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > k.right + 1).length,
      chicos: [...c.querySelectorAll('#modo-calcula button')].filter((e) => e.offsetParent && (e.offsetHeight < 44)).map((e) => e.className) }; });
  exige(!r.lado && !r.fuera, `algo se sale: ${JSON.stringify(r)}`); exige(!r.chicos.length, `botón de menos de 44 px: ${r.chicos}`);
}
const km = (t) => { const x = /a ([\d.]+) (k?m) /.exec(t); return x ? +x[1] * (x[2] === 'km' ? 1000 : 1) : NaN; };
const ordenado = (a) => a.every((v, i) => !Number.isNaN(v) && (!i || v >= a[i - 1]));

const PASOS = {
  'a «bodega» sin ubicación: cada una «a N del Centro», la más cercana primero, sin partirse': async (p) => {
    await calcula(p); await escribir(p, '#calc-destino', 'bodega');
    const f = (await filas(p, '.calc-lugares')).filter((t) => t.startsWith('Bodega Aurrera'));
    exige(f.length >= 2 && f.every((t) => /del Centro/.test(t)) && ordenado(f.map(km)), JSON.stringify(f));
    const partes = await p.locator('.calc-lejos').evaluateAll((es) => es.map((e) => e.getClientRects().length)); exige(partes.every((n) => n === 1), 'la distancia se parte');
    await cabe(p);
  },
  'b «plaza»: los que no se repiten no llevan distancia': async (p) => { await calcula(p); await escribir(p, '#calc-destino', 'plaza punta'); const f = await filas(p, '.calc-lugares'); exige(f.length && !/del Centro|de ti/.test(f[0]), f[0]); },
  'c con tu ubicación: «de ti», también en la salida': async (p) => {
    await calcula(p); await dedo(p, '.calc-redondo[data-acc="gps"]'); await p.waitForTimeout(600); await escribir(p, '#calc-destino', 'bodega');
    let f = (await filas(p, '.calc-lugares')).filter((t) => t.startsWith('Bodega Aurrera')); exige(f.length && f.every((t) => /de ti/.test(t)) && ordenado(f.map(km)), JSON.stringify(f));
    await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'banamex'); f = await filas(p, '[data-r="lista-origen"]'); exige(f.length >= 2 && f.every((t) => /de ti/.test(t)), JSON.stringify(f)); await cabe(p);
  },
  'd Cancelar deja la salida y el resultado como estaban': async (p) => {
    await calcula(p); await dedo(p, '[data-ej="0"]'); const antes = await p.locator('.calc-salida-texto b').innerText(); const parada = await p.locator('.calc-parada-txt b').first().innerText();
    await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'merca'); await dedo(p, '[data-acc="cancelar-salida"]');
    exige((await p.locator('.calc-salida-texto b').innerText()) === antes && (await p.locator('.calc-parada-txt b').first().innerText()) === parada, 'no regresó igual');
  },
  'e Cancelar sin salida previa y con destino: regresa y se puede seguir': async (p) => {
    await calcula(p); await escribir(p, '#calc-destino', 'centro'); await dedo(p, '.calc-lugar'); await dedo(p, '[data-acc="otro"]'); await dedo(p, '[data-acc="cancelar-salida"]');
    exige(await p.locator('[data-r="falta-salida"]').isVisible() && await p.locator('.calc-redondo[data-acc="gps"]').isVisible(), 'no regresó');
  },
  'f en la salida: 5 y «Ver 5 más» hasta el final; luego elegir uno de los de abajo': async (p) => {
    await calcula(p); await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'parque'); exige((await filas(p, '[data-r="lista-origen"]')).length === 5, 'no son 5');
    let n = 0; while (await p.locator('[data-vermas-salida]').count()) { await dedo(p, '[data-vermas-salida]'); if (++n > 20) break; } const f = await filas(p, '[data-r="lista-origen"]'); exige(f.length > 5, `${f.length}`); await cabe(p);
    const ult = p.locator('[data-r="lista-origen"] .calc-lugar').last(); const nom = await ult.locator('b').innerText(); await dedo(p, ult); exige((await p.locator('.calc-salida-texto b').innerText()) === nom, 'no quedó la salida elegida');
  },
  'g en la salida: sin resultados, lo dice': async (p) => { await calcula(p); await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'zzqqxx'); exige((await p.locator('[data-r="lista-origen"]').innerText()).includes('OpenStreetMap'), 'no dice nada'); },
  'h en la salida: «Usar mi ubicación»': async (p) => { await calcula(p); await dedo(p, '[data-acc="otro"]'); await dedo(p, '.calc-usar-gps'); await p.waitForTimeout(700); exige((await p.locator('.calc-salida-texto').innerText()).includes('Tu ubicación'), 'no usó la ubicación'); },
  'i sin ruta directa: la parada del destino con nombre; al tocarla abre su ficha en el mapa, a la vista': async (p, tel) => {
    await calcula(p); await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'loma alta'); await dedo(p, '[data-r="lista-origen"] .calc-lugar');
    await escribir(p, '#calc-destino', 'central de autobuses'); await dedo(p, '.calc-lugares .calc-lugar'); await cabe(p);
    // El aviso nace plegado: solo el título y «Ver más»; se despliega y se repliega.
    const av = p.locator('.calc-mas'); const nota = av.locator('.calc-nota');
    exige((await av.locator('b').first().innerText()).startsWith('Sin ruta directa') && !(await nota.isVisible()) && /Ver más/.test(await av.locator('summary').innerText()), 'no nace plegado');
    const plegado = (await av.boundingBox()).height; exige(plegado <= 84, `plegado mide ${plegado}`);
    await dedo(p, '.calc-mas > summary'); exige(await nota.isVisible() && /Ver menos/.test(await av.locator('summary').innerText()), 'no despliega'); await cabe(p);
    await dedo(p, '.calc-mas > summary'); exige(!(await nota.isVisible()) && Math.abs((await av.boundingBox()).height - plegado) < 1, 'no repliega igual');
    const bb = await p.locator('[data-acc="parada-destino"]').boundingBox(); const cu = await p.locator('#cuerpo').boundingBox(); if (tel) exige(bb.y < cu.y + cu.height - 20 || p.viewportSize().height < 400, 'la parada del destino no se asoma');
    const b = p.locator('[data-acc="parada-destino"]'); const nom = await b.locator('b').innerText(); exige(/ESTIMADO/.test(await b.innerText()), 'sin ESTIMADO'); await dedo(p, b); await p.waitForTimeout(700);
    const fi = p.locator('.leaflet-popup .ficha-parada'); exige((await fi.innerText()).includes(nom) && /ESTIMADO/.test(await fi.innerText()) && /POR VERIFICAR/.test(await fi.innerText()), 'ficha');
    const c = await p.locator('.leaflet-popup').boundingBox(); const v = p.viewportSize(); exige(c.x >= 0 && c.y >= 0 && c.x + c.width <= v.width && c.y + c.height <= v.height, `ficha cortada ${JSON.stringify(c)}`);
    const tapada = await p.locator('.leaflet-popup').evaluate((e) => { const k = e.querySelector('.leaflet-popup-content-wrapper').getBoundingClientRect(); const out = [];
      for (const x of [k.left + 14, k.left + k.width / 2, k.right - 14]) for (const y of [k.top + 14, k.top + k.height / 2, k.bottom - 14]) { const t = document.elementFromPoint(x, y); if (!e.contains(t)) out.push(t?.className || t?.tagName); } return out; });
    exige(!tapada.length, `ficha tapada por ${tapada}`);
    await dedo(p, '.leaflet-popup-close-button'); exige(!(await p.locator('.leaflet-popup').count()) || !(await p.locator('.leaflet-popup').isVisible()), 'la × no cierra');
    if (tel) exige((await p.locator('#hoja').getAttribute('class')).includes('cerrada'), 'el menú no se cerró');
    await dedo(p, '#boton-destino'); await p.waitForTimeout(400); exige(await p.locator('[data-acc="parada-destino"]').isVisible(), 'al volver se perdió el resultado');
  },
};
PASOS['j con tu ubicación (tablero de D-79 en el mapa): la ficha de la parada del destino tampoco queda tapada'] = async (p, tel) => { await dedo(p, '#ubicame'); await p.waitForTimeout(900); await PASOS[Object.keys(PASOS).find((k) => k.startsWith('i '))](p, tel); };
const TEL = ['iPhone 13', 'iPhone 17', 'iPhone 17 Pro Max', 'Pixel 7', 'Galaxy S24', 'Galaxy S9+'];
const viejo = await servir(V09), nuevo = await servir(D81);
if (MODO === 'capturas') {
  const vistas = {
    'bodega': { f: async (p) => { await calcula(p); await escribir(p, '#calc-destino', 'bodega'); } },
    'bodega-yo': { gps: true, f: async (p) => { await calcula(p); await dedo(p, '.calc-redondo[data-acc="gps"]'); await p.waitForTimeout(700); await escribir(p, '#calc-destino', 'bodega'); } },
    'salida': { f: async (p) => { await calcula(p); await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'parque'); } },
    'sin-directa': { f: async (p) => { await calcula(p); await dedo(p, '[data-acc="otro"]'); await escribir(p, '#calc-origen', 'loma alta'); await dedo(p, '[data-r="lista-origen"] .calc-lugar'); await escribir(p, '#calc-destino', 'central de autobuses'); await dedo(p, '.calc-lugares .calc-lugar'); } },
  };
  for (const [w, h] of [[390, 844], [320, 640], [1280, 800]]) for (const [n, v] of Object.entries(vistas)) for (const [lado, url] of [['antes', viejo.url], ['ahora', nuevo.url]]) {
    const x = await abrir(chromium, url, { viewport: { width: w, height: h }, deviceScaleFactor: w === 390 ? 2 : 1, hasTouch: true, isMobile: w < 768 }, { gps: v.gps });
    await v.f(x.p); await x.p.evaluate(() => document.activeElement?.blur()); await x.p.waitForTimeout(700);
    await x.p.screenshot({ path: `${CAP}${n}-${lado}-${w}x${h}.jpg`, type: 'jpeg', quality: 82 });
    if (n === 'sin-directa' && lado === 'ahora') { await dedo(x.p, '.calc-mas > summary'); await x.p.screenshot({ path: `${CAP}sin-directa-desplegado-${w}x${h}.jpg`, type: 'jpeg', quality: 82 }); await dedo(x.p, '.calc-mas > summary'); await dedo(x.p, '[data-acc="parada-destino"]'); await x.p.waitForTimeout(1800); await x.p.screenshot({ path: `${CAP}ficha-ahora-${w}x${h}.jpg`, type: 'jpeg', quality: 82 }); }
    await x.nav.close();
  }
  console.log('capturas listas');
} else {
  let pasan = 0, fallan = 0;
  for (const t of [...TEL, '320', '1024', '1280', '844x390']) {
    const pf = t === '320' ? { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true } : /^1[02]/.test(t) ? { viewport: { width: +t, height: 800 }, hasTouch: true } : t === '844x390' ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } : devices[t];
    const motor = pf.defaultBrowserType === 'webkit' ? webkit : chromium; let a = 0, b = 0;
    for (const [n, f] of Object.entries(PASOS)) {
      const x = await abrir(motor, nuevo.url, pf, { gps: /^[chj]/.test(n) });
      try { await f(x.p, !/^1[02]/.test(t)); exige(!x.fuera.length, `red: ${x.fuera}`); exige(!x.errores.length, `error: ${x.errores}`); a++; } catch (e) { b++; console.log(`FALLA ${t} · ${n} · ${String(e.message).split('\n')[0].slice(0, 160)}`); }
      await x.nav.close();
    }
    console.log(`== ${t}: pasan ${a}, fallan ${b}`); pasan += a; fallan += b;
  }
  console.log(`TOTAL pasan ${pasan}, fallan ${fallan}`);
}
viejo.s.close(); nuevo.s.close();
