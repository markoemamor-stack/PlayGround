#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/home/runner/work/PlayGround/PlayGround"
DEPLOYMENT_OUTPUT="/home/runner/work/_temp/omgithub-web/deployment-output.json"
cd "$PROJECT_DIR"

PORT_VALUE="${PORT:-3000}"
export PORT="$PORT_VALUE"

printf '[start] project=%s\n' "$PROJECT_DIR"
/usr/bin/time -p npm install --no-audit --no-fund

BUILD_DIR="$PROJECT_DIR/dist"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"
cp -f index.html "$BUILD_DIR/index.html"
cp -rf lib "$BUILD_DIR/lib"

mkdir -p "$(dirname "$DEPLOYMENT_OUTPUT")"
printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > "$DEPLOYMENT_OUTPUT"

exec /usr/bin/time -p python3 -m http.server "$PORT_VALUE" --bind 0.0.0.0 --directory "$BUILD_DIR"
