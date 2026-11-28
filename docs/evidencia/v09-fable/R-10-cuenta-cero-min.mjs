// D-80 · RE-AUDITORÍA · guion R-10 (lo que la app ESCRIBE con textoMinutos, ya no el redondeo crudo): ¿qué tan seguido sale «≈ 0 min»? Usa el estimador de la app TAL CUAL (web/src/estimador.ts, solo lectura) y los
// datos publicados (web/public/datos/estimador.json y trazos.json): por cada ruta con valores, sentido, parada y minuto del día.
//   node docs/evidencia/v09-fable/10-cuenta-cero-min.mjs      (Node 22+: lee .ts sin compilar)
import { readFileSync } from 'node:fs';
import { estimar, textoMinutos } from '../../../web/src/estimador.ts';
const config = JSON.parse(readFileSync(new URL('../../../web/public/datos/estimador.json', import.meta.url))).rutas;
const trazos = JSON.parse(readFileSync(new URL('../../../web/public/datos/trazos.json', import.meta.url)));
let total = 0, ceros = 0; const ejemplos = [];
for (const r of trazos.rutas) {
  for (const key of ['IDA', 'REGRESO']) {
    const d = r.sentidos?.[key]; if (!d?.paradas?.length) continue;
    let ct = 0, cc = 0;
    for (const p of d.paradas) for (let m = 0; m < 1440; m++) {
      const ahora = new Date(2026, 10, 27, Math.floor(m / 60), m % 60, 0);
      const e = estimar({ config, route_id: r.route_id, sentido: key, paradasTotal: d.paradas.length, ordenMiParada: p.orden, ahora });
      if (!e.mostrable || e.proximo_min == null) continue;
      ct++; if (/≈\s*0\s*min/.test(textoMinutos(e.proximo_min))) { cc++; if (ejemplos.length < 12 && (p.orden === 1 || cc % 40 === 0)) ejemplos.push(`${r.route_id} ${key} parada ${p.orden} a las ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`); }
    }
    if (ct) console.log(`${r.route_id} ${key}: ${cc} de ${ct} (parada × minuto) muestran «≈ 0 min» = ${(100 * cc / ct).toFixed(1)} %`);
    total += ct; ceros += cc;
  }
}
console.log(`TOTAL: ${ceros} de ${total} = ${(100 * ceros / total).toFixed(1)} % de los momentos con número`);
console.log('Ejemplos para repetir en la app:', ejemplos.join(' | '));
