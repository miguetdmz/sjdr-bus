// D-77 v0.9: configuración del estimador por ruta y sentido (web/public/datos/estimador.json, lo arma
// scripts/estimador-app.mjs desde datos/estimador/config.json). Cada valor lleva su tipo (regla 1):
// POR CAPTURAR (sin valor: no hay número), EJEMPLO (de muestra, siempre con la palabra EJEMPLO) o DATO.

export type TipoDato = 'POR CAPTURAR' | 'EJEMPLO' | 'DATO';

export interface Valor<T> {
  valor: T | null;
  tipo: TipoDato;
  fuente?: string;
  fecha?: string;
  nota?: string;
}

export interface ConfigRuta {
  unidades: Valor<number>;
  vueltas_dia: Valor<number>;
  horario: Valor<{ inicio: string; fin: string }>;
  IDA: { duracion_min: Valor<number> };
  REGRESO: { duracion_min: Valor<number> };
}

export type Config = Record<string, ConfigRuta>;

export async function cargarEstimador(): Promise<Config> {
  const respuesta = await fetch(new URL('datos/estimador.json', document.baseURI));
  if (!respuesta.ok) throw new Error(`No se pudo leer la configuración del estimador (${respuesta.status})`);
  return (await respuesta.json()).rutas;
}
