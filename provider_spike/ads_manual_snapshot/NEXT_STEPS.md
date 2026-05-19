# Next Steps - Google Ads / Meta Ads Evidence

> Date: 2026-05-11
> Context: Cloud Run revision `adlume-vision-mvp-00014-qf8` is live.

## Current State

- Google Ads and Meta Ads are the primary sources for `Run full audit`.
- Manual snapshot adapter code is deployed behind the provider boundary.
- Production snapshot paths are not configured, so prod does not read account exports yet.
- No OAuth/API connection exists for Google Ads or Meta Ads.
- No write action exists for ad accounts.

## Recommended Next Task

Choose one provider evidence path before adding more UI:

1. Manual snapshot proof for private demos.
2. Live OAuth/API discovery for real account connection.

## Option A - Manual Snapshot Proof

Use this when the goal is a fast private demo with real-but-sanitized data.

Steps:

1. Export a small Google Ads and/or Meta Ads report.
2. Remove account names, client names, IDs, emails, and any private creative text.
3. Store the sanitized JSON outside git.
4. Add a safe runtime input path before production use. Do not commit client exports to the repository.
5. Run one full audit and verify the UI separates website observations from account evidence.

Risk:

- Snapshot can be stale.
- Manual export flow does not prove OAuth connectivity.
- Current adapter reads file paths, so a safer non-git input path should be designed before using real client exports in Cloud Run.

## Option B - Live OAuth/API Discovery

Use this when the goal is real account connection.

Steps:

1. Run cloud-safety preflight.
2. Document Google Ads API requirements: OAuth app, developer token, customer ID handling, read-only scope.
3. Document Meta Marketing API requirements: app setup, account permissions, exact read scopes, review requirements.
4. Ask for explicit approval before creating apps, secrets, IAM bindings, or paid-provider configuration.
5. Implement read-only connection first; no write tools.

Risk:

- More setup friction than manual snapshots.
- OAuth/app review may slow the demo.
- Requires stricter secret handling and revocation path.

## Decision Needed

For the next private demo, pick:

- `Manual snapshot proof` if speed matters most.
- `Live OAuth/API discovery` if the next milestone must prove real connection.
