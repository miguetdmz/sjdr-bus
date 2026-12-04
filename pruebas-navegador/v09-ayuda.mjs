// Ayudas de las pruebas de v0.9 (D-77). Los trazos de las rutas salen de datos/trazos.json; las zonas
// aproximadas de D-50 se dibujan solo cuando un sentido NO tiene trazo (hoy las dos intermunicipales).
// Las pruebas viejas de zonas siguen revisando ese camino con «conZonas»: sirve los mismos datos de
// verdad, pero con todos los sentidos «sin trazo».
export async function conZonas(page) {
  await page.route('**/datos/trazos.json', async (route) => {
    const respuesta = await route.fetch();
    const datos = await respuesta.json();
    for (const r of datos.rutas) {
      for (const s of Object.values(r.sentidos)) Object.assign(s, { estado: 'sin trazo', trazo: null, trazo_origen: null, largo_m: null });
    }
    await route.fulfill({ response: respuesta, json: datos });
  });
  await page.reload();
  await page.waitForLoadState('networkidle');
}

// Hora de la app en las pruebas: «ahora» de la app es la hora de MÉXICO que se pide (hh:mm del 27 nov 2026).
// Se cambia Date desde antes de que cargue la página (sin tocar los temporizadores ni rAF: el reloj de
// Playwright dejaba la comprobación de «estable» de los clics sin terminar). Con `corre: false` la hora queda
// fija; con `corre: true` (por omisión) avanza normal desde esa hora.
export function fijarHora(page, hhmm, { corre = true, segundos = 0 } = {}) {
  const [h, m] = hhmm.split(':').map(Number);
  // 27 nov 2026 hh:mm en México (UTC−6, sin horario de verano en esa fecha)
  const ms = Date.UTC(2026, 10, 27, h + 6, m, segundos);
  return page.addInitScript(({ ms, corre }) => {
    const Real = Date;
    const desfase = ms - Real.now();
    const ahora = () => (corre ? Real.now() + desfase : ms);
    class Falsa extends Real {
      constructor(...a) {
        if (a.length) super(...a);
        else super(ahora());
      }
      static now() {
        return ahora();
      }
    }
    window.Date = Falsa;
  }, { ms, corre });
}

// Espera a que el mapa deje de moverse (el encuadre de la ruta espera 330 ms y anima): compara la posición de
// un elemento del mapa durante 600 ms seguidos. Un clic sobre algo que todavía se mueve no es un clic de persona.
export async function mapaQuieto(page, selector = '.leaflet-marker-pane > *') {
  await page.waitForFunction(
    (sel) =>
      new Promise((resolve) => {
        const e = document.querySelector(sel);
        if (!e) return resolve(true);
        const pos = () => {
          const b = e.getBoundingClientRect();
          return `${b.x.toFixed(1)},${b.y.toFixed(1)}`;
        };
        let ultima = pos();
        let desde = performance.now();
        const paso = () => {
          const p = pos();
          if (p !== ultima) {
            ultima = p;
            desde = performance.now();
          }
          if (performance.now() - desde >= 600) resolve(true);
          else requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      }),
    selector,
    { timeout: 10_000 },
  );
}

// D-84 renglón 13 (v0.10): la lista de paradas del detalle nace plegada bajo «Paradas (N)». Las pruebas que tocan la lista la abren
// antes con su botón, como la persona (respuesta 14 de Miguel, 3 dic 2026: solo se agrega este paso; lo que miden sigue igual).
export async function abrirListaParadas(page) {
  const b = page.locator('#detalle-datos button[aria-controls="lista-paradas"]');
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
  await page.locator('.linea-paradas').waitFor({ state: 'visible' });
}
