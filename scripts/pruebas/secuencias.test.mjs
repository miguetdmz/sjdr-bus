// R-03 fase 3 (D-68, D-77) · Pruebas de datos/investigacion/secuencias.json.
// Revisan reglas, no el conteo del día (lección 11). El único número fijo es la regla de D-70:
// 84 ruta-sentidos = las rutas de routes.txt × 2 sentidos (se calcula de routes.txt, no se escribe).
// Solo leen archivos que están en git (lección 5): nada de web/public/datos ni referencias/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerCSV } from '../lib/csv.mjs';

const raiz = new URL('../../', import.meta.url).pathname;
const leer = (r) => JSON.parse(readFileSync(`${raiz}${r}`, 'utf8'));
const rutasGtfs = leerCSV(`${raiz}datos/gtfs-sjr/routes.txt`);
const sec = leer('datos/investigacion/secuencias.json');
const oficial = leer('datos/cache/qrobus/paradas-sentido.json');
const cruces = leer('datos/investigacion/cruces.json');

const SENTIDOS = ['IDA', 'REGRESO'];
const ESTADOS = ['UBICADO', 'APROXIMADO', 'SIN PUNTO'];
const todos = sec.rutas.flatMap((r) => SENTIDOS.map((s) => ({ ruta: r, sentido: s, datos: r.sentidos[s] })));
const norma = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const M_LAT = 110574, M_LON = 111320 * Math.cos((20.39 * Math.PI) / 180);
const dist = (a, b) => Math.hypot((a.lat - b.lat) * M_LAT, (a.lon - b.lon) * M_LON);

test('84 ruta-sentidos exactos, en el orden de routes.txt (D-70: 42 rutas × 2 sentidos)', () => {
  assert.equal(sec.rutas.length, rutasGtfs.length, 'faltan o sobran rutas');
  assert.deepEqual(sec.rutas.map((r) => r.route_id), rutasGtfs.map((r) => r.route_id), 'orden distinto al de routes.txt');
  assert.equal(todos.length, rutasGtfs.length * 2);
  for (const { ruta, sentido, datos } of todos) assert.ok(datos, `${ruta.route_id} ${sentido}: sin entrada`);
  for (const r of sec.rutas) assert.deepEqual(Object.keys(r.sentidos), SENTIDOS, `${r.route_id}: sentidos distintos de IDA y REGRESO`);
  assert.equal(sec.resumen.ruta_sentidos, todos.length, 'el resumen no cuenta lo que hay');
});

test('cada sentido sale de SU lista oficial: mismas paradas, mismo orden y número P- (regla 10)', () => {
  for (const { ruta, sentido, datos } of todos) {
    const of = oficial.rutas.find((r) => r.route_id === ruta.route_id).sentidos[sentido];
    if (of.estado !== 'con datos') {
      assert.equal(datos.estado, 'sin secuencia', `${ruta.route_id} ${sentido}: la lista oficial dice «${of.estado}»`);
      assert.ok(datos.motivo, `${ruta.route_id} ${sentido}: sin motivo`);
      continue;
    }
    assert.equal(datos.estado, 'con secuencia');
    assert.deepEqual(datos.paradas.map((p) => [p.orden, p.numero, p.nombre]), of.paradas.map((p) => [p.orden, p.numero, p.nombre]),
      `${ruta.route_id} ${sentido}: las paradas no son las de su lista oficial`);
    assert.equal(datos.total, of.paradas.length);
  }
});

test('toda parada tiene uno de tres estados y su motivo; el punto concuerda con el estado', () => {
  for (const { ruta, sentido, datos } of todos) {
    for (const p of datos.paradas) {
      const quien = `${ruta.route_id} ${sentido} #${p.orden} «${p.nombre}»`;
      assert.ok(ESTADOS.includes(p.estado), `${quien}: estado «${p.estado}»`);
      assert.ok(typeof p.motivo === 'string' && p.motivo.trim().length > 5, `${quien}: sin motivo`);
      if (p.estado === 'SIN PUNTO') {
        assert.equal(p.lat, null, `${quien}: SIN PUNTO con latitud`);
        assert.equal(p.lon, null, `${quien}: SIN PUNTO con longitud`);
      } else {
        assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon), `${quien}: ${p.estado} sin coordenadas`);
        // la zona de San Juan del Río y alrededores; una coordenada fuera es un error de ubicación
        assert.ok(p.lat > 20.2 && p.lat < 20.7 && p.lon > -100.2 && p.lon < -99.7, `${quien}: punto fuera de la zona (${p.lat}, ${p.lon})`);
      }
      if (p.estado === 'APROXIMADO') {
        assert.equal(p.nivel, 'C', `${quien}: APROXIMADO sin nivel C (regla 8)`);
        assert.equal(p.etiqueta, 'ESTIMADO', `${quien}: APROXIMADO sin ESTIMADO (regla 2)`);
        assert.ok(p.metodo, `${quien}: APROXIMADO sin método`);
      }
      if (p.estado === 'UBICADO') assert.ok(p.metodo, `${quien}: UBICADO sin método`);
    }
  }
});

test('ningún sentido es copia del otro: ni las paradas ni los puntos (regla 10)', () => {
  for (const r of sec.rutas) {
    const [ida, vuelta] = SENTIDOS.map((s) => r.sentidos[s]);
    if (ida.estado !== 'con secuencia' || vuelta.estado !== 'con secuencia') continue;
    const of = oficial.rutas.find((x) => x.route_id === r.route_id).sentidos;
    const repiteOficial = JSON.stringify(of.IDA.paradas.map((p) => p.nombre)) === JSON.stringify(of.REGRESO.paradas.map((p) => p.nombre));
    if (repiteOficial) continue; // solo vale si las dos respuestas oficiales lo dicen así (D-71, criterio 6)
    const nombres = (d) => JSON.stringify(d.paradas.map((p) => p.nombre));
    assert.notEqual(nombres(ida), nombres(vuelta), `${r.route_id}: la vuelta repite las paradas de la ida`);
    const puntos = (d) => d.paradas.filter((p) => p.lat != null).map((p) => [p.lat, p.lon]);
    if (puntos(ida).length >= 2) {
      assert.notEqual(JSON.stringify(puntos(ida)), JSON.stringify(puntos(vuelta)), `${r.route_id}: la vuelta repite los puntos de la ida`);
      assert.notEqual(JSON.stringify(puntos(ida)), JSON.stringify([...puntos(vuelta)].reverse()), `${r.route_id}: la vuelta es la ida al revés`);
    }
  }
});

test('ningún salto de más de 3 km entre paradas seguidas con punto sin marca de dudoso (D-77, criterio 1)', () => {
  for (const { ruta, sentido, datos } of todos) {
    const conPunto = datos.paradas.filter((p) => p.lat != null);
    const saltos = [];
    for (let i = 1; i < conPunto.length; i++) {
      const [a, b] = [conPunto[i - 1], conPunto[i]];
      const d = dist(a, b);
      if (d > 3000) {
        saltos.push([a.orden, b.orden]);
        for (const p of [a, b]) {
          assert.equal(p.dudosa, true, `${ruta.route_id} ${sentido}: salto de ${Math.round(d)} m entre #${a.orden} y #${b.orden} sin marca de dudoso en #${p.orden}`);
          assert.ok(p.motivo_dudosa && /POR VERIFICAR/.test(p.motivo_dudosa), `${ruta.route_id} ${sentido} #${p.orden}: dudosa sin motivo POR VERIFICAR`);
        }
      }
    }
    assert.deepEqual(datos.saltos.map((x) => [x.de, x.a]), saltos, `${ruta.route_id} ${sentido}: la lista de saltos no es la que se mide`);
    // y al revés: una marca de dudoso necesita su causa (un salto, o el mismo texto en otro sector)
    for (const p of datos.paradas.filter((x) => x.dudosa)) {
      const porSalto = saltos.some(([x, y]) => x === p.orden || y === p.orden);
      assert.ok(porSalto || /mismo texto/.test(p.motivo_dudosa ?? ''), `${ruta.route_id} ${sentido} #${p.orden}: dudosa sin causa`);
    }
  }
});

test('los conteos del archivo son los de sus paradas (cada sentido y el resumen)', () => {
  const suma = { UBICADO: 0, APROXIMADO: 0, 'SIN PUNTO': 0, dudosas: 0, paradas: 0 };
  for (const { ruta, sentido, datos } of todos) {
    for (const e of ESTADOS) assert.equal(datos.conteo[e], datos.paradas.filter((p) => p.estado === e).length, `${ruta.route_id} ${sentido}: conteo de ${e}`);
    assert.equal(datos.conteo.dudosas, datos.paradas.filter((p) => p.dudosa).length);
    assert.equal(ESTADOS.reduce((n, e) => n + datos.conteo[e], 0), datos.total, `${ruta.route_id} ${sentido}: faltan paradas sin estado`);
    for (const e of ESTADOS) suma[e] += datos.conteo[e];
    suma.dudosas += datos.conteo.dudosas;
    suma.paradas += datos.total;
  }
  for (const k of Object.keys(suma)) assert.equal(sec.resumen[k], suma[k], `resumen.${k}`);
});

test('un punto reutilizado de cruces.json es el de ese mismo texto en esa misma ruta (lección 3)', () => {
  let reutilizados = 0;
  for (const { ruta, sentido, datos } of todos) {
    const general = cruces.rutas.find((r) => r.route_id === ruta.route_id);
    for (const p of datos.paradas.filter((x) => /reutilizado de cruces/.test(x.metodo ?? ''))) {
      reutilizados++;
      const hay = general?.cruces?.some((c) => norma(c.texto) === norma(p.nombre) && c.lat === p.lat && c.lon === p.lon);
      assert.ok(hay, `${ruta.route_id} ${sentido} #${p.orden} «${p.nombre}»: dice reutilizado y cruces.json no tiene ese punto`);
    }
  }
  assert.ok(reutilizados > 0, 'ningún punto reutilizado: ¿se dejó de leer cruces.json?');
});

test('la misma parada (mismo texto) no queda en dos sectores distintos sin que se diga', () => {
  // Un texto con puntos a más de 3 km entre sí en distintas rutas: todos quedan marcados dudosos.
  // (Benito Juárez existe en dos zonas; el archivo no lo esconde.)
  const porTexto = new Map();
  for (const { ruta, sentido, datos } of todos) for (const p of datos.paradas.filter((x) => x.lat != null)) {
    const k = norma(p.nombre);
    if (!porTexto.has(k)) porTexto.set(k, []);
    porTexto.get(k).push({ ...p, de: `${ruta.route_id} ${sentido}` });
  }
  for (const [texto, lista] of porTexto) {
    let lejos = false;
    for (const a of lista) for (const b of lista) if (dist(a, b) > 3000) lejos = true;
    if (lejos) for (const p of lista) assert.equal(p.dudosa, true, `«${texto}» (${p.de} #${p.orden}): puntos a más de 3 km entre rutas y sin marca de dudoso`);
  }
});

test('sin coordenadas ni trazos de Google ni de la página de qrobus en el archivo (reglas 4 y 6)', () => {
  const texto = readFileSync(`${raiz}datos/investigacion/secuencias.json`, 'utf8');
  assert.doesNotMatch(texto, /google|polyline|overview_polyline|rutaMostrar|maps\.googleapis/i);
  for (const { datos } of todos) for (const p of datos.paradas) {
    for (const k of Object.keys(p)) assert.doesNotMatch(k, /poly|google|latitud|longitud/i, `campo prohibido «${k}»`);
  }
});
