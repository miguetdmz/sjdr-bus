// Piezas compartidas del rediseño v0.11 (D-86 A1 + B2 + estilo Muse):
// - Logo de camión de línea propio e insignia unificada B2 (color de la ruta con contraste WCAG AA).
// - Cálculo de las próximas 3 salidas estimadas desde el motor de estimador.ts.
// - Control de dos puntos y gesto deslizable (swipe) sin rebote para cambiar de sentido.
// - Rutas fijadas (favoritas) guardadas localmente en el dispositivo.
import type { Config } from './config';
import { el } from './dom';
import { estimar, insumos, type Estimado, type Sentido } from './estimador';
import { distanciaMetros, type Punto } from './geo';
import type { DatosTrazos, ParadaTrazo } from './trazos';

export const LOGO_BUS =
  '<svg class="logo-bus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M6 19V6.5A3.5 3.5 0 0 1 9.5 3h5A3.5 3.5 0 0 1 18 6.5V19"/><path d="M9.5 5.6h5"/><path d="M6 8.5h12v5H6"/><path d="M12 8.5v5"/>' +
  '<path d="M5 19h14"/><circle cx="8.6" cy="16.3" r=".9" fill="currentColor"/><circle cx="15.4" cy="16.3" r=".9" fill="currentColor"/>' +
  '<path d="M7.5 19v2M16.5 19v2"/><path d="M4.4 9v2.6M19.6 9v2.6"/></svg>';

export const ICONO_FIJAR =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6l-1 6 4 3v2H6v-2l4-3z"/><path d="M12 14v7"/></svg>';

export const ICONO_INFO =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4.5M12 8h.01"/></svg>';

export interface ColorRuta {
  fondo: string;
  texto: string;
}

const lumHex = (hex: string): number => {
  const canal = (i: number): number => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
};

// Garantiza contraste >= 3:1 del logo B2 sobre la chapa blanca (WCAG 1.4.11).
export function tonoLogo(fondo: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(fondo)) return fondo;
  const sobreBlanco = (h: string): number => 1.05 / (lumHex(h) + 0.05);
  if (sobreBlanco(fondo) >= 3) return fondo;
  const rgb = [1, 3, 5].map((i) => parseInt(fondo.slice(i, i + 2), 16));
  for (let k = 0.95; k > 0; k -= 0.05) {
    const h = '#' + rgb.map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('');
    if (sobreBlanco(h) >= 3) return h;
  }
  return '#15171a';
}

export function insigniaRuta(texto: string, tam: 'g' | 'm' | 'c', color?: ColorRuta): HTMLElement {
  const s = el('span', `ins86 ins86-${tam}`);
  if (color) {
    s.style.setProperty('--c', color.fondo);
    s.style.setProperty('--ct', color.texto);
    s.style.setProperty('--cl', tonoLogo(color.fondo));
  }
  const chapa = el('span', 'ins86-chapa');
  chapa.innerHTML = LOGO_BUS;
  const t = el('b', 'ins86-txt', texto);
  s.append(chapa, t);
  return s;
}

export function destinoDe(nombre: string, key: Sentido): string {
  const ex = nombre.split(' – ');
  return ex.length === 2 ? (key === 'IDA' ? ex[1] : ex[0]) : key === 'IDA' ? 'Ida' : 'Vuelta';
}

export const otroSentido = (key: Sentido): Sentido => (key === 'IDA' ? 'REGRESO' : 'IDA');

export function horaEn(ahora: Date, min: number): string {
  const t = new Date(ahora.getTime() + Math.round(min) * 60000);
  return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
}

export interface SalidaEstimada {
  min: number;
  hora: string;
  tipo: string;
}

// Devuelve hasta `cantidad` próximas salidas (por defecto 3) para las tarjetas horizontales del detalle.
export function proximasSalidas(
  config: Config,
  route_id: string,
  sentido: Sentido,
  paradasTotal: number,
  ordenMiParada: number,
  ahora: Date,
  cantidad = 3,
): { base: Estimado; salidas: SalidaEstimada[] } {
  const base = estimar({ config, route_id, sentido, paradasTotal, ordenMiParada, ahora });
  if (!base.mostrable || base.proximo_min == null) return { base, salidas: [] };

  const tipo = base.tipo ?? 'ESTIMADO';
  const ins = insumos(config, route_id, sentido);
  const d = ins.dato;
  const salidas: SalidaEstimada[] = [{ min: base.proximo_min, hora: horaEn(ahora, base.proximo_min), tipo }];
  if (!d?.inicio || !d.fin || !d.unidades || !d.vueltas_dia) return { base, salidas };

  const aMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const servicio = aMin(d.fin) - aMin(d.inicio);
  const frecuencia = servicio / (d.unidades * d.vueltas_dia);
  const dur = (sentido === 'IDA' ? d.dur_ida : d.dur_reg) ?? 0;
  const tramos = Math.max(1, paradasTotal - 1);
  const enRuta = (dur / tramos) * Math.max(0, ordenMiParada - 1);
  const ahoraMin = ahora.getHours() * 60 + ahora.getMinutes() + ahora.getSeconds() / 60;
  const finParada = aMin(d.fin) + enRuta;

  for (let i = 1; i < cantidad; i++) {
    const sig = Math.round(base.proximo_min + i * frecuencia);
    if (ahoraMin + sig > finParada + 1) break;
    salidas.push({ min: sig, hora: horaEn(ahora, sig), tipo });
  }
  return { base, salidas };
}

// Halla las rutas que conectan con una parada (a <= radioM metros o con el mismo número de parada).
export function conexionesParada(
  trazos: DatosTrazos | null,
  route_id: string,
  parada: ParadaTrazo,
  radioM = 20,
): { route_id: string; insignia: string }[] {
  if (!trazos) return [];
  const vistas = new Map<string, string>();
  const tienePunto = parada.lat != null && parada.lon != null;
  for (const r of trazos.rutas) {
    if (r.route_id === route_id || vistas.has(r.route_id)) continue;
    let conecta = false;
    for (const k of ['IDA', 'REGRESO'] as const) {
      const lista = r.sentidos?.[k]?.paradas ?? [];
      for (const p of lista) {
        if (parada.numero && p.numero && parada.numero === p.numero) {
          conecta = true;
          break;
        }
        if (tienePunto && p.lat != null && p.lon != null && distanciaMetros({ lat: parada.lat!, lon: parada.lon! }, { lat: p.lat, lon: p.lon }) <= radioM) {
          conecta = true;
          break;
        }
      }
      if (conecta) break;
    }
    if (conecta) vistas.set(r.route_id, r.insignia);
  }
  return [...vistas.entries()].map(([id, ins]) => ({ route_id: id, insignia: ins }));
}

export function paradaMasCercanaDeSentido(paradas: ParadaTrazo[], yo: Punto | null): { parada: ParadaTrazo; metros: number } | null {
  if (!yo) return null;
  let mejor: { parada: ParadaTrazo; metros: number } | null = null;
  for (const p of paradas) {
    if (p.lat == null || p.lon == null) continue;
    const m = distanciaMetros(yo, { lat: p.lat, lon: p.lon });
    if (!mejor || m < mejor.metros) mejor = { parada: p, metros: m };
  }
  return mejor;
}

// Control de dos puntos (área táctil 44 × 44 px) para alternar Ida/Vuelta.
export function puntosSentido(key: Sentido, destinoOtro: string, alTocar: () => void): HTMLButtonElement {
  const b = el('button', 'puntos-sentido');
  b.type = 'button';
  b.dataset.sentido = key;
  b.setAttribute('aria-label', `Cambiar al otro sentido (hacia ${destinoOtro})`);
  for (const k of ['IDA', 'REGRESO'] as const) {
    const punto = el('i', k === key ? 'lleno' : undefined);
    b.append(punto);
  }
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    alTocar();
  });
  return b;
}

// Gesto deslizable (swipe horizontal) sin rebote para cambiar de sentido.
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const UMBRAL_PX = 40;
const TOPE_PX = 72;
let ultimoArrastre = 0;
let deslizandoActivo = false;
export const recienDeslizado = (): boolean => performance.now() - ultimoArrastre < 400;
export const estaDeslizando = (): boolean => deslizandoActivo;
const reducir = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function entrar(nodo: HTMLElement, dir: -1 | 1): void {
  if (reducir()) return;
  nodo.animate([{ transform: `translateX(${-dir * 24}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], {
    duration: 220,
    easing: EASE,
  });
}

export function deslizable(nodo: HTMLElement, cambiar: (dir: -1 | 1) => HTMLElement | undefined): void {
  let x0 = 0;
  let y0 = 0;
  let id: number | null = null;
  let modo: 'nada' | 'x' | 'y' = 'nada';
  let dx = 0;
  const limpiar = (): void => {
    nodo.style.transform = '';
    nodo.style.transition = '';
    id = null;
    modo = 'nada';
    dx = 0;
    deslizandoActivo = false;
  };
  nodo.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    x0 = e.clientX;
    y0 = e.clientY;
    id = e.pointerId;
    modo = 'nada';
    dx = 0;
  });
  nodo.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const mx = e.clientX - x0;
    const my = e.clientY - y0;
    if (modo === 'nada') {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) {
        modo = 'x';
        deslizandoActivo = true;
        try {
          nodo.setPointerCapture(e.pointerId);
        } catch {
          // sigue funcionando mientras el dedo esté encima
        }
      } else if (Math.abs(my) > 8) modo = 'y';
    }
    if (modo !== 'x') return;
    dx = Math.max(-TOPE_PX, Math.min(TOPE_PX, mx));
    nodo.style.transform = `translateX(${dx}px)`;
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
        cambiar(dir);
        return;
      }
      const anim = nodo.animate(
        [{ transform: `translateX(${desde}px)`, opacity: 1 }, { transform: `translateX(${dir * 96}px)`, opacity: 0 }],
        { duration: 160, easing: EASE, fill: 'forwards' },
      );
      anim.onfinish = () => {
        limpiar();
        anim.cancel();
        if (!nodo.isConnected) return;
        const nuevo = cambiar(dir) || nodo;
        entrar(nuevo, dir);
      };
      return;
    }
    limpiar();
    if (!reducir() && desde) {
      nodo.animate([{ transform: `translateX(${desde}px)` }, { transform: 'translateX(0)' }], { duration: 180, easing: EASE });
    }
  };
  nodo.addEventListener('pointerup', (e) => soltar(e, false));
  nodo.addEventListener('pointercancel', (e) => soltar(e, true));
}

// Rutas fijadas (favoritas) guardadas solo en este dispositivo (localStorage).
const CLAVE_FIJADAS = 'sjdr-bus-fijadas';

export function leerFijadas(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_FIJADAS) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const esFijada = (route_id: string): boolean => leerFijadas().includes(route_id);

export function alternarFijada(route_id: string): boolean {
  const lista = leerFijadas();
  const fijada = !lista.includes(route_id);
  const nueva = fijada ? [route_id, ...lista] : lista.filter((x) => x !== route_id);
  try {
    if (nueva.length) localStorage.setItem(CLAVE_FIJADAS, JSON.stringify(nueva));
    else localStorage.removeItem(CLAVE_FIJADAS);
  } catch {
    // Navegación privada sin almacenamiento.
  }
  return fijada;
}
