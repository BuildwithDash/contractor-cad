#!/bin/bash
# Resume after a pause, a stop or a crash. The saved cycle continues where it was.
cd "$(dirname "$0")/.."
node bridge.mjs resume
HOME_DIR="${BRIDGE_HOME:-$HOME/.contractor-cad-bridge}"
if [ -f "$HOME_DIR/bridge.lock" ] && kill -0 "$(node -p "JSON.parse(require('fs').readFileSync('$HOME_DIR/bridge.lock','utf8')).pid")" 2>/dev/null; then echo "Bridge already running."; else exec "$(dirname "$0")/start.sh"; fi
