#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if command -v node.exe >/dev/null 2>&1 && [[ "$SCRIPT_DIR" == /mnt/* ]]; then
  WIN_SCRIPT="$(wslpath -w "$SCRIPT_DIR/deploy-prod.mjs")"
  exec node.exe "$WIN_SCRIPT" "$@"
elif command -v node >/dev/null 2>&1; then
  exec node "$SCRIPT_DIR/deploy-prod.mjs" "$@"
fi

# Fallback em pure bash caso node não esteja no PATH
DRY_RUN=false
CUSTOM_DIR=""

for arg in "$@"; do
  if [ "$arg" = "--dry-run" ]; then
    DRY_RUN=true
  else
    CUSTOM_DIR="$arg"
  fi
done

if [ -n "${CUSTOM_DIR}" ]; then
  TARGET_DIR="$CUSTOM_DIR"
elif [ -n "${HT_PROD_DIR:-}" ]; then
  TARGET_DIR="$HT_PROD_DIR"
elif [ -d "/opt/health-tracker" ]; then
  TARGET_DIR="/opt/health-tracker"
elif [ -d "/c/health-tracker/prod" ]; then
  TARGET_DIR="/c/health-tracker/prod"
else
  TARGET_DIR="C:/health-tracker/prod"
fi

cd "$TARGET_DIR"
git fetch origin main
git checkout main
git pull --ff-only origin main
docker compose down
docker compose up -d --build
