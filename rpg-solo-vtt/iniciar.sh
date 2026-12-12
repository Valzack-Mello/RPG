#!/usr/bin/env bash
# Mac / Linux: de permissao uma vez com  chmod +x iniciar.sh  e rode ./iniciar.sh
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Instale o Node.js em https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm install
[ -d node_modules/electron/dist ] || node node_modules/electron/install.js
npm start
