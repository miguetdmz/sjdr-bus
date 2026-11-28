import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
const dir = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(join(dir, 'hoja.html')).href;
const b = await chromium.launch();
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(url);
  const o = join(dir, `hoja-${w}x${h}.png`);
  await p.screenshot({ path: o, fullPage: true });
  console.log('guardado', o);
}
await b.close();
