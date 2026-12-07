// Tipos y carga de datos estáticos (web/public/datos/rutas.json y lugares.json),
// generados por scripts/datos-app.mjs. La app no tiene datos escritos a mano.
import type { Punto } from './geo.ts';

export type NombreSentido = 'ida' | 'vuelta';

export interface Horario {
  inicio: string;
  fin: string;
}

export interface Sentido {
  paradas: number;
  duracion_min: number;
  horario: Horario | null;
  horario_estado?: string;
  fuente: string;
  fecha_consulta: string;
}

export interface ZonaExtremo {
  lugar: string;
  estado: string;
  lat?: number;
  lon?: number;
  radio_m?: number;
  fuente?: string;
  cerca_de?: string;
  faltante?: true;
}

export interface Ruta {
  route_id: string;
  numero: string;
  nombre: string;
  tipo: 'urbana' | 'intermunicipal';
  grupo: 'verificada' | 'solo-inventario';
  nivel: 'A' | 'B' | 'C';
  fuente: string;
  fecha: string;
  extremos: { origen: ZonaExtremo; destino: ZonaExtremo };
  sentidos?: { ida: Sentido; vuelta: Sentido };
}

export interface DatosApp {
  actualizado: string;
  rutas: Ruta[];
}

export interface LugarCatalogo extends Punto {
  lugar: string;
  radio_m?: number;
  cerca_de?: string;
}

export interface LugarOSM extends Punto {
  nombre: string;
  tipo: string;
  osm: string;
}

export interface DatosLugares {
  consultado: string;
  lugares: LugarOSM[];
}

function conPunto(z: ZonaExtremo): z is ZonaExtremo & { lat: number; lon: number; radio_m: number } {
  return !z.faltante && z.lat != null && z.lon != null && z.radio_m != null;
}

// Lugares de inicio y fin de todas las rutas, sin repetir y sin FALTANTES.
export function catalogoZonas(rutas: Ruta[]): LugarCatalogo[] {
  const m = new Map<string, LugarCatalogo>();
  for (const r of rutas) {
    for (const z of [r.extremos.origen, r.extremos.destino]) {
      if (!conPunto(z) || m.has(z.lugar)) continue;
      const l: LugarCatalogo = { lugar: z.lugar, lat: z.lat, lon: z.lon, radio_m: z.radio_m };
      if (z.cerca_de) l.cerca_de = z.cerca_de;
      m.set(z.lugar, l);
    }
  }
  return [...m.values()];
}

export async function cargarDatos(): Promise<DatosApp> {
  const respuesta = await fetch(new URL('datos/rutas.json', document.baseURI));
  if (!respuesta.ok) throw new Error(`No se pudieron leer los datos de rutas (${respuesta.status})`);
  return respuesta.json();
}

export async function cargarLugares(): Promise<DatosLugares> {
  const respuesta = await fetch(new URL('datos/lugares.json', document.baseURI));
  if (!respuesta.ok) throw new Error(`No se pudieron leer los lugares (${respuesta.status})`);
  return respuesta.json();
}
