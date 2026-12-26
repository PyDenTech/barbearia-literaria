#!/usr/bin/env bash
# Gera a demonstração para o GitHub Pages e envia-a para o ramo gh-pages. O ramo leva só as páginas.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
URL=https://pydentech.github.io/barbearia-literaria/
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
cp -R site/img "$T/img"
node --input-type=module -e "import { gera } from '$PWD/build.mjs'; gera({ pasta: process.argv[1], url: process.argv[2] });" "$T" "$URL"
touch "$T/.nojekyll"
NOME="$(git config user.name)"; EMAIL="$(git config user.email)"; REMOTO="$(git remote get-url origin)"
git -C "$T" init -q -b gh-pages
git -C "$T" add -A
git -C "$T" -c user.name="$NOME" -c user.email="$EMAIL" commit -q -m "Demonstração"
# o ramo é todo gerado, por isso substitui-se inteiro
git -C "$T" push -q --force "$REMOTO" gh-pages
echo "Enviado. Dentro de 1 a 3 minutos: $URL"
