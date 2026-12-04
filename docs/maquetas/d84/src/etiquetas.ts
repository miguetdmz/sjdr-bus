// D-84 renglón 5 (maqueta): etiquetas del mapa de Calcula legibles. Cada etiqueta dice el nombre de la parada y, abajo y más chico,
// su papel («tu parada», «bájate»). Se acomodan solas: como el operador que pega una etiqueta en la pieza donde no tape la placa de
// datos, cada etiqueta prueba 8 lugares alrededor de su punto (y luego más lejos, con una guía) y se queda en el primero que no
// tapa ningún marcador de parada ni otra etiqueta. Se vuelven a acomodar al mover o acercar el mapa.
import L from 'leaflet';

const esc = (t: unknown): string => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export interface Caja {
  l: number;
  t: number;
  r: number;
  b: number;
}
export interface DatosEtiqueta {
  titulo: string;
  sub?: string;
  color: string;
  punto: boolean; // sin marcador de parada debajo (destino, o tu parada sin ruta elegida): se dibuja el punto
  clase: string;
  alTocar?: () => void;
}

const encima = (a: Caja, b: Caja): number => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
const area = (a: Caja): number => (a.r - a.l) * (a.b - a.t);
const deRect = (k: DOMRect): Caja => ({ l: k.left, t: k.top, r: k.right, b: k.bottom });

// Lo que una etiqueta no debe tapar: los marcadores de parada (el dibujo de adentro, no la caja táctil de 44 px), los puntos de las
// otras etiquetas, la salida y «Tú».
export function obstaculos(cont: HTMLElement): Caja[] {
  const r: Caja[] = [];
  cont.querySelectorAll<HTMLElement>('.leaflet-marker-icon.parada-num, .leaflet-marker-icon.parada-toque').forEach((e) => {
    const k = ((e.firstElementChild as HTMLElement | null) ?? e).getBoundingClientRect();
    if (k.width) r.push(deRect(k));
    // D-84 renglón 6: el pin de parada tiene la cabeza (primer hijo, con el número) arriba y la punta (el punto exacto) abajo.
    const punta = e.querySelector('.pin84-guia circle')?.getBoundingClientRect();
    if (punta && punta.width) r.push(deRect(punta));
  });
  // También los controles del mapa y la cápsula de D-79: una etiqueta debajo de ellos no se lee.
  cont.parentElement?.querySelectorAll<HTMLElement>('.leaflet-control-zoom, #ubicame, #cercana .cn-caja, #cercana > button').forEach((e) => {
    const k = e.getBoundingClientRect();
    if (k.width && getComputedStyle(e).visibility !== 'hidden') r.push(deRect(k));
  });
  cont.querySelectorAll<HTMLElement>('.calc-pin84-punto > i, .calc-yo i, .punto-yo .yo, .calc-punto-destino i').forEach((e) => {
    const k = e.getBoundingClientRect();
    if (k.width) r.push(deRect(k));
  });
  return r;
}

export function montarEtiquetas(mapa: L.Map, zonaLibre: () => Caja) {
  // Cada etiqueta son dos marcadores en el mismo punto: abajo de las paradas, su punto y su guía (así nunca tapan el número de una
  // parada: la parada se dibuja encima); arriba de todo, la caja con el texto (que se acomoda donde no tape nada).
  let lista: { caja: L.Marker; base: L.Marker }[] = [];
  let pendiente = 0;

  function poner(capa: L.LayerGroup, ll: L.LatLngExpression, d: DatosEtiqueta): L.Marker {
    const base = L.marker(ll, {
      icon: L.divIcon({ className: `calc-pin84-punto ${d.clase}`, iconSize: [0, 0], iconAnchor: [0, 0], html: `<s class="calc-guia" style="--pc:${d.color}"></s>${d.punto ? `<i style="--pc:${d.color}"></i>` : ''}` }),
      keyboard: false,
      interactive: false,
      zIndexOffset: -1000,
    });
    const html = `<span class="calc-et" style="--pc:${d.color}"><b>${esc(d.titulo)}</b>${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</span>`;
    const m = L.marker(ll, {
      icon: L.divIcon({ className: `calc-pin84 ${d.clase}`, iconSize: [0, 0], iconAnchor: [0, 0], html }),
      keyboard: false,
      interactive: !!d.alTocar,
      zIndexOffset: 1000,
      title: d.sub ? `${d.titulo} (${d.sub})` : d.titulo,
    });
    if (d.alTocar) m.on('click', d.alTocar);
    base.addTo(capa);
    m.addTo(capa);
    lista.push({ caja: m, base });
    pedir();
    return m;
  }
  function quitarTodas(): void {
    lista = [];
  }

  function acomodar(): void {
    pendiente = 0;
    lista = lista.filter((x) => mapa.hasLayer(x.caja) && x.caja.getElement() && x.base.getElement());
    if (!lista.length) return;
    const obst = obstaculos(mapa.getContainer());
    const libre = zonaLibre();
    const puestas: Caja[] = [];
    for (const { caja, base } of lista) {
      const el = caja.getElement()!;
      const span = el.querySelector<HTMLElement>('.calc-et');
      const guia = base.getElement()!.querySelector<HTMLElement>('.calc-guia');
      if (!span || !guia) continue;
      const a = el.getBoundingClientRect();
      const ax = a.left;
      const ay = a.top;
      const w = span.offsetWidth;
      const h = span.offsetHeight;
      // Radio de lo que hay en el punto (el marcador de su parada o su propio punto) + 4 px de aire.
      const propio = obst.filter((o) => o.l <= ax && ax <= o.r && o.t <= ay && ay <= o.b);
      const g = Math.max(7, ...propio.map((o) => Math.max(o.r - o.l, o.b - o.t) / 2)) + 4;
      let mejor: { x: number; y: number; costo: number } | null = null;
      fuera: for (const extra of [0, 12, 26, 44, 66, 92]) {
        const d = g + extra;
        const e = d * 0.72;
        const cand: [number, number][] = [
          [-w / 2, -d - h], // arriba
          [-w / 2, d], // abajo
          [d, -h / 2], // derecha
          [-d - w, -h / 2], // izquierda
          [e, -e - h],
          [-e - w, -e - h],
          [e, e],
          [-e - w, e],
        ];
        // D-84 renglón 6: con el pin de camión (más grande que el punto de v0.9) el mapa de un teléfono angosto se llena; además de las 8
        // posiciones, se prueban 8 intermedias (cada 22.5°) a la misma distancia.
        for (let i = 0; i < 8; i++) {
          const th = ((i * 45 + 22.5) * Math.PI) / 180;
          cand.push([Math.cos(th) * (d + w / 2) - w / 2, Math.sin(th) * (d + h / 2) - h / 2]);
        }
        for (const [x, y] of cand) {
          const c: Caja = { l: ax + x, t: ay + y, r: ax + x + w, b: ay + y + h };
          let costo = 0;
          for (const o of obst) costo += encima(c, o);
          for (const o of puestas) costo += encima(c, o) * 2;
          const dentro = encima(c, libre);
          costo += (area(c) - dentro) * 0.6 + extra * 0.01;
          if (!mejor || costo < mejor.costo) mejor = { x, y, costo };
          if (costo < 1) break fuera;
        }
      }
      const { x, y } = mejor!;
      span.style.left = `${x}px`;
      span.style.top = `${y}px`;
      puestas.push({ l: ax + x, t: ay + y, r: ax + x + w, b: ay + y + h });
      // Guía del punto al borde más cercano de la etiqueta, cuando quedó lejos.
      const px = Math.max(x, Math.min(0, x + w));
      const py = Math.max(y, Math.min(0, y + h));
      const largo = Math.hypot(px, py);
      if (largo > g + 2) {
        const ang = Math.atan2(py, px);
        guia.style.display = 'block';
        guia.style.left = `${Math.cos(ang) * (g - 4)}px`;
        guia.style.top = `${Math.sin(ang) * (g - 4)}px`;
        guia.style.width = `${Math.max(0, largo - (g - 4))}px`;
        guia.style.transform = `rotate(${ang}rad)`;
      } else guia.style.display = 'none';
    }
  }
  function pedir(): void {
    if (pendiente) return;
    pendiente = window.requestAnimationFrame(() => window.requestAnimationFrame(acomodar));
  }
  mapa.on('zoomend moveend resize viewreset', pedir);
  window.addEventListener('resize', pedir);
  return { poner, quitarTodas, acomodar, pedir };
}
