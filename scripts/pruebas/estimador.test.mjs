// Pilar 2 del Plan de Control: motor de tiempos estimados y reloj de San Juan del Río.
// 100 % independiente de docs/maquetas/: prueba reglas matemáticas y casos reales directamente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { alertaUltimoCamion, estimar, insumos, posicionesBuses, textoMinutos } from '../../web/src/estimador.ts';
import { ahoraSJR } from '../../web/src/hora.ts';
import { armarTrazosApp } from '../trazos-app.mjs';

const config = JSON.parse(readFileSync(new URL('../../datos/estimador/config.json', import.meta.url), 'utf8')).rutas;
const trazos = armarTrazosApp();

const ahoraEn = (hh, mm, ss = 0) => new Date(2026, 10, 27, hh, mm, ss);
const clonar = (x) => JSON.parse(JSON.stringify(x));

test('estimador: R1 ida parada 5/29 a las 11:55 calcula 14 min y marca EJEMPLO', () => {
  // 05:30–22:00 (990 min) ÷ (5 unidades × 8 vueltas) = 24.75 min/salida;
  // en ruta: 4/28 × 20 min = 2.86 min; desde 05:30 van 385 min → k=16 → 16×24.75 + 2.86 - 385 ≈ 14 min.
  const e = estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: 29, ordenMiParada: 5, ahora: ahoraEn(11, 55) });
  assert.equal(e.mostrable, true);
  assert.equal(e.tipo, 'EJEMPLO');
  assert.equal(e.proximo_min, 14);
  assert.deepEqual(e.rango, { min: 0, max: 25 });
});

test('estimador: si falta un insumo (POR CAPTURAR) nunca inventa un número', () => {
  const sinUnidades = clonar(config);
  sinUnidades['U-001'].unidades = { valor: null, tipo: 'POR CAPTURAR' };
  const e = estimar({ config: sinUnidades, route_id: 'U-001', sentido: 'IDA', paradasTotal: 29, ordenMiParada: 5, ahora: ahoraEn(11, 55) });
  assert.equal(e.mostrable, false);
  assert.equal(e.proximo_min, undefined);
  assert.match(e.motivo, /^Dato por capturar: unidades/);
  assert.deepEqual(insumos(sinUnidades, 'U-001', 'IDA').falta, ['unidades']);
});

test('estimador: textoMinutos nunca muestra «0 min»; menos de 1 min es «llegando»', () => {
  assert.equal(textoMinutos(0), 'llegando');
  assert.equal(textoMinutos(0.49), 'llegando');
  assert.equal(textoMinutos(0.5), '≈ 1 min');
  assert.equal(textoMinutos(1), '≈ 1 min');
  assert.equal(textoMinutos(14), '≈ 14 min');

  const r1 = trazos.rutas.find((r) => r.route_id === 'U-001');
  const n = r1.sentidos.IDA.paradas.length;
  let vistosLlegando = 0;
  for (let t = 0; t < 1440; t++) {
    const e = estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: n, ordenMiParada: 5, ahora: ahoraEn(Math.floor(t / 60), t % 60) });
    if (!e.mostrable || e.proximo_min == null) continue;
    const txt = textoMinutos(e.proximo_min);
    if (e.proximo_min < 1) {
      vistosLlegando++;
      assert.equal(txt, 'llegando');
    } else {
      assert.match(txt, /^≈ [1-9]\d* min$/);
    }
  }
  assert.ok(vistosLlegando > 0, 'debe cubrir casos menores a 1 min');
});

test('estimador: después del cierre, el camión que ya salió sigue dando estimado a paradas pendientes', () => {
  const n = trazos.rutas.find((r) => r.route_id === 'U-001').sentidos.IDA.paradas.length;
  const buses = posicionesBuses({ config, route_id: 'U-001', sentido: 'IDA', ahora: ahoraEn(22, 3) });
  assert.ok(buses.length > 0, 'a las 22:03 aún hay un camión en ruta');

  const pendiente = estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: n, ordenMiParada: 10, ahora: ahoraEn(22, 3) });
  assert.equal(pendiente.mostrable, true);
  assert.ok(pendiente.proximo_min >= 0);

  const yaPasada = estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: n, ordenMiParada: 1, ahora: ahoraEn(22, 3) });
  assert.equal(yaPasada.mostrable, false);
  assert.match(yaPasada.motivo, /^Fuera del horario/);
});

test('hora: ahoraSJR devuelve siempre la hora de México en 7 zonas horarias y nadie más usa new Date()', () => {
  const ZONAS = ['America/Mexico_City', 'UTC', 'America/Los_Angeles', 'Europe/Madrid', 'Asia/Kolkata', 'Asia/Tokyo', 'Pacific/Auckland'];
  const campos = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()];
  const instante = Date.UTC(2026, 10, 27, 17, 55, 7); // 11:55:07 en SJR (UTC-6)
  const antes = process.env.TZ;
  try {
    for (const zona of ZONAS) {
      process.env.TZ = zona;
      assert.deepEqual(campos(ahoraSJR(new Date(instante))), [2026, 11, 27, 11, 55, 7], zona);
    }
  } finally {
    if (antes === undefined) delete process.env.TZ;
    else process.env.TZ = antes;
  }

  const src = new URL('../../web/src/', import.meta.url);
  for (const f of readdirSync(src).filter((x) => x.endsWith('.ts') && x !== 'hora.ts')) {
    assert.doesNotMatch(readFileSync(new URL(f, src), 'utf8'), /new Date\(\s*\)|Date\.now\(/, `${f}: usa ahoraSJR() de hora.ts`);
  }
});

test('estimador (v0.21): alertaUltimoCamion avisa solo dentro de los últimos 60 min de servicio', () => {
  assert.equal(alertaUltimoCamion(config, 'U-001', 'IDA', ahoraEn(12, 0)), null);
  const alerta = alertaUltimoCamion(config, 'U-001', 'IDA', ahoraEn(21, 20));
  assert.ok(alerta, 'debe avisar a las 21:20 cuando el cierre es 22:00');
  assert.equal(alerta.horaCierre, '22:00');
  assert.equal(alerta.faltanMin, 40);
  assert.equal(alertaUltimoCamion(config, 'U-001', 'IDA', ahoraEn(22, 15)), null);
});
