# Provider Go/No-Go Decision - Google Ads + Meta Ads Manual Snapshots

> Data: 2026-05-11
> Owner: CTO
> Provider(s): Local Google Ads / Meta Ads manual snapshots
> Decision: PARTIAL

## 1. Decision

Decision: PARTIAL.

Reason:

- GO for local read-only spend/performance evidence.
- NO-GO for claiming live Google Ads or Meta Ads account connectivity.

## 2. Requirements Check

| Requirement | Pass? | Evidence |
|---|---:|---|
| Google Ads read works | partial | Manual snapshot adapter reads `LUMY_GOOGLE_ADS_SNAPSHOT_PATH` and emits audit claims. |
| Meta Ads read works | partial | Manual snapshot adapter reads `LUMY_META_ADS_SNAPSHOT_PATH` and emits audit claims. |
| GA4 read works | partial | Optional support snapshot exists. |
| GTM read works | no | Not implemented. |
| Mail/Slack notification works | partial | Slack is already connected separately; provider spike does not modify messaging. |
| Read-only restriction possible | yes | Current adapters have no write functions. |
| No hidden production cost | yes | Local snapshots are free. Live OAuth/provider cost remains blocked. |
| Auth burden acceptable for May | yes | Manual exports are acceptable for first product tests. |
| Execution history/audit available | yes | Audit record includes `provider_evidence`. |

## 3. Accepted Use

This provider may be used for:

- Local and staging full-audit runs where Google Ads / Meta Ads data is manually exported into sanitized JSON files.
- Proving that Lumy can separate website observations from spend/performance evidence.
- Testing missing-field display when one ad platform is present and the other is missing.

## 4. Blocked Use

This provider must not be used for:

- Claiming live Google/Meta account connectivity.
- Pulling data directly from Google Ads or Meta Ads without OAuth/cloud-safety approval.
- Any write action in GA4, Google Ads, GTM, Meta Ads, Slack, Teams, or mail.

## 5. Fallback

If the snapshot is missing or stale:

- Run `Run site audit`.
- Run `Run full audit` with provider status `requested_not_connected`.
- Ask for fresh Google Ads / Meta Ads exports before making budget decisions.

## 6. Next Decision Date

2026-05-12 or after first real user/provider evidence test, whichever comes first.
