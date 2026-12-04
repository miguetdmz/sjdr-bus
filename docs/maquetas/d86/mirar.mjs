// D-86 · capturas de referencia para Claude (no son evidencia para Miguel): la app compilada a 390 (iPhone 13, WebKit) con la
// ubicación de PRUEBA de D-79 (20.38529, -99.96639; no es la de nadie) y la hora fija dada (por omisión 10:10, ver NOTAS-FASE0.md).
// Uso: node docs/maquetas/d86/mirar.mjs <carpeta compilada> <carpeta de salida> [HH:MM]
import { webkit, devices } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { fijarHora } from '/Users/miguetdmz/Proyectos/SJDRbus-sjr/pruebas-navegador/v09-ayuda.mjs';
const DIR = resolve(process.argv[2]); const OUT = process.argv[3]; const HORA = process.argv[4] || '10:10';
const T = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png' };
const s = await new Promise(ok => { const x = createServer((q,r)=>{ const u=decodeURIComponent(new URL(q.url,'http://x').pathname); const f=join(DIR,u==='/'?'index.html':u); if(!existsSync(f)){r.statusCode=404;return r.end();} r.setHeader('Content-Type',T[extname(f)]??'application/octet-stream'); r.end(readFileSync(f)); }).listen(0,()=>ok(x)); });
const URL_APP = `http://localhost:${s.address().port}/`;
const nav = await webkit.launch();
const ctx = await nav.newContext({ ...devices['iPhone 13'], locale:'es-MX', timezoneId:'America/Mexico_City', serviceWorkers:'block', geolocation:{latitude:20.38529,longitude:-99.96639}, permissions:['geolocation'],
  storageState:{cookies:[],origins:[{origin:new URL(URL_APP).origin,localStorage:[{name:'sjdrbus.bienvenida',value:'1'}]}]} });
const p = await ctx.newPage();
await fijarHora(p, HORA);
await p.goto(URL_APP); await p.waitForLoadState('networkidle'); await p.waitForTimeout(800);
const shot = async n => { await p.waitForTimeout(1200); await p.screenshot({ path: `${OUT}/${n}-${HORA.replace(':','')}.jpg`, quality: 60 }); console.log('ok', n); };
await shot('01-inicio');
await p.locator('#cercana-pill').tap().catch(e=>console.log('pill',e.message));
await shot('02-ubicado');
await p.locator('#cercana-cab').tap().catch(e=>console.log('cab',e.message));
await shot('03-tablero');
await p.locator('#boton-menu').tap(); await shot('04-menu');
await p.locator('#tarjetas .tarjeta-ruta').first().tap(); await shot('05-r1');
await p.locator('#cerrar-menu').tap().catch(()=>{}); await shot('06-r1-mapa');
await nav.close(); s.close();
