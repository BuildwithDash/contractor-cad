#!/bin/bash
# OPTIONAL, and only with the owner's approval: start the bridge at login and restart it if it crashes.
# Run with --yes to install, --remove to uninstall.
set -euo pipefail
cd "$(dirname "$0")/.."; DIR="$(pwd)"; LABEL=com.dashconstruction.contractor-cad-bridge
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"; HOME_DIR="${BRIDGE_HOME:-$HOME/.contractor-cad-bridge}"
if [ "${1:-}" = "--remove" ]; then launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true; rm -f "$PLIST"; echo "Removed."; exit 0; fi
if [ "${1:-}" != "--yes" ]; then echo "This installs $PLIST so the bridge starts at login. Re-run with --yes to confirm."; exit 1; fi
mkdir -p "$HOME/Library/LaunchAgents" "$HOME_DIR/logs"
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$LABEL</string>
<key>ProgramArguments</key><array><string>$(command -v node)</string><string>$DIR/bridge.mjs</string><string>daemon</string></array>
<key>WorkingDirectory</key><string>$DIR</string>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>$(dirname "$(command -v node)"):$(dirname "$(command -v claude 2>/dev/null || echo /usr/local/bin/claude)"):/usr/bin:/bin</string></dict>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
<key>ThrottleInterval</key><integer>60</integer>
<key>StandardOutPath</key><string>$HOME_DIR/logs/daemon.out</string><key>StandardErrorPath</key><string>$HOME_DIR/logs/daemon.out</string>
</dict></plist>
PL
launchctl bootstrap "gui/$(id -u)" "$PLIST"; echo "Installed. The bridge starts at login and restarts after a crash (not after a normal stop)."
