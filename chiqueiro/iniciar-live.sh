#!/usr/bin/env bash
# Chiqueiro RPG Idle: liga o servidor e cria o link público (macOS/Linux).
set -euo pipefail
cd "$(dirname "$0")"
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)" \
  || { echo "[!] Instale o Node.js 22.18 ou mais novo: https://nodejs.org"; exit 1; }
if [ ! -f .env ]; then cp .env.example .env; echo "[!] Criei o .env: coloque uma senha em ADMIN_TOKEN e rode de novo."; exit 1; fi
[ -d node_modules ] || npm install
npm run build
npm start &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 3
echo "Painel do streamer: http://localhost:8787/admin.html"
if command -v cloudflared >/dev/null; then cloudflared tunnel --url http://localhost:8787
else echo "[!] Instale o cloudflared para ter link público (brew install cloudflared)."; wait $SERVER; fi
