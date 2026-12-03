// D-77 v0.9 parte 1: la configuración del estimador lleva el tipo de cada valor (regla 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerCSV } from '../lib/csv.mjs';
import { armarEstimadorApp } from '../estimador-app.mjs';

const rutasTxt = leerCSV(new URL('../../datos/gtfs-sjr/routes.txt', import.meta.url).pathname);
const fuente = JSON.parse(readFileSync(new URL('../../datos/estimador/config.json', import.meta.url), 'utf8'));
const e = armarEstimadorApp();
const valores = (c) => [c.unidades, c.vueltas_dia, c.horario, c.IDA.duracion_min, c.REGRESO.duracion_min];

test('estimador: las rutas de routes.txt, en su orden, cada una con sus 5 casillas', () => {
  assert.deepEqual(Object.keys(e.rutas), rutasTxt.map((r) => r.route_id));
  for (const c of Object.values(e.rutas)) assert.equal(valores(c).length, 5);
});

test('estimador: cada valor es POR CAPTURAR (sin valor), EJEMPLO (con valor) o DATO (con valor, fuente y fecha)', () => {
  for (const [id, c] of Object.entries(e.rutas)) {
    for (const v of valores(c)) {
      assert.ok(['POR CAPTURAR', 'EJEMPLO', 'DATO'].includes(v.tipo), id);
      if (v.tipo === 'POR CAPTURAR') assert.equal(v.valor, null, id);
      else assert.notEqual(v.valor, null, id);
      if (v.tipo === 'DATO') assert.ok(v.fuente && v.fecha, `${id}: un DATO lleva fuente y fecha`);
    }
  }
});

test('estimador: la R1 trabaja con 5 unidades como DATO de Miguel (27 nov 2026, «hay días con 4»); lo demás de la R1 sigue EJEMPLO', () => {
  const r1 = e.rutas['U-001'];
  assert.equal(r1.unidades.valor, 5);
  assert.equal(r1.unidades.tipo, 'DATO');
  assert.match(r1.unidades.fuente, /Miguel/);
  assert.match(r1.unidades.fecha, /^2026-11-27$/);
  assert.match(r1.unidades.nota, /4/);
  for (const v of [r1.vueltas_dia, r1.horario, r1.IDA.duracion_min, r1.REGRESO.duracion_min]) assert.equal(v.tipo, 'EJEMPLO');
});

test('estimador: ninguna otra ruta trae un DATO (solo la unidad de la R1 es real hoy)', () => {
  const datos = Object.entries(e.rutas).flatMap(([id, c]) => valores(c).filter((v) => v.tipo === 'DATO').map(() => id));
  assert.deepEqual(datos, ['U-001']);
});

test('estimador: rechaza un tipo inválido, un POR CAPTURAR con valor y un DATO sin fuente', () => {
  const copia = () => JSON.parse(JSON.stringify(fuente));
  let c = copia(); c.rutas['U-002'].unidades.tipo = 'REAL';
  assert.throws(() => armarEstimadorApp({ config: c }), /tipo inválido/);
  c = copia(); c.rutas['U-002'].unidades.valor = 3;
  assert.throws(() => armarEstimadorApp({ config: c }), /no lleva valor/);
  c = copia(); delete c.rutas['U-001'].unidades.fuente;
  assert.throws(() => armarEstimadorApp({ config: c }), /fuente y fecha/);
  c = copia(); delete c.rutas[rutasTxt[2].route_id];
  assert.throws(() => armarEstimadorApp({ config: c }), /falta la configuración/);
});
