// D-77 v0.9 parte 1: trazos y paradas por ruta y sentido (web/public/datos/trazos.json, lo arma
// scripts/trazos-app.mjs desde la caché de OSRM al construir). La app nunca consulta OSRM (regla 7).
// Todo trazo es ESTIMADO · Nivel C y se dibuja siempre punteado (regla 8).

export type NombreSentidoDatos = 'IDA' | 'REGRESO';

export interface ParadaTrazo {
  orden: number;
  numero: string;
  nombre: string;
  lat: number | null;
  lon: number | null;
  estado: 'UBICADO' | 'APROXIMADO' | 'SIN PUNTO';
  dudosa?: true;
}

export interface SentidoTrazo {
  estado: 'con trazo' | 'sin trazo';
  motivo: string;
  trazo: [number, number][] | null;
  trazo_origen: 'OSRM' | 'ESQUEMÁTICO' | null;
  largo_m: number | null;
  paradas: ParadaTrazo[];
}

export interface RutaTrazos {
  route_id: string;
  numero: string;
  insignia: string;
  nombre: string;
  sentidos: Record<NombreSentidoDatos, SentidoTrazo>;
}

export interface DatosTrazos {
  generado: string | null;
  fuente: string;
  etiqueta: string;
  rutas: RutaTrazos[];
}

export async function cargarTrazos(): Promise<DatosTrazos> {
  const respuesta = await fetch(new URL('datos/trazos.json', document.baseURI));
  if (!respuesta.ok) throw new Error(`No se pudieron leer los trazos (${respuesta.status})`);
  return respuesta.json();
}

// Los datos del sentido pedido; nunca los del otro (regla 10). null = «recorrido en verificación».
export function sentidoDe(trazos: DatosTrazos | null, route_id: string, key: NombreSentidoDatos): SentidoTrazo | null {
  const s = trazos?.rutas.find((r) => r.route_id === route_id)?.sentidos?.[key];
  return s && s.paradas.length ? s : null;
}
