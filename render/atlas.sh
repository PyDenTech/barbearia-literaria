#!/bin/zsh
# Gera atlas.png (máscaras das lombadas) com o Chrome em modo headless.
cd "${0:A:h}"; python3 atlas.py
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir=$(mktemp -d) --hide-scrollbars --window-size=4680,3120 --virtual-time-budget=8000 --screenshot="$PWD/atlas.png" "file://$PWD/atlas.html" 2>/dev/null
