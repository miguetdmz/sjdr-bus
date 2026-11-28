// D-80 · RE-AUDITORÍA · guion R-17: captura de Calcula hacia «Central de Autobuses» (H-06 y R-01), iPhone 13, 11:55.
import { abrir, dedo, espera, texto, captura, cerrar, APP } from './lib.mjs';
const T = await abrir({ dispositivo: 'iPhone 13', hora: '11:55', corre: false, permiso: true }); const { p } = T;
await p.goto(APP); await p.waitForLoadState('networkidle'); await espera(p, 500);
await dedo(T, p.locator('#bienvenida-cerrar'), '✕', { desplazar: false }); await espera(p, 700);
await dedo(T, p.locator('#boton-destino'), '¿A dónde quieres ir?', { desplazar: false }); await espera(p, 800);
await dedo(T, p.locator('#calc-destino'), 'campo'); await p.keyboard.type('central', { delay: 20 }); await espera(p, 400);
await dedo(T, p.locator('.calc-lugar').first(), 'Central de Autobuses'); await espera(p, 900);
await dedo(T, p.locator('.calc-parada'), 'Tu parada'); await espera(p, 700);
await p.locator('.calc-rutas').evaluate((e) => e.scrollIntoView({ block: 'start' })); await espera(p, 300);
console.log(await texto(p.locator('.calc-rutas')));
await captura(p, 'R-H-06-calcula-central');
await cerrar(T, () => {});
