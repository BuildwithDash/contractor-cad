#!/bin/bash
# Start the bridge in the background and open the dashboard. Safe to run again: a second bridge refuses to start.
set -euo pipefail
cd "$(dirname "$0")/.."
HOME_DIR="${BRIDGE_HOME:-$HOME/.contractor-cad-bridge}"; mkdir -p "$HOME_DIR/logs"
nohup node bridge.mjs daemon >> "$HOME_DIR/logs/daemon.out" 2>&1 &
sleep 2
if ! kill -0 $! 2>/dev/null; then echo "The bridge did not start:"; tail -5 "$HOME_DIR/logs/daemon.out"; exit 1; fi
PORT=$(grep -E '^DASHBOARD_PORT=' "$HOME_DIR/.env" 2>/dev/null | cut -d= -f2); PORT=${PORT:-4317}
echo "Bridge running (pid $!). Dashboard: http://127.0.0.1:$PORT/"
command -v open >/dev/null && open "http://127.0.0.1:$PORT/" || true
