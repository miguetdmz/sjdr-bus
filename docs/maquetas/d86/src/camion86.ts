// Maqueta D-86 (hacia v0.11): piezas comunes de los renglones 1 a 6 (docs/maquetas/d86/ESPEC.md).
//  - Opciones A y B por parámetro de la dirección (?a=1|2&b=1|2; por omisión 1 y 1).
//  - El logo de camión propio (de línea, dibujado para SJDR Bus; nada de Transit) y LA insignia de ruta: una sola forma en la
//    lista «Cerca de ti», el detalle, la línea de paradas y las conexiones (misma forma, distinto tamaño, renglón 6).
//  - El destino de un sentido (el mismo texto en la fila y en el detalle: lección 3).
//  - Deslizar para cambiar de sentido (renglón 2): sigue al dedo sin pasarse y regresa con ease-out, sin resorte; el último cuadro
//    es el reposo (lección 5 de Miguel): las animaciones terminan en el estilo natural del elemento.
//  - Rutas fijadas (renglón 5, PROPUESTA): se recuerdan en este teléfono (localStorage, sin cookies).

const params = new URLSearchParams(location.search);
export const OPCION_A: 1 | 2 = params.get('a') === '2' ? 2 : 1;
export const OPCION_B: 1 | 2 = params.get('b') === '2' ? 2 : 1;

// Camión de frente, de línea (un solo trazo, color = currentColor): techo redondeado, letrero, parabrisas partido, dos faros,
// defensa y llantas. Dibujo propio.
export const LOGO_BUS =
  '<svg class="logo86" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M6 19V6.5A3.5 3.5 0 0 1 9.5 3h5A3.5 3.5 0 0 1 18 6.5V19"/><path d="M9.5 5.6h5"/><path d="M6 8.5h12v5H6"/><path d="M12 8.5v5"/>' +
  '<path d="M5 19h14"/><circle cx="8.6" cy="16.3" r=".9" fill="currentColor"/><circle cx="15.4" cy="16.3" r=".9" fill="currentColor"/>' +
  '<path d="M7.5 19v2M16.5 19v2"/><path d="M4.4 9v2.6M19.6 9v2.6"/></svg>';

export interface ColorRuta {
  fondo: string;
  texto: string;
}

// La insignia: rectángulo de esquinas redondas en el color de la tarjeta de la ruta (D-53), con una chapa blanca redonda y el
// logo adentro, y el texto (R1, T62). Tamaños: g (detalle, 60 px de alto), m (fila de «Cerca de ti», 44 px), c (conexiones, 24 px).
// B1: logo monocromo oscuro. B2: logo en el color de la ruta (la chapa sigue blanca).
// Revisión D-86 (B2): con los 4 colores claros de la paleta (#f0a032, #e8b84a, #9ad1c8, #f2c6a0) el logo sobre la chapa blanca no
// llegaba a 3:1 (contraste mínimo de un dibujo, WCAG 1.4.11). Se usa el mismo color más oscuro: los tres canales por el mismo factor
// (el tono no cambia) hasta llegar a 3:1. Los colores que ya llegan se quedan igual.
const lumHex = (hex: string): number => {
  const c = (i: number): number => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(1) + 0.7152 * c(3) + 0.0722 * c(5);
};
export function tonoLogo(fondo: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(fondo)) return fondo;
  const sobreBlanco = (h: string): number => 1.05 / (lumHex(h) + 0.05);
  if (sobreBlanco(fondo) >= 3) return fondo;
  const rgb = [1, 3, 5].map((i) => parseInt(fondo.slice(i, i + 2), 16));
  for (let k = 0.95; k > 0; k -= 0.05) {
    const h = '#' + rgb.map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');
    if (sobreBlanco(h) >= 3) return h;
  }
  return '#12262d';
}

export function insignia86(texto: string, tam: 'g' | 'm' | 'c', color?: ColorRuta): HTMLElement {
  const s = document.createElement('span');
  s.className = `ins86 ins86-${tam}`;
  if (color) {
    s.style.setProperty('--c', color.fondo);
    s.style.setProperty('--ct', color.texto);
    s.style.setProperty('--cl', tonoLogo(color.fondo));
  }
  const chapa = document.createElement('span');
  chapa.className = 'ins86-chapa';
  chapa.innerHTML = LOGO_BUS;
  const t = document.createElement('b');
  t.className = 'ins86-txt';
  t.textContent = texto;
  s.append(chapa, t);
  return s;
}

// «Pedregoso – Centro»: la ida va hacia el segundo extremo y la vuelta hacia el primero (D-18), como el tablero de D-79.
export function destinoDe(nombre: string, key: 'IDA' | 'REGRESO'): string {
  const ex = nombre.split(' – ');
  return ex.length === 2 ? (key === 'IDA' ? ex[1] : ex[0]) : key === 'IDA' ? 'Ida' : 'Vuelta';
}
export const otroSentido = (key: 'IDA' | 'REGRESO'): 'IDA' | 'REGRESO' => (key === 'IDA' ? 'REGRESO' : 'IDA');

// Hora del reloj (de San Juan del Río) dentro de `min` minutos: «10:23».
export function horaEn(ahora: Date, min: number): string {
  const t = new Date(ahora.getTime() + Math.round(min) * 60000);
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

// Control de dos puntos (renglón 2): el lleno es el sentido actual (el primero = ida, el segundo = vuelta). Área de toque 44 × 44.
export function puntosSentido(key: 'IDA' | 'REGRESO', destinoOtro: string, alTocar: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'puntos-sentido';
  b.dataset.sentido = key;
  b.setAttribute('aria-label', `Cambiar al otro sentido (hacia ${destinoOtro})`);
  for (const k of ['IDA', 'REGRESO'] as const) {
    const i = document.createElement('i');
    if (k === key) i.className = 'lleno';
    b.append(i);
  }
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    alTocar();
  });
  return b;
}

// ── Deslizar ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const EASE = 'cubic-bezier(.2,.8,.2,1)'; // ease-out sin rebote (ningún valor de y pasa de 1)
const UMBRAL_PX = 40;
const TOPE_PX = 72;
let ultimoArrastre = 0;
// Después de un deslizamiento, el «click» que el navegador manda al soltar no debe abrir nada.
export const recienDeslizado = (): boolean => performance.now() - ultimoArrastre < 400;
const reducir = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Entrada del contenido nuevo después de cambiar (también desde el control de dos puntos): de 24 px al lado y transparente a su
// lugar. Sin fill: al terminar queda el estilo natural del elemento (el reposo).
export function entrar(el: HTMLElement, dir: -1 | 1): void {
  if (reducir()) return;
  el.animate([{ transform: `translateX(${-dir * 24}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 220, easing: EASE });
}

// `cambiar` hace el cambio de sentido y devuelve el elemento que quedó (el mismo o uno nuevo) para animar su entrada.
export function deslizable(el: HTMLElement, cambiar: (dir: -1 | 1) => HTMLElement | void): void {
  let x0 = 0;
  let y0 = 0;
  let id: number | null = null;
  let modo: 'nada' | 'x' | 'y' = 'nada';
  let dx = 0;
  const limpiar = (): void => {
    el.style.transform = '';
    el.style.transition = '';
    id = null;
    modo = 'nada';
    dx = 0;
  };
  el.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    x0 = e.clientX;
    y0 = e.clientY;
    id = e.pointerId;
    modo = 'nada';
    dx = 0;
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const mx = e.clientX - x0;
    const my = e.clientY - y0;
    if (modo === 'nada') {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) {
        modo = 'x';
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // sin captura sigue funcionando mientras el dedo esté encima
        }
      } else if (Math.abs(my) > 8) modo = 'y';
    }
    if (modo !== 'x') return;
    dx = Math.max(-TOPE_PX, Math.min(TOPE_PX, mx));
    el.style.transform = `translateX(${dx}px)`;
  });
  const soltar = (e: PointerEvent, cancelado: boolean): void => {
    if (e.pointerId !== id) return;
    if (modo !== 'x') {
      limpiar();
      return;
    }
    ultimoArrastre = performance.now();
    const desde = dx;
    if (!cancelado && Math.abs(desde) >= UMBRAL_PX) {
      const dir: -1 | 1 = desde < 0 ? -1 : 1;
      if (reducir()) {
        limpiar();
        const nuevo = cambiar(dir) || el;
        void nuevo;
        return;
      }
      const a = el.animate([{ transform: `translateX(${desde}px)`, opacity: 1 }, { transform: `translateX(${dir * 96}px)`, opacity: 0 }], { duration: 160, easing: EASE, fill: 'forwards' });
      a.onfinish = () => {
        limpiar();
        a.cancel();
        const nuevo = cambiar(dir) || el;
        entrar(nuevo, dir);
      };
      return;
    }
    limpiar();
    if (!reducir() && desde) el.animate([{ transform: `translateX(${desde}px)` }, { transform: 'translateX(0)' }], { duration: 180, easing: EASE });
  };
  el.addEventListener('pointerup', (e) => soltar(e, false));
  el.addEventListener('pointercancel', (e) => soltar(e, true));
}

// ── Rutas fijadas (renglón 5, PROPUESTA) ─────────────────────────────────────────────────────────────────────────────────
const CLAVE_FIJADAS = 'sjdr-bus-fijadas';
export function leerFijadas(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_FIJADAS) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export function alternarFijada(route_id: string): boolean {
  const lista = leerFijadas();
  const fijada = !lista.includes(route_id);
  const nueva = fijada ? [route_id, ...lista] : lista.filter((x) => x !== route_id);
  try {
    if (nueva.length) localStorage.setItem(CLAVE_FIJADAS, JSON.stringify(nueva));
    else localStorage.removeItem(CLAVE_FIJADAS);
  } catch {
    // Navegación privada sin almacenamiento: no se recuerda.
  }
  return fijada;
}
export const ICONO_FIJAR =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 14v7"/></svg>';
export const ICONO_CERRAR86 =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
