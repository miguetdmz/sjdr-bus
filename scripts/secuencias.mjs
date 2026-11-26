#!/usr/bin/env node
// R-03 fase 3 (D-68, D-77) · Secuencia de paradas por sentido. Sin red.
//
//   entrada: datos/cache/qrobus/paradas-sentido.json   (texto oficial por sentido, D-71)
//            datos/gtfs-sjr/routes.txt                 (orden de las 42 rutas)
//            datos/investigacion/cruces.json           (puntos ya hechos, se reutilizan)
//            datos/cache/overpass/calles.json y lugares*.json (por medio de scripts/cruces.mjs)
//            datos/investigacion/extremos*.json        (corredor de cada ruta)
//   salida:  datos/investigacion/secuencias.json
//
// Cada parada oficial («CALLE-CRUCE») sale con uno de tres estados y su motivo:
//   UBICADO     las dos calles se tocan en OSM (o el punto ya estaba hecho en cruces.json)
//   APROXIMADO  mejor aproximación de D-45 o un lugar de OSM (D-76): ESTIMADO, nivel C
//   SIN PUNTO   no hay punto honesto; el motivo dice por qué (nunca se adivina, lección 4)
// Cómo se ubica (reutiliza la lógica de scripts/cruces.mjs, sin copiarla):
//   1. Mismo texto (sin acentos ni signos) que un renglón de la misma ruta en cruces.json
//      con punto: se reutiliza ese punto (lección 3: mismo texto, mismo punto).
//   2. Lo demás: cruce de las dos calles del nombre con las calles de OSM guardadas, elegido
//      con la lista del sentido completa (corredor, saltos, regla de D-46), después las
//      aproximaciones de D-45 y los lugares de D-76 con sus ajustes A y B.
// Regla 10: cada sentido sale de su propia lista; nunca se copia uno al otro.
// Saltos mayores de 3 km entre paradas consecutivas con punto: no se esconden; las dos
// paradas quedan marcadas «dudosa: true» con su motivo (POR VERIFICAR). Igual el mismo texto
// con puntos a más de 3 km entre sí en distintas rutas (la misma calle en otro sector).
// Determinista: sin fechas ni azar; dos corridas dan el mismo archivo.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { leerCSV } from './lib/csv.mjs';

const raiz = new URL('..', import.meta.url).pathname;
const SALIDA = process.argv.find((a) => a.startsWith('--salida='))?.slice(9) ?? `${raiz}datos/investigacion/secuencias.json`;
const leer = (r) => JSON.parse(readFileSync(`${raiz}${r}`, 'utf8'));

// scripts/cruces.mjs corre su proceso completo al importarse; con esta bandera no escribe nada.
process.env.SJDR_SOLO_FUNCIONES = '1';
const C = await import('./cruces.mjs');

export const SALTO_DUDOSO_M = 3000; // criterio de D-77 (1): más de 3 km entre paradas seguidas con punto

const norma = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const sha = (t) => createHash('sha256').update(t).digest('hex');

const rutasGtfs = leerCSV(`${raiz}datos/gtfs-sjr/routes.txt`);
const oficial = leer('datos/cache/qrobus/paradas-sentido.json');
const cruces = leer('datos/investigacion/cruces.json');

// ---------- el nombre oficial de una parada → las dos calles ----------
// Casi todos son «A-B». Unos pocos traen un guion propio o tres partes; se prueban los cortes
// y se queda el primero con cruce en OSM (si ninguno, el primero: queda SIN PUNTO).
function partirNombre(nombre) {
  let t = nombre;
  for (const u of C.UNIDOS_MIGUEL) t = t.split(u).join(u.replace('-', '–'));
  const partes = t.split('-').map((p) => p.trim());
  if (partes.length === 1) return { par: [partes[0], ''], nota: null };
  if (partes.length === 2) return { par: partes, nota: null };
  const cortes = [];
  for (let k = 1; k < partes.length; k++) cortes.push([partes.slice(0, k).join('-'), partes.slice(k).join('-')]);
  const buenos = cortes.filter(([a, b]) => C.opcionesCruce(a, b).length);
  const par = buenos[0] ?? cortes[0];
  return { par, nota: `el nombre trae ${partes.length} partes separadas por guion: se probó cada corte y se tomó «${par[0]}» × «${par[1]}»` };
}

// ---------- puntos ya hechos en cruces.json (misma ruta, mismo texto) ----------
function fijosDe(route_id, pares) {
  const general = cruces.rutas.find((r) => r.route_id === route_id);
  if (!general?.cruces) return { fijos: null, usados: 0 };
  const porTexto = new Map();
  for (const c of general.cruces) {
    if (c.lat == null || c.lon == null) continue;
    const k = norma(c.texto);
    if (!porTexto.has(k)) porTexto.set(k, []);
    porTexto.get(k).push(c);
  }
  const fijos = pares.map((p) => {
    const lista = porTexto.get(norma(p.nombre));
    if (!lista) return null;
    const vistos = new Set();
    // un mismo texto puede tener puntos distintos en la lista general (ida y vuelta): se ofrecen
    // todos y la elección con los vecinos del sentido decide cuál cuadra (no se elige a ojo)
    return lista.filter((c) => { const k = `${c.lat},${c.lon}`; if (vistos.has(k)) return false; vistos.add(k); return true; })
      .map((c) => ({ s: 2, a: { calle: { nombre: c.osm_calle ?? '' }, tipo: 'exacto' }, b: { calle: { nombre: c.osm_cruce ?? '' }, tipo: 'exacto' }, x: { p: [c.lat, c.lon], d: 0 }, fijo: c }));
  });
  return { fijos: fijos.some(Boolean) ? fijos : null };
}

// ---------- una parada ya ubicada (o no) → el registro final ----------
const MET_D45 = { cercanía: 'cercanía de calles', numeración: 'numeración', 'entre vecinos': 'entre vecinos', 'mismo texto': 'mismo texto en otra ruta' };
function registro(par, c, nota) {
  const base = { orden: par.orden, numero: par.numero, nombre: par.nombre };
  const con = (x) => ({ ...base, ...x, ...(nota ? { nota_corte: nota } : {}) });
  if (c.estado === 'UBICADO') {
    return con({
      estado: 'UBICADO', lat: c.lat, lon: c.lon,
      metodo: c.reutilizado ? 'reutilizado de cruces.json (mismo texto, misma ruta)' : 'cruce de calles en OSM',
      motivo: c.reutilizado ? `mismo texto que un renglón de la lista de la ruta con punto UBICADO (#${c.orden_en_cruces} de cruces.json)` : (c.evidencia ?? 'las dos calles se tocan en OSM'),
      evidencia: c.evidencia ?? null, osm_calle: c.osm_calle ?? null, osm_cruce: c.osm_cruce ?? null,
    });
  }
  if (c.estado === 'APROXIMADO' || c.estado === 'UBICADO POR LUGAR' || c.estado === 'APROXIMADO POR LUGAR') {
    const lugar = c.estado !== 'APROXIMADO';
    return con({
      estado: 'APROXIMADO', lat: c.lat, lon: c.lon, nivel: 'C', etiqueta: 'ESTIMADO',
      metodo: lugar ? `lugar de OSM (${c.metodo === 'D-76' || c.nuevo_d76 ? 'D-76' : 'D-34'})` : (MET_D45[c.metodo] ?? c.metodo),
      motivo: c.reutilizado ? `punto ya hecho en la lista de la ruta (${lugar ? 'por lugar' : 'D-45 ' + (c.metodo ?? '')}), mismo texto` : (c.evidencia ?? 'aproximado'),
      evidencia: c.evidencia ?? null, osm_calle: c.osm_calle ?? null, osm_cruce: c.osm_cruce ?? null,
      osm_lugar: c.osm_lugar ?? null,
      verificacion: 'pendiente: se confirma con el uso o en campo (D-45)',
    });
  }
  const motivo = c.nota ?? c.motivo_d76 ?? 'sin punto';
  return con({ estado: 'SIN PUNTO', lat: null, lon: null, motivo: `${c.estado}: ${motivo}`, evidencia: null });
}

// ---------- armado ----------
const rutasSalida = [];
const pseudo = []; // una «ruta» por ruta-sentido, con la forma que espera aproximarTodo
const registrosPendientes = [];

for (const r of rutasGtfs) {
  const fuente = oficial.rutas.find((x) => x.route_id === r.route_id);
  if (!fuente) throw new Error(`la ruta ${r.route_id} de routes.txt no está en paradas-sentido.json`);
  const sentidos = {};
  for (const sentido of ['IDA', 'REGRESO']) {
    const s = fuente.sentidos[sentido];
    if (!s || s.estado !== 'con datos') {
      sentidos[sentido] = { estado: 'sin secuencia', motivo: s?.motivo ?? 'no hay lista oficial de este sentido', total: 0, conteo: { UBICADO: 0, APROXIMADO: 0, 'SIN PUNTO': 0, dudosas: 0 }, paradas: [], saltos: [] };
      continue;
    }
    const oficiales = s.paradas.map((p) => ({ orden: p.orden, numero: p.numero, nombre: p.nombre }));
    const partidos = oficiales.map((p) => ({ ...p, ...partirNombre(p.nombre) }));
    const pares = partidos.map((p) => p.par);
    // «SIN REFERENCIA» es la casilla vacía de la lista oficial: no nombra ningún lugar
    partidos.forEach((p, i) => { if (norma(p.nombre) === 'SIN REFERENCIA') { pares[i] = ['SIN REFERENCIA', '']; p.sinReferencia = true; } });
    const { fijos } = fijosDe(r.route_id, oficiales);
    const lista = C.ubicar(pares, r.route_short_name, fijos);
    const rutaSent = { route_id: r.route_id, numero: `${r.route_short_name} ${sentido}`, cruces: lista.map((c, i) => ({ ...c, orden: i + 1 })) };
    pseudo.push(rutaSent);
    registrosPendientes.push({ r, sentido, s, partidos, rutaSent });
  }
  rutasSalida.push({ r, fuente, sentidos });
}

// D-45: aproximaciones (cercanía, numeración, entre vecinos, mismo texto) con todas las listas
C.aproximarTodo(pseudo);

// D-76: negocios y lugares contra los 294 de OSM, con los ajustes A y B (solo los inequívocos)
const NOTA_NEGOCIO = /la referencia es un negocio o lugar que OSM no tiene/;
for (const ps of pseudo) {
  ps.cruces = ps.cruces.map((c) => {
    if (c.estado !== 'REFERENCIA' || !NOTA_NEGOCIO.test(c.nota ?? '')) return c;
    const k = C.clasificarD76(c);
    if (k.estado === 'UBICADO POR LUGAR') {
      const l = k.lugar;
      return { ...c, estado: 'UBICADO POR LUGAR', lat: l.centro[0], lon: l.centro[1], osm_lugar: `${l.nombre} (${l.osm})`, nuevo_d76: true,
        evidencia: `«${k.referencia}» = «${l.nombre}» de OSM, a ${l.distancia_calle_m} m de «${c.osm_calle}»; único lugar de los 294 que cumple (D-76)` };
    }
    return { ...c, nota: `${c.nota}. D-76: ${k.estado} (${k.motivo})` };
  });
}

// ---------- registros finales y saltos ----------
const dist = C.dist;
for (const { r, sentido, s, partidos, rutaSent } of registrosPendientes) {
  const paradas = rutaSent.cruces.map((c, i) => {
    const p = partidos[i];
    if (p.sinReferencia) return registro(p, { estado: 'REFERENCIA', nota: 'el texto oficial dice «SIN REFERENCIA»: no nombra ningún lugar ni calle' }, null);
    if (c.estado === 'REFERENCIA' && !c.cruce_con) return registro(p, { ...c, nota: 'el nombre oficial trae una sola calle, sin cruce: confirma la calle y no tiene punto propio' }, p.nota);
    return registro(p, c, p.nota);
  });
  // saltos entre paradas consecutivas con punto
  const conPunto = paradas.filter((p) => p.lat != null);
  const saltos = [];
  for (let i = 1; i < conPunto.length; i++) {
    const [a, b] = [conPunto[i - 1], conPunto[i]];
    const d = Math.round(dist([a.lat, a.lon], [b.lat, b.lon]));
    if (d > SALTO_DUDOSO_M) {
      saltos.push({ de: a.orden, a: b.orden, metros: d });
      for (const p of [a, b]) {
        const m = `salto de ${d} m (> ${SALTO_DUDOSO_M} m) entre las paradas #${a.orden} y #${b.orden}: POR VERIFICAR, no se corrige a ojo`;
        p.dudosa = true;
        p.motivo_dudosa = p.motivo_dudosa ? `${p.motivo_dudosa} | ${m}` : m;
      }
    }
  }
  const entrada = rutasSalida.find((x) => x.r === r);
  entrada.sentidos[sentido] = {
    estado: 'con secuencia', total: paradas.length, conteo: null,
    sha256_lista_oficial: sha(JSON.stringify(s.paradas.map((p) => [p.numero, p.nombre]))),
    paradas, saltos,
  };
}

// Mismo texto, dos barrios: si el mismo nombre oficial cae a más de 3 km de sí mismo en otra
// ruta, es la misma calle repetida en otro sector (p. ej. «Benito Juárez») y no sabemos cuál
// es: todas esas paradas quedan dudosas, POR VERIFICAR (lección 3: mismo texto, mismo punto).
const porTexto = new Map();
for (const { sentidos } of rutasSalida) for (const s of Object.values(sentidos)) for (const p of s.paradas ?? []) {
  if (p.lat == null) continue;
  const k = norma(p.nombre);
  if (!porTexto.has(k)) porTexto.set(k, []);
  porTexto.get(k).push(p);
}
for (const lista of porTexto.values()) {
  let max = 0;
  for (const a of lista) for (const b of lista) max = Math.max(max, dist([a.lat, a.lon], [b.lat, b.lon]));
  if (max <= SALTO_DUDOSO_M) continue;
  for (const p of lista) {
    p.dudosa = true;
    const m = `el mismo texto tiene puntos a ${Math.round(max)} m entre sí en distintas rutas (misma calle en otro sector): POR VERIFICAR, no se corrige a ojo`;
    p.motivo_dudosa = p.motivo_dudosa ? `${p.motivo_dudosa} | ${m}` : m;
  }
}
for (const { sentidos } of rutasSalida) for (const s of Object.values(sentidos)) {
  if (s.estado !== 'con secuencia') continue;
  s.conteo = { UBICADO: 0, APROXIMADO: 0, 'SIN PUNTO': 0, dudosas: 0 };
  for (const p of s.paradas) { s.conteo[p.estado]++; if (p.dudosa) s.conteo.dudosas++; }
}

const resumen = { ruta_sentidos: 0, con_secuencia: 0, sin_secuencia: 0, paradas: 0, UBICADO: 0, APROXIMADO: 0, 'SIN PUNTO': 0, dudosas: 0, saltos_mayores_3km: 0, con_dos_o_mas_puntos: 0 };
for (const { sentidos } of rutasSalida) {
  for (const s of Object.values(sentidos)) {
    resumen.ruta_sentidos++;
    if (s.estado === 'con secuencia') resumen.con_secuencia++; else resumen.sin_secuencia++;
    resumen.paradas += s.total;
    for (const e of ['UBICADO', 'APROXIMADO', 'SIN PUNTO', 'dudosas']) resumen[e] += s.conteo[e];
    resumen.saltos_mayores_3km += s.saltos.length;
    if (s.paradas.filter((p) => p.lat != null).length >= 2) resumen.con_dos_o_mas_puntos++;
  }
}

writeFileSync(SALIDA, JSON.stringify({
  tarea: 'B3 · R-03 fase 3 · secuencias por sentido (D-68, D-77)',
  fuente: {
    paradas: 'qrobus.gob.mx, «Ver ruta» (texto, D-71), lectura única del 25 nov 2026 (datos/cache/qrobus/paradas-sentido.json)',
    puntos: 'OpenStreetMap vía Overpass (datos/cache/overpass/calles.json, lugares.json, lugares-amplio.json), ODbL 1.0; puntos de datos/investigacion/cruces.json cuando el texto coincide',
  },
  como_leer: [
    'Una entrada por ruta y sentido (42 rutas × IDA y REGRESO), en el orden de routes.txt. Cada sentido sale de SU lista oficial (regla 10).',
    'UBICADO: las dos calles del nombre se tocan en OSM, o el punto ya estaba hecho en cruces.json para el mismo texto de la misma ruta.',
    'APROXIMADO: nivel C, ESTIMADO: mejor aproximación (D-45) o un lugar de OSM (D-76, ajustes A y B). Se confirma con el uso o en campo.',
    'SIN PUNTO: sin punto honesto; «motivo» dice por qué. Nunca se corrige a ojo (lección 4).',
    `dudosa: true: salto de más de ${SALTO_DUDOSO_M} m a la parada anterior o siguiente con punto. Queda POR VERIFICAR, no se esconde.`,
    'Todo punto es ESTIMADO a partir de OSM, no medido en campo.',
  ],
  resumen,
  rutas: rutasSalida.map(({ r, sentidos }) => ({ route_id: r.route_id, numero: r.route_short_name, nombre: r.route_long_name, sentidos })),
}, null, 1) + '\n');
console.log(`SECUENCIAS: ${JSON.stringify(resumen)} → ${SALIDA.replace(raiz, '')}`);
