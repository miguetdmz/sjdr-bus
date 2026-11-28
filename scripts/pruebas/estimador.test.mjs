// D-77 v0.9 parte 2: el estimador de la app (web/src/estimador.ts) da LAS MISMAS salidas que el de la maqueta
// aprobada (docs/maquetas/integral/comun/estimador.js), con la configuración real de datos/estimador/config.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { estimar, posicionesBuses, insumos } from '../../web/src/estimador.ts';

const raiz = new URL('../../', import.meta.url);
const config = JSON.parse(readFileSync(new URL('datos/estimador/config.json', raiz), 'utf8')).rutas;

// El de la maqueta, tal cual: se ejecuta su archivo y se toma window.SJDR_EST.
const ventana = {};
vm.runInNewContext(readFileSync(new URL('docs/maquetas/integral/comun/estimador.js', raiz), 'utf8'), { window: ventana });
const maqueta = ventana.SJDR_EST;

// Tiempos: de madrugada, al inicio, a media mañana, a mediodía, tarde, al cierre y de noche.
const HORAS = ['04:10', '05:29', '05:30', '05:31', '07:45', '11:55', '12:00', '15:20', '18:59', '21:59', '22:00', '22:01', '23:30'];
const ahoraEn = (hhmm, seg = 0) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2026, 10, 27, h, m, seg);
};
const copiar = (x) => JSON.parse(JSON.stringify(x));

test('estimador: la app y la maqueta dan lo mismo en las 42 rutas, los 2 sentidos, 3 paradas y 13 horas', () => {
  let casos = 0;
  for (const id of Object.keys(config)) {
    for (const sentido of ['IDA', 'REGRESO']) {
      for (const [total, orden] of [[29, 1], [29, 5], [29, 29], [12, 7], [2, 2], [1, 1]]) {
        for (const h of HORAS) {
          const entrada = { config, route_id: id, sentido, paradasTotal: total, ordenMiParada: orden, ahora: ahoraEn(h) };
          assert.deepEqual(copiar(estimar(entrada)), copiar(maqueta.estimar(entrada)), `${id} ${sentido} parada ${orden}/${total} a las ${h}`);
          casos++;
        }
      }
    }
  }
  assert.ok(casos > 6000, `casos: ${casos}`);
});

test('estimador: sin la hora (ahora) tampoco difiere: sin próximo, con su rango y su fórmula', () => {
  for (const id of ['U-001', 'U-011', 'U-014', 'U-002']) {
    for (const sentido of ['IDA', 'REGRESO']) {
      const entrada = { config, route_id: id, sentido, paradasTotal: 21, ordenMiParada: 6 };
      assert.deepEqual(copiar(estimar(entrada)), copiar(maqueta.estimar(entrada)), `${id} ${sentido}`);
    }
  }
});

test('estimador: las posiciones de los camiones del mapa son las mismas, cada 20 s, de 5:00 a 23:00', () => {
  let casos = 0, conCamion = 0;
  for (const id of Object.keys(config)) {
    for (const sentido of ['IDA', 'REGRESO']) {
      for (let min = 5 * 60; min <= 23 * 60; min += 37) {
        for (const seg of [0, 20, 40]) {
          const ahora = new Date(2026, 10, 27, Math.floor(min / 60), min % 60, seg);
          const a = posicionesBuses({ config, route_id: id, sentido, ahora });
          const b = maqueta.posicionesBuses({ config, route_id: id, sentido, ahora });
          assert.deepEqual(copiar(a), copiar(b), `${id} ${sentido} ${ahora.toTimeString().slice(0, 8)}`);
          casos++;
          if (a.length) conCamion++;
        }
      }
    }
  }
  assert.ok(casos > 3000 && conCamion > 100, `casos ${casos}, con camión ${conCamion}`);
});

test('estimador: los insumos y su tipo (EJEMPLO / ESTIMADO / falta) son los mismos', () => {
  for (const id of Object.keys(config)) {
    for (const sentido of ['IDA', 'REGRESO']) {
      assert.deepEqual(copiar(insumos(config, id, sentido)), copiar(maqueta.insumos(config, id, sentido)), `${id} ${sentido}`);
    }
  }
  assert.deepEqual(copiar(insumos(config, 'U-999', 'IDA')), copiar(maqueta.insumos(config, 'U-999', 'IDA')));
});

test('estimador: regla de la R1 (5 unidades DATO, el resto EJEMPLO): da un número y dice EJEMPLO; con unidades POR CAPTURAR no da número', () => {
  const e = estimar({ config, route_id: 'U-001', sentido: 'IDA', paradasTotal: 29, ordenMiParada: 5, ahora: ahoraEn('11:55') });
  assert.equal(e.mostrable, true);
  assert.equal(e.tipo, 'EJEMPLO');
  assert.equal(e.proximo_min, 14); // 24.75 min entre salidas (990 min ÷ 5 unidades × 8 vueltas) → llega en 14 min
  assert.deepEqual(e.rango, { min: 0, max: 25 });
  const sin = copiar(config);
  sin['U-001'].unidades = { valor: null, tipo: 'POR CAPTURAR' };
  const s = estimar({ config: sin, route_id: 'U-001', sentido: 'IDA', paradasTotal: 29, ordenMiParada: 5, ahora: ahoraEn('11:55') });
  assert.equal(s.mostrable, false);
  assert.match(s.motivo, /^Dato por capturar: unidades/);
  assert.equal(s.proximo_min, undefined);
});
