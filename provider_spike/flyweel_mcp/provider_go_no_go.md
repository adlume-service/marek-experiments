# Provider Go/No-Go - Flyweel MCP

> Date: 2026-05-11
> Decision: GO for primary MVP provider path

## Decision

GO for Flyweel MCP as the primary ads evidence provider path for the MVP.

Direct Google Ads / Meta Ads API adapters stay in the codebase as fallback and long-term escape hatch.

## Why

- Flyweel already provides managed OAuth for ad platforms.
- Meta Ads is connected and synced in the current MCP context.
- A read-only aggregate metrics query returned ads performance data.
- The MCP exposes setup, account selection, sync status, and analytics queries as separate tools.
- This is faster than building and maintaining Google/Meta OAuth, developer-token handling, app review, refresh tokens, and edge cases inside the MVP.

## Architecture Rule

The audit must depend on a stable provider evidence contract, not on Flyweel directly.

Required boundary:

```text
Run full audit
  -> provider strategy
  -> ads evidence adapter
  -> normalized provider_evidence
  -> audit / roadmap
```

Current provider order in `auto` mode:

1. `flyweel`
2. `direct`
3. `snapshot`

Forced modes:

- `LUMY_ADS_PROVIDER=flyweel`
- `LUMY_ADS_PROVIDER=direct`
- `LUMY_ADS_PROVIDER=snapshot`

## Current Limitation

Codex can call Flyweel MCP in-session, but Cloud Run cannot call that Codex MCP tool directly.

Before production deploy with Flyweel data, we need one of:

1. a Flyweel HTTP/API endpoint with app credentials, or
2. a thin internal endpoint that turns Flyweel MCP output into `provider_evidence`.

Implemented local bridge:

- `LUMY_FLYWEEL_BRIDGE_URL`
- `LUMY_FLYWEEL_BRIDGE_TOKEN`
- POST body is the same `{ queries: [...] }` payload used by `query_metrics`.
- Response is expected to match the Flyweel `query_metrics` response shape.
- Local script: `scripts/flyweel_mcp_bridge.mjs`.

The Node app can call this bridge when configured. No bridge URL/token is configured in production yet.

## Known Risk

Local archive notes a previous Flyweel aggregation issue where Meta conversions were reported as zero while Meta CAPI was working. For the MVP:

- Flyweel is acceptable as the fastest read path.
- Meta Ads spend/traffic/campaign evidence is acceptable.
- Meta Ads conversion-like evidence exists, but CPA/ROAS claims require business-event mapping validation before budget recommendations.
- Direct Meta Marketing API remains the fallback adapter behind the same contract.

Validation note: see `meta_conversion_validation.md`. The code now blocks high-confidence Meta Flyweel efficiency claims until `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true` is explicitly configured.

## Write Policy

Allowed:

- connection status reads,
- account list reads,
- sync status reads,
- metrics queries.

Approval-gated:

- selecting/deselecting ad accounts,
- triggering sync jobs,
- connecting a new provider account,
- storing Flyweel credentials,
- deploying a runtime bridge,
- any ad-account write.

## Next Step

Local bridge proof succeeded with `LUMY_ADS_PROVIDER=flyweel`. Next: validate Meta conversion fields, then decide Cloud Run bridge secret setup and deploy only after explicit approval.
