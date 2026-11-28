// Primera pantalla en teléfono (D-53): la app de ahora contra v0.8 (main, 603a63c) construida aparte.
// 390 × 844, con la bienvenida cerrada (como la ve quien ya la leyó) y con la bienvenida abierta
// (primera visita), teselas bloqueadas, sin ubicación. Compara píxel por píxel.
// Uso: V08_URL=http://localhost:4319/ APP_URL=http://localhost:4318/ node docs/evidencia/v09/primera-pantalla.mjs
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { RAIZ } from './lib.mjs';

const V08 = process.env.V08_URL ?? 'http://localhost:4319/';
const APP = process.env.APP_URL ?? 'http://localhost:4318/';
const navegador = await chromium.launch();
async function captura(url, bienvenidaCerrada) {
  const ctx = await navegador.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'es-MX', serviceWorkers: 'block',
    storageState: bienvenidaCerrada ? { cookies: [], origins: [{ origin: new URL(url).origin, localStorage: [{ name: 'sjdrbus.bienvenida', value: '1' }] }] } : undefined,
  });
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  const png = await page.screenshot();
  await ctx.close();
  return png;
}
let todoIgual = true;
for (const [nombre, cerrada] of [['bienvenida-cerrada', true], ['bienvenida-abierta', false]]) {
  const a = await captura(V08, cerrada), b = await captura(APP, cerrada);
  writeFileSync(`${RAIZ}docs/evidencia/v09/capturas/primera-${nombre}-v08.png`, a);
  writeFileSync(`${RAIZ}docs/evidencia/v09/capturas/primera-${nombre}-ahora.png`, b);
  const h = (x) => createHash('sha256').update(x).digest('hex').slice(0, 16);
  const igual = Buffer.compare(a, b) === 0;
  todoIgual &&= igual;
  console.log(`${nombre}: v0.8 ${h(a)} · ahora ${h(b)} · ${igual ? 'IDÉNTICAS (0 píxeles de diferencia)' : 'DISTINTAS'}`);
}
await navegador.close();
process.exit(todoIgual ? 0 : 1);
