// D-77 ajuste 1 · Lección 5: la animación del «próximo camión» no tiene salto al reiniciar.
// Mide la diferencia de píxeles entre el primer cuadro (0 %) y el último (100 %) del ciclo: debe ser 0.
// Con DEFECTO=1 inyecta un último cuadro visible (el camión aparece en la parada) y la medida debe fallar.
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../maquetas/integral');
const defecto = process.env.DEFECTO === '1';
const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="file://${raiz}/comun/proximo.css">
${defecto ? '<style>@keyframes px-llega{0%{transform:translateX(0);opacity:0}70%{transform:translateX(22px);opacity:1}100%{transform:translateX(22px);opacity:1}}</style>' : ''}
<script src="file://${raiz}/comun/proximo.js"></script></head>
<body style="margin:20px;background:#fff"><div id="c"></div>
<script>document.getElementById('c').append(SJDR_PROXIMO.crear({mostrable:true,tipo:'EJEMPLO',proximo_min:20.2,rango:{min:0,max:31}}));</script></body></html>`;
const navegador = await chromium.launch();
const pag = await navegador.newPage({ viewport: { width: 390, height: 200 }, deviceScaleFactor: 2 });
await pag.goto('file://' + raiz + '/comun/');
await pag.setContent(html, { waitUntil: 'load' });
const anim = pag.locator('.proximo-anim');
async function cuadro(ms) {
  await pag.evaluate((t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } }, ms);
  return anim.screenshot();
}
const inicio = await cuadro(0);
const fin = await cuadro(2799.9);
const llegada = await cuadro(2200);
// Comparación por píxel decodificando en el navegador (sin dependencias nuevas).
const dif = await pag.evaluate(async ([a, b]) => {
  const carga = (b64) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + b64; });
  const [ia, ib] = await Promise.all([carga(a), carga(b)]);
  const px = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
  const da = px(ia), db = px(ib); let n = 0;
  for (let i = 0; i < da.length; i += 4) if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2]) n++;
  return n;
}, [inicio.toString('base64'), fin.toString('base64')]);
// Que el camión sí se vea a medio ciclo (la medida no pasa porque nunca aparece).
const visible = await pag.evaluate(() => getComputedStyle(document.querySelector('.px-bus')).opacity);
await navegador.close();
console.log(`${defecto ? 'CON DEFECTO' : 'SIN DEFECTO'} · píxeles distintos entre el cuadro 0 % y el 100 %: ${dif} · opacidad del camión a 2.2 s: ${visible}`);
const ok = dif === 0 && Number(visible) === 1;
console.log(ok ? 'PASA' : 'FALLA');
process.exit(ok ? 0 : 1);
