// D-77 v0.9 parte 1: los trazos de la app salen de la caché de OSRM, sin red, por ruta y sentido.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { leerCSV } from '../lib/csv.mjs';
import { armarTrazosApp } from '../trazos-app.mjs';

const rutasTxt = leerCSV(new URL('../../datos/gtfs-sjr/routes.txt', import.meta.url).pathname);
const secuencias = JSON.parse(readFileSync(new URL('../../datos/investigacion/secuencias.json', import.meta.url), 'utf8'));

// Ninguna consulta de red: si algo llama a fetch, la prueba falla.
const fetchOriginal = globalThis.fetch;
globalThis.fetch = () => { throw new Error('consulta de red prohibida (regla 7)'); };
const datos = armarTrazosApp();
globalThis.fetch = fetchOriginal;

const sentidos = datos.rutas.flatMap((r) => ['IDA', 'REGRESO'].map((k) => ({ r, k, s: r.sentidos[k] })));

test('trazos de la app: las rutas de routes.txt, en su orden (regla 9)', () => {
  assert.deepEqual(datos.rutas.map((r) => r.route_id), rutasTxt.map((r) => r.route_id));
  assert.equal(sentidos.length, rutasTxt.length * 2);
});

test('trazos de la app: sin ninguna consulta de red (solo la caché)', () => {
  // armarTrazosApp corrió arriba con fetch prohibido; aquí se repite con una caché vacía:
  // sin caché NO consulta, deja el sentido «sin trazo» (nada se inventa).
  globalThis.fetch = () => { throw new Error('consulta de red prohibida (regla 7)'); };
  try {
    const vacia = armarTrazosApp({ carpetaCache: mkdtempSync(join(tmpdir(), 'osrm-vacia-')) });
    for (const { s } of vacia.rutas.flatMap((r) => ['IDA', 'REGRESO'].map((k) => ({ s: r.sentidos[k] })))) {
      assert.equal(s.estado, 'sin trazo');
      assert.equal(s.trazo, null);
    }
  } finally { globalThis.fetch = fetchOriginal; }
});

test('trazos de la app: «con trazo» trae una línea de 2 puntos o más y su origen; «sin trazo» no trae línea (regla 8)', () => {
  for (const { r, k, s } of sentidos) {
    const id = `${r.route_id} ${k}`;
    assert.ok(['con trazo', 'sin trazo'].includes(s.estado), id);
    if (s.estado === 'con trazo') {
      assert.ok(Array.isArray(s.trazo) && s.trazo.length >= 2, `${id}: línea`);
      assert.equal(s.trazo_origen, 'OSRM', id);
      assert.ok(s.trazo.every((p) => p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])), id);
    } else {
      assert.equal(s.trazo, null, id);
      assert.ok(s.motivo, `${id}: dice por qué no hay trazo`);
    }
  }
});

test('trazos de la app: cada sentido lleva SUS paradas y SU trazo (regla 10)', () => {
  for (const r of datos.rutas) {
    const fuente = secuencias.rutas.find((x) => x.route_id === r.route_id);
    for (const k of ['IDA', 'REGRESO']) {
      assert.equal(r.sentidos[k].paradas.length, fuente.sentidos[k].paradas.length, `${r.route_id} ${k}: paradas de su sentido`);
    }
    const { IDA, REGRESO } = r.sentidos;
    if (IDA.trazo && REGRESO.trazo) assert.notDeepEqual(IDA.trazo, REGRESO.trazo, `${r.route_id}: el trazo de la ida no se copia a la vuelta`);
  }
});

test('trazos de la app: las paradas SIN PUNTO no llevan coordenada inventada', () => {
  for (const { r, k, s } of sentidos) {
    for (const p of s.paradas) {
      if (p.estado === 'SIN PUNTO') assert.ok(p.lat == null && p.lon == null, `${r.route_id} ${k} #${p.orden}`);
      else assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon), `${r.route_id} ${k} #${p.orden}`);
    }
  }
});
