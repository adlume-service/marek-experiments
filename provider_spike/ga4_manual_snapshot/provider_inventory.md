# Provider Inventory - GA4 Manual Snapshot

> Data: 2026-05-11
> Owner: CTO
> Provider: Local GA4 manual snapshot
> Status: partial

## 1. Scope Tested

| Area | Tested? | Notes |
|---|---:|---|
| Google Ads read | no | Out of scope for first provider boundary. |
| Meta Ads read | no | Out of scope for first provider boundary. |
| GA4 read | partial | Uses a sanitized local JSON snapshot via `LUMY_GA4_SNAPSHOT_PATH`. No live OAuth/API call yet. |
| GTM read | no | Next Google read adapter candidate. |
| Mail notification | no | Out of scope. |
| Slack notification | yes | Existing Slack OAuth/status path remains separate. |
| OAuth / auth flow | no | Manual file only. Production OAuth requires explicit approval and cloud-safety preflight. |
| Tool restriction / allowlist | yes | No write tools; only local file read. |
| Audit/history logs | yes | Evidence is stored on the audit record as `provider_evidence`. |
| Pricing | yes | Local/manual has no provider cost. API/provider production cost still pending. |

## 2. Tool Inventory

| Tool slug/name | Capability | Read/write | Required auth/scopes | Works? | Notes |
|---|---|---|---|---:|---|
| `ga4_manual_snapshot.load` | Read sanitized GA4 aggregate snapshot from local JSON | read | none for local file; future GA4 API scope: `https://www.googleapis.com/auth/analytics.readonly` | yes | First boundary adapter in `providers/ga4-manual.mjs`. |
| `ga4_manual_snapshot.summarize` | Convert snapshot to claims/missing fields | read | none | yes | Produces `providerEvidence.claims` for LLM prompt and heuristic fallback. |

## 3. Auth Burden

- Account required: GA4 property access for the person exporting data.
- OAuth app required: no for manual snapshot; yes for production live GA4 API.
- Business verification required: no for manual snapshot; unknown for scaled OAuth app.
- User consent flow: no for manual snapshot; OAuth consent for live API.
- Token storage handled by provider: no tokens in this spike.
- Revocation path: remove local file path or revoke GA4/API access before live OAuth.

## 4. Security / Control

- Can restrict to read-only tools: yes.
- Can require approval before write: yes; no write path exists in this adapter.
- Can inspect execution history: yes, local/Firestore audit record includes `provider_evidence`.
- Can rotate/revoke endpoint/token: yes for local file path; production token rotation pending.
- Risk notes: manual snapshot can be stale or incomplete. Audit output must expose missing fields.

## 5. Cost

- Free/dev tier: local file is free.
- Production pricing: not applicable for local snapshot. Managed connector/API cost still pending.
- Unit cost per audit estimate: $0 excluding LLM/runtime.
- Cost risk: stale manual work, not infrastructure spend.

## 6. Sample Responses

- GA4: `provider_spike/ga4_manual_snapshot/sample_ga4_snapshot.json`
- Google Ads: not tested.
- Meta Ads: not tested.
- GTM: not tested.
- Notification: existing Slack OAuth path only.

## 7. Verdict

Partial.

Reason:

- Good enough to prove the provider evidence contract without secrets or production auth.
- Not enough to claim live GA4 connectivity. Next decision is whether to add approved OAuth/API access or keep manual export for first user tests.
