// D-84 renglón 9: la tarjeta de ruta de D-55 (tarjeta partida) como UN componente. Antes vivía dentro de main.ts y Calcula
// pintaba otra cosa (renglones largos). Ahora Rutas (main.ts) y Calcula (calcula.ts) llaman a esta misma función: misma forma,
// mismo color, misma insignia, misma letra (lección 3: lo mismo se ve igual).
// Única diferencia de marcado contra v0.9: la insignia va en <strong> (antes <span>); tiene la misma clase y el mismo estilo.
import { iconoBus } from './iconos';
import { gruposNombre, type ColorTarjeta } from './tarjetas';

export function ponerColor(el: HTMLElement, c: ColorTarjeta): void {
  el.style.setProperty('--c', c.fondo);
  el.style.setProperty('--ct', c.texto);
  el.style.setProperty('--ci', c.insignia);
}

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
  b.append(nombre);
  return b;
}
