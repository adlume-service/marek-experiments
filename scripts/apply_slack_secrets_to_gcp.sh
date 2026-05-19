#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-adlume-prod}"
REGION="${REGION:-europe-central2}"
RUNTIME_SERVICE_ACCOUNT="${RUNTIME_SERVICE_ACCOUNT:-697835143971-compute@developer.gserviceaccount.com}"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CREDENTIALS_DIR="${CREDENTIALS_DIR:-$ROOT_DIR/.credentials}"

required_files=(
  "slack_client_id.txt"
  "slack_client_secret.txt"
  "slack_signing_secret.txt"
)

for file_name in "${required_files[@]}"; do
  file_path="$CREDENTIALS_DIR/$file_name"
  if [[ ! -s "$file_path" ]]; then
    echo "Missing required credentials file: $file_path" >&2
    exit 1
  fi
done

create_or_add_secret_version() {
  local secret_name="$1"
  local data_file="$2"

  if gcloud secrets describe "$secret_name" --project "$PROJECT_ID" >/dev/null 2>&1; then
    gcloud secrets versions add "$secret_name" \
      --project "$PROJECT_ID" \
      --data-file="$data_file"
  else
    gcloud secrets create "$secret_name" \
      --project "$PROJECT_ID" \
      --replication-policy=automatic \
      --data-file="$data_file"
  fi

  gcloud secrets add-iam-policy-binding "$secret_name" \
    --project "$PROJECT_ID" \
    --member="serviceAccount:$RUNTIME_SERVICE_ACCOUNT" \
    --role="roles/secretmanager.secretAccessor" \
    --quiet >/dev/null
}

create_or_add_secret_version "adlume-vision-slack-client-id" "$CREDENTIALS_DIR/slack_client_id.txt"
create_or_add_secret_version "adlume-vision-slack-client-secret" "$CREDENTIALS_DIR/slack_client_secret.txt"
create_or_add_secret_version "adlume-vision-slack-signing-secret" "$CREDENTIALS_DIR/slack_signing_secret.txt"

if [[ -s "$CREDENTIALS_DIR/slack_channel_id.txt" ]]; then
  create_or_add_secret_version "adlume-vision-slack-channel-id" "$CREDENTIALS_DIR/slack_channel_id.txt"
fi

echo "Slack secrets are configured in project $PROJECT_ID."
echo "Next approval-gated step: scripts/deploy_cloud_run_with_slack.sh"
