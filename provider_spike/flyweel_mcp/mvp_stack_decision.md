# MVP Stack Decision - Ads Provider

> Date: 2026-05-11
> Decision: Flyweel-first, adapter-safe

## Decision

Use Flyweel MCP as the first provider for paid ads evidence in Lumy MVP.

Keep direct Google Ads / Meta Ads API and manual snapshots as fallback adapters behind the same normalized evidence contract.

## Rationale

Flyweel removes the biggest MVP drag:

- OAuth setup,
- Google Ads developer-token flow,
- Meta app review complexity,
- token refresh,
- account selection,
- campaign data sync.

The product value we need to prove is not "we built OAuth"; it is "Lumy can turn account evidence into a clear audit and roadmap."

## Non-Negotiable Boundary

Provider-specific code cannot leak into:

- audit prompt shape,
- roadmap rendering,
- chat logic,
- execution approval logic.

Everything must enter as `provider_evidence`.

## Adapter Contract

Every ads provider must return:

- `status`
- `requested_sources`
- `available_sources`
- `read_only`
- `write_policy`
- `provider_strategy`
- `claims`
- `missing_fields`
- `items`

Each item must include:

- `provider`
- `adapter`
- `source_type`
- `status`
- `metrics`
- `top_campaigns`
- `claims`
- `missing_fields`

## Switching Provider

Switch with one env var:

```text
LUMY_ADS_PROVIDER=auto
LUMY_ADS_PROVIDER=flyweel
LUMY_ADS_PROVIDER=direct
LUMY_ADS_PROVIDER=snapshot
```

In `auto`, Lumy tries:

1. Flyweel
2. direct API
3. snapshot

In forced mode, Lumy does not silently fall back.

## Runtime Bridge

The app has a bridge client and a local MCP bridge server, but production is not configured yet.

Required env:

```text
LUMY_FLYWEEL_BRIDGE_URL=
LUMY_FLYWEEL_BRIDGE_TOKEN=
```

Local bridge script:

```bash
LUMY_FLYWEEL_BRIDGE_TOKEN=local-dev-token node scripts/flyweel_mcp_bridge.mjs
```

This keeps Flyweel replaceable. Any future provider only needs an adapter that returns the same `provider_evidence` contract.

Local proof on 2026-05-11 succeeded: the Node app ran a full audit with `LUMY_ADS_PROVIDER=flyweel` and received available Google Ads + Meta Ads evidence through the bridge. Production bridge URL/token are still not configured.

## Reliability Note

Historical local notes say Flyweel previously misreported Meta conversions as zero. That does not block the MVP, but it changes the rule for budget advice:

- Google Ads evidence can use Flyweel first.
- Meta Ads evidence can use Flyweel for spend, traffic, and campaign context.
- Meta conversion-like fields can appear, but CPA/ROAS claims stay blocked until business-event mapping is validated.
- Direct Meta API remains the intended fallback when the MVP moves from demo proof to real budget decisions.

Implementation flag:

```text
LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true
```

Do not set this in production until the Meta event mapping has been checked against the actual desired conversion event.
