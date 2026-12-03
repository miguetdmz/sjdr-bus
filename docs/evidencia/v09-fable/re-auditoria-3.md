# Tercera confirmación D-80 · SJDR Bus v0.9

Auditor: agente Fable. Rama `b3/d77-integral`, HEAD `dcaa431`. App compilada (`npm run build`, código 0) y servida con `vite preview` en el puerto 4331; servidor apagado al terminar. 28 nov 2026, de las 5:36 a las 5:44 am, hora de México. No se arregló nada, sin commit ni push.

> Nota del orquestador (corregida el 28 nov 2026): es un RESUMEN del orquestador del texto que devolvió el auditor, no la copia íntegra; conserva estados, conteos y capturas. El recorrido completo (`capturas/R3/`) quedó en `referencias/` (fuera de git).

## Resumen
**R-02 CERRADO. R-03 CERRADO**, con el compromiso ya declarado por el equipo (a 260×443 el aviso «Ver detalle» no aparece nunca; se llega al detalle por ☰). Defectos nuevos: ninguno. El `setInterval(acomodarEncimados, 250)` no produce saltos ni parpadeo medibles.

| Punto | Estado | Evidencia (N de M) | Captura |
|---|---|---|---|
| R-02 ESTIMADO fuera de la vista a 260×443 sin ubicación | CERRADO | número, ESTIMADO, EJEMPLO y ✕ a la vista en 12 de 12 variantes (260×443 WebKit y Chromium, 240×520, 320×460; sin ubicación, con ubicación por la lista y por el tablero). Sin ubicación a 260×443 la ficha va de y 122 a 399 (antes 236 a 399) | `salidas-R3/R2-15.txt` |
| R-03 controles sobre «Ver detalle» | CERRADO | 0 encimados en 4 de 4 tamaños chicos (260×443, 320×460, 240×520, 280×560), plegado y abierto | `capturas/R3-R03-*.png` |

### Qué se aparta en cada tamaño chico
| Tamaño | Tablero plegado | Tablero abierto |
|---|---|---|
| 320×460 | aviso a la vista y tocable | aviso apartado; zoom y «mi ubicación» visibles |
| 240×520 | aviso a la vista y tocable | aviso apartado; zoom y «mi ubicación» visibles |
| 280×560 | aviso a la vista y tocable | aviso apartado; zoom y «mi ubicación» visibles |
| 260×443 | **aviso apartado** | aviso, zoom y «mi ubicación» apartados |

## Regresión rápida (sin hallazgos)
- 6 teléfonos de D-78 con ruta elegida: «Ver detalle» a la vista y tocable con el tablero plegado, abierto y plegado otra vez, 18 de 18; zoom y «mi ubicación» visibles en los 18; tocar «Ver detalle» abre el detalle 6 de 6.
- Primera pantalla a 390 px (iPhone 13, WebKit): 0 píxeles distintos contra la captura de la primera auditoría (3 de 3).
- Mapa de la R1: 4 495 px distintos en una caja de 89×67 px por el camión (5:36 am ya hay servicio; la captura original era de las 2:19 am). No es regresión.
- 0 «≈ 0 min», 0 P-xxxx, 0 «EN VIVO», 0 tiempos sin ESTIMADO, 0 peticiones a otros servidores. Consola: solo el aviso conocido de WebKit.
- Sigue igual (ya declarado): a 260×443, 240×520 y 320×460 la ficha de parada tapa «mi ubicación» (y a veces el zoom); acostado con zoom extremo el tablero tapa el pie legal.

## El intervalo de 250 ms
3 s sin tocar nada en 40 estados (10 tamaños × 4 estados, ruta R2 sin camión): una sola disposición de piezas en 40 de 40; 12 capturas seguidas idénticas en 39 de 40 (la excepción, 240×520 plegado, 2 de 12 distintas sin cambio de posición; causa no confirmada, posiblemente el recálculo de 15 s). Sin salto ni parpadeo atribuible al intervalo.

## Límites
Emulación; primera pantalla contra c75ebc7; un destello de un cuadro que no mueva nada podría no quedar en capturas cada ~220 ms.

## Cómo repetir
```
npm run build && npx vite preview --port 4331 --strictPort
cd docs/evidencia/v09-fable && export CAP_DIR=capturas/R3
node R2-15-ficha-variantes.mjs
node R3-19-aviso-y-parpadeo.mjs
VISTA=260x443 DISPOSITIVO="iPhone 13" node 05-matriz.mjs
```
