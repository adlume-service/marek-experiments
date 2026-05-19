# Meta Conversion Validation - Flyweel MCP

> Date: 2026-05-11
> Scope: local read-only validation, no account writes, no spend or campaign names stored.

## What Was Checked

Query:

- data source: `ads`
- date range: `last_14_days`
- dimensions: `channel`, `campaign`, `currency`
- metrics: `spend`, `impressions`, `clicks`, `conversions`, `cost_per_conversion`, `purchase_roas`, `leads`, `purchases`

Second pass query:

- data source: `ads`
- date range: `last_14_days`
- dimensions: `channel`, `campaign`, `objective`, `currency`
- additional metrics: `conversion_rate`, `actions`, `action_values`, `cost_per_action_type`, `registration`, `add_to_cart`, `initiate_checkout`

## Sanitized Findings

- Flyweel returned Meta rows with these fields: `spend`, `impressions`, `clicks`, `conversions`, `cost_per_conversion`, `purchase_roas`, `leads`, `purchases`.
- Meta rows checked: `20`.
- Rows with non-zero spend/click/impression signal: `5`.
- Rows with non-zero `conversions`: `4`.
- Rows with non-zero `purchases`: `3`.
- Rows with non-zero `leads`: `0`.
- Rows with `cost_per_conversion`: `4`.
- CPA consistency check: `4/4` rows with spend + conversions + CPA were mathematically consistent.
- `purchase_roas` was present, but mostly zero: `2` non-zero rows.
- Flyweel reported `syncTriggered=true` for Meta during the validation read.
- Second pass confirmed Flyweel can return Meta campaign objectives and event-breakdown keys without storing campaign names or spend in docs.
- Observed Meta objectives included `OUTCOME_SALES` and `OUTCOME_TRAFFIC`.
- Event-breakdown keys available to Lumy now include `conversions`, `purchases`, `leads`, `registration`, `add_to_cart`, `initiate_checkout`, `actions`, and `action_values`.

## Decision

Flyweel Meta evidence is good enough for:

- spend context,
- traffic context,
- campaign breakdown,
- identifying whether Meta has conversion-like data.

It is not yet good enough for high-confidence budget advice from CPA/ROAS, because `conversions` still needs business-event mapping validation.

The better implementation path is now:

1. show Meta objective and event-breakdown evidence,
2. validate which Meta event maps to the business outcome for the audited account,
3. only then allow CPA/ROAS language for the matching event.

## Product Rule

Until `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true` is explicitly configured:

- Meta Flyweel item status is `partial`, not `available`.
- `data_quality.conversion_mapping = needs_validation`.
- `data_quality.efficiency_claims = blocked_until_mapping_validated`.
- conversion claims are `low` confidence.
- Lumy must not recommend scaling, increasing budget, or judging CPA/ROAS from Meta Flyweel evidence.

After validation:

- set `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true`,
- re-run the provider proof,
- only then allow CPA/ROAS language from Meta Flyweel evidence.
