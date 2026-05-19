# Provider Inventory - Google Ads + Meta Ads Manual Snapshots

> Data: 2026-05-11
> Owner: CTO
> Provider: Local Google Ads / Meta Ads manual snapshots
> Status: partial

## 1. Scope Tested

| Area | Tested? | Notes |
|---|---:|---|
| Google Ads read | partial | Local sanitized JSON snapshot via `LUMY_GOOGLE_ADS_SNAPSHOT_PATH`. No live API/OAuth yet. |
| Meta Ads read | partial | Local sanitized JSON snapshot via `LUMY_META_ADS_SNAPSHOT_PATH`. No live API/OAuth yet. |
| GA4 read | optional | Kept as supporting measurement proof, not primary source. |
| GTM read | no | Supporting tracking proof candidate. |
| Mail notification | no | Out of scope. |
| Slack notification | yes | Existing Slack OAuth/status path remains separate. |
| OAuth / auth flow | no | Production OAuth/API requires explicit approval and cloud-safety preflight. |
| Tool restriction / allowlist | yes | No write tools; only local file reads. |
| Audit/history logs | yes | Evidence is stored on the audit record as `provider_evidence`. |
| Pricing | yes | Local/manual has no provider cost. API/provider production cost still pending. |

## 2. Tool Inventory

| Tool slug/name | Capability | Read/write | Required auth/scopes | Works? | Notes |
|---|---|---|---|---:|---|
| `google_ads_manual_snapshot.load` | Read sanitized Google Ads aggregate snapshot from local JSON | read | none for local file; live Google Ads API uses `https://www.googleapis.com/auth/adwords` plus developer token | yes | Primary first full-audit source. |
| `meta_ads_manual_snapshot.load` | Read sanitized Meta Ads aggregate snapshot from local JSON | read | none for local file; live Meta permissions require verification before OAuth | yes | Primary first full-audit source. |
| `ga4_manual_snapshot.load` | Supporting GA4 measurement snapshot | read | none for local file; future GA4 API scope: `https://www.googleapis.com/auth/analytics.readonly` | yes | Optional support source. |

## 3. Auth Burden

- Google Ads live: OAuth 2.0 credentials, Google Ads developer token, customer/login customer handling.
- Meta Ads live: Meta app, Marketing API access, ad account permission, exact read permissions still to verify against official Meta docs before implementation.
- Manual snapshot: no tokens, no network, no writes.
- Revocation path: remove local file path; production OAuth revocation pending.

## 4. Security / Control

- Can restrict to read-only tools: yes in manual snapshot path.
- Can require approval before write: yes; no write path exists in this adapter.
- Can inspect execution history: yes, local/Firestore audit record includes `provider_evidence`.
- Can rotate/revoke endpoint/token: yes for local file path; production token rotation pending.
- Risk notes: manual snapshot can be stale or incomplete. Audit output must expose missing fields.

## 5. Cost

- Free/dev tier: local file is free.
- Production pricing: not applicable for local snapshot. Live Google Ads API/Meta API/provider cost still pending.
- Unit cost per audit estimate: $0 excluding LLM/runtime.
- Cost risk: stale manual work, not infrastructure spend.

## 6. Sample Responses

- Google Ads: `provider_spike/ads_manual_snapshot/sample_google_ads_snapshot.json`
- Meta Ads: `provider_spike/ads_manual_snapshot/sample_meta_ads_snapshot.json`
- GA4: `provider_spike/ga4_manual_snapshot/sample_ga4_snapshot.json`
- GTM: not tested.

## 7. Verdict

Partial.

Reason:

- Better first business proof than GA4 because it carries spend, clicks, conversions/results, and campaign-level performance.
- Not enough to claim live provider connectivity. Next decision is whether to deploy manual snapshot support or approve live OAuth/API work.
