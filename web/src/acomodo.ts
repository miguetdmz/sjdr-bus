// D-83 (maqueta aprobada por Miguel el 2 dic 2026, docs/maquetas/d83/): el número del próximo camión de la ficha baja de tamaño
// solo si no cabe al lado del camioncito. Se revisa al aparecer cada ficha y cada vez que cambia su ancho (girar el teléfono).
// Con letra normal nunca entra: la pantalla queda igual.
const NIVELES = ['px-justo-1', 'px-justo-2'];

function mismoRenglon(fila: HTMLElement): boolean {
  const anim = fila.querySelector('.proximo-anim');
  const num = fila.querySelector('.proximo-num');
  if (!anim || !num) return true;
  return num.getBoundingClientRect().top < anim.getBoundingClientRect().bottom;
}

function acomodar(fila: HTMLElement): void {
  const caja = fila.parentElement;
  if (!caja) return;
  caja.classList.remove(...NIVELES);
  for (const nivel of NIVELES) {
    if (mismoRenglon(fila)) return;
    caja.classList.add(nivel);
  }
}

const vigia = new ResizeObserver((cambios) => {
  window.requestAnimationFrame(() => cambios.forEach((c) => acomodar(c.target as HTMLElement)));
});
new MutationObserver(() => {
  document.querySelectorAll<HTMLElement>('#ficha-est .proximo-fila:not([data-acomodo])').forEach((fila) => {
    fila.dataset.acomodo = '1';
    acomodar(fila);
    vigia.observe(fila);
  });
}).observe(document.body, { childList: true, subtree: true });
