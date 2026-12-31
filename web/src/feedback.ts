// v0.20 · Reporte ciudadano 100 % anónimo en 2 toques (MIDOT Lab, cero emojis).
// Envía únicamente { ruta, categoria, detalle, nota, version } a un Google Apps Script
// configurado en VITE_FEEDBACK_URL. Nunca recolecta nombre, correo, cuenta ni GPS.
import { ahoraSJR } from './hora';
import {
  ICONO_BANDERA,
  ICONO_CANDADO,
  ICONO_CERRAR,
  ICONO_CHECK,
  ICONO_ENVIAR,
  ICONO_FLECHA,
  ICONO_LUGAR,
  ICONO_MENSAJE,
  ICONO_RELOJ,
  ICONO_RUTAS,
} from './iconos';

export type IdCategoriaReporte = 'horario' | 'parada' | 'recorrido' | 'otro';

export interface CategoriaReporte {
  id: IdCategoriaReporte;
  etiqueta: string;
  icono: string;
  rapidas: readonly string[];
}

export const VERSION_APP = 'v0.22';
export const MAX_NOTA = 200;
export const COOLDOWN_MS = 30_000;
const CLAVE_COOLDOWN = 'sjdr-bus-ultimo-reporte';

export const CATEGORIAS_REPORTE: readonly CategoriaReporte[] = [
  {
    id: 'horario',
    etiqueta: 'Horario',
    icono: ICONO_RELOJ.replace('width="18" height="18"', 'width="20" height="20"'),
    rapidas: ['Pasó antes', 'Pasó tarde', '+30 min sin pasar', 'Ya no pasa'],
  },
  {
    id: 'parada',
    etiqueta: 'Parada',
    icono: ICONO_LUGAR.replace('width="16" height="16"', 'width="20" height="20"'),
    rapidas: ['Ya no para aquí', 'Mal ubicada', 'Falta parada', 'Otra esquina'],
  },
  {
    id: 'recorrido',
    etiqueta: 'Recorrido',
    icono: ICONO_RUTAS.replace('width="22" height="22"', 'width="20" height="20"'),
    rapidas: ['Desvío temporal', 'Cambió de calle', 'No llegó al final', 'Otro sentido'],
  },
  {
    id: 'otro',
    etiqueta: 'Otro',
    icono: ICONO_MENSAJE,
    rapidas: ['Falta una ruta', 'Error en mapa', 'Falla en app', 'Sugerencia'],
  },
];

export interface CargaReporte {
  ruta: string;
  categoria: string;
  detalle: string;
  nota: string;
  version: string;
}

export function construirCargaReporte(entrada: {
  ruta?: string;
  categoriaId: IdCategoriaReporte;
  detalle: string;
  nota: string;
}): CargaReporte | null {
  const cat = CATEGORIAS_REPORTE.find((c) => c.id === entrada.categoriaId) ?? CATEGORIAS_REPORTE[0];
  const detalle = entrada.detalle.trim().slice(0, 80);
  const nota = entrada.nota.trim().slice(0, MAX_NOTA);
  if (!detalle && !nota) return null;
  return {
    ruta: (entrada.ruta ?? '').trim() || 'General',
    categoria: cat.etiqueta,
    detalle,
    nota,
    version: VERSION_APP,
  };
}

export function contenidoBotonReportar(subtitulo = 'Horario, parada o desvío · anónimo'): string {
  return (
    `<span class="rep-btn-izq">` +
    `<span class="rep-btn-ico">${ICONO_BANDERA}</span>` +
    `<span class="rep-btn-txt">` +
    `<strong class="rep-btn-tit">Reportar cambio</strong>` +
    `<small class="rep-btn-sub">${subtitulo}</small>` +
    `</span></span>` +
    `<span class="rep-btn-der">${ICONO_FLECHA}</span>`
  );
}

function obtenerEndpoint(): string {
  const globalOverride = (window as unknown as { __SJDR_FEEDBACK_URL__?: string }).__SJDR_FEEDBACK_URL__;
  if (typeof globalOverride === 'string' && globalOverride.trim()) return globalOverride.trim();
  const envUrl = (import.meta.env?.VITE_FEEDBACK_URL as string | undefined) ?? '';
  return envUrl.trim();
}

function segundosRestantesCooldown(ahora = ahoraSJR().getTime()): number {
  try {
    const ultimo = Number(localStorage.getItem(CLAVE_COOLDOWN) || '0');
    if (!ultimo) return 0;
    const falta = COOLDOWN_MS - (ahora - ultimo);
    return falta > 0 ? Math.ceil(falta / 1000) : 0;
  } catch {
    return 0;
  }
}

function registrarEnvioCooldown(ahora = ahoraSJR().getTime()): void {
  try {
    localStorage.setItem(CLAVE_COOLDOWN, String(ahora));
  } catch {
    // Modo privado o almacenamiento bloqueado: no detiene el flujo.
  }
}

export interface PrellenadoFeedback {
  categoriaId?: IdCategoriaReporte;
  detalle?: string;
  nota?: string;
}

export interface ControlFeedback {
  abrir: (ruta?: string, origen?: HTMLElement | null, prellenar?: PrellenadoFeedback) => void;
  cerrar: () => void;
}

export function montarFeedback(modal: HTMLElement, cuerpo: HTMLElement): ControlFeedback {
  let rutaContexto = 'General';
  let categoriaId: IdCategoriaReporte = 'horario';
  let detalleElegido = '';
  let notaTexto = '';
  let enviando = false;
  let errorTexto = '';
  let estadoEnvio: 'formulario' | 'enviado' | 'prueba' = 'formulario';
  let ultimoResumen = '';
  let focoOrigen: HTMLElement | null = null;

  const categoriaActual = (): CategoriaReporte =>
    CATEGORIAS_REPORTE.find((c) => c.id === categoriaId) ?? CATEGORIAS_REPORTE[0];

  function cerrar(): void {
    if (modal.hidden) return;
    modal.hidden = true;
    focoOrigen?.focus();
    focoOrigen = null;
  }

  function abrir(ruta?: string, origen?: HTMLElement | null, prellenar?: PrellenadoFeedback): void {
    rutaContexto = (ruta ?? '').trim() || 'General';
    categoriaId = prellenar?.categoriaId ?? 'horario';
    detalleElegido = prellenar?.detalle ?? '';
    notaTexto = prellenar?.nota ?? '';
    errorTexto = '';
    enviando = false;
    estadoEnvio = 'formulario';
    focoOrigen = origen ?? (document.activeElement as HTMLElement | null);
    renderizar();
    modal.hidden = false;
    cuerpo.querySelector<HTMLButtonElement>('[data-rep-cat]')?.focus();
  }

  function actualizarBotonEnviar(): void {
    const btn = cuerpo.querySelector<HTMLButtonElement>('#rep-enviar');
    if (!btn) return;
    btn.disabled = enviando || !(detalleElegido || notaTexto.trim());
  }

  async function enviar(): Promise<void> {
    if (enviando) return;
    const trampa = cuerpo.querySelector<HTMLInputElement>('#rep-trampa')?.value ?? '';
    const carga = construirCargaReporte({
      ruta: rutaContexto,
      categoriaId,
      detalle: detalleElegido,
      nota: notaTexto,
    });
    if (!carga) return;

    // Honeypot: si un bot llena el campo invisible, finge éxito sin molestar el servidor.
    if (trampa.trim()) {
      ultimoResumen = `${carga.ruta} · ${carga.categoria}`;
      estadoEnvio = 'enviado';
      renderizar();
      return;
    }

    const falta = segundosRestantesCooldown();
    if (falta > 0) {
      errorTexto = `Espera ${falta} s antes de enviar otro reporte.`;
      renderizar();
      return;
    }

    if (navigator.onLine === false) {
      errorTexto = 'Sin conexión. Intenta cuando tengas señal.';
      renderizar();
      return;
    }

    const endpoint = obtenerEndpoint();
    ultimoResumen = [carga.ruta, carga.categoria, carga.detalle].filter(Boolean).join(' · ');

    if (!endpoint) {
      registrarEnvioCooldown();
      estadoEnvio = 'prueba';
      renderizar();
      return;
    }

    enviando = true;
    errorTexto = '';
    renderizar();

    try {
      await fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(carga),
      });
      registrarEnvioCooldown();
      enviando = false;
      estadoEnvio = 'enviado';
      renderizar();
    } catch {
      enviando = false;
      errorTexto = 'No se pudo enviar ahora. Intenta de nuevo.';
      renderizar();
    }
  }

  function renderizar(): void {
    cuerpo.innerHTML = '';

    if (estadoEnvio !== 'formulario') {
      const wrap = document.createElement('div');
      wrap.className = 'rep-listo';

      const ico = document.createElement('div');
      ico.className = 'rep-listo-ico';
      ico.innerHTML = ICONO_CHECK;

      const tit = document.createElement('h2');
      tit.id = 'reportar-titulo';
      tit.className = 'rep-listo-tit';
      tit.textContent = estadoEnvio === 'prueba' ? 'Reporte listo (modo prueba)' : 'Reporte enviado';

      const sub = document.createElement('p');
      sub.className = 'rep-listo-sub';
      sub.textContent =
        estadoEnvio === 'prueba'
          ? `${ultimoResumen} · Falta conectar la URL de tu hoja.`
          : `${ultimoResumen} · Gracias por ayudar.`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rep-btn-principal';
      btn.id = 'rep-listo-cerrar';
      btn.textContent = 'Listo';
      btn.addEventListener('click', cerrar);

      wrap.append(ico, tit, sub, btn);
      cuerpo.append(wrap);
      btn.focus();
      return;
    }

    const cat = categoriaActual();

    // 1. Cabecera limpia: título + pill de ruta + botón cerrar
    const cab = document.createElement('div');
    cab.className = 'rep-cab';

    const cabIzq = document.createElement('div');
    cabIzq.className = 'rep-cab-izq';

    const tit = document.createElement('h2');
    tit.id = 'reportar-titulo';
    tit.className = 'rep-titulo';
    tit.textContent = 'Reportar';

    const pill = document.createElement('span');
    pill.className = 'rep-ruta-pill';
    pill.textContent = rutaContexto;

    cabIzq.append(tit, pill);

    const btnCerrar = document.createElement('button');
    btnCerrar.type = 'button';
    btnCerrar.className = 'cerrar';
    btnCerrar.id = 'cerrar-reportar';
    btnCerrar.setAttribute('aria-label', 'Cerrar reporte');
    btnCerrar.innerHTML = ICONO_CERRAR;
    btnCerrar.addEventListener('click', cerrar);

    cab.append(cabIzq, btnCerrar);

    // 2. Paso 1: 4 mosaicos con icono SVG MIDOT
    const rejillaCats = document.createElement('div');
    rejillaCats.className = 'rep-cats';
    rejillaCats.setAttribute('role', 'group');
    rejillaCats.setAttribute('aria-label', 'Tipo de reporte');

    for (const c of CATEGORIAS_REPORTE) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rep-cat';
      b.dataset.repCat = c.id;
      const activo = c.id === categoriaId;
      b.setAttribute('aria-pressed', String(activo));
      b.innerHTML = `<span class="rep-cat-ico">${c.icono}</span><span class="rep-cat-lbl">${c.etiqueta}</span>`;
      b.addEventListener('click', () => {
        if (categoriaId === c.id) return;
        categoriaId = c.id;
        detalleElegido = '';
        errorTexto = '';
        renderizar();
      });
      rejillaCats.append(b);
    }

    // 3. Paso 2: 4 cuadritos rápidos dinámicos según categoría
    const bloqueRapido = document.createElement('div');
    bloqueRapido.className = 'rep-rapido-bloque';

    const lblRapido = document.createElement('p');
    lblRapido.className = 'rep-etq';
    lblRapido.textContent = '¿Qué pasó?';

    const rejillaRapida = document.createElement('div');
    rejillaRapida.className = 'rep-rapidas';
    rejillaRapida.setAttribute('role', 'group');
    rejillaRapida.setAttribute('aria-label', 'Detalle rápido');

    cat.rapidas.forEach((op, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rep-chip';
      b.dataset.repChip = op;
      b.style.animationDelay = `${idx * 25}ms`;
      const activo = detalleElegido === op;
      b.setAttribute('aria-pressed', String(activo));

      const txt = document.createElement('span');
      txt.textContent = op;
      b.append(txt);

      if (activo) {
        const punto = document.createElement('span');
        punto.className = 'rep-chip-dot';
        punto.setAttribute('aria-hidden', 'true');
        b.append(punto);
      }

      b.addEventListener('click', () => {
        detalleElegido = detalleElegido === op ? '' : op;
        errorTexto = '';
        renderizar();
      });
      rejillaRapida.append(b);
    });

    bloqueRapido.append(lblRapido, rejillaRapida);

    // 4. Paso 3: Nota opcional compacta de 1 línea
    const labelNota = document.createElement('label');
    labelNota.className = 'solo-lector';
    labelNota.htmlFor = 'rep-nota';
    labelNota.textContent = 'Nota opcional';

    const inputNota = document.createElement('input');
    inputNota.id = 'rep-nota';
    inputNota.className = 'rep-nota';
    inputNota.type = 'text';
    inputNota.maxLength = MAX_NOTA;
    inputNota.autocomplete = 'off';
    inputNota.placeholder = 'Nota opcional (ej. pasó 10 min antes)…';
    inputNota.value = notaTexto;
    inputNota.addEventListener('input', () => {
      notaTexto = inputNota.value;
      if (errorTexto) {
        errorTexto = '';
        const err = cuerpo.querySelector<HTMLElement>('.rep-error');
        if (err) err.hidden = true;
      }
      actualizarBotonEnviar();
    });

    // Honeypot invisible anti-bots
    const trampa = document.createElement('input');
    trampa.id = 'rep-trampa';
    trampa.className = 'rep-trampa';
    trampa.type = 'text';
    trampa.tabIndex = -1;
    trampa.autocomplete = 'off';
    trampa.setAttribute('aria-hidden', 'true');

    // Aviso de error (si aplica)
    const errEl = document.createElement('p');
    errEl.className = 'rep-error';
    errEl.setAttribute('role', 'alert');
    errEl.hidden = !errorTexto;
    errEl.textContent = errorTexto;

    // 5. Pie: Anónimo + Enviar
    const pie = document.createElement('div');
    pie.className = 'rep-pie';

    const anon = document.createElement('span');
    anon.className = 'rep-anon';
    anon.innerHTML = `${ICONO_CANDADO}<span>Anónimo</span>`;

    const btnEnviar = document.createElement('button');
    btnEnviar.type = 'button';
    btnEnviar.id = 'rep-enviar';
    btnEnviar.className = 'rep-btn-principal rep-btn-enviar';
    btnEnviar.disabled = enviando || !(detalleElegido || notaTexto.trim());
    btnEnviar.innerHTML = `<span>${enviando ? 'Enviando…' : 'Enviar'}</span>${ICONO_ENVIAR}`;
    btnEnviar.addEventListener('click', () => {
      void enviar();
    });

    pie.append(anon, btnEnviar);

    cuerpo.append(cab, rejillaCats, bloqueRapido, labelNota, inputNota, trampa, errEl, pie);
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) cerrar();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) cerrar();
  });

  return { abrir, cerrar };
}
