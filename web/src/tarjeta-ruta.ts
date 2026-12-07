// D-84 renglón 9: la tarjeta de ruta de D-55 (tarjeta partida) como UN componente. Antes vivía dentro de main.ts y Calcula
// pintaba otra cosa (renglones largos). Ahora Rutas (main.ts) y Calcula (calcula.ts) llaman a esta misma función: misma forma,
// mismo color, misma insignia, misma letra ajustada (lección 3: lo mismo se ve igual).
// Única diferencia de marcado contra v0.9: la insignia va en <strong> (antes <span>); tiene la misma clase y el mismo estilo.
import { iconoBus } from './iconos';
import { elegirLetra, gruposNombre, pesoLetra, type ColorTarjeta } from './tarjetas';

export function ponerColor(el: HTMLElement, c: ColorTarjeta): void {
  el.style.setProperty('--c', c.fondo);
  el.style.setProperty('--ct', c.texto);
  el.style.setProperty('--ci', c.insignia);
}

// D-55: el nombre toma la letra más grande que cabe completa en su mitad, sin partir palabras (2 px libres arriba y abajo).
function ajustarLetra(n: HTMLElement): void {
  const s = n.firstElementChild as HTMLElement | null;
  if (!s || n.clientWidth === 0) return;
  const f = elegirLetra((px) => {
    s.style.fontSize = `${px}px`;
    s.style.fontWeight = String(pesoLetra(px));
    return s.scrollWidth <= n.clientWidth && s.getBoundingClientRect().height <= n.clientHeight - 4;
  });
  s.style.fontSize = `${f}px`;
  s.style.fontWeight = String(pesoLetra(f));
  n.dataset.letra = String(f);
}

export const vigiaLetra = new ResizeObserver((cambios) => {
  const pendientes = cambios.filter((c) => c.contentRect.width > 0).map((c) => c.target as HTMLElement);
  if (!pendientes.length) return;
  window.requestAnimationFrame(() => {
    for (const nodo of pendientes) ajustarLetra(nodo);
  });
});

export interface DatosTarjeta {
  route_id: string;
  insignia: string;
  nombre: string;
  etiqueta: string; // lo que lee el lector de pantalla
  color: ColorTarjeta;
}

// Izquierda: el camión de frente (ventanas del color de la tarjeta) y la insignia abajo. Derecha: inicio – fin, sin negritas, con
// el «–» pegado a su vecina.
export function tarjetaPartida(d: DatosTarjeta): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tarjeta-ruta partida';
  b.dataset.ruta = d.route_id;
  ponerColor(b, d.color);
  b.setAttribute('aria-label', d.etiqueta);
  const lado = document.createElement('span');
  lado.className = 'lado';
  lado.innerHTML = iconoBus(d.color.fondo);
  const ins = document.createElement('strong');
  ins.className = 'insignia';
  ins.textContent = d.insignia;
  lado.append(ins);
  // Un espacio entre la insignia y el nombre: el texto de la tarjeta se lee «R1 Pedregoso – Centro», no «R1Pedregoso…» (en la rejilla
  // un espacio suelto no se dibuja: la tarjeta se ve igual).
  b.append(lado, ' ');
  const nombre = document.createElement('span');
  nombre.className = 'tarjeta-nombre';
  const linea = document.createElement('span');
  gruposNombre(d.nombre).forEach((g, k) => {
    if (k > 0) linea.append(' ');
    if (g.pegado) {
      const p = document.createElement('b');
      p.textContent = g.texto;
      linea.append(p);
    } else linea.append(g.texto);
  });
  nombre.append(linea);
  vigiaLetra.observe(nombre);
  b.append(nombre);
  return b;
}
