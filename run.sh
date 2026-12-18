#!/usr/bin/env bash
# Startet den Lebenslauf-Generator auf http://localhost:5178
# Beenden mit Ctrl+C – das stoppt den Server vollständig.
set -euo pipefail
cd "$(dirname "$0")"

PORT=5178
URL="http://localhost:$PORT"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js fehlt. Installieren z. B. mit: brew install node" >&2
  exit 1
fi

if [ ! -d node_modules ] || [ package.json -nt node_modules/.package-lock.json ]; then
  echo "→ Installiere Abhängigkeiten …"
  npm install --no-fund --no-audit
fi

if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port $PORT ist schon belegt – läuft die App bereits in einem anderen Terminal?" >&2
  echo "Prozess: $(lsof -nP -iTCP:"$PORT" -sTCP:LISTEN | awk 'NR==2{print $1" (PID "$2")"}')" >&2
  exit 1
fi

mkdir -p lebenslaeufe
echo "→ Lebenslauf-Generator läuft auf $URL"
echo "  Deine Lebensläufe liegen in: $(pwd)/lebenslaeufe"
echo "  Beenden mit Ctrl+C"
echo

# exec: Vite ersetzt dieses Skript, Ctrl+C beendet also direkt den Server.
exec node node_modules/vite/bin/vite.js --port "$PORT" --strictPort --open
