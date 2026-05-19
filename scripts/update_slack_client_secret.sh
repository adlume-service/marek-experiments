#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CREDENTIALS_DIR="$ROOT_DIR/.credentials"
TARGET_FILE="$CREDENTIALS_DIR/slack_client_secret.txt"

mkdir -p "$CREDENTIALS_DIR"
chmod 700 "$CREDENTIALS_DIR"

read -r -s -p "Paste Slack Client Secret: " value
printf "\n"

if [[ -z "$value" ]]; then
  echo "Slack Client Secret cannot be empty." >&2
  exit 1
fi

printf "%s" "$value" > "$TARGET_FILE"
chmod 600 "$TARGET_FILE"

bytes="$(wc -c < "$TARGET_FILE" | tr -d ' ')"
echo "Updated slack_client_secret.txt ($bytes bytes)."
