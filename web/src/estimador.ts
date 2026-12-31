// D-77 v0.9 parte 2 · Estimador (fórmula de HANDOFF §5.2), portado tal cual de la maqueta aprobada
// (docs/maquetas/integral/comun/estimador.js): mismo cálculo, mismas salidas. Funciones puras, sin DOM.
// Todo resultado es ESTIMADO. Si falta un insumo (POR CAPTURAR) no se calcula; si alguno es EJEMPLO, el
// resultado sale con tipo EJEMPLO. Lo prueba scripts/pruebas/estimador.test.mjs contra la maqueta.
// (Se importa con extensión .ts y sin sintaxis que Node no pueda leer, para probarlo sin navegador.)
import type { Config, Valor } from './config.ts';

export type Sentido = 'IDA' | 'REGRESO';

export interface Rango {
  min: number;
  max: number;
}

export interface Estimado {
  mostrable: boolean;
  motivo?: string;
  tipo?: 'EJEMPLO' | 'ESTIMADO';
  porTramo_s?: number;
  enRuta_min?: number;
  frecuencia_min?: number;
  espera?: Rango;
  total?: Rango;
  rango?: Rango;
  proximo_min?: number | null;
  formula?: string[];
}

export interface Insumos {
  falta?: string[];
  tipo?: 'EJEMPLO' | 'ESTIMADO';
  dato?: {
    unidades: number | null;
    vueltas_dia: number | null;
    inicio: string | null;
    fin: string | null;
    dur_ida: number | null;
    dur_reg: number | null;
  };
}

const v = <T>(x: Valor<T> | undefined): T | null => (x && x.tipo !== 'POR CAPTURAR' && x.valor != null ? x.valor : null);
const minutos = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function insumos(config: Config, route_id: string, sentido: Sentido): Insumos {
  const c = config[route_id];
  if (!c || !c[sentido]) return { falta: ['configuración de la ruta'] };
  const h = c.horario;
  const dato = {
    unidades: v(c.unidades),
    vueltas_dia: v(c.vueltas_dia),
    inicio: h.tipo === 'POR CAPTURAR' || !h.valor ? null : h.valor.inicio,
    fin: h.tipo === 'POR CAPTURAR' || !h.valor ? null : h.valor.fin,
    dur_ida: v(c.IDA?.duracion_min),
    dur_reg: v(c.REGRESO?.duracion_min),
  };
  const nombres = { unidades: 'unidades', vueltas_dia: 'vueltas al día', inicio: 'horario de servicio', dur_ida: 'duración de IDA', dur_reg: 'duración de REGRESO' } as const;
  const falta = (Object.keys(nombres) as (keyof typeof nombres)[]).filter((k) => dato[k] == null).map((k) => nombres[k]);
  const campos = [c.unidades, c.vueltas_dia, h, c.IDA?.duracion_min, c.REGRESO?.duracion_min];
  const tipo = campos.some((x) => x && x.tipo === 'EJEMPLO') ? 'EJEMPLO' : 'ESTIMADO';
  return { dato, falta, tipo };
}

export interface EntradaEstimar {
  config: Config;
  route_id: string;
  sentido: Sentido;
  paradasTotal: number;
  ordenMiParada: number;
  ahora?: Date;
}

// Frecuencia = minutos de servicio / salidas del día en ese sentido.
// Salidas por sentido = unidades × vueltas al día (una vuelta = IDA + REGRESO).
export function estimar({ config, route_id, sentido, paradasTotal, ordenMiParada, ahora }: EntradaEstimar): Estimado {
  const r = insumos(config, route_id, sentido);
  if (r.falta && r.falta.length) return { mostrable: false, motivo: `Dato por capturar: ${r.falta.join(', ')}` };
  const d = r.dato!;
  const dur = (sentido === 'IDA' ? d.dur_ida : d.dur_reg)!;
  const inicio = d.inicio!, fin = d.fin!, unidades = d.unidades!, vueltas = d.vueltas_dia!;
  const servicio = minutos(fin) - minutos(inicio);
  const t = ahora ? ahora.getHours() * 60 + ahora.getMinutes() : null;
  const fuera: Estimado = { mostrable: false, motivo: `Fuera del horario de servicio (${inicio}–${fin})`, tipo: r.tipo };
  if (t != null && t < minutos(inicio)) return fuera;
  const salidas = unidades * vueltas;
  const frecuencia = servicio / salidas;
  const tramos = Math.max(1, paradasTotal - 1);
  const porTramo_s = (dur * 60) / tramos;
  const faltan = Math.max(0, ordenMiParada - 1);
  const enRuta = (porTramo_s * faltan) / 60;
  const espera = { min: 0, max: frecuencia }; // rango: de 0 a una frecuencia completa
  const total = { min: Math.round(enRuta), max: Math.round(enRuta + frecuencia) };
  // Rango que se MUESTRA (dentro de «¿Cómo se calcula?»): sin GPS, por tu parada pasa un camión cada
  // «frecuencia»; el siguiente llega entre 0 y una frecuencia.
  const rango = { min: 0, max: Math.round(frecuencia) };
  // Próximo camión con el MISMO supuesto que la animación (salidas parejas desde el inicio del servicio):
  // así el número y el autobús del mapa siempre cuadran (lección 3).
  let proximo_min: number | null = null;
  if (t != null) {
    const desde = t - minutos(inicio); // minutos desde la primera salida
    const k = Math.max(0, Math.ceil((desde - enRuta) / frecuencia));
    if (k * frecuencia <= servicio) proximo_min = Math.round(k * frecuencia + enRuta - desde);
  }
  // D-80 H-07: después del cierre siguen los camiones que salieron antes del cierre (como los dibuja posicionesBuses): la
  // parada a la que aún le falta uno da su «≈ N min»; si ya la pasaron todos, sigue «Fuera del horario».
  if (t != null && t > minutos(fin) && proximo_min == null) return fuera;
  return {
    mostrable: true,
    tipo: r.tipo,
    porTramo_s: Math.round(porTramo_s),
    enRuta_min: +enRuta.toFixed(1),
    frecuencia_min: +frecuencia.toFixed(1),
    espera,
    total,
    rango,
    proximo_min,
    formula: [
      `frecuencia = ${servicio} min de servicio ÷ (${unidades} unidades × ${vueltas} vueltas) = ${frecuencia.toFixed(1)} min`,
      `tiempo por tramo = ${dur} min ÷ ${tramos} tramos = ${Math.round(porTramo_s)} s`,
      `en ruta a tu parada = ${Math.round(porTramo_s)} s × ${faltan} tramos = ${enRuta.toFixed(1)} min`,
      `espera = entre 0 y ${frecuencia.toFixed(0)} min (sin GPS no se sabe dónde va el camión)`,
      `próximo ≈ suponiendo salidas parejas cada ${frecuencia.toFixed(0)} min desde las ${inicio}`,
    ],
  };
}

// Posiciones ESTIMADAS de los camiones en un sentido: salidas parejas cada «frecuencia» desde el inicio
// del servicio. Devuelve fracciones 0..1 del recorrido. Nunca EN VIVO.
export function posicionesBuses({ config, route_id, sentido, ahora }: { config: Config; route_id: string; sentido: Sentido; ahora: Date }): number[] {
  const r = insumos(config, route_id, sentido);
  if (r.falta && r.falta.length) return [];
  const d = r.dato!;
  const dur = (sentido === 'IDA' ? d.dur_ida : d.dur_reg)!;
  const servicio = minutos(d.fin!) - minutos(d.inicio!);
  const frecuencia = servicio / (d.unidades! * d.vueltas_dia!);
  const t = ahora.getHours() * 60 + ahora.getMinutes() + ahora.getSeconds() / 60 - minutos(d.inicio!);
  if (t < 0 || t > servicio + dur) return [];
  const out: number[] = [];
  for (let k = Math.max(0, Math.ceil((t - dur) / frecuencia)); k * frecuencia <= Math.min(t, servicio); k++) {
    const f = (t - k * frecuencia) / dur;
    if (f >= 0 && f <= 1) out.push(f);
  }
  return out;
}

// ── Cómo se dice el próximo camión (D-80 H-01, lección 3): UNA sola función para todas las pantallas ─────────────────────
// Con menos de 1 minuto (el número ya viene redondeado) nunca sale «≈ 0 min»: sale «llegando».
export const TEXTO_LLEGANDO = 'llegando';
export const esLlegando = (min: number): boolean => Math.round(min) < 1;
export const textoMinutos = (min: number): string => (esLlegando(min) ? TEXTO_LLEGANDO : `≈ ${Math.round(min)} min`);

// D-80 H-02 y H-13: «Fuera del horario de servicio (05:30–22:00)». El horario de muestra se dice con EJEMPLO junto (regla 1).
export const esFueraDeHorario = (e: Estimado | null | undefined): boolean => !!e && !e.mostrable && /^Fuera del horario/.test(e.motivo ?? '');
export const horarioDeMotivo = (e: Estimado | null | undefined): string | null => /\(([^)]+)\)/.exec(e?.motivo ?? '')?.[1] ?? null;

// v0.21 (D-97 · Pieza 2): avisa cuando falta <= umbralMin (por defecto 60 min) para el último camión del día.
export interface InfoUltimoCamion {
  horaCierre: string;
  faltanMin: number;
  tipo: 'EJEMPLO' | 'ESTIMADO';
}

export function alertaUltimoCamion(
  config: Config,
  route_id: string,
  sentido: Sentido,
  ahora: Date,
  umbralMin = 60,
): InfoUltimoCamion | null {
  const r = insumos(config, route_id, sentido);
  if (r.falta?.length || !r.dato?.inicio || !r.dato.fin) return null;
  const t = ahora.getHours() * 60 + ahora.getMinutes();
  const ini = minutos(r.dato.inicio);
  const fin = minutos(r.dato.fin);
  const faltan = fin - t;
  if (t < ini || faltan < 0 || faltan > umbralMin) return null;
  return {
    horaCierre: r.dato.fin,
    faltanMin: faltan,
    tipo: r.tipo ?? 'ESTIMADO',
  };
}
