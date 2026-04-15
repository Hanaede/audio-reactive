#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
KEY_PATH="${TAURI_SIGNING_PRIVATE_KEY_PATH:-$ROOT_DIR/.secrets/updater.key}"
PASSWORD_FILE="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD_FILE:-$ROOT_DIR/.secrets/updater-password.local}"

if [[ ! -f "$KEY_PATH" ]]; then
  echo "Missing updater key at $KEY_PATH"
  exit 1
fi

if [[ ! -f "$PASSWORD_FILE" ]]; then
  echo "Missing updater password file at $PASSWORD_FILE"
  exit 1
fi

export TAURI_SIGNING_PRIVATE_KEY_PATH="$KEY_PATH"
export TAURI_SIGNING_PRIVATE_KEY_PASSWORD="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD:-$(cat "$PASSWORD_FILE")}"
export TAURI_SIGNING_PRIVATE_KEY="${TAURI_SIGNING_PRIVATE_KEY:-$(cat "$KEY_PATH")}"

cd "$ROOT_DIR"
npm run tauri:build
npm run release:prepare
