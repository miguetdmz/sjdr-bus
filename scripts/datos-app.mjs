#!/usr/bin/env node
// M-02: arma los datos que lee la app (web/public/datos/rutas.json) a partir de
// los archivos del GTFS-SJR y de las fichas. Como una hoja de ruta de producción
// que se imprime desde el plano: la app no tiene datos escritos a mano, y si el
// plano cambia, la hoja se vuelve a imprimir sola antes de compilar.
//
// Fuentes:
//   datos/gtfs-sjr/routes.txt  → orden, route_id, número y nombre (HANDOFF §4, D-08)
//   datos/fichas/rutas.json    → grupo, nivel, fuente, fecha y cifras por sentido
//   datos/gtfs-sjr/stops.txt   → paradas de OpenStreetMap (M-05, N-08), POR
//                                VERIFICAR EN CAMPO y sin asignar a ninguna ruta
//
// No calcula nada: no hay tiempos, frecuencias ni trazos. Solo copia.
//
// Uso:
//   node scripts/datos-app.mjs            escribe web/public/datos/rutas.json, paradas.json y lugares.json
//   node scripts/datos-app.mjs --salida=<archivo>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerCSV } from './lib/csv.mjs';
import { armarTrazosApp } from './trazos-app.mjs';
import { armarEstimadorApp } from './estimador-app.mjs';

const raiz = fileURLToPath(new URL('..', import.meta.url));

// Tipo según el prefijo del route_id (D-08): U- urbana, I- intermunicipal.
const TIPOS = { U: 'urbana', I: 'intermunicipal' };

// D-50 (respuesta 5): cada extremo de ruta como zona probable. Los puntos salen
// de extremos-finales.json (R-03); radios y zonas por cercanía, de
// zonas-probables.json. Nada se mueve ni se inventa: un FALTANTE sin zona por
// cercanía queda como FALTANTE, sin coordenada.
const ESTADOS_RADIO = ['VERIFICADA', 'UBICADO POR MIGUEL', 'POR VERIFICAR', 'REFERENCIA DE ZONA'];

function radioDe(estado, radios) {
  const clave = ESTADOS_RADIO.find((e) => estado.startsWith(e));
  if (!clave) throw new Error(`estado de extremo sin radio en zonas-probables.json: ${estado}`);
  return radios[clave];
}

function zonaDe(l, lugares, zonas) {
  if (l.lat != null && l.lon != null) {
    return { lugar: l.lugar, lat: l.lat, lon: l.lon, radio_m: radioDe(l.estado, zonas.radios_m), estado: l.estado, fuente: l.fuente };
  }
  const c = zonas.cercania.find((x) => x.lugar === l.lugar);
  if (!c) return { lugar: l.lugar, faltante: true, estado: l.estado };
  const ref = lugares.find((x) => x.lugar === c.cerca_de && x.lat != null);
  if (!ref) throw new Error(`zona por cercanía sin lugar conocido: ${c.cerca_de}`);
  return {
    lugar: l.lugar,
    lat: ref.lat,
    lon: ref.lon,
    radio_m: zonas.radios_m.CERCANIA,
    estado: l.estado,
    cerca_de: c.cerca_de,
    fuente: `Zona por cercanía (D-50): ${c.evidencia} Punto de referencia: ${ref.fuente}`,
  };
}

// Origen y destino según el nombre «Origen – Destino» (D-18: la ida sale del
// origen). Se busca entre los lugares que dicen servir a esa ruta; si el nombre
// del lugar no es idéntico al del nombre de la ruta (p. ej. 004 «Col. Industrial
// Nuevo San Juan» → «Nuevo Parque Industrial»), se toma el único que sobra.
export function extremosDeRuta(numero, nombre, lugares, zonas) {
  const partes = nombre.split(' – ').map((p) => p.trim());
  const propios = lugares.filter((l) => l.rutas.includes(numero));
  const porNombre = (n) => propios.find((l) => l.lugar === n);
  let origen = porNombre(partes[0]);
  let destino = porNombre(partes[partes.length - 1]);
  const sobran = propios.filter((l) => l !== origen && l !== destino);
  if (!origen && sobran.length === 1 && destino) origen = sobran[0];
  if (!destino && sobran.length === 1 && origen) destino = sobran[0];
  if (!origen || !destino || origen === destino) {
    throw new Error(`la ruta ${numero} no tiene dos extremos claros en extremos-finales.json`);
  }
  return { origen: zonaDe(origen, lugares, zonas), destino: zonaDe(destino, lugares, zonas) };
}

export function armarDatosApp() {
  const rutas = leerCSV(join(raiz, 'datos/gtfs-sjr/routes.txt'));
  const lugares = JSON.parse(readFileSync(join(raiz, 'datos/investigacion/extremos-finales.json'), 'utf8')).lugares;
  const zonas = JSON.parse(readFileSync(join(raiz, 'datos/investigacion/zonas-probables.json'), 'utf8'));
  const fichas = JSON.parse(readFileSync(join(raiz, 'datos/fichas/rutas.json'), 'utf8'));
  const porId = new Map(fichas.rutas.map((f) => [f.route_id, f]));
  if (porId.size !== rutas.length) {
    throw new Error(`routes.txt tiene ${rutas.length} rutas y las fichas ${porId.size}`);
  }

  return {
    descripcion:
      'Datos de la app SJDR Bus. Archivo generado por scripts/datos-app.mjs desde datos/gtfs-sjr/routes.txt y datos/fichas/rutas.json; no se edita a mano. Las cifras por sentido son referencia Moovit (D-07), no fuente oficial.',
    licencia: fichas.licencia,
    actualizado: fichas.actualizado,
    rutas: rutas.map((r) => {
      const ficha = porId.get(r.route_id);
      if (!ficha) throw new Error(`la ruta ${r.route_id} de routes.txt no tiene ficha`);
      const tipo = TIPOS[r.route_id.split('-')[0]];
      if (!tipo) throw new Error(`route_id sin prefijo de tipo (D-08): ${r.route_id}`);
      const ruta = {
        route_id: r.route_id,
        numero: r.route_short_name,
        nombre: r.route_long_name,
        tipo,
        grupo: ficha.grupo,
        nivel: ficha.nivel_precision,
        fuente: ficha.fuente,
        fecha: ficha.fecha,
        extremos: extremosDeRuta(r.route_short_name, r.route_long_name, lugares, zonas),
      };
      if (ficha.grupo === 'verificada') {
        // Cada sentido con sus propias cifras (lección 2): se copian tal cual.
        ruta.sentidos = { ida: ficha.sentidos.ida, vuelta: ficha.sentidos.vuelta };
      }
      return ruta;
    }),
  };
}

// M-05: paradas de OpenStreetMap para la capa del mapa. Se copian tal cual de
// stops.txt: ninguna coordenada se mueve y ninguna parada se liga a una ruta
// (el orden por ruta y sentido sale de campo o de la AMEQ).
// Cuando OSM no trae nombre, N-08 escribió «Parada sin nombre en OSM (…)»; la
// app no lo presenta como nombre: queda en null.
const SIN_NOMBRE = /^Parada sin nombre en OSM \(/;

export function armarParadasApp() {
  const paradas = leerCSV(join(raiz, 'datos/gtfs-sjr/stops.txt'));
  return {
    descripcion:
      'Paradas de autobús que ya existen en OpenStreetMap dentro de San Juan del Río. Archivo generado por scripts/datos-app.mjs desde datos/gtfs-sjr/stops.txt; no se edita a mano. Todas POR VERIFICAR EN CAMPO y sin asignar a ninguna ruta.',
    licencia: 'ODbL 1.0 · © colaboradores de OpenStreetMap',
    paradas: paradas.map((p) => {
      const lat = Number(p.stop_lat);
      const lon = Number(p.stop_lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error(`parada sin coordenada: ${p.stop_id}`);
      if (!p.osm_id || !p.fuente || !p.fecha || !p.estado) throw new Error(`parada sin identificador, fuente, fecha o estado: ${p.stop_id}`);
      return {
        stop_id: p.stop_id,
        nombre: SIN_NOMBRE.test(p.stop_name) ? null : p.stop_name,
        lat,
        lon,
        osm_id: p.osm_id,
        url: p.stop_url,
        fuente: p.fuente,
        fecha: p.fecha,
        estado: p.estado,
      };
    }),
  };
}

// D-56 fase 2: catálogo amplio de lugares con nombre de OpenStreetMap para «¿A dónde
// quieres ir?» y «¿Desde dónde sales?». Se copian tal cual de lugares-amplio.json
// (una sola consulta, con su huella sha256): nombre, tipo en español, id de OSM y
// centro. Ninguna coordenada se mueve.
// D-66 y D-74: lista oficial de paradas por ruta y SENTIDO para la página de campo
// (web/public/campo.html). La lista sale de datos/cache/qrobus/paradas-sentido.json (D-71: solo
// texto, cada sentido con su propia respuesta, regla 10). El punto de una parada solo se toma
// de la lista general de ESA ruta (datos/investigacion/cruces.json) cuando el texto oficial
// coincide letra por letra (misma normalización que scripts/paradas-sentido.mjs); si no
// coincide, la parada va sin punto. Ningún punto se inventa ni se mueve (regla 9).
const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el', 'a']);
export function titulo(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((p, i) => (i > 0 && MINUSCULAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(' ');
}

export const normaTexto = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
export const nombreParada = (t) => String(t).split(/\s*-\s*/).map(titulo).join(' – ');
const SENTIDOS_CAMPO = [['IDA', 'I'], ['REGRESO', 'V']];

export function armarCampoApp() {
  const rutas = leerCSV(join(raiz, 'datos/gtfs-sjr/routes.txt'));
  const sentidos = JSON.parse(readFileSync(join(raiz, 'datos/cache/qrobus/paradas-sentido.json'), 'utf8'));
  const cruces = JSON.parse(readFileSync(join(raiz, 'datos/investigacion/cruces.json'), 'utf8'));
  const porId = new Map(cruces.rutas.map((r) => [r.route_id, r]));
  const porSentido = new Map(sentidos.rutas.map((r) => [r.route_id, r]));
  return {
    descripcion:
      'Lista oficial de paradas por ruta y sentido para la página de campo (D-66, D-74). Archivo generado por scripts/datos-app.mjs desde la lectura de paradas por sentido (D-71, texto) y datos/investigacion/cruces.json (punto, solo con texto idéntico de la misma ruta); no se edita a mano.',
    // Sin la dirección del sitio: la app no lleva la marca (D-02); la fuente completa queda en los archivos de datos.
    fuente: {
      lista: 'texto oficial por sentido de la AMEQ, consulta del 25 nov 2026 (D-71)',
      punto: 'lista general de la misma ruta con texto idéntico (datos/investigacion/cruces.json, R-01 y R-03)',
    },
    rutas: rutas.map((r) => {
      const fuente = porSentido.get(r.route_id), c = porId.get(r.route_id);
      const puntos = new Map();
      // D-76: los puntos del hallazgo b no entran a campo hasta la revisión de Miguel (fase 4 de R-03).
      if (c && Array.isArray(c.cruces)) for (const x of c.cruces) if (x.lat != null && x.lon != null && x.metodo !== 'D-76' && !puntos.has(normaTexto(x.texto))) puntos.set(normaTexto(x.texto), x);
      const base = { route_id: r.route_id, numero: r.route_short_name, nombre: r.route_long_name, tipo: TIPOS[r.route_id.split('-')[0]] };
      const sent = {};
      for (const [s, letra] of SENTIDOS_CAMPO) {
        const v = fuente?.sentidos?.[s];
        sent[s] = { letra, paradas: (v?.paradas ?? []).map((p) => {
          const x = puntos.get(normaTexto(p.nombre));
          return { orden: p.orden, numero: p.numero ?? null, nombre: nombreParada(p.nombre), texto: p.nombre,
            ...(x ? { lat: x.lat, lon: x.lon, estado_punto: x.estado } : {}) };
        }) };
        if (!v || v.estado !== 'con datos') sent[s].sin_lista = v?.motivo ?? 'sin lista oficial';
      }
      return { ...base, sentidos: sent };
    }),
  };
}

export function armarLugaresApp() {
  const cache = JSON.parse(readFileSync(join(raiz, 'datos/cache/overpass/lugares-amplio.json'), 'utf8'));
  return {
    descripcion:
      'Lugares con nombre de OpenStreetMap dentro de San Juan del Río. Archivo generado por scripts/datos-app.mjs desde datos/cache/overpass/lugares-amplio.json; no se edita a mano. Toda distancia que se calcule con ellos es ESTIMADA, en línea recta y POR VERIFICAR.',
    licencia: 'ODbL 1.0 · © colaboradores de OpenStreetMap',
    consultado: cache.fuente.consultado,
    lugares: cache.lugares.map((l) => ({ nombre: l.nombre, tipo: l.tipo, osm: l.osm, lat: l.centro[0], lon: l.centro[1] })),
  };
}

export function armarAvisosApp() {
  const fuente = JSON.parse(readFileSync(join(raiz, 'datos/avisos.json'), 'utf8'));
  const avisos = Array.isArray(fuente.avisos) ? fuente.avisos : [];
  return {
    descripcion: fuente.descripcion ?? 'Avisos vigentes de SJDR Bus.',
    avisos,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv.find((a) => a.startsWith('--salida='));
  const salida = arg ? arg.slice(9) : join(raiz, 'web/public/datos/rutas.json');
  const datos = armarDatosApp();
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, JSON.stringify(datos, null, 2) + '\n');
  console.log(`DATOS DE LA APP: ${datos.rutas.length} rutas → ${salida.replace(raiz, '')}`);
  const salidaParadas = join(dirname(salida), 'paradas.json');
  const paradas = armarParadasApp();
  writeFileSync(salidaParadas, JSON.stringify(paradas, null, 2) + '\n');
  console.log(`DATOS DE LA APP: ${paradas.paradas.length} paradas → ${salidaParadas.replace(raiz, '')}`);
  const salidaLugares = join(dirname(salida), 'lugares.json');
  const lugares = armarLugaresApp();
  writeFileSync(salidaLugares, JSON.stringify(lugares, null, 2) + '\n');
  console.log(`DATOS DE LA APP: ${lugares.lugares.length} lugares de OSM → ${salidaLugares.replace(raiz, '')}`);
  const salidaCampo = join(dirname(salida), 'campo.json');
  const campo = armarCampoApp();
  writeFileSync(salidaCampo, JSON.stringify(campo) + '\n');
  const sc = campo.rutas.flatMap((r) => Object.values(r.sentidos));
  console.log(`DATOS DE LA APP: ${sc.filter((x) => x.paradas.length).length} ruta-sentidos con lista oficial para campo (${sc.reduce((n, x) => n + x.paradas.filter((p) => p.lat != null).length, 0)} paradas con punto) → ${salidaCampo.replace(raiz, '')}`);
  // D-77 v0.9: trazos (solo desde la caché de OSRM, sin red) y configuración del estimador.
  const salidaTrazos = join(dirname(salida), 'trazos.json');
  const trazos = armarTrazosApp();
  writeFileSync(salidaTrazos, JSON.stringify(trazos) + '\n');
  const st = trazos.rutas.flatMap((r) => Object.values(r.sentidos));
  console.log(`DATOS DE LA APP: ${trazos.rutas.length} rutas, ${st.filter((x) => x.estado === 'con trazo').length} sentidos con trazo y ${st.filter((x) => x.estado !== 'con trazo').length} sin trazo → ${salidaTrazos.replace(raiz, '')}`);
  const salidaEstimador = join(dirname(salida), 'estimador.json');
  const estimador = armarEstimadorApp();
  writeFileSync(salidaEstimador, JSON.stringify(estimador) + '\n');
  console.log(`DATOS DE LA APP: configuración del estimador de ${Object.keys(estimador.rutas).length} rutas → ${salidaEstimador.replace(raiz, '')}`);
  const salidaAvisos = join(dirname(salida), 'avisos.json');
  const avisos = armarAvisosApp();
  writeFileSync(salidaAvisos, JSON.stringify(avisos, null, 2) + '\n');
  console.log(`DATOS DE LA APP: ${avisos.avisos.length} avisos → ${salidaAvisos.replace(raiz, '')}`);
}
