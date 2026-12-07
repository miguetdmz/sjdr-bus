// Pilar 1b del Plan de Control (CI): validación oficial del feed GTFS-SJR con MobilityData.
// Vive con extensión .gtfs.mjs para ejecutarse en CI (`npm run test:gtfs`) sin frenar el
// flujo local con descargas ni Java.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const scriptValidar = new URL('../validar-gtfs.mjs', import.meta.url).pathname;
const scriptEmpaquetar = new URL('../empaquetar-gtfs.mjs', import.meta.url).pathname;
const feedFixture = (nombre) => new URL(`./gtfs/${nombre}`, import.meta.url).pathname;

const empaquetar = (...args) => {
  const carpeta = mkdtempSync(join(tmpdir(), 'empaque-'));
  try {
    return spawnSync(process.execPath, [scriptEmpaquetar, `--salida=${join(carpeta, 'feed.zip')}`, '--fecha=2026-11-17', ...args], {
      encoding: 'utf8',
    });
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
};

test('validador GTFS: acepta un feed válido y rechaza un feed con error', () => {
  const valido = spawnSync(process.execPath, [scriptValidar, feedFixture('feed-valido'), '--fecha=2026-11-17'], { encoding: 'utf8' });
  assert.equal(valido.status, 0, valido.stderr);
  assert.match(valido.stdout, /sin errores/);

  const conError = spawnSync(process.execPath, [scriptValidar, feedFixture('feed-con-error'), '--fecha=2026-11-17'], { encoding: 'utf8' });
  assert.equal(conError.status, 1, 'el feed con error debía fallar');
  assert.match(conError.stderr, /foreign_key_violation/);
});

test('empaque GTFS-SJR: el feed real solo admite los faltantes conocidos (stop_times y trips)', () => {
  const r = empaquetar();
  if (r.status === 0) return;
  const errores = [...r.stderr.matchAll(/✗ ERROR (\S+)/g)].map((m) => m[1]);
  const faltantes = [...r.stderr.matchAll(/"filename":"([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(errores, ['missing_required_file'], `errores nuevos en el feed:\n${r.stderr}`);
  assert.deepEqual(faltantes, ['stop_times.txt', 'trips.txt']);
});
