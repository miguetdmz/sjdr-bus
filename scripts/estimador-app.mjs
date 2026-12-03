#!/usr/bin/env node
// D-77 v0.9 parte 1 · Configuración del estimador para la app (web/public/datos/estimador.json).
// Sale de datos/estimador/config.json. No inventa nada: solo revisa y copia. Cada valor lleva su
// tipo (regla 1): POR CAPTURAR (sin valor), EJEMPLO (valor de muestra) o DATO (con fuente y fecha).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerCSV } from './lib/csv.mjs';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const TIPOS = ['POR CAPTURAR', 'EJEMPLO', 'DATO'];

function revisarValor(ruta, campo, v) {
  const donde = `${ruta} ${campo}`;
  if (!v || !TIPOS.includes(v.tipo)) throw new Error(`${donde}: tipo inválido (${v?.tipo}); debe ser ${TIPOS.join(', ')}`);
  if (v.tipo === 'POR CAPTURAR' && v.valor != null) throw new Error(`${donde}: POR CAPTURAR no lleva valor`);
  if (v.tipo !== 'POR CAPTURAR' && v.valor == null) throw new Error(`${donde}: ${v.tipo} sin valor`);
  if (v.tipo === 'DATO' && (!v.fuente || !v.fecha)) throw new Error(`${donde}: un DATO lleva fuente y fecha (regla 1)`);
}

export function armarEstimadorApp({ config, rutasTxt } = {}) {
  const fuente = config ?? JSON.parse(readFileSync(join(raiz, 'datos/estimador/config.json'), 'utf8'));
  const rutas = rutasTxt ?? leerCSV(join(raiz, 'datos/gtfs-sjr/routes.txt'));
  const salida = {};
  for (const r of rutas) {
    const c = fuente.rutas[r.route_id];
    if (!c) throw new Error(`falta la configuración de la ruta ${r.route_id}`);
    for (const campo of ['unidades', 'vueltas_dia', 'horario']) revisarValor(r.route_id, campo, c[campo]);
    for (const s of ['IDA', 'REGRESO']) revisarValor(r.route_id, `${s} duracion_min`, c[s]?.duracion_min);
    salida[r.route_id] = c; // en el orden de routes.txt
  }
  return {
    descripcion: fuente.descripcion,
    origen: fuente.origen,
    rutas: salida,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const e = armarEstimadorApp();
  writeFileSync(join(raiz, 'web/public/datos/estimador.json'), JSON.stringify(e) + '\n');
  const tipos = Object.values(e.rutas).flatMap((c) => [c.unidades, c.vueltas_dia, c.horario, c.IDA.duracion_min, c.REGRESO.duracion_min]).map((v) => v.tipo);
  const n = (t) => tipos.filter((x) => x === t).length;
  console.log(`DATOS DE LA APP: estimador de ${Object.keys(e.rutas).length} rutas (${n('DATO')} DATO, ${n('EJEMPLO')} EJEMPLO, ${n('POR CAPTURAR')} POR CAPTURAR) → web/public/datos/estimador.json`);
}
