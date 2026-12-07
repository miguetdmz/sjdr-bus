// D-50: selector visual de rutas. Lógica pura, sin DOM, para probarla sin navegador.
// Como el tablero de kanban de una línea: cada tarjeta es una ruta, todas a la
// vista y en el orden de routes.txt; el color solo ayuda a distinguirlas.

export interface RutaParaTarjeta {
  route_id: string;
  numero: string;
  nombre: string;
  tipo: 'urbana' | 'intermunicipal';
  grupo?: 'verificada' | 'solo-inventario';
}

// «R» para urbanas y «T» para intermunicipales, sin ceros a la izquierda.
export function insignia(ruta: Pick<RutaParaTarjeta, 'numero' | 'tipo'>): string {
  const sinCeros = ruta.numero.replace(/^0+(?=\d)/, '');
  return `${ruta.tipo === 'intermunicipal' ? 'T' : 'R'}${sinCeros}`;
}

export interface ColorTarjeta {
  fondo: string;
  texto: string;
  // Color de la insignia dentro de la chapa blanca (contraste AA sobre blanco).
  insignia: string;
}

// Colores con significado (benchmark Transit/Citymapper + paleta Muse Marfil/Obsidiana Dorada):
// - Urbana con horarios/verificada: Teal SJDR (#0d7a72)
// - Urbana en levantamiento: Teal profundo cálido (#265c63)
// - Intermunicipal (T): Índigo (#4b3f8f)
export const COLOR_URBANA_VERIFICADA: ColorTarjeta = { fondo: '#0d7a72', texto: '#ffffff', insignia: '#0d7a72' };
export const COLOR_URBANA_BASE: ColorTarjeta = { fondo: '#285a62', texto: '#ffffff', insignia: '#285a62' };
export const COLOR_INTERMUNICIPAL: ColorTarjeta = { fondo: '#4b3f8f', texto: '#ffffff', insignia: '#4b3f8f' };

export function colorTarjeta(rutas: RutaParaTarjeta[], indice: number): ColorTarjeta {
  const r = rutas[indice];
  if (r.tipo === 'intermunicipal') return COLOR_INTERMUNICIPAL;
  return r.grupo === 'verificada' ? COLOR_URBANA_VERIFICADA : COLOR_URBANA_BASE;
}

// Contraste WCAG 2.1 entre dos colores #rrggbb (AA pide ≥ 4.5 para texto normal).
function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// Respuesta 4 de D-50: «Tus rutas recientes». Solo en el navegador del teléfono
// (localStorage), sin cookies ni servidor. Hasta 3, la más nueva primero.
export const CLAVE_RECIENTES = 'sjdrbus.recientes';
export const MAX_RECIENTES = 3;

export function agregarReciente(lista: string[], id: string): string[] {
  return [id, ...lista.filter((x) => x !== id)].slice(0, MAX_RECIENTES);
}

// Lo guardado se limpia: solo rutas que existen hoy, sin repetir, hasta 3.
export function leerRecientes(guardado: string | null, idsValidos: Set<string>): string[] {
  let lista: unknown;
  try {
    lista = JSON.parse(guardado ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(lista)) return [];
  const limpia = lista.filter((x): x is string => typeof x === 'string' && idsValidos.has(x));
  return [...new Set(limpia)].slice(0, MAX_RECIENTES);
}

// D-55 (maqueta terminada, Miguel, 20 nov 2026): tarjeta partida, con el nombre
// a la derecha en letra que se ajusta a cada tarjeta. Como la etiqueta de una
// pieza: el texto se imprime al tamaño más grande que cabe en el espacio fijo.

// El «–» se pega a la palabra vecina más corta (empate: a la de antes), para que
// nunca quede solo en un renglón. Cada grupo `pegado` se dibuja sin cortes.
// Juntar los textos con un espacio devuelve el nombre original.
export interface GrupoNombre {
  texto: string;
  pegado: boolean;
}

export function gruposNombre(nombre: string): GrupoNombre[] {
  const pal: GrupoNombre[] = nombre.split(' ').map((texto) => ({ texto, pegado: false }));
  for (let k = 1; k < pal.length - 1; k++) {
    if (pal[k].texto !== '–') continue;
    if (pal[k - 1].texto.length <= pal[k + 1].texto.length) {
      pal[k - 1] = { texto: `${pal[k - 1].texto} –`, pegado: true };
    } else {
      pal[k + 1] = { texto: `– ${pal[k + 1].texto}`, pegado: true };
    }
    pal[k] = { texto: '', pegado: false };
  }
  return pal.filter((g) => g.texto !== '');
}

// Letra del nombre: de 11 px hacia abajo, de 0.25 en 0.25, la primera que cabe;
// si ninguna cabe, el piso (7.5 px). Igual que ajustarLetra() de la maqueta.
export const LETRA_MAX = 11;
export const LETRA_MIN = 7.5;
export const LETRA_DELGADA = 9; // debajo de 9 px, letra delgada (300)

export function elegirLetra(cabe: (px: number) => boolean): number {
  let f = LETRA_MAX;
  for (; f > LETRA_MIN; f -= 0.25) if (cabe(f)) return f;
  return LETRA_MIN;
}

export const pesoLetra = (px: number): number => (px < LETRA_DELGADA ? 300 : 400);

// D-55, 1: la bienvenida «Así funciona» sale solo la primera vez. Se recuerda en
// este navegador (localStorage), sin cookies ni servidor.
export const CLAVE_BIENVENIDA = 'sjdrbus.bienvenida';
