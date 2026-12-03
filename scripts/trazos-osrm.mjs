#!/usr/bin/env node
// R-04 (D-77) · Trazos de cada ruta-sentido con el OSRM público, SOLO al construir el dato.
//
//   entrada: datos/investigacion/secuencias.json (R-03 fase 3)
//   caché:   datos/cache/osrm/<route_id>-<SENTIDO>.json (una consulta por ruta-sentido)
//   salida:  docs/maquetas/integral/datos/rutas-trazos.js (window.SJDR_RUTAS, CONTRATO.md)
//
// Uso:
//   node scripts/trazos-osrm.mjs            consulta lo que no tenga caché (pausa de 2 s o más
//                                           entre consultas) y arma rutas-trazos.js
//   node scripts/trazos-osrm.mjs --sin-red  no consulta nada: arma rutas-trazos.js con la caché
//
// Reglas (D-77, criterio 2): ninguna consulta si ya hay caché con la misma secuencia; si una
// consulta falla por red, 1 reintento máximo (anotado); la app y la maqueta nunca consultan OSRM.
// Lección 8: la respuesta se revisa en busca de llaves antes de guardarla.
// OSRM no pide llave ni pago; si respondiera 401, 402 o 403 el programa se detiene y lo dice.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const raiz = new URL('..', import.meta.url).pathname;
export const URL_OSRM = 'https://router.project-osrm.org/route/v1/driving';
export const PAUSA_MS = 2200; // ≥ 2 s entre consultas (D-77)
export const MAX_PUNTOS = 100; // si una secuencia trae más, se parte en tramos consecutivos
export const DECIMALES = 5;
const AGENTE = 'sjdr-bus-construir-dato/1.0 (iniciativa independiente, caché en el repositorio)';

export const sha256 = (t) => createHash('sha256').update(t).digest('hex');
const redondear = (n) => Number(n.toFixed(DECIMALES));

// Hora de México con su desfase («2026-11-26T15:40:12-06:00»).
export function ahoraMx(fecha = new Date()) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'longOffset',
  }).formatToParts(fecha).map((p) => [p.type, p.value]));
  const desfase = (partes.timeZoneName.replace('GMT', '') || '+00:00').replace(/^([+-])(\d):/, '$10$2:');
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}:${partes.second}${desfase}`;
}

// ---------- la secuencia de un sentido → la lista de coordenadas que se manda ----------
// Las paradas con punto (UBICADO o APROXIMADO), en orden, a 5 decimales, sin repetir el mismo
// punto dos veces seguidas. Las SIN PUNTO no entran (no hay dato).
export function coordenadasDe(sentido) {
  const lista = [];
  for (const p of sentido.paradas ?? []) {
    if (p.lat == null || p.lon == null) continue;
    const c = [redondear(p.lat), redondear(p.lon)];
    const u = lista[lista.length - 1];
    if (!u || u[0] !== c[0] || u[1] !== c[1]) lista.push(c);
  }
  return lista;
}
export const huellaCoordenadas = (coords) => sha256(JSON.stringify(coords));
export const archivoCache = (carpeta, route_id, sentido) => `${carpeta}/${route_id}-${sentido}.json`;

// Tramos consecutivos (el último punto de un tramo es el primero del siguiente).
export function partirEnTramos(coords, max = MAX_PUNTOS) {
  if (coords.length <= max) return [coords];
  const tramos = [];
  for (let i = 0; i < coords.length - 1; i += max - 1) tramos.push(coords.slice(i, Math.min(i + max, coords.length)));
  return tramos;
}

// ---------- caché ----------
export function leerCache(archivo) {
  if (!existsSync(archivo)) return null;
  try { return JSON.parse(readFileSync(archivo, 'utf8')); } catch { return null; }
}
// La caché sirve si se hizo con la MISMA secuencia (misma huella) y trae su respuesta.
export function cacheVigente(cache, coords) {
  return Boolean(cache && cache.sha256_coordenadas === huellaCoordenadas(coords) && Array.isArray(cache.tramos) && cache.tramos.length);
}

// Lección 8: nada con forma de llave entra al repositorio.
const FORMA_DE_LLAVE = /csrf|api[-_]?key|access[-_]?token|secret|password|authorization|bearer\s/i;
export function revisarSinLlaves(texto) {
  const m = FORMA_DE_LLAVE.exec(texto);
  if (m) throw new Error(`la respuesta de OSRM trae algo con forma de llave («${m[0]}»): no se guarda (lección 8)`);
}

// ---------- una consulta ----------
export const urlDe = (coords, base = URL_OSRM) => `${base}/${coords.map(([la, lo]) => `${lo},${la}`).join(';')}?overview=full&geometries=geojson`;

async function pedir(url, fetchFn) {
  const r = await fetchFn(url, { headers: { 'User-Agent': AGENTE, Accept: 'application/json' } });
  const texto = await r.text();
  return { status: r.status, texto };
}

// 1 consulta con 1 reintento máximo por red (o por 429/5xx). 401/402/403: se detiene.
export async function consultarTramo(coords, { fetchFn = fetch, base = URL_OSRM, dormir = (ms) => new Promise((r) => setTimeout(r, ms)), pausaMs = PAUSA_MS } = {}) {
  const url = urlDe(coords, base);
  const notas = [];
  for (let intento = 1; intento <= 2; intento++) {
    let res = null;
    try {
      res = await pedir(url, fetchFn);
    } catch (e) {
      notas.push(`intento ${intento}: error de red (${e.cause?.code ?? e.message})`);
    }
    if (res) {
      if ([401, 402, 403].includes(res.status)) throw new Error(`OSRM respondió ${res.status}: pide llave o pago; se detiene (D-77, presupuesto $0)`);
      if (res.status === 200 || (res.status >= 400 && res.status < 500 && res.status !== 429)) return { url, status: res.status, texto: res.texto, intentos: intento, notas };
      notas.push(`intento ${intento}: respuesta HTTP ${res.status}`);
    }
    if (intento === 1) await dormir(pausaMs);
  }
  return { url, status: null, texto: null, intentos: 2, notas };
}

// Lo que se guarda de la respuesta: todo, sin los «hint» de los waypoints (texto opaco de OSRM
// para acelerar consultas; no sirve a nadie y pesa).
export function limpiarRespuesta(crudo) {
  const r = JSON.parse(crudo);
  for (const w of r.waypoints ?? []) delete w.hint;
  return r;
}

// Una ruta-sentido completa: todos sus tramos. Devuelve el objeto de caché, o null si falló.
export async function consultarSentido({ route_id, sentido, coords }, opciones = {}) {
  const tramos = [];
  const dormir = opciones.dormir ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const pausaMs = opciones.pausaMs ?? PAUSA_MS;
  const partes = partirEnTramos(coords);
  for (let i = 0; i < partes.length; i++) {
    if (i > 0) await dormir(pausaMs);
    const q = await consultarTramo(partes[i], opciones);
    if (q.texto == null) return { fallo: `sin respuesta de OSRM: ${q.notas.join('; ')}`, notas: q.notas };
    revisarSinLlaves(q.texto);
    let respuesta;
    try { respuesta = limpiarRespuesta(q.texto); } catch { return { fallo: `OSRM respondió HTTP ${q.status} sin JSON`, notas: q.notas }; }
    tramos.push({
      puntos: partes[i].length, url: q.url, status_http: q.status, intentos: q.intentos,
      ...(q.notas.length ? { notas: q.notas } : {}),
      sha256_respuesta: sha256(q.texto), respuesta,
    });
  }
  return {
    ruta: route_id, sentido,
    consultado: (opciones.ahora ?? ahoraMx)(),
    fuente: 'OSRM público (router.project-osrm.org), perfil driving, datos de OpenStreetMap (ODbL 1.0)',
    como_leer: 'Una consulta por ruta-sentido (o varias si pasa de 100 puntos). «coordenadas» = lista [lat, lon] enviada, en orden; «respuesta» = lo que OSRM devolvió, sin los hint de los waypoints. Trazo ESTIMADO · Nivel C: sigue la calle más probable entre paradas, no el recorrido real.',
    coordenadas: coords,
    sha256_coordenadas: huellaCoordenadas(coords),
    tramos,
  };
}

// Escritura legible y liviana: los datos de arriba uno por renglón; la lista de coordenadas y
// cada tramo (con su respuesta) en un solo renglón cada uno.
export function escribirCache(archivo, cache) {
  const { tramos, coordenadas, ...resto } = cache;
  const cuerpo = Object.entries(resto).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  cuerpo.push(`  "coordenadas": ${JSON.stringify(coordenadas)}`);
  cuerpo.push(`  "tramos": [\n${tramos.map((x) => `    ${JSON.stringify(x)}`).join(',\n')}\n  ]`);
  writeFileSync(archivo, `{\n${cuerpo.join(',\n')}\n}\n`);
}

// ---------- de la caché al trazo ----------
// Un sentido con su caché → { trazo [[lat, lon]], largo_m } o { motivo } si OSRM no trazó.
export function trazoDeCache(cache) {
  const trazo = [];
  let largo = 0;
  for (const t of cache.tramos) {
    const ruta = t.respuesta?.routes?.[0];
    if (t.respuesta?.code !== 'Ok' || !ruta?.geometry?.coordinates?.length) {
      return { motivo: `OSRM no trazó la ruta (code «${t.respuesta?.code ?? 'sin código'}»${t.respuesta?.message ? `: ${t.respuesta.message}` : ''})` };
    }
    largo += ruta.distance;
    for (const [lon, lat] of ruta.geometry.coordinates) {
      const p = [redondear(lat), redondear(lon)];
      const u = trazo[trazo.length - 1];
      if (!u || u[0] !== p[0] || u[1] !== p[1]) trazo.push(p);
    }
  }
  return { trazo, largo_m: Math.round(largo) };
}

// «009B» → «R9B», «023» intermunicipal → «T23» (la misma regla que la app: web/src/tarjetas.ts).
export const insigniaDe = (route_id, numero) => `${route_id.startsWith('I-') ? 'T' : 'R'}${numero.replace(/^0+(?=\d)/, '')}`;

export function armarRutas(secuencias, carpetaCache) {
  let ultima = null;
  const rutas = secuencias.rutas.map((r) => {
    const sentidos = {};
    for (const sentido of ['IDA', 'REGRESO']) {
      const s = r.sentidos[sentido];
      const paradas = s.paradas.map((p) => ({
        orden: p.orden, numero: p.numero, nombre: p.nombre, lat: p.lat ?? null, lon: p.lon ?? null, estado: p.estado,
        ...(p.dudosa ? { dudosa: true } : {}),
      }));
      const coords = coordenadasDe(s);
      let base;
      if (coords.length < 2) {
        base = { estado: 'sin trazo', motivo: `solo ${coords.length} parada${coords.length === 1 ? '' : 's'} con punto de ${s.total}: no hay con qué trazar (SIN PUNTO no se inventa)`, trazo: null, trazo_origen: null, largo_m: null };
      } else {
        const cache = leerCache(archivoCache(carpetaCache, r.route_id, sentido));
        if (!cacheVigente(cache, coords)) {
          base = { estado: 'sin trazo', motivo: 'todavía sin consulta a OSRM para esta secuencia (o la secuencia cambió)', trazo: null, trazo_origen: null, largo_m: null };
        } else {
          if (!ultima || cache.consultado > ultima) ultima = cache.consultado;
          const t = trazoDeCache(cache);
          base = t.trazo
            ? { estado: 'con trazo', motivo: `OSRM sobre ${coords.length} paradas con punto de ${s.total} (las SIN PUNTO no entran); ESTIMADO · Nivel C`, trazo: t.trazo, trazo_origen: 'OSRM', largo_m: t.largo_m }
            : { estado: 'sin trazo', motivo: t.motivo, trazo: null, trazo_origen: null, largo_m: null };
        }
      }
      sentidos[sentido] = { ...base, paradas };
    }
    return { route_id: r.route_id, numero: r.numero, insignia: insigniaDe(r.route_id, r.numero), nombre: r.nombre, sentidos };
  });
  return {
    generado: ultima,
    fuente: 'paradas: qrobus.gob.mx (texto, D-71); puntos: OSM (ODbL); trazo: OSRM al construir',
    etiqueta: 'ESTIMADO · Nivel C',
    rutas,
  };
}

export function textoJs(obj) {
  return `// Generado por scripts/trazos-osrm.mjs (R-04, D-77) desde datos/investigacion/secuencias.json y datos/cache/osrm/.\n`
    + `// Mismo formato que piloto.js (CONTRATO.md). No se edita a mano. ESTIMADO · Nivel C; nunca EN VIVO.\n`
    + `window.SJDR_RUTAS = ${JSON.stringify(obj)};\n`;
}

// ---------- recorrer todas las ruta-sentidos ----------
// Para cada una con 2 o más puntos: si la caché vigente existe NO se consulta (criterio 2);
// si no, 1 consulta (con su pausa) y se guarda. `fetchFn` y `dormir` se pueden cambiar (pruebas).
export async function obtenerSentido({ route_id, sentido, coords, carpeta, sinRed = false, ...opciones }) {
  const archivo = archivoCache(carpeta, route_id, sentido);
  if (cacheVigente(leerCache(archivo), coords)) return { origen: 'cache', archivo };
  if (sinRed) return { origen: 'falta', archivo, fallo: 'sin caché y --sin-red' };
  const c = await consultarSentido({ route_id, sentido, coords }, opciones);
  if (c.fallo) return { origen: 'fallo', archivo, fallo: c.fallo };
  escribirCache(archivo, c);
  return { origen: 'consulta', archivo, consultas: c.tramos.length, reintentos: c.tramos.reduce((n, t) => n + (t.intentos - 1), 0) };
}

export async function procesarTodo({ secuencias, carpeta, sinRed = false, dormir = (ms) => new Promise((r) => setTimeout(r, ms)), pausaMs = PAUSA_MS, registro = () => {}, ...opciones }) {
  mkdirSync(carpeta, { recursive: true });
  const r = { consultas: 0, reintentos: 0, desdeCache: 0, sinConsulta: 0, sinCache: [], fallos: [] };
  let hizoConsulta = false;
  for (const ruta of secuencias.rutas) {
    for (const sentido of ['IDA', 'REGRESO']) {
      const coords = coordenadasDe(ruta.sentidos[sentido]);
      if (coords.length < 2) { r.sinConsulta++; continue; }
      // la pausa va ANTES de cada consulta que no sea la primera (D-77: 2 s o más)
      const archivo = archivoCache(carpeta, ruta.route_id, sentido);
      if (!sinRed && hizoConsulta && !cacheVigente(leerCache(archivo), coords)) await dormir(pausaMs);
      const x = await obtenerSentido({ route_id: ruta.route_id, sentido, coords, carpeta, sinRed, dormir, pausaMs, ...opciones });
      if (x.origen === 'cache') r.desdeCache++;
      else if (x.origen === 'falta') r.sinCache.push(`${ruta.route_id}-${sentido}`); // --sin-red: no es error, queda «sin trazo»
      else if (x.origen === 'consulta') { hizoConsulta = true; r.consultas += x.consultas; r.reintentos += x.reintentos; registro(`OSRM ${ruta.route_id}-${sentido}: ${coords.length} puntos, ${x.consultas} consulta(s)`); }
      else r.fallos.push(`${ruta.route_id} ${sentido}: ${x.fallo}`);
    }
  }
  return r;
}

// ---------- programa ----------
async function principal() {
  const sinRed = process.argv.includes('--sin-red');
  const carpeta = `${raiz}datos/cache/osrm`;
  const secuencias = JSON.parse(readFileSync(`${raiz}datos/investigacion/secuencias.json`, 'utf8'));
  const r = await procesarTodo({ secuencias, carpeta, sinRed, registro: console.log });
  const rutas = armarRutas(secuencias, carpeta);
  writeFileSync(`${raiz}docs/maquetas/integral/datos/rutas-trazos.js`, textoJs(rutas));
  const todos = rutas.rutas.flatMap((x) => Object.values(x.sentidos));
  console.log(`TRAZOS: ${todos.filter((s) => s.estado === 'con trazo').length} con trazo, ${todos.filter((s) => s.estado === 'sin trazo').length} sin trazo; consultas ${r.consultas}, reintentos ${r.reintentos}, desde caché ${r.desdeCache}, sin caché (solo --sin-red) ${r.sinCache.length}, sin consulta (menos de 2 puntos) ${r.sinConsulta}`);
  if (r.fallos.length) { console.error(`FALLOS (${r.fallos.length}):\n  ${r.fallos.join('\n  ')}`); process.exit(1); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await principal();
