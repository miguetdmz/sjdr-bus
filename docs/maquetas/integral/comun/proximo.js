// D-77 ajuste 1 · Componente compartido «próximo camión» (orquestador). Lo usan la ficha de parada (B1)
// y «Calcula tu ruta» (B2), para que el mismo dato se vea igual (lección 3).
//   SJDR_PROXIMO.crear(e)  ← e = salida de SJDR_EST.estimar(...)
// Muestra: mini animación de un camión llegando a la parada + «≈ N min» grande + chip ESTIMADO (regla 2)
// + chip EJEMPLO si el tipo es EJEMPLO (regla 1). El rango va en «¿Cómo se calcula?» (ajuste 2), no aquí. Sin dato: «Dato por capturar», sin número.
// Animación (lección 5): el ciclo empieza y termina con el camión invisible (opacidad 0), así que no hay
// salto al reiniciar; no se pasa de la parada (sin resorte). Con «reducir movimiento»: camión quieto en la parada.
(function (g) {
  'use strict';
  const BUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 21v-3M16 21v-3"/><circle cx="8" cy="14.5" r=".6" fill="currentColor"/><circle cx="16" cy="14.5" r=".6" fill="currentColor"/></svg>';

  function chip(texto, clase) {
    const s = document.createElement('span');
    s.className = 'px-chip ' + clase;
    s.textContent = texto;
    return s;
  }

  function crear(e) {
    const caja = document.createElement('div');
    caja.className = 'proximo';
    // Mostrable pero sin próxima salida hoy (proximo_min null): sin número, nunca «≈ 0 min».
    if (e && e.mostrable && e.proximo_min == null) e = { mostrable: false, motivo: 'Ya no hay más salidas hoy' };
    if (!e || !e.mostrable) {
      caja.classList.add('proximo-sin');
      caja.setAttribute('data-proximo', 'sin-dato');
      const p = document.createElement('p');
      p.className = 'proximo-motivo';
      p.textContent = (e && e.motivo) || 'Dato por capturar';
      caja.append(p);
      return caja;
    }
    const n = Math.round(e.proximo_min);
    caja.setAttribute('data-proximo', String(n));
    caja.setAttribute('role', 'group');
    caja.setAttribute('aria-label', 'Próximo camión, ESTIMADO, en unos ' + n + ' minutos' + (e.tipo === 'EJEMPLO' ? ', con valores de EJEMPLO' : ''));

    const anim = document.createElement('div');
    anim.className = 'proximo-anim';
    anim.setAttribute('aria-hidden', 'true');
    anim.innerHTML = '<span class="px-via"></span><span class="px-parada"></span><span class="px-bus">' + BUS + '</span>';

    const num = document.createElement('div');
    num.className = 'proximo-num';
    num.innerHTML = '<span class="px-aprox">≈</span><b>' + n + '</b><span class="px-min">min</span>';

    const chips = document.createElement('div');
    chips.className = 'proximo-chips';
    chips.append(chip('ESTIMADO', 'px-estimado'));
    if (e.tipo === 'EJEMPLO') chips.append(chip('EJEMPLO', 'px-ejemplo'));

    const fila = document.createElement('div');
    fila.className = 'proximo-fila';
    fila.append(anim, num, chips);

    // Ajuste 2 (Miguel, 27 nov): el rango ya no va a la vista; vive dentro de «¿Cómo se calcula?».
    // Se deja en atributos para las pruebas de consistencia.
    caja.dataset.rangoMin = String(e.rango.min);
    caja.dataset.rangoMax = String(e.rango.max);

    caja.append(fila);
    return caja;
  }

  g.SJDR_PROXIMO = { crear, ICONO_BUS: BUS };
})(typeof window !== 'undefined' ? window : globalThis);
