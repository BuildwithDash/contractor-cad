#!/bin/bash
# Ask the bridge to stop after its current step; force it after two minutes. The cycle resumes from its saved phase.
cd "$(dirname "$0")/.."
HOME_DIR="${BRIDGE_HOME:-$HOME/.contractor-cad-bridge}"; LOCK="$HOME_DIR/bridge.lock"
[ -f "$LOCK" ] || { echo "The bridge is not running."; exit 0; }
PID=$(node -p "JSON.parse(require('fs').readFileSync('$LOCK','utf8')).pid")
node bridge.mjs stop
for i in $(seq 1 120); do kill -0 "$PID" 2>/dev/null || { echo "Stopped."; exit 0; }; sleep 1; done
echo "Still busy after 2 minutes; sending SIGTERM to $PID."; kill -TERM "$PID"
