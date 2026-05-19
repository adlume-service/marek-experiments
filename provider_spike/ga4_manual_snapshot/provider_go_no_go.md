# Provider Go/No-Go Decision - GA4 Manual Snapshot

> Data: 2026-05-11
> Owner: CTO
> Provider(s): Local GA4 manual snapshot
> Decision: PARTIAL

## 1. Decision

Decision: PARTIAL.

Reason:

- GO for local read-only provider evidence boundary.
- NO-GO for claiming live GA4 integration or automatic account connection.

## 2. Requirements Check

| Requirement | Pass? | Evidence |
|---|---:|---|
| Google Ads read works | no | Not in first spike. Google Ads API also needs developer token plus OAuth. |
| Meta Ads read works | no | Not in first spike. |
| GA4 read works | partial | Manual snapshot adapter reads `LUMY_GA4_SNAPSHOT_PATH` and emits audit claims. |
| GTM read works | no | Official read scope candidate: `https://www.googleapis.com/auth/tagmanager.readonly`; not implemented. |
| Mail/Slack notification works | partial | Slack is already connected separately; provider spike does not modify messaging. |
| Read-only restriction possible | yes | Current adapter has no write functions. |
| No hidden production cost | yes | Local snapshot is free. Live OAuth/provider cost remains blocked. |
| Auth burden acceptable for May | yes | Manual export is acceptable for first user tests. |
| Execution history/audit available | yes | Audit record includes `provider_evidence`. |

## 3. Accepted Use

This provider may be used for:

- Local and staging full-audit runs where GA4 data is manually exported into a sanitized JSON file.
- Proving that Lumy can cite provider evidence separately from public website scan data.
- Testing missing-field display when the snapshot is partial.

## 4. Blocked Use

This provider must not be used for:

- Claiming live Google account connectivity.
- Pulling data directly from GA4 without OAuth/cloud-safety approval.
- Any write action in GA4, Google Ads, GTM, Meta Ads, Slack, Teams, or mail.

## 5. Fallback

If the snapshot is missing or stale:

- Run `Run site audit`.
- Run `Run full audit` with provider status `requested_not_connected`.
- Ask for a fresh GA4 export before making budget decisions.

## 6. Next Decision Date

2026-05-12 or after first real user/provider evidence test, whichever comes first.
