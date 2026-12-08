#!/usr/bin/env bash
# Dice si un cambio toca SOLO documentos (**/*.md o docs/**).
# Lo usa .github/workflows/verificar.yml para saltar Java, build y Playwright.
# Uso: bash scripts/ci-solo-docs.sh <commit-base> [<commit-final>]
# Imprime «true» o «false». Ante cualquier duda (sin base, base desconocida,
# lista vacía) imprime «false»: se corre la inspección completa.
set -u
base="${1:-}"
final="${2:-HEAD}"

if [ -z "$base" ] || ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  echo false
  exit 0
fi

lista="$(git diff --name-only "$base" "$final" 2>/dev/null)" || { echo false; exit 0; }
if [ -z "$lista" ]; then
  echo false
  exit 0
fi

otros="$(printf '%s\n' "$lista" | grep -vE '(\.md$|^docs/)' || true)"
if [ -z "$otros" ]; then
  echo true
else
  echo false
fi
