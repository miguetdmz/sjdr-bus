// D-84 (maqueta): copia de web/src/proximo.ts con el renglón 10 (titular sin «Dato por capturar»).
// D-77 v0.9 parte 2 · «Próximo camión» (maqueta aprobada: docs/maquetas/integral/comun/proximo.js).
// Muestra: mini animación de un camión llegando a la parada + «≈ N min» grande + ESTIMADO (regla 2) + EJEMPLO si el
// tipo es EJEMPLO (regla 1). El rango va dentro de «¿Cómo se calcula?», no aquí. Sin dato: «Dato por capturar», sin
// número, y nunca «≈ 0 min» (sin próxima salida hoy tampoco hay número).
// Animación (lección 5): el ciclo empieza y termina con el camión invisible (opacidad 0), así que no hay salto al
// reiniciar; no se pasa de la parada (sin resorte). Con «reducir movimiento»: camión quieto en la parada.
import { esFueraDeHorario, esLlegando, horarioDeMotivo, TEXTO_LLEGANDO, type Estimado } from './estimador';

export const ICONO_BUS_PROXIMO =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="14.5" r=".6" fill="currentColor"/><circle cx="16" cy="14.5" r=".6" fill="currentColor"/></svg>';

function chip(texto: string, clase: string): HTMLElement {
  const s = document.createElement('span');
  s.className = `px-chip ${clase}`;
  s.textContent = texto;
  return s;
}

export function crearProximo(entrada: Estimado | null): HTMLElement {
  let e = entrada;
  const caja = document.createElement('div');
  caja.className = 'proximo';
  // Mostrable pero sin próxima salida hoy (proximo_min null): sin número, nunca «≈ 0 min».
  if (e && e.mostrable && e.proximo_min == null) e = { mostrable: false, motivo: 'Ya no hay más salidas hoy' };
  if (!e || !e.mostrable) {
    caja.classList.add('proximo-sin');
    caja.setAttribute('data-proximo', 'sin-dato');
    const p = document.createElement('p');
    p.className = 'proximo-motivo';
    p.textContent = e?.motivo || 'Dato por capturar';
    // D-84 renglón 10 (maqueta): cuando falta un dato, el titular dice algo útil y el detalle de qué falta va abajo, en letra chica
    // (el mismo texto de v0.9, con su clase: nada se quita). Fuera de horario y «ya no hay más salidas» siguen de titular.
    if (/^Dato por capturar/i.test(p.textContent)) {
      const t = document.createElement('p');
      t.className = 'proximo-titular84';
      t.textContent = 'Sin tiempo estimado todavía';
      caja.classList.add('proximo-falta84');
      caja.append(t);
    }
    caja.append(p);
    // D-80 H-02: el horario de muestra se dice con EJEMPLO junto (regla 1).
    if (esFueraDeHorario(e) && e?.tipo === 'EJEMPLO') {
      const c = document.createElement('div');
      c.className = 'proximo-chips';
      c.append(chip('EJEMPLO', 'px-ejemplo'));
      caja.append(c);
    }
    return caja;
  }
  const n = Math.round(e.proximo_min as number);
  caja.setAttribute('data-proximo', String(n));
  caja.setAttribute('role', 'group');
  // D-80 H-01: con menos de 1 minuto es «llegando» y nunca un cero (la misma función en todas las pantallas).
  const llega = esLlegando(n);
  caja.setAttribute('aria-label', `Próximo camión, ESTIMADO, ${llega ? TEXTO_LLEGANDO : `en unos ${n} minutos`}${e.tipo === 'EJEMPLO' ? ', con valores de EJEMPLO' : ''}`);

  const anim = document.createElement('div');
  anim.className = 'proximo-anim';
  anim.setAttribute('aria-hidden', 'true');
  anim.innerHTML = `<span class="px-via"></span><span class="px-parada"></span><span class="px-bus">${ICONO_BUS_PROXIMO}</span>`;

  const num = document.createElement('div');
  num.className = 'proximo-num';
  if (llega) num.classList.add('proximo-llegando');
  num.innerHTML = llega ? `<b>${TEXTO_LLEGANDO}</b>` : `<span class="px-aprox">≈</span><b>${n}</b><span class="px-min">min</span>`;

  const chips = document.createElement('div');
  chips.className = 'proximo-chips';
  chips.append(chip('ESTIMADO', 'px-estimado'));
  if (e.tipo === 'EJEMPLO') chips.append(chip('EJEMPLO', 'px-ejemplo'));

  const fila = document.createElement('div');
  fila.className = 'proximo-fila';
  fila.append(anim, num, chips);

  // El rango no va a la vista (ajuste 2): vive dentro de «¿Cómo se calcula?». Se deja en atributos para las pruebas.
  caja.dataset.rangoMin = String(e.rango!.min);
  caja.dataset.rangoMax = String(e.rango!.max);
  caja.append(fila);
  return caja;
}
