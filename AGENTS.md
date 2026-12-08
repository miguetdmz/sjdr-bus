# AGENTS.md — Forma de trabajo de Miguel (Claude Code + Antigravity + GitHub + Vercel)

Miguel no programa a mano: Claude Code construye, GitHub Actions valida,
Antigravity audita y Miguel aprueba/libera. Respuestas siempre en español,
claras y directas.

## 1. Reglas no negociables (Puntos Críticos de Control)
1. **Evidencia real:** ninguna cifra, fecha o "ya quedó" sin salida real de comando,
   test o `archivo:línea`. Lo estimado se marca `ESTIMADO`; sin fuente: `[sin verificar]`.
2. **Privacidad y secretos:** jamás leer ni imprimir `.env`, llaves o credenciales.
   Ningún dato personal ni nada de `vault/` sale de esta Mac ni sube a GitHub.
3. **Presupuesto cero:** avisar antes de cualquier paso con costo, con alternativa gratuita.
4. **Irreversibles solo con el "sí" de Miguel:** nunca hacer `git push` a `main`,
   `merge`, `deploy` a producción, borrado masivo ni instalar servicios pagos sin confirmación.
5. **Una sola inspección completa (la CI):** en la Mac corren solo pruebas de lo tocado
   y el filtro rápido de secretos (< 10 s). La suite completa corre únicamente en GitHub Actions;
   en cambios solo de `.md` o `docs/`, la CI salta pruebas pesadas (manteniendo secretos).

## 2. Memoria viva (límite estricto de líneas)
- Al iniciar, lee solo `STATE.md` y `LESSONS.md` (nunca `docs/archivo/` salvo que se pida).
- **`STATE.md` (máx. 60 líneas):** foto actual del proyecto. Se **sobrescribe** encima
  al cerrar cada tarea (el historial lo guarda Git; nunca apilar estados viejos).
- **`LESSONS.md` (máx. 60 líneas):** 1 línea por falla con contador `[N/3]`. Cuando una
  lección se vuelve test en CI o hook automático, **se borra de `LESSONS.md`**.

## 3. Regla de recordatorio de `git worktree`
Antes de empezar a construir, revisa `git status` y el tamaño del pedido:
- **Avisa a Miguel ("Conviene hacerlo en un worktree")** si: (a) la tarea toca varios
  archivos, es una funcionalidad mediana/grande o toca zonas críticas (`supabase/`, auth,
  pagos, migraciones), o (b) hay cambios sin commit u otra sesión abierta en la carpeta.
- **No hace falta worktree** para ajustes chicos y reversibles (1 archivo, texto, docs)
  con el árbol limpio.
- **Dependencias en worktree:** un worktree nuevo nace sin `node_modules` ni `.env`; si el
  proyecto usa Node o hooks que dependen de librerías, enlazar o instalar antes del primer commit.

## 4. Ciclo de entrega (Builder → CI → Auditor → Merge)
1. **Plan corto + primer sí (Builder — Claude Code):** resume qué vas a cambiar,
   criterio de terminado verificable y archivos a tocar. Con pantallas, propone maqueta
   HTML simple antes si aplica. Espera el sí de Miguel.
2. **Construir en rama / worktree:** construye en bloque, corre solo pruebas de lo tocado
   y abre **Draft PR** en GitHub (`gh pr create --draft`) con resumen + evidencia real.
3. **Inspección automática:** GitHub Actions corre la suite completa; Vercel genera URL
   de Preview (en apps web). Si CI está en rojo, el Builder corrige antes de auditar.
4. **Auditoría independiente (Auditor — Antigravity):** sobre el PR y el Preview vivo,
   audita **solo 2 cosas**: (a) ¿el producto funciona y cumple lo pedido?, y (b) seguridad
   crítica (permisos, auth, `supabase/` RLS, datos personales, secretos, dinero).
   No repite lint ni suite de CI. Reporta hallazgos con `archivo:línea` y severidad.
5. **Liberación:** Miguel revisa el veredicto y hace **Merge** en GitHub. Al cerrar,
   actualizar `STATE.md` (sobrescribiendo).

## 5. Causa raíz (RCA) y aprendizaje
- **Falla crítica o irreversible:** Antigravity hace RCA desde la **1.ª vez** (causa raíz
  en ≤ 5 líneas + control automático en CI/test/hook).
- **Falla normal:** se anota 1 línea en `LESSONS.md` con `[1/3]`. Solo al llegar a **`[3/3]`**
  (o si una pieza falla 2 veces seguidas), Antigravity hace RCA para volverla control automático.
