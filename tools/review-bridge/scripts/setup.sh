#!/bin/bash
# One-time setup on the Mac. Installs the bridge's own dependencies and creates the private settings folder.
set -euo pipefail
cd "$(dirname "$0")/.."
HOME_DIR="${BRIDGE_HOME:-$HOME/.contractor-cad-bridge}"
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  echo "Node.js 22 or newer is needed. Install it from https://nodejs.org or with: brew install node"; exit 1; fi
command -v claude >/dev/null || echo "Note: the Claude Code CLI is not on PATH. Install it and sign in, or set CLAUDE_BIN in $HOME_DIR/.env"
npm install --no-audit --no-fund
if [ "${1:-}" != "--no-browser" ]; then npx --yes playwright install chromium; fi
mkdir -p "$HOME_DIR/logs"; chmod 700 "$HOME_DIR"
if [ ! -f "$HOME_DIR/.env" ]; then
  cp .env.example "$HOME_DIR/.env"; chmod 600 "$HOME_DIR/.env"
  echo "Created $HOME_DIR/.env — open it and fill in the OpenAI settings."
fi
node bridge.mjs check || true
