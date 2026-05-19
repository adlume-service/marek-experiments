#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-adlume-prod}"
REGION="${REGION:-europe-central2}"
SERVICE="${SERVICE:-adlume-vision-mvp}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

required_secrets=(
  "adlume-vision-openai-api-key"
  "adlume-vision-demo-access-token"
)

for secret_name in "${required_secrets[@]}"; do
  if ! gcloud secrets describe "$secret_name" --project "$PROJECT_ID" >/dev/null 2>&1; then
    echo "Missing required GCP secret: $secret_name" >&2
    exit 1
  fi
done

set_secrets="OPENAI_API_KEY=adlume-vision-openai-api-key:latest,DEMO_ACCESS_TOKEN=adlume-vision-demo-access-token:latest"

if gcloud secrets describe "adlume-vision-slack-client-id" --project "$PROJECT_ID" >/dev/null 2>&1 \
  && gcloud secrets describe "adlume-vision-slack-client-secret" --project "$PROJECT_ID" >/dev/null 2>&1 \
  && gcloud secrets describe "adlume-vision-slack-signing-secret" --project "$PROJECT_ID" >/dev/null 2>&1; then
  set_secrets="$set_secrets,SLACK_CLIENT_ID=adlume-vision-slack-client-id:latest,SLACK_CLIENT_SECRET=adlume-vision-slack-client-secret:latest,SLACK_SIGNING_SECRET=adlume-vision-slack-signing-secret:latest"
fi

if gcloud secrets describe "adlume-vision-slack-channel-id" --project "$PROJECT_ID" >/dev/null 2>&1; then
  set_secrets="$set_secrets,SLACK_CHANNEL_ID=adlume-vision-slack-channel-id:latest"
fi

flyweel_env=""
if gcloud secrets describe "adlume-vision-flyweel-api-key" --project "$PROJECT_ID" >/dev/null 2>&1; then
  set_secrets="$set_secrets,LUMY_FLYWEEL_API_KEY=adlume-vision-flyweel-api-key:latest"
  flyweel_env=",LUMY_ADS_PROVIDER=auto,LUMY_FLYWEEL_MCP_URL=https://api.flyweel.co/functions/v1/mcp-server/mcp,LUMY_FLYWEEL_DATE_PRESET=last_14_days,LUMY_FLYWEEL_QUERY_LIMIT=50,LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=false"
fi

pipedream_env=""
if gcloud secrets describe "adlume-vision-pipedream-client-id" --project "$PROJECT_ID" >/dev/null 2>&1 \
  && gcloud secrets describe "adlume-vision-pipedream-client-secret" --project "$PROJECT_ID" >/dev/null 2>&1 \
  && gcloud secrets describe "adlume-vision-pipedream-project-id" --project "$PROJECT_ID" >/dev/null 2>&1; then
  set_secrets="$set_secrets,PIPEDREAM_CLIENT_ID=adlume-vision-pipedream-client-id:latest,PIPEDREAM_CLIENT_SECRET=adlume-vision-pipedream-client-secret:latest,PIPEDREAM_PROJECT_ID=adlume-vision-pipedream-project-id:latest"
  pipedream_env=",PIPEDREAM_ENVIRONMENT=development,LUMY_PIPEDREAM_GOOGLE_APP_SLUG=google_ads,LUMY_PIPEDREAM_META_APP_SLUG=${LUMY_PIPEDREAM_META_APP_SLUG:-facebook_graph_api},LUMY_PIPEDREAM_SLACK_APP_SLUG=${LUMY_PIPEDREAM_SLACK_APP_SLUG:-slack_v2},LUMY_PIPEDREAM_GOOGLE_ADS_READS_ENABLED=true,LUMY_PIPEDREAM_META_ADS_READS_ENABLED=false,LUMY_ALLOW_PIPEDREAM_TEST_RESET=true"
fi

meta_env=",LUMY_META_GRAPH_VERSION=${LUMY_META_GRAPH_VERSION:-v25.0},LUMY_META_OAUTH_SCOPES=${LUMY_META_OAUTH_SCOPES:-ads_read}"
if gcloud secrets describe "adlume-vision-meta-app-id" --project "$PROJECT_ID" >/dev/null 2>&1 \
  && gcloud secrets describe "adlume-vision-meta-app-secret" --project "$PROJECT_ID" >/dev/null 2>&1; then
  set_secrets="$set_secrets,LUMY_META_APP_ID=adlume-vision-meta-app-id:latest,LUMY_META_APP_SECRET=adlume-vision-meta-app-secret:latest"
fi

gcloud run deploy "$SERVICE" \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --source . \
  --allow-unauthenticated \
  --max-instances 2 \
  --cpu 1 \
  --memory 1Gi \
  --set-env-vars "NODE_ENV=production,STORAGE_BACKEND=firestore,FIRESTORE_NAMESPACE=adlume_vision_mvp,LUMY_LLM_PROVIDER=openai,OPENAI_MODEL=gpt-4.1-mini,PUBLIC_BASE_URL=$PUBLIC_BASE_URL,LUMY_CONNECT_AUTH_PROVIDER=pipedream,LUMY_ADS_AUTH_PROVIDER=pipedream,LUMY_SLACK_CONNECT_AUTH_PROVIDER=slack_oauth,LUMY_META_CONNECT_AUTH_PROVIDER=flyweel,LUMY_ALLOW_FLYWEEL_CONNECT_FALLBACK=true$flyweel_env$pipedream_env$meta_env" \
  --set-secrets "$set_secrets"

echo "Deployed $SERVICE to $PUBLIC_BASE_URL."
echo "Run smoke tests before calling the deployment done."
