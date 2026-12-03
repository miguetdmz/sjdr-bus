// D-84 · Prueba de usuario de SJDR Bus (sitio publicado), como un vecino que nunca la ha usado.
// Solo se usa lo que el usuario ve y toca: texto visible, rol accesible y coordenadas del mapa.
// Uso: node docs/evidencia/d84/recorrido.mjs iphone|pc [hasta]   (hasta = número del último paso a correr)
import { webkit, chromium, devices } from '/Users/miguetdmz/Proyectos/SJDRbus-sjr/node_modules/playwright/index.mjs';
import { pasos } from './pasos.mjs';

const modo = process.argv[2] === 'pc' ? 'pc' : 'iphone';
const hasta = Number(process.argv[3] || 999);
const DIR = '/Users/miguetdmz/Proyectos/SJDRbus-sjr/docs/evidencia/d84';
const nav = modo === 'iphone' ? await webkit.launch() : await chromium.launch();
const ctx = await nav.newContext(modo === 'iphone' ? { ...devices['iPhone 13'] } : { viewport: { width: 1280, height: 800 } });
const p = await ctx.newPage();

// Ayudas de usuario: tocar (dedo en iPhone, clic en computadora), capturar y «leer la pantalla».
const u = {
  modo, p,
  tocar: (loc) => (modo === 'iphone' ? loc.tap({ timeout: 8000 }) : loc.click({ timeout: 8000 })),
  tocarXY: (x, y) => (modo === 'iphone' ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)),
  espera: (ms = 1500) => p.waitForTimeout(ms),
  quieta: async () => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(1500); },
  foto: async (nn, nombre) => { await p.screenshot({ path: `${DIR}/${nn}-${modo}-${nombre}.jpg` }); console.log(`FOTO ${nn}-${modo}-${nombre}.jpg`); },
  leer: async (loc) => console.log(await (loc || p.locator('body')).ariaSnapshot()),
};

let n = 0;
for (const paso of pasos) {
  n += 1;
  if (n > hasta) break;
  try {
    console.log(`\n== Paso ${n}: ${paso.que}`);
    await paso.haz(u);
  } catch (e) {
    console.log(`!! Paso ${n} NO SE PUDO: ${String(e.message).split('\n').slice(0, 6).join(' | ')}`);
    await p.screenshot({ path: `${DIR}/zz-${modo}-fallo-paso-${n}.jpg` });
    if (!paso.sigue) break;
  }
}
if (process.argv[4] === 'leer') await u.leer();
await nav.close();
