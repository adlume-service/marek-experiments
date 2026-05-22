# ROADMAP - AdLume Vision MVP

> Status: active execution roadmap, 2026-05-22.
> Owner: Marek + CTO.
> Live service: `adlume-vision-mvp` in `adlume-prod` / `europe-central2`.
> Product name in demo: `Lumy Operator MVP`.

## Realia

- Cloud Run is live and verified: `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Current revision verified: `adlume-vision-mvp-00059-bxg`.
- Storage: Firestore namespace `adlume_vision_mvp`.
- AI: OpenAI `gpt-4.1-mini` through GCP Secret Manager.
- Real work already happens:
  - website URL fetch,
  - text/source extraction,
  - Playwright screenshot,
  - AI audit,
  - chat about the audit,
  - approve loop,
  - task artifacts in Firestore.
- Product North Star: user enters a website, connects accounts, lands in a simple dashboard for setup, integrations, editable context, permissions, and history only. Daily work happens in the user's chosen communicator, starting with Slack.
- Lumy should analyze the connected business in this order: website and offer, tracking/measurement, Google Ads, Meta Ads, then cross-source bottleneck selection. The user should not receive one message per check; Lumy compresses the analysis into the few issues that matter.
- Proactive communication must be useful but low-volume: one main insight, one business impact, one next action, and no dashboard dump. If nothing important changed, a weekly summary is enough.
- Final ads connector direction is Pipeboard for both Google Ads and Meta Ads. Google Ads and Meta Ads are wired through Pipeboard MCP for the current MVP tester path. Production full-audit smoke on revision `adlume-vision-mvp-00046-6cd` verified both sources as readable.
- Pipedream remains legacy/transitional code for older Google Ads tester flow only. It is not the final MVP direction unless explicitly re-approved.
- Production now runs the Pipeboard Google + Meta connector state on revision `adlume-vision-mvp-00046-6cd`.
- Production private-tester readiness exists at `/api/integrations/status`: Website is always ready; Slack reports `slack_oauth` ready for the approved tester after reconnect; Google Ads and Meta Ads report `pipeboard_mcp`.
- Current production smoke after Pipeboard deploy: authenticated status returned Google Ads `auth_provider=pipeboard`, `source=pipeboard_mcp`, selected account `6714478717` / `BF+FRR (Compani)`; Meta Ads `auth_provider=pipeboard`, `source=pipeboard_mcp`, selected account `act_370635011704123` / `Firmowy Rajd Rowerowy`.
- Plan approval is now the handoff point: one `Approve plan` click creates task artifacts and attempts a Slack status update. Ad-account writes remain separate approval-gated actions.
- Ads providers stay behind a swappable adapter boundary. Pipeboard is the current target path; AdWeave, Flyweel, Pipedream, direct API, and snapshots are fallback/legacy lanes.
- Minimal first-screen pass is deployed to Cloud Run, visually accepted by Marek, and mobile-checked locally on 2026-05-11. It separates `Run site audit` from integration-gated `Run full audit`.
- Audit result is now audit-first with a sidebar workspace: `Audit` opens by default, while `Plan`, `Integrations`, and editable `Context` stay one click away.
- Editable company context and anomaly flags are deployed at `/api/context`.
- Per-task approval/status updates and the read-only watch loop are deployed at `/api/tasks/update` and `/api/watch/run`.
- Functional Taskboard v1 is deployed on revision `adlume-vision-mvp-00038-6hx`: `board_status` persists `to_do`, `in_progress`, `needs_action`, and `done`; `/api/tasks/run` lets Lumy start and finish local work; cards stay lightweight and details open in a modal.
- Local low-cost execution layer is implemented behind one Action Registry: GTM has a guarded full adapter, Pipeboard Meta Ads MCP is wired locally and in production for read-only Meta evidence, and live writes remain approval-gated.
- Local A-Z smoke exists at `npm run smoke:a-z`: it verifies audit -> plan approval -> task artifacts -> first task approval -> watch -> plan restore without external writes.
- `Audit Contract v0` is deployed. `Audit Contract v1` is the current local development contract: every normalized audit has a 1-100 source scorecard, stable check IDs, and repair tasks mapped directly from failed/review checks.
- The audit UI is now a compact scorecard: one overall 1-100 score, source scores for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`, and drill-down tabs with expandable pass/review/fail checks. The score measures how safe it is for Lumy to recommend or prepare action, not "marketing quality" in the abstract.
- The `Plan` workspace now previews the repair plan before approval: score summary, first blocker, ordered expandable steps, and then the approval gate that creates tasks and sends Slack status.
- Roadmap is now a simple repair plan with expandable steps, not a dense workstream dashboard.
- Native Lumy Slack OAuth is the communication path. Pipeboard is the final paid-ads evidence path for both Google Ads and Meta Ads; Pipedream should not be the next implementation step unless Pipeboard fails and Marek explicitly chooses the fallback.
- Private demo gate is deployed to Cloud Run.

## Goal Plan

### Status - 2026-05-14

The original private-demo goal is functionally delivered. Production is live on
revision `adlume-vision-mvp-00038-6hx`, with real website audit, native Lumy Slack onboarding,
Pipedream Google Ads onboarding, scorecard, plan approval, task artifacts,
editable company context, task queue, and watch loop.

The active roadmap now moves from `build the demo` to `prove the output is
useful on real account data`.

### Status - 2026-05-19

Functional Taskboard v1 is deployed to production on revision `adlume-vision-mvp-00038-6hx`
after PR handoff and cloud approval. The next sequence is the one-client pilot against
real provider-backed evidence. No Slack send, provider mutation, tester reset, or
ad-account write was performed during the deploy smoke.

### Status - 2026-05-21

Local execution-provider work is replayed on top of the latest `origin/main`
AdLume docs. The current local code keeps one Action Registry in front of
provider-specific MCPs, exposes guarded GTM proposals/execution gates, and adds an
AdWeave read-only MCP smoke that listed 66 Meta Ads tools after Marek connected
the account. This is local only: no deploy, Slack send, production secret write,
ad-account mutation, GTM publish, or live spend change was performed.

Follow-up local patch on 2026-05-21 wires AdWeave into the existing paid-ads
provider layer as a read-only Meta Ads backend path. Auto order is now
Pipedream -> AdWeave -> Flyweel -> direct -> snapshot; mutating AdWeave tools
remain blocked by a local allowlist. Live AdWeave account readability still
depends on AdWeave's Meta OAuth connection state.

Second production deploy on 2026-05-21 enabled AdWeave Meta Ads runtime on
revision `adlume-vision-mvp-00043-9gf`. Secret Manager version `4` is valid and
active; bad versions `1`, `2`, and `3` are disabled. Production readiness now
shows Meta Ads readable through `adweave_mcp` for Compani
`act_1063237829107593`. Create/update/activate/budget actions remain blocked
outside separate approval gates.

Read-only Compani pilot `compani-pl-1779386616480` on 2026-05-21 confirmed the
runtime path is safe but exposed a product-quality gap: AdWeave had no recent
`last_14d`/`last_30d` insight rows for the selected account, while `last_month`
did return spend, traffic, and action rows. A local patch now falls back to the
historical range with an explicit partial-data note, keeps CPA/ROAS blocked until
conversion mapping is validated, prevents campaign inventory from being labeled
as performance proof, and collapses overlapping tracking fixes into one
`Validate conversion chain` bottleneck. This patch is local and not deployed yet.

### Status - 2026-05-22

Pipeboard is now the production Google Ads + Meta Ads read-only runtime on revision
`adlume-vision-mvp-00046-6cd`. Secret `adlume-vision-pipeboard-mcp-api-token`
version `1` is active and scoped to the Cloud Run runtime service account.
Production readiness shows Google Ads readable through `pipeboard_mcp` for
`6714478717` / `BF+FRR (Compani)` and Meta Ads readable through `pipeboard_mcp`
for `act_370635011704123` / `Firmowy Rajd Rowerowy`. Direction correction after
Marek feedback is now deployed: Google Ads and Meta Ads both use Pipeboard first.
The remaining gaps are Slack test-workspace reconnection, Slack-first message
quality review, and conversion mapping validation, not a Google Pipedream
connection. Provider writes, Slack sends, GTM publish,
activation, and budget changes remain blocked behind separate approval gates.

Read-only pilot audit #1 `adlume-co-1779439033567` was run on production after
explicit OK. Scope: `https://adlume.co`, selected sources Google Ads + Meta Ads,
`notify_slack=false`. Result: score `31`, `2` tasks, quality bar `pass`, no
critical failures. Source coverage: Website `available`; Google Ads
`requested_not_connected`; Meta Ads `partial`; GTM/GA4 `not_visible`. Missing
proof at run time: Google Pipeboard live snapshot proof, Meta conversion-mapping
validation, and browser screenshot capture. Watch status: `needs_attention`.
This run was a technical quality gate, not a decision-ready operator insight.
No Slack send, provider write, GTM publish, activation, or budget change was
performed.

Post-deploy full-audit smoke `adlume-co-1779442006768` was run on revision
`adlume-vision-mvp-00046-6cd` with `notify_slack=false`. Result: score `32`,
`2` tasks, quality bar `pass`, Google Ads + Meta Ads readable through Pipeboard,
and no external-write task. Missing proof after deploy: conversion mapping
validation and browser screenshot capture.

Communication patch deployed later on 2026-05-22 to revision
`adlume-vision-mvp-00047-tzh`. It adds Marek-style Slack voice, small-task queue
transparency, and generic `why` / `dlaczego` / `pokaż dowody` evidence control.
Post-deploy smoke verified public gate `401`, authenticated dashboard `200`,
public `/api/health` `200`, provider status `200`, integrations status `200`,
and no Cloud Logging `ERROR` entries.

Second communication patch deployed on 2026-05-22 to revision
`adlume-vision-mvp-00048-mq7`. It humanizes the Slack onboarding and first-audit
messages so Lumy opens like a virtual performance manager and no longer leads
customer-facing proactive messages with `approve latest`, `why`, or
`co masz w kolejce?` command syntax. Natural replies such as `dawaj`,
`OK, działaj`, `brzmi dobrze`, and `możesz działać` now map to the same approval
control when intent is clear. Post-deploy smoke verified public gate `401`,
authenticated dashboard `200`, `/api/health` `200`, provider status `200`,
integrations status `200`, revision `Ready`, `100%` traffic, and no Cloud Logging
`ERROR` entries. No Slack send, provider write, GTM publish, activation, or budget
change was performed.

Current-work Slack reply hotfix deployed later on 2026-05-22 to revision
`adlume-vision-mvp-00049-g5t`. It teaches Lumy natural questions such as
`co masz na tapecie?` and `nad czym pracujesz?`; if no approved task queue exists
yet, Lumy answers from the latest audit instead of throwing a task-status failure.
Controlled signed Slack Events smoke on the approved tester workspace returned
`200 ok` for `co masz na tapecie?` and `czemu?`. Approval smoke was intentionally
not run because it would create live approval state.

Slack thread-details deploy later on 2026-05-22 shipped to revision
`adlume-vision-mvp-00050-7jm`. The production Slack-first message now keeps the
main audit update light and moves detailed recommendations into one thread:
communication/social proof, conversion path, tracking, Google Ads, Meta Ads, and
first safe move. Controlled full-audit Slack test `adlume-co-1779453714839` for
`https://adlume.co/` sent `6/6` thread replies with no failed Slack posts.
Signed Slack Events smoke again returned `200 ok` for `co masz na tapecie?` and
`czemu?`. Approval smoke remains intentionally untested because it creates live
approval state; no ad-account write, GTM publish, budget change, IAM change, or
Secret Manager change was performed.

Polish Slack thread copy hotfix deployed later on 2026-05-22 to revision
`adlume-vision-mvp-00053-v9v`. It fixes the live-feedback gap where the main
message offered to expand details even though details were already posted in the
thread, and it translates raw provider/audit wording into calmer Polish operator
copy. Controlled full-audit Slack test `adlume-co-1779456052053` for
`https://adlume.co/` sent `6/6` thread replies with no failed Slack posts.
Intermediate revisions `00051` and `00052` were superseded before Slack testing
because smoke caught `/api/integrations/status` null-account readiness
regressions. No approval smoke, provider write, GTM publish, activation, budget
change, IAM change, or Secret Manager change was performed.

Slack thread-reply handler hotfix deployed later on 2026-05-22 to revision
`adlume-vision-mvp-00055-d7l`. It fixes the case where a user replied inside an
existing audit thread and Lumy either treated the text as a fresh no-URL audit
prompt or produced a too-generic explanation. Direct thread messages and Slack
`message_replied` events now resolve the latest human reply, keep `thread_ts`,
and answer from the audit context. The controlled signed Slack Events test on the
approved tester workspace returned `200 ok`; the latest Lumy reply stayed in the
same audit thread and included a concrete headline suggestion:
`Lumy pilnuje Twoich reklam i mówi Ci w Slacku, co naprawdę wymaga decyzji.`
Revision `00054` was superseded because the same-thread behavior worked but the
answer was still too generic. No approval smoke, provider write, GTM publish,
activation, budget change, IAM change, or Secret Manager change was performed.

Slack voice-gate and fast thread-reply hotfix deployed later on 2026-05-22 to
revision `adlume-vision-mvp-00057-4pv`. It removes the repeated
budget/campaign/tracking safety line from low-risk audit-thread answers such as
headline or communication suggestions, while keeping it for action-risk topics.
No-URL thread replies now finish before the Slack Events `200 ok`
acknowledgement; URL-triggered audits stay async. Intermediate revision
`00056` was superseded because the endpoint returned `200 ok`, but no new Slack
reply landed in the thread. Controlled signed Slack Events test on `00057`
returned `200 ok`, and Lumy answered in the same thread with a concrete headline
recommendation and no command-bot language. No approval smoke, provider write,
tracking change, GTM publish, activation, budget change, standalone IAM change,
or Secret Manager change was performed; deployment used the existing Cloud Run
deploy script.

Conversion-mapping pilot quality gate deployed later on 2026-05-22 to revision
`adlume-vision-mvp-00059-bxg`. It adds deterministic `conversion_mapping_status`
to the audit contract and tightens Slack thread copy so raw provider fields do
not leak into client-facing messages. Controlled full-audit Slack retest
`adlume-co-1779466842782` for `https://adlume.co/` sent `6/6` thread replies,
showed `CompleteRegistration` only as a candidate event to validate, blocked
CPA/ROAS/scale decisions until conversion mapping is confirmed, and kept the
safety line to one main-message occurrence. `/api/integrations/status` still
shows ads connector-state mapping/reconnect work for the tester, but the
approved full-audit runtime path reads Google Ads + Meta Ads provider evidence
through Pipeboard for the pilot. No approval smoke, provider write, tracking
change, GTM publish, activation, budget change, standalone IAM change, or Secret
Manager change was performed.

### Goal

By 2026-05-17, have a credible private demo of Lumy as an operator: a user enters a website, Lumy performs a real audit, prepares a short plan, can be discussed in chat, and can be invoked or notified through Slack.

### Metric

Primary metric:
- 3 successful end-to-end demo runs without manual backend intervention.

Supporting metrics:
- website scan completes in under 90 seconds for `adlume.co`,
- screenshot status is `captured`, not fallback,
- audit plan has no more than 3 primary actions in the UI,
- approved plan creates task artifacts and logs the decision,
- Slack can receive at least one operator update or invocation,
- UI is credible enough for Dawid/Lukasz screen share.

Baseline:
- 2026-05-10: backend/cloud works; demo access gate is deployed; Slack DM audit works; minimal AdLume-branded first-screen UI pass is local and visually accepted.

### Scope

In scope:
- private demo access gate,
- Slack OAuth + Events API,
- operator-console UI pass,
- one polished demo path for `https://adlume.co`,
- read-only provider spike decision.

Out of scope for this phase:
- public self-serve auth,
- billing,
- multi-client workspaces,
- auto-write to Google Ads, Meta Ads, GTM, Slack, or email,
- paid provider commitment without approval,
- production promises to external customers.

### Guardrails

- No external write action without explicit approval.
- No Slack messages to real users except the approved test workspace/channel.
- No cloud writes without cloud safety preflight and approval.
- No secret values in chat, docs, git, or logs.
- Any incomplete data must be shown as missing data, not inferred fact.
- Public Cloud Run access must be protected before wider sharing.

### Approval Gates

Explicit approval is required before:
- deploying a new Cloud Run revision,
- adding/updating GCP secrets,
- adding IAM bindings,
- creating or configuring paid provider integrations,
- sending a Slack message to a non-test channel,
- enabling any write action to ad/tracking accounts.

### Active Goal - One-Client Pilot

By 2026-05-31, run Lumy through 3 real provider-backed audits on one trusted
account and produce a decision memo: `continue`, `narrow`, or `pause`.

Primary metric:

- 3 real audit runs completed on one trusted account without manual backend
  intervention.

Supporting metrics:

- at least 1 recommendation influences a real decision,
- at least 1 missing-data gap becomes a concrete integration requirement,
- 0 CPA/ROAS/scale recommendations when conversion mapping is unvalidated,
- 0 external write actions,
- Marek can explain the product in one sentence after seeing the runs.

Scope:

- default pilot client: `AdLume`, as defined in `ONE_CLIENT_MVP_SPEC.md`,
- current Pipeboard-readable Meta Ads evidence and local Google Ads Pipeboard adapter work,
- website, tracking, Google Ads, and Meta Ads read-only analysis,
- dashboard only for setup, integrations, editable context, permissions, and history,
- Slack-first proactive operator loop only after the test workspace is reconnected and approved.

Non-goals:

- no public self-serve launch,
- no billing,
- no multi-client workspace,
- no provider write tools,
- no taskboard/dashboard-first operating model,
- no one-message-per-check notification flood,
- no Pipedream credential setup or Google Pipedream work unless separately approved as a fallback,
- no public-facing promise changes.

Sources of truth:

- `docs/ROADMAP.md`,
- `docs/api-inventory.md`,
- `docs/CHANGELOG.md`,
- `ONE_CLIENT_MVP_SPEC.md`,
- `USER_QUALITY_BAR_MAY_MVP.md`,
- `WIEDZA/06_PRODUKT/00_PRODUKT_MASTER.md`,
- `WIEDZA/02_KLIENT/00_KLIENT_MASTER.md`,
- `DATA/api-inventory.md`.

Guardrails:

- no ad account, GTM, Slack, email, or cloud write without explicit approval,
- keep Meta CPA/ROAS guarded until event mapping is validated,
- incomplete data must appear as missing proof, not inferred fact,
- every audit must be scored against the user quality bar before more automation.

Stop conditions:

- a critical hallucinated claim appears,
- Lumy recommends scale while tracking/conversion mapping is unknown,
- the first 2 audits produce no useful decision,
- running the next test requires new spend, public promises, or client data
  without approval.

Done when:

- 3 audits are completed and logged,
- each run produces one Slack-first operator message that is useful enough to review,
- the decision memo says `continue`, `narrow`, or `pause`.

## FAZA 0 - private demo hardening

**Purpose:** stop the live demo from being an open OpenAI endpoint and establish MAILE-style operating discipline.

### Scope

- [x] `DEMO_ACCESS_TOKEN` gate for dashboard and cost-bearing API endpoints. Local verification passed.
- [x] `docs/ROADMAP.md` as active execution source of truth.
- [x] `docs/CHANGELOG.md` exists and logs deploys.
- [x] `docs/api-inventory.md` exists and describes Cloud Run resources.
- [x] `START_HERE.md` updated with demo gate instructions.

### Definition of Done

- [x] Without token, dashboard returns an access screen and API returns `401`.
- [x] With token, dashboard and protected API endpoints work normally.
- [x] `/api/health` remains usable for smoke checks.
- [x] Slack Events and OAuth callback are not blocked by the demo gate.
- [x] `npm run check` passes.
- [x] Cloud deploy completed after approval. Verified revision: `adlume-vision-mvp-00009-gzh`.

## FAZA 1 - Slack operator loop

**Purpose:** prove Lumy can live in Slack like an operator, not just as a page.

### Scope

- [x] Prepare Cloud Run Slack App manifest with concrete OAuth and Events URLs.
- [x] Prepare approval-gated scripts for Slack Secret Manager setup and Cloud Run deploy.
- [x] Store Slack credentials in GCP Secret Manager.
- [x] Deploy Cloud Run with Slack secret env vars.
- [x] Enable Slack App Home Messages tab for direct messages.
- [x] Add `im:history` and `message.im` for direct messages.
- [x] Configure Slack App OAuth redirect:
  `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app/api/slack/callback`
- [x] Configure Slack App Events API:
  `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app/api/slack/events`
- [x] Connect first test workspace through `Connect to Slack`.
- [x] Test Slack command: `audit https://adlume.co`.

### Definition of Done

- [x] `/api/slack/status` shows `connected=true`.
- [x] Backend signed Slack `url_verification` smoke test passes.
- [x] Slack UI `url_verification` passes after Event Subscriptions URL is entered.
- [x] Mention or message with URL triggers audit.
- [x] Direct message can be sent to Lumy.
- [x] Direct message with URL completes a real audit.
- [x] Lumy posts a summary back to the approved test channel.
- [x] If Slack cannot post, the task status becomes `needs_attention`, not silent failure.

## FAZA 2 - operator console UI

**Purpose:** replace the weak mockup feel with a credible AdLume-branded first interaction for Dawid/Lukasz demo.

### Scope

- [x] First screen is one clear URL command plus a compact `Integrations` section.
- [x] First screen uses AdLume logo, Figtree/Inter, chartreuse gradient, rounded glass input/button, and full-bleed looping brand video.
- [x] `Run site audit` starts the real website audit directly.
- [x] Removed Reset/Engine/workflow rail and technical filler from the first screen.
- [x] Result screen is audit-first: source tabs, current-state checks, floating `Ask Lumy`, one bottom roadmap CTA, and no duplicate top roadmap CTA.
- [x] First screen exposes `GA4`, `GTM`, `Google Ads`, `Meta Ads`, `Slack`, `Teams`, and `Mail` as compact integration cards with logo-style icons; `/#connect` remains as a direct fallback setup route, not a visible top-bar CTA.
- [x] `Run full audit` is visible but disabled until a primary ad data source is readable: `Google Ads` or `Meta Ads`. GTM/GA4 stay as supporting tracking/measurement proof.
- [x] Roadmap screen is a simple repair plan with expandable action steps and deployed to Cloud Run revision `adlume-vision-mvp-00014-qf8`.

### Definition of Done

- [x] Desktop screenshot looks like an operator product, not a static landing page. Accepted by Marek on 2026-05-10.
- [x] Mobile visual QA before wider sharing. Verified locally on 2026-05-11 with desktop/tablet/mobile/320px screenshots, decision-first result screen, simplified execution screen, and full fallback audit flow.
- [x] All buttons have clear states.
- [x] Long audit text does not break cards.
- [x] `Run site audit` success goes to audit result; failure returns to start with a toast, not to the integration screen.
- [x] Verified manually in browser before deploy. Desktop local review accepted by Marek on 2026-05-10.
- [x] Accepted UI deployed to Cloud Run on 2026-05-11. Verified revision: `adlume-vision-mvp-00014-qf8`.

## FAZA 3 - first real data provider

**Purpose:** move from website-only audit to evidence-backed marketing decisions.

### Recommended Order

1. Google Ads + Meta Ads read-only evidence first, because they carry spend, clicks, conversions/results, and campaign-level budget decisions.
2. GTM read as tracking implementation proof.
3. GA4 read as supporting measurement proof, not the primary full-audit source.

### Scope

- [x] Pick first read-only evidence path: Google Ads + Meta Ads manual snapshots, with GA4 kept as optional support.
- [x] Create `provider_inventory.md` for the first manual snapshot paths.
- [x] Create `read_tools_allowlist.json`.
- [x] Create `provider_go_no_go.md`.
- [x] Wire read-only manual snapshot adapters behind the existing provider boundary.
- [x] Deploy manual snapshot adapter code behind the provider boundary with no production snapshot paths configured.
- [x] Start live OAuth/API path with local read-only Google Ads and Meta Ads adapters.
- [x] Select Flyweel MCP as the primary provider path for Google Ads / Meta Ads evidence.
- [x] Add provider strategy abstraction so Flyweel, direct API, and snapshots are swappable.
- [x] Add generic Flyweel runtime bridge client for the Node app.
- [x] Implement a local Flyweel MCP bridge endpoint/token contract for app runtime proof.
- [x] Start the local bridge and run one app-runtime full audit with `LUMY_ADS_PROVIDER=flyweel`.
- [x] Run one full audit with Flyweel-backed provider evidence inside the app runtime.
- [x] Validate Meta Flyweel conversion fields enough to add a confidence guardrail.
- [x] Add Meta objective and event-breakdown evidence to the Flyweel provider contract.
- [x] Add Meta objective/event-breakdown context to source-tab review.
- [x] Deploy Flyweel runtime support to Cloud Run after local proof and explicit approval.
- [x] Add local integration readiness endpoint for Website, Slack, Google Ads, and Meta Ads.
- [x] Use real Google/Meta readiness to unlock `Run full audit` locally.
- [x] Convert the result next step into one-click `Approve plan` that creates task artifacts and attempts Slack notification.

### Definition of Done

- [x] Audit output can include claims sourced from supplied read-only provider snapshots.
- [x] Missing fields are shown explicitly.
- [x] No write tools are callable without an approval gate.
- [x] Provider cost/security is documented for the manual snapshot path before production use.
- [x] Production status endpoint exposes that Google Ads / Meta Ads / GA4 manual snapshots are not configured unless explicit env paths exist.
- [x] Live Google Ads / Meta Ads OAuth/API Goal Plan, provider inventory, and go/no-go are documented for the read-only path.
- [x] Flyweel MCP read-only query succeeds in Codex session and is documented as the primary MVP path.
- [x] Provider switching is tested: `flyweel`, `direct`, `snapshot`, and `auto`.
- [x] Local bridge contract is unit-tested without calling external accounts.
- [x] First app-runtime provider read succeeds without write permissions.
- [x] Provider secrets are stored and deployed after explicit approval.
- [x] Production full-audit smoke can read Google Ads and Meta Ads evidence through Flyweel remote MCP.
- [x] Local private-tester UI can distinguish readable Meta Ads from Google Ads requiring OAuth.
- [x] Approval flow does not dead-end after the roadmap; it records the decision and exposes Slack sent/waiting state.

### Known Provider Risk

Local source-of-truth archive notes a historical Flyweel issue where Meta conversions were reported as zero while Meta CAPI was working. For the MVP, Flyweel remains the fastest provider path. Meta now exposes objective and event-breakdown evidence through the provider contract. CPA/ROAS claims still stay blocked until event mapping is validated. Direct Meta API stays as the escape hatch behind the same provider contract.

## FAZA 3b - editable company context

**Purpose:** make Lumy build a company-wide source of truth before deeper autonomy, so the client can confirm facts about the offer, persona, USP, budget, tracking, and constraints instead of trusting hidden assumptions.

### Scope

- [x] Add a separate `Company context` section in the result sidebar, not another Website/Ads/GTM/GA4 tab and not the default post-run view.
- [x] Generate answers to key company questions from the current website scan and connected accounts.
- [x] Cover at least: offer, persona, USP, primary conversion, pricing, market, channels, budget, campaign focus, tracking stack, proof, and approval constraints.
- [x] Let the user edit or fill missing answers per `audit_id`.
- [x] Add deterministic anomaly flags for spend/tracking/proof risks.
- [x] Include the first anomaly and first missing-proof item in the plan-approval Slack report generator.
- [x] Auto-save generated context during plan approval, without adding another user click.
- [x] Allow Slack text approval through `approve latest` or `approve <audit_id>`, using the same approval path as the panel button.
- [x] Store context locally and in Firestore through `/api/context`.
- [x] Keep context saving separate from Slack sends, ad-account writes, provider sync, and plan approval.

### Definition of Done

- [x] User can inspect what Lumy thinks it knows about the company.
- [x] User can confirm, correct, or fill missing company facts without running another audit.
- [x] Context records are tied to `audit_id`, so Slack deep links and implementation views can load the same company memory later.
- [x] `npm run check` passes with context, anomaly, and Slack-report validation tests.
- [x] Slack approval command parser is covered by tests.
- [x] Deploy to production after explicit approval and cloud-safety preflight. Context, task queue, watch loop, and later scorecard/task improvements are live; current verified revision is `adlume-vision-mvp-00026-rbc`.

## FAZA 4 - one-client pilot

**Purpose:** turn the demo into proof from one real trusted account.

### Scope

- [x] Default pilot client selected from `ONE_CLIENT_MVP_SPEC.md`: `AdLume`.
- [x] Add local task queue state after plan approval.
- [x] Let individual tasks be approved, blocked, or marked done from the panel.
- [x] Add Slack task commands for approval/status/watch control.
- [x] Add read-only watch loop v0 for anomalies, missing company facts, task state, and Slack readiness.
- [x] Add local A-Z smoke script for audit -> plan -> task artifact -> task decision -> watch.
- [x] Surface draft-only task artifacts in the implementation UI.
- [x] Reduce clicks for safe draft-only tasks: approve task closes prepared draft tasks in one click.
- [x] Add local execution adapter boundary for `draft_only`, `connector_required`, `external_write_required`, and `manual_action` tasks.
- [x] Wire local Google Ads Pipeboard read-only adapter behind provider evidence - fake-payload tests pass; no live Google read, deploy, or Slack send.
- [ ] Confirm exact trusted ad account/date range for the pilot runs. Current production candidate is Pipeboard Meta `act_370635011704123` / `Firmowy Rajd Rowerowy`; previous Compani/AdWeave path is not the default next path unless explicitly re-approved.
- [ ] Validate a trusted live Google Ads snapshot through Pipeboard after explicit approval.
- [ ] Reconnect Slack once for the approved test workspace, because Slack is the MVP communication surface.
- [x] Run audit #1 and score it against `USER_QUALITY_BAR_MAY_MVP.md` - 2026-05-22, audit `adlume-co-1779439033567`, score `31`, quality `pass`, no critical failures.
- [ ] Replace the pilot success shape from dashboard/task review to one concise Slack-first operator conversation.
- [ ] Run audit #2 after only the smallest necessary fix or input correction.
- [ ] Run audit #3 only if the first 2 runs produce no critical hallucination.
- [ ] Review the Slack-first operator message after each audit for `useful`, `generic`, `wrong`, `missing data`, or `risky`.
- [ ] Decide what was useful, generic, wrong, or risky.
- [ ] Produce a decision memo: continue / narrow / pause.

### Definition of Done

- [ ] 3 real audit runs completed.
- [ ] At least 1 recommendation was useful enough to influence a decision.
- [ ] At least 1 missing-data gap is converted into a concrete integration requirement.
- [ ] Marek can explain the product in one sentence after seeing the runs.

## Closure Note - 2026-05-10

Current local UI phase can be paused here. The first-screen demo is visually accepted and keeps the core behavior: URL input -> real audit -> result screen.

Closed in this phase:

1. Working website-audit MVP, including scrape, screenshot attempt, LLM/fallback audit, plan, chat, approval, and artifacts.
2. Private Cloud Run demo gate.
3. Slack OAuth + Events API + DM invocation in the test workspace.
4. Slack posting fallback to `needs_attention`.
5. Accepted AdLume-branded minimal first screen, implemented locally.
6. Local mobile/desktop QA for first screen, result screen, and approve-plan execution flow.

Still open for the next phase:

1. Validate Meta event mapping for one trusted Meta account before allowing CPA/ROAS-style recommendations.
2. Run provider-backed audits on one trusted real account and capture usefulness/risk feedback.

## Current Next Step

Resume in this order:

1. Treat audit #1 as a technical quality gate, not an ask for Marek feedback. Score `31` means Lumy lacks proof, not that Marek has a decision to make.
2. Validate Google Ads through the local Pipeboard read-only adapter against a trusted live account, then deploy only after explicit approval. Do not continue the Google Pipedream lane unless Pipeboard fails and Marek explicitly approves the fallback.
3. Reconnect the approved Slack test workspace and generate one Slack-first operator update from the latest audit/watch state. Send it only after explicit Slack-send approval.
4. Message quality gate: one insight, one business impact, one next action, no score-dumping, no task-name dumping, no CPA/ROAS/scale claims until conversion mapping is validated.
5. After the Slack message is useful, ask for a usefulness review and classify it as `useful`, `generic`, `wrong`, `missing data`, or `risky`.

Hard rule: do not add provider write tools, enable Meta CPA/ROAS claims, mark
conversion mapping as validated, deploy a new Cloud Run revision, or send
Slack/email outside the test workspace without a separate approval gate.
