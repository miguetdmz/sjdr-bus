// D-77 v0.9 parte 5 · «Calcula tu ruta» (D-72 A y B): lógica pura, portada tal cual de la maqueta aprobada
// (docs/maquetas/integral/modulos/calcula.js). Sin DOM y sin red: ni OSRM, ni Nominatim, ni Overpass (regla 7).
// Como el checador de una línea: primero se halla UNA parada, luego qué rutas pasan por ella, luego a dónde te
// deja cada una. Si no hay ruta directa lo dice; no inventa un transbordo. Toda distancia es en línea recta y ESTIMADA.
// Lo prueba scripts/pruebas/calcula-app.test.mjs contra la maqueta (mismos planes con los mismos datos).
// (Se importa con extensión .ts y sin sintaxis que Node no pueda leer, para probarlo sin navegador.)
import type { ParadaTrazo, RutaTrazos } from './trazos.ts';

export const CAMINA_M_MIN = 80; // ≈ 4.8 km/h, ESTIMADO
export const RADIO_SALIDA_M = 1500; // hasta dónde se busca una parada desde donde estás
export const RADIO_DESTINO_M = 1000; // hasta dónde se acepta bajarse de tu destino (RADIO_CERCA_M de D-53)
export const MISMA_PARADA_M = 60; // dos paradas con punto a 60 m o menos son la misma parada
export const CAMINAR_MEJOR_M = 400; // si el destino está a 400 m o menos, mejor caminar
export const VISIBLES = 5; // lista de lugares: 5 y «Ver 5 más» (D-56 f2, aprobada)

export type Clave = 'IDA' | 'REGRESO';
export interface PuntoNombre {
  nombre: string;
  lat: number;
  lon: number;
}
export interface ParadaConPunto extends ParadaTrazo {
  lat: number;
  lon: number;
}
export interface Miembro {
  ruta: RutaTrazos;
  sentido: Clave;
  parada: ParadaTrazo;
}
export interface Grupo {
  lat: number;
  lon: number;
  nombre: string;
  miembros: Miembro[];
  nombres: Map<string, number>;
}
export interface Opcion {
  ruta: RutaTrazos;
  sentido: Clave;
  subida: ParadaTrazo;
  total: number;
  directa: boolean;
  bajada?: ParadaTrazo;
  caminaD?: number;
  nParadas?: number;
  // D-80 H-06: cuántas paradas SIN PUNTO le quedan a esta ruta después de la tuya: ahí podría estar la bajada, así que no se
  // puede afirmar que «no te acerca».
  sinPuntoDespues?: number;
  // D-80 R-01: la ÚLTIMA parada de este sentido no tiene punto (solo entonces no se sabe dónde termina); si solo faltan intermedias
  // la ruta se evalúa con las paradas que sí tienen punto.
  finalSinPunto?: boolean;
}
export interface Plan {
  tipo: 'directa' | 'sin-directa' | 'caminar' | 'sin-parada';
  origen: PuntoNombre;
  destino: PuntoNombre;
  sentidosTotal: number;
  sentidosConPunto: number;
  rutasConPunto: number;
  directaMetros: number;
  motivo?: string;
  parada?: Grupo;
  caminaA?: number;
  opciones?: Opcion[];
  recomendada?: Opcion;
  paradaCerca?: Grupo;
  pasanAqui?: string[];
  sinPunto?: { insignia: string; sentido: Clave; n: number }[];
  paradaCercaDestino?: Grupo;
  caminaD?: number;
}

import { distanciaMetros } from './geo.ts';
export const distancia = distanciaMetros;
export const norm = (t: string): string => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const CLAVES: Clave[] = ['IDA', 'REGRESO'];
const conPunto = (p: ParadaTrazo): p is ParadaConPunto => p.lat != null && p.lon != null;

// Una parada = un grupo de paradas con punto a ≤ MISMA_PARADA_M (misma esquina en varias rutas).
export function agruparParadas(rutas: RutaTrazos[]): Grupo[] {
  const grupos: Grupo[] = [];
  for (const ruta of rutas) {
    for (const sentido of CLAVES) {
      const s = ruta.sentidos?.[sentido];
      if (!s) continue;
      for (const p of s.paradas || []) {
        if (!conPunto(p)) continue;
        let gr = grupos.find((x) => distancia(x, p) <= MISMA_PARADA_M);
        if (!gr) {
          gr = { lat: p.lat, lon: p.lon, miembros: [], nombres: new Map(), nombre: '' };
          grupos.push(gr);
        }
        gr.miembros.push({ ruta, sentido, parada: p });
        gr.nombres.set(p.nombre, (gr.nombres.get(p.nombre) || 0) + 1);
      }
    }
  }
  for (const gr of grupos) {
    gr.nombre = [...gr.nombres.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
    const n = gr.miembros.length;
    gr.lat = gr.miembros.reduce((a, m) => a + (m.parada.lat as number), 0) / n;
    gr.lon = gr.miembros.reduce((a, m) => a + (m.parada.lon as number), 0) / n;
  }
  return grupos;
}

const puntosDe = (r: RutaTrazos, s: Clave): number => (r.sentidos?.[s]?.paradas || []).filter((p) => p.lat != null).length;

export function planear({ rutas, origen, destino, grupos }: { rutas: RutaTrazos[]; origen: PuntoNombre; destino: PuntoNombre; grupos?: Grupo[] }): Plan {
  const sentidosTotal = rutas.length * 2;
  const sentidosConPunto = rutas.reduce((a, r) => a + CLAVES.filter((s) => r.sentidos?.[s] && puntosDe(r, s) >= 2).length, 0);
  const rutasConPunto = rutas.filter((r) => CLAVES.some((s) => r.sentidos?.[s] && puntosDe(r, s) >= 2)).length;
  const base = { origen, destino, sentidosTotal, sentidosConPunto, rutasConPunto, directaMetros: distancia(origen, destino) };
  if (base.directaMetros <= CAMINAR_MEJOR_M) return { ...base, tipo: 'caminar' };
  const G = grupos || agruparParadas(rutas);
  const cercaSalida = G.map((gr) => ({ gr, m: distancia(origen, gr) })).filter((x) => x.m <= RADIO_SALIDA_M).sort((a, b) => a.m - b.m);
  if (!cercaSalida.length) return { ...base, tipo: 'sin-parada', motivo: `ninguna parada con punto a ${RADIO_SALIDA_M} m o menos de ti` };
  const masCercanaDestino = G.map((gr) => ({ gr, m: distancia(destino, gr) })).sort((a, b) => a.m - b.m)[0];

  let mejor: { gr: Grupo; caminaA: number; opciones: Opcion[]; total: number } | null = null;
  for (const { gr, m: caminaA } of cercaSalida) {
    const opciones: Opcion[] = []; // una por ruta (y sentido) que pasa por esta parada
    for (const mi of gr.miembros) {
      const paradas = mi.ruta.sentidos[mi.sentido].paradas;
      let op: { bajada: ParadaTrazo; caminaD: number; nParadas: number } | null = null;
      for (const p of paradas) {
        if (!conPunto(p) || p.orden <= mi.parada.orden) continue;
        const m = distancia(destino, p);
        if (m > RADIO_DESTINO_M) continue;
        if (!op || m < op.caminaD - 1e-6 || (Math.abs(m - op.caminaD) < 1e-6 && p.orden < op.bajada.orden)) op = { bajada: p, caminaD: m, nParadas: p.orden - mi.parada.orden };
      }
      opciones.push({ ruta: mi.ruta, sentido: mi.sentido, subida: mi.parada, total: paradas.length, ...(op || {}), directa: !!op, sinPuntoDespues: paradas.filter((p) => p.orden > mi.parada.orden && !conPunto(p)).length, finalSinPunto: paradas.length > 0 && !conPunto(paradas[paradas.length - 1]) });
    }
    // una misma ruta puede entrar dos veces (otra esquina del mismo grupo): se queda la mejor
    const porRuta = new Map<string, Opcion>();
    for (const o of opciones) {
      const k = `${o.ruta.route_id}|${o.sentido}`;
      const previa = porRuta.get(k);
      if (!previa || (o.directa && (!previa.directa || (o.caminaD as number) < (previa.caminaD as number)))) porRuta.set(k, o);
    }
    const lista = [...porRuta.values()];
    // si una ruta tiene sentido directo, su otro sentido (sin directa) no se enlista: no confunde
    const conDirecta = new Set(lista.filter((o) => o.directa).map((o) => o.ruta.route_id));
    const depurada = lista.filter((o) => o.directa || !conDirecta.has(o.ruta.route_id));
    depurada.sort((a, b) => Number(b.directa) - Number(a.directa) || (a.caminaD || 0) - (b.caminaD || 0) || (a.nParadas || 0) - (b.nParadas || 0));
    const directas = depurada.filter((o) => o.directa);
    if (!directas.length) continue;
    const total = caminaA + (directas[0].caminaD as number);
    if (!mejor || total < mejor.total) mejor = { gr, caminaA, opciones: depurada, total };
  }
  if (mejor) return { ...base, tipo: 'directa', parada: mejor.gr, caminaA: mejor.caminaA, opciones: mejor.opciones, recomendada: mejor.opciones[0] };
  const unaParada = cercaSalida[0];
  const pasanAqui = [...new Set(unaParada.gr.miembros.map((m) => m.ruta.insignia))];
  // Paradas que siguen a la tuya y todavía no tienen punto: ahí podría estar la bajada que no se ve.
  const sinPunto = unaParada.gr.miembros
    .map((m) => ({ insignia: m.ruta.insignia, sentido: m.sentido, n: m.ruta.sentidos[m.sentido].paradas.filter((p) => p.orden > m.parada.orden && p.lat == null).length }))
    .filter((x) => x.n > 0);
  return { ...base, tipo: 'sin-directa', paradaCerca: unaParada.gr, caminaA: unaParada.m, pasanAqui, sinPunto, paradaCercaDestino: masCercanaDestino.gr, caminaD: masCercanaDestino.m };
}

// Nivel más bajo de las rutas usadas (A mejor, C peor). Hoy todo es C (HANDOFF §11.4).
export function nivelDe(rutaSentidos: { ruta: RutaTrazos; sentido: Clave }[]): string {
  let peor = 'A';
  for (const { ruta, sentido } of rutaSentidos) {
    const s = ruta.sentidos[sentido] as unknown as { nivel?: string; trazo_origen?: string | null; paradas?: ParadaTrazo[] };
    let n = s.nivel || (ruta as unknown as { nivel?: string }).nivel || (s.trazo_origen === 'ESQUEMÁTICO' || (s.paradas || []).some((p) => p.estado !== 'UBICADO') ? 'C' : 'B');
    if (!/^[ABC]$/.test(n)) n = 'C';
    if (n > peor) peor = n;
  }
  return peor;
}

// ───────────── Textos ─────────────
export const mTxt = (m: number): string => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`);
export const minTxt = (m: number): number => Math.max(1, Math.round(m / CAMINA_M_MIN));
const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'en']);
export function bonito(t: string): string {
  return String(t)
    .toLocaleLowerCase('es')
    .replace(/[a-záéíóúñü0-9]+/g, (w, i: number) => (i > 0 && MINUSCULAS.has(w) ? w : w[0].toLocaleUpperCase('es') + w.slice(1)));
}

// ───────────── Catálogo de destinos ─────────────
export interface LugarBusqueda {
  nombre: string;
  lat: number;
  lon: number;
  tipo: string;
  fuente: string;
  zona?: true;
  repetido?: true; // D-81: otro lugar con el mismo nombre (a más de 100 m)
  alias?: string[]; // v0.21 (D-97 · Pieza 3): nombres cotidianos que apuntan a este lugar real
}
const TIPO_LUGAR_ORDEN = ['Terminal', 'Hospital', 'Clínica', 'Plaza comercial', 'Mercado', 'Gobierno', 'Supermercado', 'Tienda', 'Servicio público', 'Banco', 'Cultura', 'Hotel', 'Deportivo', 'Zona industrial', 'Ciudad', 'Localidad', 'Colonia', 'Fraccionamiento', 'Barrio', 'Escuela', 'Templo', 'Centro penitenciario', 'Parque'];

// v0.21 (D-97 · Pieza 3): alias cotidianos de San Juan del Río. Solo etiquetan lugares
// que YA existen en el catálogo real de zonas u OpenStreetMap; jamás inventan un punto.
const REGLAS_ALIAS: readonly [RegExp, readonly string[]][] = [
  [/\bimss\b/i, ['seguro', 'seguro social', 'clinica', 'imss', 'urgencias']],
  [/zona\s*3/i, ['clinica 3', 'hg 3', 'hospital 3']],
  [/familiar\s*no\.?\s*7/i, ['clinica 7', 'umf 7']],
  [/hospital\s+general/i, ['urgencias', 'hospital', 'clinica']],
  [/central\s+camionera/i, ['central', 'terminal', 'autobuses', 'camiones', 'central de autobuses']],
  [/universidad\s+autonoma\s+de\s+queretaro/i, ['uaq', 'campus', 'universidad', 'prepa uaq']],
  [/\butsjr\b/i, ['ut', 'utsjr', 'universidad tecnologica', 'tecnologica']],
  [/instituto\s+tecnologico/i, ['tec', 'itsjr', 'tecnologico', 'tec san juan']],
  [/galerias/i, ['galerias', 'plaza galerias', 'cine', 'mall']],
  [/presidencia\s+municipal|municipio\s+de\s+san\s+juan/i, ['presidencia', 'ayuntamiento', 'palacio municipal', 'gobierno']],
  [/capacitacion\s+para\s+el\s+trabajo/i, ['cecati', 'cecati 22']],
  [/\bcbtis\b/i, ['cbtis', '145', 'prepa 145']],
  [/\bcobaq\b/i, ['cobaq', 'prepa 18']],
  [/bodega\s+aurrera|soriana|walmart|chedraui/i, ['super', 'supermercado', 'mandado']],
  [/mercado\s+juarez/i, ['mercado', 'mercado centro', 'juarez']],
  [/^centro$/i, ['zocalo', 'jardin', 'parroquia', 'centro historico']],
];

export function aliasDeLugar(nombre: string): string[] | undefined {
  const limpio = norm(nombre);
  const hallados = new Set<string>();
  for (const [patron, lista] of REGLAS_ALIAS) {
    if (patron.test(limpio)) {
      for (const a of lista) hallados.add(norm(a));
    }
  }
  return hallados.size ? [...hallados] : undefined;
}

// Primero las zonas de inicio o fin de ruta, luego los lugares de OSM (como D-56 fase 2).
// 26 · Los nombres de OpenStreetMap se muestran bien escritos (mayúscula inicial y acentos); el dato guardado no se toca.
const ACENTOS: Record<string, string> = { anonimo: 'anónimo', Modulo: 'Módulo', Rehabilitacion: 'Rehabilitación', Seccion: 'Sección' };
export function bienEscrito(nombre: string): string {
  const t = nombre.replace(/[\p{L}]+/gu, (p) => ACENTOS[p] ?? p);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function armarCatalogo(zonas: { lugar: string; lat: number; lon: number }[], lugares: { nombre: string; lat: number; lon: number; tipo: string }[]): LugarBusqueda[] {
  const lista: LugarBusqueda[] = [];
  const vistos = new Set<string>();
  for (const z of zonas || []) {
    const alias = aliasDeLugar(z.lugar);
    lista.push({ nombre: z.lugar, lat: z.lat, lon: z.lon, tipo: 'Inicio o fin de ruta', fuente: 'zona aproximada · POR VERIFICAR', zona: true, ...(alias ? { alias } : {}) });
    vistos.add(norm(z.lugar));
  }
  for (const o of lugares || []) {
    if (vistos.has(norm(o.nombre))) continue;
    if (lista.some((l) => !l.zona && norm(l.nombre) === norm(o.nombre) && distancia(l, o) <= 100)) continue;
    const nombre = bienEscrito(o.nombre);
    const alias = aliasDeLugar(nombre);
    lista.push({ nombre, lat: o.lat, lon: o.lon, tipo: o.tipo, fuente: 'OpenStreetMap', ...(alias ? { alias } : {}) });
  }
  // D-81 (D-56 f2, «repetidos con su distancia»): el mismo nombre en dos lugares distintos se marca.
  const cuantos = new Map<string, number>();
  for (const l of lista) if (!l.zona) cuantos.set(norm(l.nombre), (cuantos.get(norm(l.nombre)) || 0) + 1);
  for (const l of lista) if (!l.zona && (cuantos.get(norm(l.nombre)) as number) > 1) l.repetido = true;
  return lista;
}

// D-81: «· a 1.4 km de ti» / «· a 310 m del Centro» (en línea recta), como en D-56 fase 2.
export const textoRepetido = (m: number, deTi: boolean): string => `· a ${mTxt(m)} ${deTi ? 'de ti' : 'del Centro'}`;

export function buscarLugar(cat: LugarBusqueda[], texto: string, desde: { lat: number; lon: number } | null = null): LugarBusqueda[] {
  const t = norm(texto);
  if (!t) return [];
  const peso = (l: LugarBusqueda): number | null => {
    const n = norm(l.nombre);
    const al = l.alias ?? [];
    if (n.startsWith(t) || al.some((a) => a === t)) return 0;
    if (n.split(/[^a-z0-9]+/).some((w) => w.startsWith(t)) || al.some((a) => a.startsWith(t))) return 1;
    if (n.includes(t) || al.some((a) => a.includes(t) || (t.length >= 4 && t.includes(a)))) return 2;
    return null;
  };
  return cat
    .map((l) => ({ l, c: peso(l) }))
    .filter((x): x is { l: LugarBusqueda; c: number } => x.c != null)
    .map((x) => ({ l: x.l, c: x.c, p: x.l.zona ? 0 : TIPO_LUGAR_ORDEN.indexOf(x.l.tipo) + 1 || 99, d: desde ? distancia(desde, x.l) : 0 }))
    .sort((a, b) => a.c - b.c || a.p - b.p || a.l.nombre.localeCompare(b.l.nombre, 'es') || a.d - b.d)
    .map((x) => x.l);
}
