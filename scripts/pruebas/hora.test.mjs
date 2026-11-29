// v0.9: «ahora» de la app es la hora de San Juan del Río en cualquier zona horaria del teléfono (web/src/hora.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { ahoraSJR } from '../../web/src/hora.ts';

const ZONAS = ['America/Mexico_City', 'UTC', 'America/Los_Angeles', 'Europe/Madrid', 'Asia/Kolkata', 'Asia/Tokyo', 'Pacific/Auckland'];
const campos = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()];
// Instantes en UTC y lo que marca un reloj de México (UTC−6, sin horario de verano desde 2022).
const CASOS = [
  [Date.UTC(2026, 10, 27, 17, 55, 7), [2026, 11, 27, 11, 55, 7]],
  [Date.UTC(2026, 10, 27, 6, 0, 0), [2026, 11, 27, 0, 0, 0]], // medianoche: 0, no 24
  [Date.UTC(2026, 10, 28, 5, 30, 0), [2026, 11, 27, 23, 30, 0]], // en UTC ya es el día siguiente
  [Date.UTC(2026, 6, 15, 11, 30, 0), [2026, 7, 15, 5, 30, 0]], // verano
  [Date.UTC(2027, 0, 1, 3, 59, 59), [2026, 12, 31, 21, 59, 59]], // cambio de año
];

test('hora: siempre la de México, con el aparato en 7 zonas horarias', () => {
  const antes = process.env.TZ;
  const desfases = new Set();
  try {
    for (const zona of ZONAS) {
      process.env.TZ = zona;
      // La zona del aparato cambió de verdad (por desfase: Node nombra algunas zonas con su alias viejo).
      desfases.add(new Date(CASOS[0][0]).getTimezoneOffset());
      for (const [ms, esperado] of CASOS) assert.deepEqual(campos(ahoraSJR(new Date(ms))), esperado, `${zona} · ${new Date(ms).toISOString()}`);
    }
  } finally {
    if (antes === undefined) delete process.env.TZ;
    else process.env.TZ = antes;
  }
  assert.equal(desfases.size, ZONAS.length, 'cada zona dio su propio desfase');
});

test('hora: ningún otro archivo de la app pregunta la hora por su cuenta', () => {
  const src = new URL('../../web/src/', import.meta.url);
  for (const f of readdirSync(src).filter((x) => x.endsWith('.ts') && x !== 'hora.ts')) {
    assert.doesNotMatch(readFileSync(new URL(f, src), 'utf8'), /new Date\(\s*\)|Date\.now\(/, `${f}: usa ahoraSJR() de hora.ts`);
  }
});
