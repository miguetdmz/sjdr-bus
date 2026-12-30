#!/usr/bin/env node
// Pilar 4 del Plan de Control: revisa que la compilación (web/dist/) sea una PWA
// instalable en Android y Safari iOS (manifiesto, íconos, apple-touch-icon y service worker)
// y que el service worker guarde la app y sus datos sin cachear teselas externas.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../web/dist/', import.meta.url));
const fallas = [];
const falla = (m) => fallas.push(m);

// 1. Manifiesto PWA e íconos (Android + estándar web).
const manifiestoRuta = join(dist, 'manifest.webmanifest');
if (!existsSync(manifiestoRuta)) {
  falla('falta manifest.webmanifest');
} else {
  const m = JSON.parse(readFileSync(manifiestoRuta, 'utf8'));
  if (m.name !== 'SJDR Bus' || m.short_name !== 'SJDR Bus') falla(`nombre inválido en manifest: ${m.name} / ${m.short_name}`);
  if (m.display !== 'standalone') falla(`manifest.display debe ser "standalone" (actual: ${m.display})`);
  const iconos = m.icons ?? [];
  if (!iconos.some((i) => i.purpose === 'maskable')) falla('falta ícono maskable en manifest.webmanifest');
  if (!iconos.some((i) => i.type === 'image/png')) falla('falta ícono PNG en manifest.webmanifest');
  for (const icono of iconos) {
    if (!existsSync(join(dist, icono.src))) falla(`falta el ícono ${icono.src}`);
  }
}

// 2. Metadatos e ícono de Safari iOS (apple-touch-icon 180×180).
const html = readFileSync(join(dist, 'index.html'), 'utf8');
for (const ref of ['manifest.webmanifest', 'iconos/apple-touch-icon.png', 'iconos/icono.svg', 'name="theme-color"']) {
  if (!html.includes(ref)) falla(`index.html no incluye ${ref}`);
}
const appleIcon = join(dist, 'iconos/apple-touch-icon.png');
if (!existsSync(appleIcon)) {
  falla('falta iconos/apple-touch-icon.png (requerido para Safari iOS)');
} else {
  const buf = readFileSync(appleIcon);
  const esPng = buf.subarray(1, 4).toString() === 'PNG';
  const ancho = esPng ? buf.readUInt32BE(16) : 0;
  const alto = esPng ? buf.readUInt32BE(20) : 0;
  if (!esPng || ancho !== 180 || alto !== 180) falla(`apple-touch-icon.png debe ser PNG 180×180 (actual: ${ancho}×${alto})`);
}

// 3. Service Worker generado y registro en el bundle compilado.
const swRuta = join(dist, 'sw.js');
if (!existsSync(swRuta)) {
  falla('falta sw.js');
} else {
  const sw = readFileSync(swRuta, 'utf8');
  const lista = JSON.parse(sw.match(/const ARCHIVOS = (\[[\s\S]*?\]);/)?.[1] ?? '[]');
  const requeridos = [
    './',
    './datos/rutas.json',
    './datos/paradas.json',
    './datos/lugares.json',
    './datos/trazos.json',
    './datos/estimador.json',
    './manifest.webmanifest',
  ];
  for (const a of requeridos) {
    if (!lista.includes(a)) falla(`el service worker no guarda ${a}`);
  }
  for (const a of lista) {
    if (/^https?:|openstreetmap|tile/i.test(a)) falla(`el service worker guarda algo de fuera de la app: ${a}`);
    else if (a !== './' && !existsSync(join(dist, a))) falla(`el service worker pide un archivo que no existe: ${a}`);
  }
  const bundleJs = lista.find((a) => /^\.\/assets\/.+\.js$/.test(a));
  if (!bundleJs) {
    falla('el service worker no guarda el código JS de la app');
  } else {
    const js = readFileSync(join(dist, bundleJs), 'utf8');
    if (!js.includes('./sw.js')) falla('el código compilado no registra ./sw.js');
  }
  if (sw.includes('__VERSION__') || sw.includes('__ARCHIVOS__')) falla('sw.js quedó sin armar');
}

// 4. Página para direcciones que no existen (D-95): Vercel sirve 404.html desde cualquier carpeta,
// así que sus archivos van con ruta absoluta y tienen que existir.
const noExiste = join(dist, '404.html');
if (!existsSync(noExiste)) {
  falla('falta 404.html (sin ella Vercel muestra su página de error en inglés)');
} else {
  const pagina = readFileSync(noExiste, 'utf8');
  const archivos = [...pagina.matchAll(/(?:src|href)="([^"]+)"|url\(([^)]+)\)/g)].map((m) => (m[1] ?? m[2]).split('?')[0]);
  for (const a of archivos) {
    if (!a.startsWith('/')) falla(`404.html usa una ruta que no es absoluta: ${a}`);
    else if (a !== '/' && !existsSync(join(dist, a))) falla(`404.html pide un archivo que no existe: ${a}`);
  }
}

if (fallas.length) {
  for (const f of fallas) console.error(`COMPILACIÓN PWA: ${f}`);
  process.exit(1);
}
console.log('COMPILACIÓN PWA: manifiesto, íconos Android/iOS y service worker en orden');
