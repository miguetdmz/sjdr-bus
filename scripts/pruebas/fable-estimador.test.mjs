// D-80 (auditoría de tercera parte de v0.9): H-01 y H-07 contra el estimador de la app, sin navegador.
// Revisa la REGLA, no el conteo del día (lección 11):
//   H-01: lo que se muestra del próximo camión nunca es «0 min»: menos de 1 minuto es «llegando» (una sola función para
//         todas las pantallas, lección 3), en todas las paradas reales × los 1 440 minutos del día.
//   H-07: después del cierre, el camión que salió antes del cierre sigue hasta terminar y las paradas que aún le faltan dan
//         su «≈ N min» (mismo supuesto en posicionesBuses y en estimar); las que ya pasó siguen «Fuera del horario».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as est from '../../web/src/estimador.ts';
import { armarTrazosApp } from '../trazos-app.mjs';

const config = JSON.parse(readFileSync(new URL('../../datos/estimador/config.json', import.meta.url), 'utf8')).rutas;
const trazos = armarTrazosApp();
const sentidos = trazos.rutas.flatMap((r) => ['IDA', 'REGRESO'].map((key) => ({ id: r.route_id, key, n: r.sentidos[key]?.paradas?.length ?? 0 }))).filter((s) => s.n > 0);
const ahoraEn = (t) => new Date(2026, 10, 27, Math.floor(t / 60), t % 60, 0);

test('H-01: el texto del próximo camión nunca es «0 min»: con menos de 1 minuto es «llegando» (todas las paradas × todos los minutos)', () => {
  assert.equal(typeof est.textoMinutos, 'function', 'existe la función única que da el texto de los minutos');
  let combinaciones = 0, ceros = 0;
  for (const { id, key, n } of sentidos) {
    for (let orden = 1; orden <= n; orden++) {
      for (let t = 0; t < 1440; t++) {
        const e = est.estimar({ config, route_id: id, sentido: key, paradasTotal: n, ordenMiParada: orden, ahora: ahoraEn(t) });
        if (!e.mostrable || e.proximo_min == null) continue;
        combinaciones++;
        const txt = est.textoMinutos(e.proximo_min);
        if (e.proximo_min < 1) {
          ceros++;
          assert.equal(txt, 'llegando', `${id} ${key} parada ${orden} a las ${t}`);
        } else assert.match(txt, /^≈ [1-9]\d* min$/, `${id} ${key} parada ${orden} a las ${t}`);
        assert.doesNotMatch(txt, /(^|\D)0(\D|$)/, `nunca un 0 a la vista: ${txt}`);
      }
    }
  }
  assert.ok(combinaciones > 50000, `combinaciones: ${combinaciones}`);
  assert.ok(ceros > 500, `la prueba no está vacía: casos de menos de 1 min = ${ceros}`);
});

test('H-07: después del cierre, las paradas que le faltan al camión que salió antes dan su «≈ N min»; las que ya pasó, «Fuera del horario»', () => {
  let conCamion = 0, sinCamion = 0;
  for (const id of Object.keys(config)) {
    for (const key of ['IDA', 'REGRESO']) {
      const s = sentidos.find((x) => x.id === id && x.key === key);
      const h = config[id].horario.valor;
      if (!s || !h) continue;
      const fin = Number(h.fin.slice(0, 2)) * 60 + Number(h.fin.slice(3));
      for (let t = fin + 1; t <= fin + 60; t++) {
        const buses = est.posicionesBuses({ config, route_id: id, sentido: key, ahora: ahoraEn(t) });
        for (let orden = 1; orden <= s.n; orden++) {
          const e = est.estimar({ config, route_id: id, sentido: key, paradasTotal: s.n, ordenMiParada: orden, ahora: ahoraEn(t) });
          const fraccionParada = s.n > 1 ? (orden - 1) / (s.n - 1) : 0;
          const lefalta = buses.some((f) => f <= fraccionParada + 1e-9);
          if (lefalta) {
            conCamion++;
            assert.equal(e.mostrable, true, `${id} ${key} parada ${orden} a las ${t}: hay camión antes de la parada y debe dar número`);
            assert.ok(e.proximo_min != null && e.proximo_min >= 0, `${id} ${key} parada ${orden} a las ${t}`);
          } else {
            sinCamion++;
            assert.equal(e.mostrable, false, `${id} ${key} parada ${orden} a las ${t}: ningún camión le falta`);
            assert.match(e.motivo, /^Fuera del horario/);
          }
        }
      }
    }
  }
  assert.ok(conCamion > 100 && sinCamion > 100, `con camión ${conCamion}, sin camión ${sinCamion}`);
});

test('H-07: el caso de la auditoría: R1 ida a las 22:03, el camión va por la parada 5 y la parada 10 dice «≈ N min»', () => {
  const n = trazos.rutas.find((r) => r.route_id === 'U-001').sentidos.IDA.paradas.length;
  const e = est.estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: n, ordenMiParada: 10, ahora: ahoraEn(22 * 60 + 3) });
  assert.equal(e.mostrable, true);
  assert.ok(e.proximo_min >= 0);
  // la parada 1 ya la pasaron todos los camiones que salieron antes del cierre: sigue fuera de horario
  const uno = est.estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: n, ordenMiParada: 1, ahora: ahoraEn(22 * 60 + 3) });
  assert.equal(uno.mostrable, false);
});
