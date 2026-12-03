// D-80 H-06: Calcula no afirma que una ruta «no te acerca» cuando después de tu parada hay paradas SIN PUNTO (ahí podría estar la
// bajada). Cada opción que no es directa lleva `sinPuntoDespues` = cuántas paradas sin punto le quedan después de la de subida.
// Revisa la regla sobre muchos pares reales origen-destino (paradas con punto de todas las rutas), no un conteo del día (lección 11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarTrazosApp } from '../trazos-app.mjs';
import { agruparParadas, planear } from '../../web/src/calcula-plan.ts';

const rutas = armarTrazosApp().rutas;
const grupos = agruparParadas(rutas);
const puntos = rutas.flatMap((r) => ['IDA', 'REGRESO'].flatMap((k) => (r.sentidos[k]?.paradas ?? []).filter((p) => p.lat != null).map((p) => ({ nombre: p.nombre, lat: p.lat, lon: p.lon }))));
const muestra = puntos.filter((_, i) => i % 23 === 0);

test('calcula (H-06): cada opción sin directa dice cuántas paradas sin punto le quedan después de la tuya, y es la cuenta exacta', () => {
  let planes = 0, sinDirecta = 0, inciertas = 0, seguras = 0;
  for (const o of muestra.slice(0, 40)) {
    for (const d of muestra) {
      const plan = planear({ rutas, origen: o, destino: d, grupos });
      if (plan.tipo !== 'directa') continue;
      planes++;
      for (const op of plan.opciones) {
        if (op.directa) continue;
        sinDirecta++;
        const paradas = op.ruta.sentidos[op.sentido].paradas;
        const esperado = paradas.filter((p) => p.orden > op.subida.orden && p.lat == null).length;
        assert.equal(op.sinPuntoDespues, esperado, `${op.ruta.insignia} ${op.sentido}`);
        // R-01: «su final aún no está en el mapa» solo si la ÚLTIMA parada del sentido no tiene punto
        assert.equal(op.finalSinPunto, paradas[paradas.length - 1].lat == null, `${op.ruta.insignia} ${op.sentido}: final sin punto`);
        if (op.finalSinPunto) inciertas++; else seguras++;
      }
    }
  }
  assert.ok(planes > 100 && sinDirecta > 100, `planes ${planes}, sin directa ${sinDirecta}`);
  assert.ok(inciertas > 0 && seguras > 0, `hay de las dos clases: inciertas ${inciertas}, seguras ${seguras}`);
});
