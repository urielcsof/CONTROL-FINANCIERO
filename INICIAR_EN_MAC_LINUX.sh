#!/bin/bash
# ============================================================
# CAUDAL - Lanzador en 1 clic para macOS y Linux
# ============================================================
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "No se encontró Node.js instalado."
  echo "Descárgalo e instálalo una sola vez desde: https://nodejs.org"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Preparando el programa por primera vez..."
  npm install
fi

echo "Abriendo Caudal en http://localhost:3000 ..."
if command -v open >/dev/null 2>&1; then
  (sleep 2 && open "http://localhost:3000") &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 2 && xdg-open "http://localhost:3000") &
fi

npm run dev
