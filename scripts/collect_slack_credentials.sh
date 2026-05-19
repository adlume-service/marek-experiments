#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CREDENTIALS_DIR="$ROOT_DIR/.credentials"

mkdir -p "$CREDENTIALS_DIR"
chmod 700 "$CREDENTIALS_DIR"

read_required() {
  local label="$1"
  local target_file="$2"
  local secret="${3:-false}"
  local value=""

  if [[ "$secret" == "true" ]]; then
    read -r -s -p "$label: " value
    printf "\n"
  else
    read -r -p "$label: " value
  fi

  if [[ -z "$value" ]]; then
    echo "$label cannot be empty." >&2
    exit 1
  fi

  printf "%s" "$value" > "$target_file"
  chmod 600 "$target_file"
}

read_required "Paste Slack Client ID" "$CREDENTIALS_DIR/slack_client_id.txt"
read_required "Paste Slack Client Secret" "$CREDENTIALS_DIR/slack_client_secret.txt" true
read_required "Paste Slack Signing Secret" "$CREDENTIALS_DIR/slack_signing_secret.txt" true

echo "Saved Slack credentials:"
for file_name in slack_client_id.txt slack_client_secret.txt slack_signing_secret.txt; do
  bytes="$(wc -c < "$CREDENTIALS_DIR/$file_name" | tr -d ' ')"
  echo "- $file_name: $bytes bytes"
done
