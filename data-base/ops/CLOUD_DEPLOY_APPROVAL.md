# Cloud Deploy Approval Gate

> Date: 2026-05-10.
> Status: reference only. Use `scripts/apply_slack_secrets_to_gcp.sh` and `scripts/deploy_cloud_run_with_slack.sh` after explicit approval.

## What Would Be Deployed

Cloud Run service:

```text
project: adlume-prod
region: europe-central2
service: adlume-vision-mvp
public HTTPS: yes
state backend: Firestore
secrets backend: Secret Manager
```

## Required Secrets

These must exist in Secret Manager before deploy:

```text
adlume-vision-openai-api-key
adlume-vision-demo-access-token
adlume-vision-slack-client-id
adlume-vision-slack-client-secret
adlume-vision-slack-signing-secret
```

Optional later:

```text
adlume-vision-anthropic-api-key
adlume-vision-pipedream-api-key
adlume-vision-composio-api-key
```

## Commands To Run After Approval

Read-only preflight:

```bash
gcloud config get-value project
gcloud auth list
gcloud services list --enabled --project adlume-prod \
  --filter='config.name:(run.googleapis.com firestore.googleapis.com secretmanager.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com)'
```

Secret creation/update should be done from local `.credentials/` files so secret values are not pasted into chat or shell history:

```bash
scripts/apply_slack_secrets_to_gcp.sh
```

The script creates missing secrets, adds new versions for existing secrets, and grants the Cloud Run runtime service account `roles/secretmanager.secretAccessor`.

Deploy command after approval:

```bash
scripts/deploy_cloud_run_with_slack.sh
```

Post-deploy:

```bash
SERVICE_URL="$(gcloud run services describe adlume-vision-mvp --project adlume-prod --region europe-central2 --format='value(status.url)')"

curl -I "$SERVICE_URL/"
curl -s "$SERVICE_URL/api/health"
```

## Slack URLs After Deploy

Set in Slack app:

```text
OAuth redirect URL: https://SERVICE_URL/api/slack/callback
Events request URL: https://SERVICE_URL/api/slack/events
```

Then click `Connect to Slack` in the dashboard.

## Stop Conditions

Stop and ask Marek if:

- GCP project is not `adlume-prod`,
- any required API is disabled and enabling it would be a new billable/write step,
- required secrets are missing,
- deploy wants to create unexpected IAM permissions,
- Cloud Run URL health check fails,
- Slack OAuth returns an error.
