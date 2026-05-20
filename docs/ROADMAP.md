# ROADMAP - AdLume Vision MVP

> Status: superseded execution roadmap plus current v2 direction, 2026-05-20.
> Owner: Marek + CTO.
> Live service: `adlume-vision-mvp` in `adlume-prod` / `europe-central2`.
> Product name in demo: `Lumy Operator MVP`.
> Current source of truth: `../AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md` plus `../LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`.

## Current Direction - 2026-05-20

The active product direction is no longer "audit -> fix selection -> local taskboard".

The active product direction is:

> Lumy is a proactive AI performance marketing operator for existing ad accounts. It monitors, diagnoses, recommends concrete changes, explains them in simple business language to the end customer, and executes or guides implementation after Marek approval.

### Session synthesis - dashboard scope freeze

After the 2026-05-20 product session with Marek, Dawid, and Lukasz, the dashboard direction is considered `good enough` for the MVP mock. The web app is not the product's daily operating surface. It is a setup and safety panel.

The end customer is assumed to be a busy owner, marketer, or ad hoc person responsible for performance marketing. They do not want to learn another dashboard, review dense scorecards, or manage hundreds of technical tasks. They want to feel that marketing is being handled, receive short useful updates, and only make simple approval decisions when needed.

The dashboard must therefore stay deliberately small:

- `Workspace`: first post-setup screen with two calls to action: verify context and connect integrations.
- `Integrations`: only the tools needed for Lumy to work: website, Slack/email, Google Ads, Meta Ads, GA4, GTM, and later client-specific sources.
- `Context`: editable business context used by Lumy before writing Slack/email updates or preparing changes. It should use the richer old context model: offer, persona, USP, conversion, event mapping, pricing, market, channels, budget, campaign focus, tracking, proof, and constraints.
- `History`: safety log of what Lumy changed, where, when, and under whose approval.

The dashboard must not show operational work by default:

- no audit scorecard as the main experience,
- no `Fix this` queue,
- no taskboard,
- no cockpit,
- no chat as the primary interface,
- no billing/settings filler in the MVP mock,
- no dense source drill-down for the end customer.

If the dashboard is touched again, the bar is: remove confusion, reduce visible surface, or fix a real usability bug. New operational capability should go to Slack/email first.

### Next strategic block - Slack operating model

The next product work is not more dashboard polish. The next work is defining how Lumy should behave in Slack/email.

Slack/email is the daily product experience. Lumy should feel like a performance marketing operator that proactively watches the account, reports only what matters, and asks for approval in a way a nontechnical end customer understands.

The next session should define:

- when Lumy should ping the user,
- what counts as important enough to interrupt,
- how Lumy should explain tracking, campaign, landing page, search term, budget, and creative issues without jargon,
- how one Slack message should map to a proposed action, approval, execution, verification, and history log,
- how Lumy should avoid overwhelming the user when an audit finds many issues,
- when Lumy should ask for approval and when it should only inform,
- how Marek's MVP approval layer maps to future fully autonomous execution,
- what the recurring check cadence should be for daily, every-72h, weekly, and monthly checks,
- what message formats Dawid and Lukasz should implement first.

Working hypothesis:

> Lumy should communicate one important business issue at a time, explain why it matters, state what it will do next, ask for one simple approval when needed, and then report the result. Detailed evidence and logs stay in the dashboard.

Slack/email behavior is now specified in `../LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`. That file is the implementation contract for the next build step: message builder, approval parser, action proposal record, history log, mock Slack loop, and then real audit/context/task-taxonomy integration.

Important 2026-05-20 clarification:

> The first Slack/email update must be selected by a bottleneck selection layer, not by a hardcoded "tracking blocker" scenario.

Lumy should rank candidate findings across tracking, wasted spend, campaign structure, landing page, creative, missing context, and stable-account status. Tracking wins only when the evidence says tracking is the highest-confidence blocker. If tracking is healthy, Lumy should identify the next real bottleneck instead of forcing a tracking narrative.

### Frozen product decisions

- Primary customer motion: `AdLume Agency` for end customers, especially SMBs without strong in-house performance capacity.
- First pilot target: Compani if ready, but the MVP must work for any ready client with accounts and access.
- First operating mode: Marek approves every external change.
- Main interface: Slack/email for client and operator communication. Lumy should send short, proactive updates there and avoid making the client learn a dashboard.
- First web touchpoint remains setup: website URL plus source connections. Dashboard/panel after setup is secondary, compact, glassmorphic, and non-operational: Workspace, Integrations, Context, and History. Workspace should push users to verify context and connect tools; Context is editable and rich; History is the safety log of Lumy changes. It stays in AdLume dark UI, is not the daily client surface, and must not show scorecards, fixes, action queues, or cockpit-style work.
- Audit is first-run/periodic health check, not a web-panel experience. Findings, recommendations, and approvals should be communicated through Slack/email; the panel remains admin-only. After the first fixes, the recurring experience is "Lumy pings me when something matters".
- Core loop: takeover audit + recurring operator checks + approval-to-execution.
- First message logic: cross-source bottleneck detection, then one selected business issue, then one next action. No fixed first scenario.
- Recurring task taxonomy source: `data/task-taxonomy.json`, exported from `/Users/marekdabrowski/Downloads/Task list with weight.xlsx`.
- Required client bridge: every technical action needs a plain-language business explanation for a nontechnical end customer.
- Writes are no longer a non-goal. They are allowed only through Action Registry, preview/diff where possible, explicit approval, verification, and log.

### Implementation assumptions

- GTM writes are likely feasible through the available GTM/STAPE-style MCP path: tags, triggers, variables, workspaces, versions, and publish flow.
- Google Ads writes require provider research. Candidate paths: direct Google Ads API, Pipedream Connect Proxy, Composio Google Ads, or another MCP.
- Meta Ads writes require provider research. Candidate paths: direct Meta Marketing API, Composio MetaAds, or another MCP/CLI.
- If an action cannot be executed automatically, the MVP must support assisted/manual execution instead of pretending it is automated.
- Creative production is on the roadmap: first as analysis/copy/brief generation, later as asset generation and publishing.

### Active goal

By the end of the 2-3 week MVP push, have a working operator/autopilot that can run on Compani or another ready client:

- connect/read core sources: Google Ads, Meta Ads, GA4, GTM, website/domain, Slack/email,
- produce prioritized operator findings from real data,
- generate operator approval briefs and end-customer explanations,
- schedule recurring checks from the task taxonomy,
- execute at least a small set of approved actions automatically or with assisted/manual fallback,
- log what was approved, executed, verified, blocked, or deferred.

### MVP done when

- GitHub repo points Dawid and Lukasz to one current handoff.
- Old read-only-only docs are clearly marked as historical.
- The app can be run locally without secrets in the repo.
- First screen keeps the URL input and connection cards. Account panel exists as a passive admin surface after setup: workspace setup, integrations, context, and safety history. It does not show operational findings, scores, fix buttons, billing/settings filler, or taskboards.
- Dashboard mock is no longer the active product risk. The active product risk is Slack/email communication quality: useful, concise, nontechnical, proactive, and approval-safe.
- At least several task classes have full flow: finding -> recommendation -> client message -> Marek approval -> execute/assisted/manual -> verification/log.
- Provider spike documents which Google/Meta/GTM/GA4 actions are `auto_execute`, `assisted_execute`, or `manual_execute`.

### Immediate next implementation sequence

1. Freeze the current dashboard mock unless a real usability issue appears.
2. Use `LUMY_SLACK_OPERATING_MODEL_2026-05-20.md` as the source of truth for Slack/email behavior.
3. Implement bottleneck selection before writing message templates:
   - rank candidate findings by `severity x confidence x business_impact x fixability x safety`,
   - choose exactly one primary bottleneck for the first Slack/email update,
   - support `stable_account` when no urgent blocker exists.
4. Map task taxonomy categories to message types:
   - tracking broken,
   - conversion mapping unclear,
   - search terms to exclude,
   - spend without business result,
   - campaign structure issue,
   - landing page issue,
   - creative issue,
   - recurring weekly summary.
5. Define the approval payload: what the user sees, what Marek sees in MVP, what gets executed, what gets logged.
6. Implement the first Slack-first loop on mock data:
   - generate one client-mode message and one operator-mode payload,
   - support `approve latest`, `reject latest`, `edit latest: ...`, `why`, `status`, `schedule weekly`, and `pause schedule`,
   - write approval/execution/history records,
   - then connect it to real audit/context data.
7. Only after Slack behavior feels right, continue provider write research and automatic execution adapters.

Everything below this section documents the previous private-demo/read-only roadmap and remains useful implementation context, not the active product definition.

## Realia

- Cloud Run is live and verified: `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Current revision verified: `adlume-vision-mvp-00038-6hx`.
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
- Local connector direction is now hybrid self-service: Slack uses native Lumy OAuth per tester/workspace, Google Ads uses Pipedream Connect with a per-tester `lumy_tester_id`, and Meta Ads uses Flyweel for the MVP tester path.
- Local Google Ads read-only evidence now uses Pipedream Connect Proxy for the current tester account; missing tester accounts do not fall back to Flyweel in self-service mode.
- Production now runs the hybrid connector state on revision `adlume-vision-mvp-00038-6hx`.
- Google Ads read-only evidence is wired through Pipedream Connect Proxy after the current tester connects an account; Flyweel remains configured as legacy/data fallback, not the target onboarding UX.
- Production private-tester readiness exists at `/api/integrations/status`: Website is always ready; Slack reports `slack_oauth`, Google Ads reports `pipedream`, and Meta Ads reports `flyweel`.
- Current production smoke after native Slack deploy: authenticated status returned `slack_auth_provider=slack_oauth`, `ads_auth_provider=pipedream`, Google Ads `auth_provider=pipedream`, and Meta Ads `auth_provider=flyweel`.
- Plan approval is now the handoff point: one `Approve plan` click creates task artifacts and attempts a Slack status update. Ad-account writes remain separate approval-gated actions.
- Flyweel MCP is the first ads-provider path behind a swappable adapter. Local bridge fallback still exists, but production now uses direct remote MCP HTTP with a Secret Manager API key.
- Minimal first-screen pass is deployed to Cloud Run, visually accepted by Marek, and mobile-checked locally on 2026-05-11. It separates `Run site audit` from integration-gated `Run full audit`.
- Audit result is now audit-first with a sidebar workspace: `Audit` opens by default, while `Plan`, `Integrations`, and editable `Context` stay one click away.
- Editable company context and anomaly flags are deployed at `/api/context`.
- Per-task approval/status updates and the read-only watch loop are deployed at `/api/tasks/update` and `/api/watch/run`.
- Functional Taskboard v1 is deployed on revision `adlume-vision-mvp-00038-6hx`: `board_status` persists `to_do`, `in_progress`, `needs_action`, and `done`; `/api/tasks/run` lets Lumy start and finish local work; cards stay lightweight and details open in a modal.
- Local A-Z smoke exists at `npm run smoke:a-z`: it verifies audit -> plan approval -> task artifacts -> first task approval -> watch -> plan restore without external writes.
- `Audit Contract v0` is deployed. `Audit Contract v1` is the current local development contract: every normalized audit has a 1-100 source scorecard, stable check IDs, and repair tasks mapped directly from failed/review checks.
- The audit UI is now a compact scorecard: one overall 1-100 score, source scores for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`, and drill-down tabs with expandable pass/review/fail checks. The score measures how safe it is for Lumy to recommend or prepare action, not "marketing quality" in the abstract.
- The `Plan` workspace now previews the repair plan before approval: score summary, first blocker, ordered expandable steps, and then the approval gate that creates tasks and sends Slack status.
- Roadmap is now a simple repair plan with expandable steps, not a dense workstream dashboard.
- Pipedream Connect is the preferred auth/tester-reset path for private testers because it supports per-user Connect Links and account deletion. Google Ads read-only is wired locally; Meta OAuth uses `facebook_graph_api`, while Meta read evidence stays disabled until `ads_read` / `read_insights` are validated.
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
- current Flyweel-readable Google Ads / Meta Ads evidence,
- website audit, scorecard, plan preview, task queue, watch loop,
- Slack notification only after the test workspace is reconnected and approved.

Non-goals:

- no public self-serve launch,
- no billing,
- no multi-client workspace,
- no provider write tools,
- no Pipedream credential setup unless separately approved,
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
- the 5-question post-audit review is captured for each run,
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
- [ ] Confirm exact AdLume ad account/date range for the pilot runs.
- [ ] Reconnect Slack once if the pilot needs approval notifications outside the dashboard.
- [ ] Run audit #1 and score it against `USER_QUALITY_BAR_MAY_MVP.md`.
- [ ] Run audit #2 after only the smallest necessary fix or input correction.
- [ ] Run audit #3 only if the first 2 runs produce no critical hallucination.
- [ ] Capture the 5-question post-audit feedback after each audit.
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

1. Confirm the exact AdLume account/date range for the one-client pilot.
2. If Slack notifications are part of the test, reconnect Slack once in the test workspace before approval-message testing.
3. Run audit #1 read-only and grade it against `USER_QUALITY_BAR_MAY_MVP.md`.
4. Capture the 5-question feedback and classify every issue as `useful`, `generic`, `wrong`, `missing data`, or `risky`.
5. Only then decide whether the next move is Meta event-mapping validation, GTM read-only proof, Pipedream credentials, or product-copy tightening.

Hard rule: do not add provider write tools, enable Meta CPA/ROAS claims, set
`LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true`, deploy a new Cloud Run revision,
or send Slack/email outside the test workspace without a separate approval gate.
