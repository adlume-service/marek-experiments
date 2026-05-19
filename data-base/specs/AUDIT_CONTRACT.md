# Audit Contract v1

> Status: local contract, 2026-05-13. This is the working standard for Lumy private-demo audits.

## Goal

Lumy audit must answer one operator question:

**What is preventing safe campaign decisions, and what is the shortest repair plan?**

The audit is not a generic report. It is a scored decision surface that creates a small task queue.

## User Experience

The first audit view must show:

- one 1-100 score,
- per-source scores for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`,
- expandable source sections,
- pass/review/fail checks,
- a clear move to `Plan`.

The user-facing `Fixes` view must mirror failed or review checks. A task
should feel like: "we will solve this audit problem", not like a separate
brainstorm. The backend may still call this a plan internally, but the product
copy should move the user from `Audit` to `Fix issues`.

Disconnected ad sources are not repair tasks. If Google Ads or Meta Ads was
selected but no readable data was loaded, the plan should not say "fix
conversion tracking" for that source. It should surface the source as missing
data/connectivity, and reserve the plan for sections Lumy can actually assess.

## Sources

| Source | Can prove | Cannot prove alone |
|---|---|---|
| Website | offer, CTA, public funnel, public tracking hints, visible trust signals | server-side events, ad-platform conversion mapping, real revenue quality |
| Meta Ads | spend, traffic, campaign context, reported events | CPA/ROAS safety until primary event mapping is validated |
| Google Ads | spend, traffic, campaign context, reported conversions | business meaning of conversion without mapping proof |
| Analytics | GTM/GA4/pixel hints, measurement readiness, key-event proof when connected | attribution quality without comparing ad platforms and conversion source |

## Required Output

Every normalized audit must include:

- `audit_contract_version`: `audit_contract_v1`
- `audit_scorecard.version`: `audit_scorecard_v1`
- `audit_scorecard.score`: integer `1-100`
- `audit_scorecard.sections`: scored source sections with groups and checks
- `source_coverage`: source status, usage, and limitations
- `findings`: evidence-backed claims with source, severity, confidence, and next step
- `primary_blocker`: the highest-impact blocker for budget or scaling decisions
- `what_works`, `what_does_not_work`, `missing_data`
- `decision_needed`
- `tasks`: max 5 grouped repair sections mapped from failed/review checks
- `confidence`

## Check Shape

Each scorecard check must include:

| Field | Rule |
|---|---|
| `id` | stable check id, e.g. `website_tracking_hint` |
| `status` | `pass`, `review`, or `fail` |
| `title` | short visible label |
| `detail` | evidence or missing proof |
| `next` | one concrete next step |
| `area` | `offer`, `cta`, `tracking`, `conversion_mapping`, `paid_performance`, `data_quality`, `context`, or `proof` |
| `severity` | `critical`, `high`, `medium`, or `low` |
| `manual_review_required` | `true` only when Lumy cannot safely close the check from connected/read-only evidence and a human must review it |
| `review_mode` | `manual_review` or `source_checked`; the UI only shows `Needs manual review` for manual checks and does not expose an API/checkable label |
| `score_weight` | numeric weight from the audit rubric, usually `Base points`; score averages are weighted by this value |
| `cadence` | `one_time` for repair/audit checks or `recurring` for ongoing hygiene checks |

## Adloom Task Catalog

The first deeper audit rubric is imported from Adloom CSV task lists into
`data/audit-task-catalog.json`.

Expected and imported counts:

- Google Ads one-time tasks: `117`
- Meta Ads one-time tasks: `119`
- Google Ads recurring tasks: `92`
- Meta Ads recurring tasks: `58`
- Total tasks: `386`

Display rule: the product may label a task or check as `Needs manual review`.
It should not show a positive technical label such as `API can check this`;
automatically checked items should simply appear as checked.

Recurring catalog checks are added to the source scorecard only when Lumy sees
readable campaign evidence such as a top campaign, spend, clicks, or
impressions. Empty connected accounts should not queue recurring hygiene.

## Task Mapping

Tasks are generated from scorecard checks, not from a generic LLM list.

Priority order:

1. failed checks before review checks,
2. critical/high severity before medium/low,
3. conversion mapping and tracking before campaign recommendations,
4. disconnected ad-source setup stays out of the repair plan when other audit
   sections are actionable,
5. max 5 grouped repair sections visible by default.

Fix titles and summaries must use plain operator language. Avoid internal
labels such as `proof`; prefer concrete wording such as `Fix conversion
measurement`, `Check tracking tags`, or `Fix Google Ads conversion tracking`.

Do not put a `Fix` button on every individual rubric check. The checklist can
contain hundreds of checks, so visible actions should live at the section level
and in one primary `Fix all` CTA for the current safe queue.

Each task must carry:

- `source`
- `section`
- `check_id`
- `why`
- `outcome`
- `actions`
- `done`

## Guardrails

- Do not include Slack/Teams notification as an audit repair task.
- Do not recommend scale, pause, hold, CPA judgment, or ROAS judgment when conversion mapping is unvalidated.
- Do not claim ad-platform, GA4, or GTM data exists unless provider evidence says it exists.
- Do not treat public HTML tracking hints as proof of working events.
- Every missing source must become source coverage, missing data, or a taskable check.
- No ad account writes happen from audit or plan approval.

## Demo Pass Criteria

A run passes v1 if:

- the user understands the score in under 5 seconds,
- every source has its own score,
- failed/review checks are visible inside source tabs,
- the plan tasks point back to source/section/check ids,
- the plan has at most 5 grouped repair sections by default,
- unsafe CPA/ROAS or scaling decisions are blocked when event mapping is unvalidated.
