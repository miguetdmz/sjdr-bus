#!/usr/bin/env node
// D-77 v0.9 parte 1 · Trazos de las rutas para la app (web/public/datos/trazos.json).
// Sale SOLO de datos/investigacion/secuencias.json y de la caché datos/cache/osrm/ (R-04):
// no hace ninguna consulta de red (la app y este armado nunca consultan OSRM, regla 7).
// Reutiliza armarRutas() de scripts/trazos-osrm.mjs (la misma lógica de la maqueta). Cada
// sentido lleva SU trazo y SUS paradas (regla 10); sin caché o sin puntos queda «sin trazo».
// Las rutas salen en el orden de routes.txt (regla 9).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { armarRutas } from './trazos-osrm.mjs';
import { leerCSV } from './lib/csv.mjs';

const raiz = fileURLToPath(new URL('..', import.meta.url));

export function armarTrazosApp({ secuencias, carpetaCache, rutasTxt } = {}) {
  const sec = secuencias ?? JSON.parse(readFileSync(join(raiz, 'datos/investigacion/secuencias.json'), 'utf8'));
  const rutasOrden = rutasTxt ?? leerCSV(join(raiz, 'datos/gtfs-sjr/routes.txt'));
  const base = armarRutas(sec, carpetaCache ?? join(raiz, 'datos/cache/osrm'));
  const porId = new Map(base.rutas.map((r) => [r.route_id, r]));
  const faltan = rutasOrden.filter((r) => !porId.has(r.route_id)).map((r) => r.route_id);
  if (faltan.length) throw new Error(`secuencias.json no trae las rutas de routes.txt: ${faltan.join(', ')}`);
  return {
    descripcion:
      'Trazos y paradas por ruta y sentido para la app (D-77, v0.9). Archivo generado por scripts/trazos-app.mjs desde datos/investigacion/secuencias.json y la caché datos/cache/osrm/ (sin consultas de red); no se edita a mano. Todo trazo es ESTIMADO · Nivel C (calles de OpenStreetMap entre las paradas con punto); nunca el recorrido real.',
    generado: base.generado,
    // Sin la dirección del sitio: la app no lleva la marca (D-02); la fuente completa queda en los archivos de datos.
    fuente: 'paradas: lista oficial por sentido de la AMEQ, texto (D-71); puntos: OpenStreetMap (ODbL); trazo: OSRM al construir',
    etiqueta: base.etiqueta,
    rutas: rutasOrden.map((r) => porId.get(r.route_id)),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const salida = join(raiz, 'web/public/datos/trazos.json');
  const t = armarTrazosApp();
  writeFileSync(salida, JSON.stringify(t) + '\n');
  const s = t.rutas.flatMap((r) => Object.values(r.sentidos));
  console.log(`DATOS DE LA APP: ${t.rutas.length} rutas, ${s.filter((x) => x.estado === 'con trazo').length} sentidos con trazo y ${s.filter((x) => x.estado !== 'con trazo').length} sin trazo → web/public/datos/trazos.json`);
}
