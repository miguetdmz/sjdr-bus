// M-03: selector de ruta y control de sentido (HANDOFF §11.8, D-18).
// La lógica del selector (web/src/selector.ts) se prueba con Node, que entiende
// TypeScript simple. La prueba en navegador real llega con M-08.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { URBANAS, INTERMUNICIPALES } from '../lib/referencia.mjs';
import { readFileSync } from 'node:fs';
import { armarDatosApp } from '../datos-app.mjs';
import { inventario } from '../lib/handoff.mjs';
import { gruposSelector } from '../../web/src/selector.ts';

const rutas = armarDatosApp().rutas;
const grupos = gruposSelector(rutas);
const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../../web/src/estilos.css', import.meta.url), 'utf8');

test('selector: las rutas de la referencia (D-70) agrupadas en Urbanas e Intermunicipales', () => {
  assert.deepEqual(grupos.map((g) => g.etiqueta), ['Urbanas', 'Intermunicipales']);
  assert.equal(grupos[0].opciones.length, URBANAS);
  assert.equal(grupos[1].opciones.length, INTERMUNICIPALES);
});

test('selector: orden y textos de HANDOFF §4 («001 — Pedregoso – Centro»)', () => {
  const opciones = grupos.flatMap((g) => g.opciones);
  const esperado = inventario().map(({ numero, nombre }) => `${numero} — ${nombre}`);
  assert.deepEqual(opciones.map((o) => o.texto), esperado);
  assert.equal(opciones[0].texto, '001 — Pedregoso – Centro');
  assert.deepEqual(opciones.slice(-2).map((o) => o.valor), ['I-062', 'I-023']);
});

test('selector (D-53): sin <select>; la ruta se elige en las tarjetas, sin ruta al cargar', () => {
  assert.doesNotMatch(html, /<select/);
  assert.match(html, /<div class="ruta-elegida" id="ruta-elegida" hidden>/);
  assert.doesNotMatch(html, /<datalist|<table/);
});


test('sentido: control segmentado aparte, Ida (0) y Vuelta (1), operable con teclado', () => {
  assert.match(html, /<fieldset class="sentido"[^>]*>\s*<legend>Sentido<\/legend>/);
  const radios = [...html.matchAll(/<input type="radio" name="sentido" value="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(radios, ['ida', 'vuelta']);
  // Botones de radio nativos: se recorren con Tab y flechas. Foco visible.
  assert.match(css, /\.segmento input:focus-visible \+ span/);
  assert.match(css, /\.tarjeta-ruta:focus-visible/);
});

test('áreas táctiles de al menos 44 px', () => {
  // Única excepción, de la maqueta aprobada (D-77, ajuste 2.3, Miguel, 27 nov 2026): las filas de la lista de paradas del
  // detalle (.parada-fila) miden 36 px para ver más paradas con menos scroll; su inicio y fin (.primera / .ultima) miden 44 px.
  // Queda anotada como pregunta para Miguel (regla de 44 px contra lo aprobado).
  const regla = /\.parada-fila \{[^}]*\}/;
  assert.match(css.match(regla)?.[0] ?? '', /min-height: 36px/, 'la excepción de la lista de paradas es de 36 px y no otra');
  assert.match(css, /\.primera \.parada-fila, \.ultima \.parada-fila \{ min-height: 44px; \}/);
  // Segunda excepción, de la maqueta aprobada de D-79 (Miguel, 27 nov 2026, 10:45 pm): la pastilla «Activa tu ubicación» se ve de 40 px
  // y su zona de toque mide 44 px (un ::before con inset: -2px). v09-parte7.spec.mjs (p7-a) comprueba el toque a 1.5 px por fuera de la píldora.
  const pastilla = /\.cn-pill \{[^}]*\}/;
  assert.match(css.match(pastilla)?.[0] ?? '', /min-height: 40px/, 'la pastilla se ve de 40 px');
  assert.match(css, /\.cn-pill::before \{ content: ''; position: absolute; inset: -2px; \}/, 'y su zona de toque llega a 44 px');
  const alturas = [...css.replace(regla, '').replace(pastilla, '').matchAll(/min-height: (\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(alturas.length >= 2);
  for (const a of alturas) assert.ok(a >= 44, `min-height ${a}px < 44px`);
});
