# Cloud Run MVP Plan

> Date: 2026-05-10.
> Status: prepared, not deployed.
> Approval gate: required before any `gcloud run deploy`, Secret Manager write, IAM write, or public URL creation.

## Goal

Run Lumy as a real product-like MVP:

```text
Dashboard -> Connect to Slack -> Slack OAuth -> Slack Events -> Lumy audit -> task plan -> approval log
```

## Recommended Target

- GCP project: `adlume-prod`
- Region: `europe-central2`
- Service: `adlume-vision-mvp`
- Runtime: Cloud Run service from Node source
- State: Firestore Native mode
- Secrets: Secret Manager
- Public access: unauthenticated HTTPS service for dashboard, Slack OAuth callback, and Slack Events endpoint
- Slack app template: `slack-app-manifest.template.json`

## Runtime Env

Non-secret env:

```text
NODE_ENV=production
STORAGE_BACKEND=firestore
FIRESTORE_NAMESPACE=adlume_vision_mvp
LUMY_LLM_PROVIDER=auto
OPENAI_MODEL=gpt-4.1-mini
PUBLIC_BASE_URL=https://CLOUD_RUN_URL
```

Secret-backed env:

```text
OPENAI_API_KEY
SLACK_CLIENT_ID
SLACK_CLIENT_SECRET
SLACK_SIGNING_SECRET
```

Optional:

```text
SLACK_CHANNEL_ID
ANTHROPIC_API_KEY
ANTHROPIC_MODEL
PIPEDREAM_MCP_URL
PIPEDREAM_API_KEY
COMPOSIO_API_KEY
ZAPIER_MCP_URL
```

## Slack App Settings

OAuth redirect URL:

```text
https://CLOUD_RUN_URL/api/slack/callback
```

Events request URL:

```text
https://CLOUD_RUN_URL/api/slack/events
```

Bot scopes:

```text
chat:write
app_mentions:read
channels:history
groups:history
im:history
```

Bot events:

```text
app_mention
message.channels
message.groups
message.im
```

## Security Guardrails

- No secrets in git.
- No Slack token in source code.
- Slack request signatures verified with `SLACK_SIGNING_SECRET`.
- Firestore is server-side only through Cloud Run IAM, not directly from browser.
- External write actions stay blocked behind approval.
- Slack messages are only sent after user approval or direct Slack invocation.
- Logs must not print secret values or full customer data.

## Estimated Cost

For demo traffic, expected cost should be near free-tier levels:

- Cloud Run: likely near $0 when idle/low traffic.
- Firestore: likely near free tier for small audit/task docs.
- Secret Manager: small monthly cost per active secret.
- Cloud Build/Artifact Registry: may create small build/storage cost.

Exact cost must be checked before deploy against current GCP billing/free-tier state.

## Deployment Shape

Cloud Run can deploy from source. Use the approval-gated helper so the private demo gate secret is preserved:

```bash
scripts/deploy_cloud_run_with_slack.sh
```

The script sets `PUBLIC_BASE_URL` to the current Cloud Run URL and includes `DEMO_ACCESS_TOKEN` from Secret Manager.

## Rollback

- Keep previous Cloud Run revision.
- Rollback by routing 100% traffic to previous revision in Cloud Run.
- Source rollback by git revert + redeploy.

## Pre-Deploy Approval Checklist

Before deployment, show Marek:

- target project and region,
- exact `gcloud` commands,
- list of new/changed resources,
- expected cost,
- required secrets,
- rollback method,
- post-deploy smoke tests.

Do not deploy until Marek explicitly confirms the deployment step.
