// Pilar 1 del Plan de Control: integridad del pipeline de datos estáticos.
// Verifica que los generadores armen payloads completos y coherentes desde datos/
// sin depender de archivos generados previamente ni de maquetas históricas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarCampoApp, armarDatosApp, armarLugaresApp, armarParadasApp } from '../datos-app.mjs';
import { armarTrazosApp } from '../trazos-app.mjs';
import { armarEstimadorApp } from '../estimador-app.mjs';

const datos = armarDatosApp();
const trazos = armarTrazosApp();
const estimador = armarEstimadorApp();

test('datos-app: arma todas las rutas con route_id, tipo, extremos y fichas válidas', () => {
  assert.ok(datos.rutas.length >= 42, `esperaba al menos 42 rutas, llegaron ${datos.rutas.length}`);
  const ids = new Set();
  for (const r of datos.rutas) {
    assert.ok(r.route_id && !ids.has(r.route_id), `route_id duplicado o vacío: ${r.route_id}`);
    ids.add(r.route_id);
    assert.ok(r.tipo === 'urbana' || r.tipo === 'intermunicipal', `tipo inválido en ${r.route_id}`);
    assert.ok(r.extremos?.origen && r.extremos?.destino, `faltan extremos en ${r.route_id}`);
    if (r.grupo === 'verificada') {
      assert.ok(r.sentidos?.ida && r.sentidos?.vuelta, `ruta verificada sin sentidos: ${r.route_id}`);
    }
  }
});

test('trazos-app: cubre todas las rutas y cada sentido con trazo tiene coordenadas válidas', () => {
  assert.equal(trazos.rutas.length, datos.rutas.length);
  let conTrazo = 0;
  for (const r of trazos.rutas) {
    for (const clave of ['IDA', 'REGRESO']) {
      const s = r.sentidos?.[clave];
      if (!s) continue;
      assert.ok(Array.isArray(s.paradas), `${r.route_id} ${clave} sin arreglo de paradas`);
      if (s.estado === 'con trazo') {
        conTrazo++;
        assert.ok(Array.isArray(s.trazo) && s.trazo.length >= 2, `${r.route_id} ${clave} con trazo vacío`);
      }
    }
  }
  assert.ok(conTrazo > 0, 'debe haber sentidos con trazo');
});

test('estimador-app: genera configuración tipada para cada ruta sin inventar valores', () => {
  const TIPOS_VALIDOS = new Set(['DATO', 'EJEMPLO', 'POR CAPTURAR']);
  assert.equal(Object.keys(estimador.rutas).length, datos.rutas.length);
  for (const [id, cfg] of Object.entries(estimador.rutas)) {
    for (const campo of [cfg.unidades, cfg.vueltas_dia, cfg.horario, cfg.IDA?.duracion_min, cfg.REGRESO?.duracion_min]) {
      assert.ok(campo && TIPOS_VALIDOS.has(campo.tipo), `${id}: tipo de valor inválido (${campo?.tipo})`);
    }
  }
});

test('paradas, lugares y campo: se arman con coordenadas finitas y sin errores', () => {
  const paradas = armarParadasApp();
  const lugares = armarLugaresApp();
  const campo = armarCampoApp();
  assert.ok(paradas.paradas.length > 0);
  for (const p of paradas.paradas) {
    assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon), `coordenada inválida en ${p.stop_id}`);
  }
  assert.ok(lugares.lugares.length > 100);
  for (const l of lugares.lugares) {
    assert.ok(l.nombre && Number.isFinite(l.lat) && Number.isFinite(l.lon), `lugar inválido: ${l.nombre}`);
  }
  assert.equal(campo.rutas.length, datos.rutas.length);
});
