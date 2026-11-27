import { webkit, devices } from 'playwright';
const url = 'file:///Users/miguetdmz/Proyectos/SJDRbus-sjr/docs/maquetas/integral/index.html';
const b = await webkit.launch();
for (const [nom, ctx] of [['iphone13', devices['iPhone 13']], ['1280', { viewport: { width: 1280, height: 800 } }], ['320', { viewport: { width: 320, height: 640 } }]]) {
  const c = await b.newContext(ctx); const p = await c.newPage(); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.goto(url); await p.evaluate(() => document.querySelectorAll('img').forEach(i => i.loading = 'eager')); await p.waitForTimeout(2500);
  const m = await p.evaluate(() => ({ imgs: document.images.length, rotas: [...document.images].filter(i => !i.naturalWidth).length, desborde: document.documentElement.scrollWidth - innerWidth }));
  console.log(nom, JSON.stringify(m), 'errores', err.length);
  if (nom !== '320') await p.screenshot({ path: `docs/maquetas/integral/capturas/indice-${nom}.jpg`, type: 'jpeg', quality: 75 });
  await c.close();
}
await b.close();
