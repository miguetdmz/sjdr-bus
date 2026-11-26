// R-04 (D-77) · Pruebas de scripts/trazos-osrm.mjs, de la caché datos/cache/osrm/ y de
// docs/maquetas/integral/datos/rutas-trazos.js. Revisan reglas, no el conteo del día (lección 11).
// Solo leen archivos de git (lección 5); corren igual con TZ=UTC. Las consultas son a un OSRM
// falso: ninguna prueba sale a la red.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { leerCSV } from '../lib/csv.mjs';
import {
  coordenadasDe, huellaCoordenadas, archivoCache, cacheVigente, leerCache, partirEnTramos, ahoraMx,
  consultarTramo, procesarTodo, insigniaDe, armarRutas, PAUSA_MS, MAX_PUNTOS, urlDe,
} from '../trazos-osrm.mjs';

const raiz = new URL('../../', import.meta.url).pathname;
const leer = (r) => JSON.parse(readFileSync(`${raiz}${r}`, 'utf8'));
const rutasGtfs = leerCSV(`${raiz}datos/gtfs-sjr/routes.txt`);
const sec = leer('datos/investigacion/secuencias.json');
const CACHE = `${raiz}datos/cache/osrm`;
const SENTIDOS = ['IDA', 'REGRESO'];

const textoJs = readFileSync(`${raiz}docs/maquetas/integral/datos/rutas-trazos.js`, 'utf8');
const ventana = {};
vm.runInNewContext(textoJs, { window: ventana });
const datos = JSON.parse(JSON.stringify(ventana.SJDR_RUTAS)); // fuera del contexto de vm (deepEqual)
const todos = datos.rutas.flatMap((r) => SENTIDOS.map((s) => ({ ruta: r, sentido: s, d: r.sentidos[s] })));

const M_LAT = 110574, M_LON = 111320 * Math.cos((20.39 * Math.PI) / 180);
const dist = (a, b) => Math.hypot((a[0] - b[0]) * M_LAT, (a[1] - b[1]) * M_LON);
const r5 = (n) => Number(n.toFixed(5));

// ---------- la maqueta: forma del CONTRATO ----------
test('rutas-trazos.js: 84 ruta-sentidos exactos en el orden de routes.txt (D-70: 42 × 2)', () => {
  assert.equal(datos.rutas.length, rutasGtfs.length);
  assert.deepEqual(datos.rutas.map((r) => r.route_id), rutasGtfs.map((r) => r.route_id));
  assert.deepEqual(datos.rutas.map((r) => r.numero), rutasGtfs.map((r) => r.route_short_name));
  assert.equal(todos.length, rutasGtfs.length * 2);
  for (const r of datos.rutas) assert.deepEqual(Object.keys(r.sentidos), SENTIDOS);
});

test('rutas-trazos.js: forma de CONTRATO.md, etiqueta ESTIMADO y insignia como la app (nunca «Ruta 001»)', () => {
  assert.equal(datos.etiqueta, 'ESTIMADO · Nivel C');
  assert.ok(/qrobus\.gob\.mx/.test(datos.fuente) && /OSM/.test(datos.fuente) && /OSRM/.test(datos.fuente));
  assert.ok(datos.generado === null || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-06:00$/.test(datos.generado), `generado: ${datos.generado}`);
  const insignias = new Set();
  for (const r of datos.rutas) {
    assert.deepEqual(Object.keys(r), ['route_id', 'numero', 'insignia', 'nombre', 'sentidos']);
    const gtfs = rutasGtfs.find((x) => x.route_id === r.route_id);
    assert.equal(r.nombre, gtfs.route_long_name);
    assert.equal(r.insignia, `${r.route_id.startsWith('I-') ? 'T' : 'R'}${r.numero.replace(/^0+(?=\d)/, '')}`);
    assert.doesNotMatch(r.insignia, /ruta/i);
    insignias.add(r.insignia);
  }
  assert.equal(insignias.size, datos.rutas.length, 'dos rutas comparten insignia (23 ≠ 023)');
  for (const { ruta, sentido, d } of todos) {
    const quien = `${ruta.route_id} ${sentido}`;
    for (const k of ['estado', 'motivo', 'paradas', 'trazo', 'trazo_origen', 'largo_m']) assert.ok(k in d, `${quien}: falta «${k}»`);
    assert.ok(['con trazo', 'sin trazo'].includes(d.estado), `${quien}: estado «${d.estado}»`);
    assert.ok(typeof d.motivo === 'string' && d.motivo.length > 5, `${quien}: sin motivo`);
    for (const p of d.paradas) {
      assert.ok(['UBICADO', 'APROXIMADO', 'SIN PUNTO'].includes(p.estado));
      if (p.estado === 'SIN PUNTO') assert.ok(p.lat === null && p.lon === null, `${quien} #${p.orden}: SIN PUNTO con coordenadas`);
      else assert.ok(Number.isFinite(p.lat) && Number.isFinite(p.lon));
    }
  }
});

test('rutas-trazos.js coincide con secuencias.json: mismas paradas, mismo orden, mismos puntos', () => {
  for (const { ruta, sentido, d } of todos) {
    const s = sec.rutas.find((r) => r.route_id === ruta.route_id).sentidos[sentido];
    assert.deepEqual(
      d.paradas.map((p) => [p.orden, p.numero, p.nombre, p.estado, p.lat === null ? null : r5(p.lat), p.lon === null ? null : r5(p.lon), p.dudosa === true]),
      s.paradas.map((p) => [p.orden, p.numero, p.nombre, p.estado, p.lat === null ? null : r5(p.lat), p.lon === null ? null : r5(p.lon), p.dudosa === true]),
      `${ruta.route_id} ${sentido}: las paradas de la maqueta no son las de secuencias.json`);
  }
});

test('un sentido con trazo trae un trazo OSRM de verdad; uno sin trazo dice por qué y no lo inventa', () => {
  for (const { ruta, sentido, d } of todos) {
    const quien = `${ruta.route_id} ${sentido}`;
    const s = sec.rutas.find((r) => r.route_id === ruta.route_id).sentidos[sentido];
    const coords = coordenadasDe(s);
    if (d.estado === 'con trazo') {
      assert.equal(d.trazo_origen, 'OSRM', `${quien}: el trazo no viene de OSRM`);
      assert.ok(Array.isArray(d.trazo) && d.trazo.length >= 2, `${quien}: trazo vacío`);
      assert.ok(d.largo_m > 0, `${quien}: sin largo`);
      for (const p of d.trazo) assert.ok(p.length === 2 && p[0] > 20.2 && p[0] < 20.7 && p[1] > -100.2 && p[1] < -99.7, `${quien}: punto de trazo fuera de la zona ${p}`);
      // el trazo empieza y termina junto a la primera y la última parada con punto (OSRM las pega a la calle)
      assert.ok(dist(d.trazo[0], coords[0]) < 600, `${quien}: el trazo no empieza en la primera parada`);
      assert.ok(dist(d.trazo[d.trazo.length - 1], coords[coords.length - 1]) < 600, `${quien}: el trazo no termina en la última parada`);
    } else {
      assert.equal(d.trazo, null, `${quien}: «sin trazo» con trazo`);
      assert.equal(d.largo_m, null);
      assert.equal(d.trazo_origen, null);
    }
    // nada se esconde: con 2 o más puntos y su caché hecha, hay trazo; sin ellos, no
    if (coords.length >= 2 && cacheVigente(leerCache(archivoCache(CACHE, ruta.route_id, sentido)), coords)) {
      const c = leerCache(archivoCache(CACHE, ruta.route_id, sentido));
      const ok = c.tramos.every((t) => t.respuesta?.code === 'Ok');
      assert.equal(d.estado, ok ? 'con trazo' : 'sin trazo', `${quien}: la caché dice ${ok ? 'Ok' : 'sin ruta'}`);
    } else if (coords.length < 2) {
      assert.equal(d.estado, 'sin trazo', `${quien}: menos de 2 puntos y con trazo`);
      assert.match(d.motivo, /punto/, `${quien}: el motivo no dice que faltan puntos`);
    }
  }
});

test('ningún sentido tiene el trazo del otro: ni igual ni al revés (regla 10)', () => {
  for (const r of datos.rutas) {
    const [ida, vuelta] = SENTIDOS.map((s) => r.sentidos[s]);
    if (!ida.trazo || !vuelta.trazo) continue;
    assert.notEqual(JSON.stringify(ida.trazo), JSON.stringify(vuelta.trazo), `${r.route_id}: la vuelta repite el trazo de la ida`);
    assert.notEqual(JSON.stringify(ida.trazo), JSON.stringify([...vuelta.trazo].reverse()), `${r.route_id}: la vuelta es la ida al revés`);
  }
});

test('coordenadas con 5 decimales como máximo (el archivo pesa poco)', () => {
  const uso = (n) => String(n).split('.')[1]?.length ?? 0;
  for (const { ruta, sentido, d } of todos) {
    for (const p of d.trazo ?? []) assert.ok(uso(p[0]) <= 5 && uso(p[1]) <= 5, `${ruta.route_id} ${sentido}: ${p}`);
    for (const p of d.paradas) if (p.lat !== null) assert.ok(uso(p.lat) <= 5 && uso(p.lon) <= 5, `${ruta.route_id} ${sentido} #${p.orden}`);
  }
});

test('sin campos ni dominios de Google en la maqueta ni en la caché (reglas 4 y 6)', () => {
  assert.doesNotMatch(textoJs, /google|polyline|maps\.googleapis|rutaMostrar/i);
  for (const f of readdirSync(CACHE)) assert.doesNotMatch(readFileSync(join(CACHE, f), 'utf8'), /google|polyline|maps\.googleapis/i, f);
  // la maqueta no consulta a nadie: ningún dominio de servicios en vivo
  assert.doesNotMatch(textoJs, /router\.project-osrm|nominatim|overpass-api/i);
});

// ---------- la caché ----------
test('cada caché: su secuencia es la de secuencias.json, su huella cuadra y no trae llaves (lección 8)', () => {
  const archivos = readdirSync(CACHE).filter((f) => f.endsWith('.json'));
  assert.ok(archivos.length > 0, 'la caché está vacía');
  const vistos = new Set();
  for (const f of archivos) {
    const c = JSON.parse(readFileSync(join(CACHE, f), 'utf8'));
    assert.equal(f, `${c.ruta}-${c.sentido}.json`, `${f}: el nombre no es ruta-sentido`);
    assert.ok(!vistos.has(f)); vistos.add(f);
    const s = sec.rutas.find((r) => r.route_id === c.ruta)?.sentidos[c.sentido];
    assert.ok(s, `${f}: ruta-sentido que no existe en secuencias.json`);
    const coords = coordenadasDe(s);
    assert.deepEqual(c.coordenadas, coords, `${f}: la secuencia guardada no es la de secuencias.json (¿cambió la secuencia sin consultar?)`);
    assert.equal(c.sha256_coordenadas, huellaCoordenadas(c.coordenadas), `${f}: huella de coordenadas`);
    assert.match(c.consultado, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}-06:00$/, `${f}: fecha y hora`);
    assert.equal(c.tramos.length, partirEnTramos(coords).length, `${f}: tramos`);
    for (const t of c.tramos) {
      assert.match(t.sha256_respuesta, /^[0-9a-f]{64}$/);
      assert.ok(t.intentos >= 1 && t.intentos <= 2, `${f}: más de 1 reintento`);
      assert.doesNotMatch(JSON.stringify(t.respuesta), /"hint"/, `${f}: trae hint`);
    }
    assert.doesNotMatch(readFileSync(join(CACHE, f), 'utf8'), /csrf|api[-_]?key|access[-_]?token|secret|password|authorization|bearer\s/i, `${f}: algo con forma de llave`);
  }
  // y toda ruta-sentido con 2 o más puntos tiene su caché: nada se queda sin consultar
  for (const r of sec.rutas) for (const sd of SENTIDOS) {
    const coords = coordenadasDe(r.sentidos[sd]);
    assert.equal(existsSync(archivoCache(CACHE, r.route_id, sd)), coords.length >= 2, `${r.route_id} ${sd}: ${coords.length} puntos y caché ${existsSync(archivoCache(CACHE, r.route_id, sd)) ? 'sí' : 'no'}`);
  }
});

// ---------- el programa, con un OSRM falso ----------
const OK = (lon1, lat1, lon2, lat2) => JSON.stringify({
  code: 'Ok',
  routes: [{ distance: 1234.5, duration: 100, geometry: { type: 'LineString', coordinates: [[lon1, lat1], [lon2, lat2]] } }],
  waypoints: [{ hint: 'abc', location: [lon1, lat1], name: 'x', distance: 3 }, { hint: 'def', location: [lon2, lat2], name: 'y', distance: 4 }],
});
const falso = (respuestas = []) => {
  const llamadas = [];
  const f = async (url, op) => {
    llamadas.push({ url, op });
    const r = respuestas.shift();
    if (r instanceof Error) throw r;
    const cuerpo = r ?? OK(-99.98, 20.39, -99.97, 20.4);
    return { status: r?.status ?? 200, text: async () => cuerpo };
  };
  f.llamadas = llamadas;
  return f;
};
const miniSec = (...ids) => ({
  rutas: ids.map((id, i) => ({
    route_id: id, numero: id.replace(/\D/g, ''), nombre: 'x',
    sentidos: Object.fromEntries(SENTIDOS.map((s, j) => [s, {
      estado: 'con secuencia', total: 3,
      paradas: [
        { orden: 1, numero: 'P-1', nombre: 'A-B', lat: 20.39 + i * 0.01 + j * 0.001, lon: -99.98, estado: 'UBICADO' },
        { orden: 2, numero: 'P-2', nombre: 'C-D', lat: null, lon: null, estado: 'SIN PUNTO' },
        { orden: 3, numero: 'P-3', nombre: 'E-F', lat: 20.4 + i * 0.01 + j * 0.001, lon: -99.97, estado: 'UBICADO' },
      ],
    }])),
  })),
});
const carpetaTemporal = () => mkdtempSync(join(tmpdir(), 'osrm-'));

test('la caché no se repite: con la misma secuencia ya guardada, cero consultas (D-77, criterio 2)', async () => {
  const dir = carpetaTemporal();
  try {
    const s = miniSec('U-901', 'U-902');
    const f1 = falso();
    const a = await procesarTodo({ secuencias: s, carpeta: dir, fetchFn: f1, dormir: async () => {} });
    assert.equal(a.consultas, 4);
    assert.equal(f1.llamadas.length, 4);
    const f2 = falso();
    const b = await procesarTodo({ secuencias: s, carpeta: dir, fetchFn: f2, dormir: async () => {} });
    assert.equal(f2.llamadas.length, 0, 'segunda corrida: consultó otra vez con la caché hecha');
    assert.equal(b.consultas, 0);
    assert.equal(b.desdeCache, 4);
    // si la secuencia cambia, sí se consulta (solo ese ruta-sentido)
    s.rutas[0].sentidos.IDA.paradas[2].lat = 20.41;
    const f3 = falso();
    const c = await procesarTodo({ secuencias: s, carpeta: dir, fetchFn: f3, dormir: async () => {} });
    assert.equal(f3.llamadas.length, 1);
    assert.equal(c.desdeCache, 3);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('pausa de 2 s o más entre consultas y una sola consulta por ruta-sentido', async () => {
  const dir = carpetaTemporal();
  try {
    const pausas = [];
    const f = falso();
    await procesarTodo({ secuencias: miniSec('U-901', 'U-902', 'U-903'), carpeta: dir, fetchFn: f, dormir: async (ms) => { pausas.push(ms); } });
    assert.equal(f.llamadas.length, 6, 'más de una consulta por ruta-sentido');
    assert.equal(pausas.length, 5, 'falta la pausa entre consultas');
    assert.ok(PAUSA_MS >= 2000);
    for (const ms of pausas) assert.ok(ms >= 2000, `pausa de ${ms} ms`);
    // las SIN PUNTO no se mandan: solo las dos paradas con punto, en orden, como lon,lat
    assert.match(f.llamadas[0].url, /^https:\/\/router\.project-osrm\.org\/route\/v1\/driving\/-99\.98,20\.39;-99\.97,20\.4\?overview=full&geometries=geojson$/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('falla de red: 1 reintento máximo, anotado; si vuelve a fallar no se guarda nada', async () => {
  const dir = carpetaTemporal();
  try {
    const nota = [];
    const f1 = falso([new Error('red caída'), undefined]);
    const a = await procesarTodo({ secuencias: miniSec('U-901'), carpeta: dir, fetchFn: f1, dormir: async (ms) => nota.push(ms) });
    assert.equal(f1.llamadas.length, 2 + 1, '1 reintento + la consulta del otro sentido');
    assert.equal(a.reintentos, 1);
    const c = leerCache(archivoCache(dir, 'U-901', 'IDA'));
    assert.equal(c.tramos[0].intentos, 2);
    assert.match(c.tramos[0].notas.join(' '), /error de red/);
    const dir2 = carpetaTemporal();
    const f2 = falso([new Error('a'), new Error('b'), new Error('c'), new Error('d')]);
    const b = await procesarTodo({ secuencias: miniSec('U-901'), carpeta: dir2, fetchFn: f2, dormir: async () => {} });
    assert.equal(f2.llamadas.length, 4, 'más de 1 reintento por ruta-sentido');
    assert.equal(b.fallos.length, 2);
    assert.equal(existsSync(archivoCache(dir2, 'U-901', 'IDA')), false, 'se guardó una caché de una consulta fallida');
    rmSync(dir2, { recursive: true, force: true });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('si OSRM pidiera llave o pago (401, 402, 403) el programa se detiene; una respuesta con llave no se guarda', async () => {
  for (const status of [401, 402, 403]) {
    const f = async () => ({ status, text: async () => 'pago requerido' });
    await assert.rejects(() => consultarTramo([[20.39, -99.98], [20.4, -99.97]], { fetchFn: f, dormir: async () => {} }), new RegExp(String(status)));
  }
  const dir = carpetaTemporal();
  try {
    const conLlave = JSON.stringify({ code: 'Ok', routes: [], waypoints: [], csrf_token: 'x' });
    await assert.rejects(() => procesarTodo({ secuencias: miniSec('U-901'), carpeta: dir, fetchFn: falso([conLlave]), dormir: async () => {} }), /llave/);
    assert.equal(existsSync(archivoCache(dir, 'U-901', 'IDA')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('más de 100 puntos se parte en tramos consecutivos y la caché guarda los hint fuera', async () => {
  const coords = Array.from({ length: 150 }, (_, i) => [r5(20.35 + i * 0.0005), -99.98]);
  const tramos = partirEnTramos(coords);
  assert.equal(tramos.length, 2);
  assert.ok(tramos.every((t) => t.length <= MAX_PUNTOS));
  assert.deepEqual(tramos[0].at(-1), tramos[1][0], 'el tramo siguiente empieza donde termina el anterior');
  assert.deepEqual([...tramos[0], ...tramos[1].slice(1)], coords, 'se perdió o se repitió un punto');
  const dir = carpetaTemporal();
  try {
    const s = miniSec('U-901');
    await procesarTodo({ secuencias: s, carpeta: dir, fetchFn: falso(), dormir: async () => {} });
    const c = leerCache(archivoCache(dir, 'U-901', 'IDA'));
    assert.equal(JSON.stringify(c).includes('"hint"'), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('hora de México en la caché aunque la computadora esté en UTC; insignia R/T sin ceros', () => {
  assert.equal(ahoraMx(new Date('2026-11-26T21:40:12Z')), '2026-11-26T15:40:12-06:00');
  assert.equal(ahoraMx(new Date('2026-11-27T03:05:00Z')), '2026-11-26T21:05:00-06:00');
  assert.equal(insigniaDe('U-001', '001'), 'R1');
  assert.equal(insigniaDe('U-009B', '009B'), 'R9B');
  assert.equal(insigniaDe('U-23', '23'), 'R23');
  assert.equal(insigniaDe('I-023', '023'), 'T23');
  assert.equal(urlDe([[20.39, -99.98]], 'https://x').startsWith('https://x/-99.98,20.39?'), true);
  assert.equal(armarRutas({ rutas: [] }, CACHE).rutas.length, 0);
});
