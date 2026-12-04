// Maqueta D-86: copia de web/src/autobus.ts (v0.10); solo cambia icono() (renglón 5).
// D-77 v0.9 parte 3 · Autobús ESTIMADO sobre el trazo (maqueta aprobada: docs/maquetas/integral/modulos/autobus.js).
// El camión del mapa se ve como el botón de paradas: el MISMO dibujo de camión (de línea y de un solo color) en BLANCO
// dentro de un mosaico verde (#0d7a72) con sombra suave (cambia Q-3 solo para el autobús del mapa). Se distingue por su
// insignia de ruta. Va marcado ESTIMADO (pastilla pegada al mosaico) y NUNCA dice que sea en tiempo real (regla 2): sale
// de la configuración (unidades, vueltas, horario, duración), no de un GPS.
// Las fracciones salen de posicionesBuses (el mismo supuesto que el «próximo camión»: lección 3, el número y el camión
// cuadran). Como el estimador reparte el tiempo en tramos iguales entre paradas, la fracción de TIEMPO se convierte a
// distancia por tramos entre las paradas que tienen punto (si fuera una sola regla de tres sobre toda la distancia, el
// camión pasaría por la parada a una hora distinta de la que dice el número).
// Animación (lección 5): la posición se calcula del reloj en cada cuadro (sin resorte, sin pasarse del destino); al llegar
// al final se queda en la última parada y se desvanece (el último cuadro es el reposo). Con «reducir movimiento» el camión
// queda quieto y solo se acomoda cada 15 s, sin desvanecer.
import L from 'leaflet';
import type { Config } from './config';
import { posicionesBuses, type Sentido } from './estimador';
import { LOGO_BUS } from './camion86'; // D-86 (antes ICONO_BUS_PROXIMO de ./proximo)
import type { ParadaTrazo } from './trazos';

const rad = Math.PI / 180;
function metros(a: [number, number], b: [number, number]): number {
  const dLa = (b[0] - a[0]) * rad, dLo = (b[1] - a[1]) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLo / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

interface Ancla {
  tf: number;
  d: number;
}
export interface Camino {
  trazo: [number, number][];
  cum: number[];
  total: number;
  anclas: Ancla[];
}

// Camino: distancias acumuladas del trazo y anclas (fracción de tiempo → distancia).
export function armarCamino(trazo: [number, number][], paradas: ParadaTrazo[]): Camino {
  const cum = [0];
  for (let i = 1; i < trazo.length; i++) cum.push(cum[i - 1] + metros(trazo[i - 1], trazo[i]));
  const total = cum[cum.length - 1];
  const n = paradas.length;
  const anclas: Ancla[] = [{ tf: 0, d: 0 }];
  let desde = 0;
  for (const p of paradas) {
    if (p.lat == null || p.lon == null) continue;
    // Vértice del trazo más cercano a la parada, buscando solo hacia adelante (el trazo va en orden).
    let mejor = desde, md = Infinity;
    for (let i = desde; i < trazo.length; i++) {
      const dd = metros(trazo[i], [p.lat, p.lon]);
      if (dd < md) {
        md = dd;
        mejor = i;
      }
    }
    desde = mejor;
    const tf = n > 1 ? (p.orden - 1) / (n - 1) : 0;
    const prev = anclas[anclas.length - 1];
    if (tf > prev.tf) anclas.push({ tf, d: Math.max(prev.d, cum[mejor]) });
  }
  const ult = anclas[anclas.length - 1];
  if (ult.tf < 1) anclas.push({ tf: 1, d: Math.max(ult.d, total) });
  return { trazo, cum, total, anclas };
}

function puntoEn(camino: Camino, d: number): [number, number] {
  const { trazo, cum } = camino;
  if (d <= 0) return trazo[0];
  if (d >= camino.total) return trazo[trazo.length - 1];
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const t = (d - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]);
  return [trazo[i - 1][0] + (trazo[i][0] - trazo[i - 1][0]) * t, trazo[i - 1][1] + (trazo[i][1] - trazo[i - 1][1]) * t];
}

export function posicion(camino: Camino, f: number): [number, number] {
  const a = camino.anclas;
  const x = Math.min(1, Math.max(0, f));
  let i = 1;
  while (i < a.length - 1 && a[i].tf < x) i++;
  const t = (x - a[i - 1].tf) / Math.max(1e-9, a[i].tf - a[i - 1].tf);
  return puntoEn(camino, a[i - 1].d + (a[i].d - a[i - 1].d) * Math.min(1, Math.max(0, t)));
}

export interface InfoBus {
  route_id: string;
  sentido: Sentido;
  insignia: string;
  fraccion: number;
  siguiente: number;
  nParadas: number;
  ll: [number, number]; // D-80 H-12: dónde está el camión en el mapa (para que la ficha no lo tape)
}

interface Bus {
  m: L.Marker;
  el: HTMLElement | undefined;
  target: number;
  saliendo: boolean;
}

interface Montaje {
  mapa: L.Map;
  config: Config;
  ahora: () => Date;
  alToque?: (info: InfoBus) => void;
}

interface Contexto {
  route_id: string;
  sentido: Sentido;
  insignia: string;
  camino: Camino;
  nParadas: number;
}

export function montarAutobus({ mapa, config, ahora, alToque }: Montaje) {
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const capa = L.layerGroup().addTo(mapa);
  let ctx: Contexto | null = null;
  let buses: Bus[] = [];
  let raf = 0;
  let ultimoCambio = 0;

  // D-86 renglón 5: círculo blanco con el logo de camión propio (B1 oscuro, B2 en el color de la ruta: --c86 del mapa, d86.css) y una
  // etiqueta chica «ESTIMADO». Sin señal de EN VIVO ni antigüedad del dato (regla 2). La insignia sigue en el título del marcador.
  function icono(_insignia: string): L.DivIcon {
    return L.divIcon({
      className: 'bus-mapa bus86-mapa',
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<span class="bus86" aria-hidden="true">${LOGO_BUS}</span><span class="bus-rotulo bus86-rotulo">ESTIMADO</span>`,
    });
  }
  function info(b: Bus): InfoBus {
    const n = ctx!.nParadas;
    const f = Math.min(1, Math.max(0, b.target));
    const sig = Math.min(n, Math.max(1, Math.ceil(f * (n - 1)) + 1));
    const p = b.m.getLatLng();
    return { route_id: ctx!.route_id, sentido: ctx!.sentido, insignia: ctx!.insignia, fraccion: f, siguiente: sig, nParadas: n, ll: [p.lat, p.lng] };
  }
  function nuevo(f: number): Bus {
    const m = L.marker(posicion(ctx!.camino, f), {
      icon: icono(ctx!.insignia),
      keyboard: true,
      zIndexOffset: 800,
      title: `Autobús ESTIMADO de la ruta ${ctx!.insignia}`,
      alt: `Autobús ESTIMADO de la ruta ${ctx!.insignia}`,
    }).addTo(capa);
    const b: Bus = { m, el: m.getElement(), target: f, saliendo: false };
    if (b.el && !reducido.matches) {
      b.el.style.opacity = '0';
      requestAnimationFrame(() => b.el && (b.el.style.opacity = '1'));
    }
    m.on('click', () => alToque?.(info(b)));
    return b;
  }
  function quitar(b: Bus): void {
    b.saliendo = true;
    if (b.el) b.el.style.opacity = '0';
    window.setTimeout(() => capa.removeLayer(b.m), reducido.matches ? 0 : 520);
  }

  function cuadro(): void {
    raf = requestAnimationFrame(cuadro);
    if (!ctx) return;
    // Con «reducir movimiento» el camión queda quieto: se acomoda cada 15 s.
    const ahoraMs = performance.now();
    if (reducido.matches && ultimoCambio && ahoraMs - ultimoCambio < 15000) return;
    ultimoCambio = ahoraMs;
    const fs = posicionesBuses({ config, route_id: ctx.route_id, sentido: ctx.sentido, ahora: ahora() }).sort((a, b) => b - a);
    const vivos = buses.filter((b) => !b.saliendo).sort((a, b) => b.target - a.target);
    const usados = new Set<Bus>();
    const nuevosB: Bus[] = [];
    for (const f of fs) {
      let mejor: Bus | null = null;
      let md = 0.12;
      for (const b of vivos) {
        if (usados.has(b)) continue;
        const dd = Math.abs(b.target - f);
        if (dd <= md) {
          md = dd;
          mejor = b;
        }
      }
      if (mejor) {
        usados.add(mejor);
        mejor.target = f;
        nuevosB.push(mejor);
      } else nuevosB.push(nuevo(f));
    }
    // El que ya llegó al final se queda en la última parada y se desvanece (sin salto ni resorte).
    for (const b of vivos) {
      if (!usados.has(b)) {
        if (b.target > 0.9) b.m.setLatLng(posicion(ctx.camino, 1));
        quitar(b);
      }
    }
    buses = nuevosB;
    for (const b of buses) b.m.setLatLng(posicion(ctx.camino, b.target));
  }

  function limpiar(): void {
    buses.forEach((b) => capa.removeLayer(b.m));
    buses = [];
  }

  return {
    // trazo = [[lat,lon]...]; paradas = las de ese sentido (para ubicar las anclas por tramos).
    mostrar({ route_id, sentido, insignia, trazo, paradas }: { route_id: string; sentido: Sentido; insignia: string; trazo: [number, number][] | null; paradas: ParadaTrazo[] }): void {
      limpiar();
      cancelAnimationFrame(raf);
      if (!trazo || trazo.length < 2) {
        ctx = null;
        return;
      }
      ctx = { route_id, sentido, insignia, camino: armarCamino(trazo, paradas), nParadas: paradas.length };
      ultimoCambio = 0;
      raf = requestAnimationFrame(cuadro);
    },
    detener(): void {
      limpiar();
      ctx = null;
      cancelAnimationFrame(raf);
    },
    infos: (): InfoBus[] => (ctx ? buses.filter((b) => !b.saliendo).map(info) : []),
  };
}

export type Autobus = ReturnType<typeof montarAutobus>;
