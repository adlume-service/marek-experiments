# Goal Plan - Live Google Ads / Meta Ads Evidence

> Date: 2026-05-11
> Owner: Marek + CTO
> Status: active, approval-gated

## 1. Goal

By 2026-05-17, `Run full audit` can read real Google Ads and/or Meta Ads performance evidence in read-only mode and turn it into source-backed audit claims without any ad-account write tools.

## 2. Metric

Primary metric:

- 1 successful full audit using real provider evidence from Google Ads or Meta Ads.

Supporting metrics:

- Provider evidence status is `available` or useful `partial`.
- Audit output separates website observations from provider claims.
- `/api/providers/status` shows which live adapter is configured.
- No Google Ads, Meta Ads, GTM, GA4, Slack, Teams, or Mail write action exists in the provider path.

Baseline:

- 2026-05-11: Cloud Run revision `adlume-vision-mvp-00014-qf8` is live.
- Manual snapshot adapters exist.
- Live OAuth/API credentials are not configured.

## 3. Scope

In scope:

- Google Ads read-only reporting.
- Meta Ads read-only campaign insights.
- Local/env-based live adapter boundary.
- Provider status and audit evidence normalization.
- Documentation for setup and approval gates.

Out of scope:

- Creating campaigns, ad sets, ads, keywords, audiences, conversions, or budgets.
- Changing tracking in Google Ads, Meta Ads, GTM, or GA4.
- Public self-serve OAuth.
- Multi-client workspace auth.
- Deploying secrets or Cloud Run revisions without explicit approval.

## 4. Sources of Truth

- `docs/ROADMAP.md`
- `docs/api-inventory.md`
- `provider_spike/ads_manual_snapshot/provider_go_no_go.md`
- Google Ads API docs:
  - https://developers.google.com/google-ads/api/docs/oauth/overview
  - https://developers.google.com/google-ads/api/docs/oauth/internals
  - https://developers.google.com/google-ads/api/docs/get-started/dev-token
  - https://developers.google.com/google-ads/api/rest/common/search
- Meta Marketing API references used for this pass:
  - https://www.postman.com/meta/facebook-marketing-api/overview
  - https://docs.cloud.google.com/cortex/docs/marketing-meta

## 5. Guardrails

- Read-only only.
- No provider write tools in code.
- Secrets stay in `.env` locally or GCP Secret Manager after approval.
- Secret values never appear in docs, logs, tests, or chat.
- Missing provider fields are shown as missing data.
- Provider data cannot be claimed unless `provider_evidence` contains explicit claims.

## 6. Approval Gates

Explicit approval is required before:

- Creating or configuring Google Cloud OAuth clients.
- Applying for or configuring a Google Ads API developer token.
- Creating or configuring Meta Developer apps.
- Adding GCP Secret Manager secrets.
- Deploying a new Cloud Run revision.
- Giving any app access to a real client account.
- Adding any write capability to Google Ads, Meta Ads, GTM, GA4, Slack, Teams, or Mail.

## 7. Work Loop

1. Build read-only adapters locally.
2. Verify with mocked API responses.
3. Add exact required env/config list.
4. After approval, configure dev/provider credentials.
5. Run one real read-only full audit.
6. Log result and update go/no-go.
7. Only then decide whether to deploy to Cloud Run.

## 8. Stop Conditions

Stop if:

- Provider setup requires write permissions.
- Google or Meta review blocks read access.
- The app cannot prove account-level authorization.
- Data quality is too incomplete to support a useful audit.
- Any secret would need to be pasted into repo/docs/chat.

## 9. Done When

Done when one full audit includes real Google Ads or Meta Ads read-only evidence and the next decision is clear: deploy, narrow, or pause.
