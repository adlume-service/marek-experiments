# Start Here - AdLume Vision MVP

> Date: 2026-05-20.
> Current phase: v2 Agency Operator handoff. Functional Taskboard v1 exists, but the active build direction is now proactive operator + approval-to-execution.
> Current source of truth: `AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md` and `LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`.

## Read This First

The old read-only demo is not the target product anymore.

Active target:

- Lumy monitors existing Google Ads / Meta Ads accounts.
- Lumy diagnoses tracking, setup, structure, creative, spend, and recurring optimization tasks.
- Lumy recommends concrete actions and asks Marek for approval before external writes.
- Lumy communicates decisions to nontechnical end customers in plain business language.
- Slack/email is the main communication surface; the dashboard is only setup, integrations, editable context, and change history.
- Provider writes are allowed only through Action Registry, approval, verification, and log. Missing provider capability becomes assisted/manual fallback.

Use these files first:

1. `AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md`
2. `LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`
3. `docs/ROADMAP.md`
4. `DEV_TICKET_SET_MAY_MVP.md`
5. `docs/api-inventory.md`
6. `data/task-taxonomy.json`

## Snapshot

This is a working Node MVP, not only the original HTML mockup. The current deployed app is the implementation base for v2, not the final product model.

Done:

- Cloud Run backend is live behind the private demo gate on revision `adlume-vision-mvp-00038-6hx`.
- Production uses native Lumy Slack OAuth, Pipedream Connect for Google Ads, and Flyweel for Meta Ads.
- Each browser gets a `lumy_tester_id`; Pipedream calls use that as the tester-scoped `external_user_id`.
- Google Ads read-only evidence is wired through Pipedream Connect Proxy for the current tester account. If the tester has not connected Google Ads, the audit stays explicit about missing data instead of falling back to Flyweel.
- Slack OAuth + Events API are configured for the Lumy app. Slack OAuth state and installations are stored per tester/workspace, so testers should see Lumy in Slack instead of Pipedream.
- Lumy can be invoked in Slack DM with `audit https://adlume.co`.
- The dashboard can run a real website audit from a URL.
- The audit fetches public website data, extracts page signals, attempts a Playwright screenshot, uses OpenAI when configured, and falls back to deterministic analysis if needed.
- The deployed result view is still audit-first, but the local MVP direction freezes that as implementation history. The intended customer surface after setup is Slack/email plus a compact admin panel.
- A compact first-screen setup section is visible under the URL input with only the MVP sources: Website, Google Ads, Meta Ads, and Slack.
- The first screen has two audit CTAs: `Run site audit` always runs the website scan, while `Run full audit` unlocks from real readable Google/Meta status.
- Flyweel remote MCP remains configured as a legacy/data fallback. The live connector UX no longer treats Flyweel as the target onboarding path.
- The old audit result has one primary next CTA: `Go to plan`. The next build should move findings, approvals, and updates into the Slack-first loop from `LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`. No ad-account write is triggered without separate approval.
- The result workspace has `Audit`, `Plan`, `Integrations`, and `Context`. `Audit` remains the first post-run view, while `Context` stores client-editable facts about offer, persona, USP, conversion, pricing, market, channels, budget, campaign focus, tracking, proof, and approval constraints.
- Approved plans still have backend task state, but the client-facing panel should not expose a daily taskboard. Slack/email should carry the short message, approval, execution status, and history handoff.
- Functional Taskboard v1 exists in deployed history, but it is no longer the active customer UX direction.
- `/api/watch/run` is deployed as a read-only operator check that combines anomalies, context gaps, task queue state, and Slack readiness.
- The roadmap screen is now a simple repair plan with expandable action steps.
- Approved plans create task/decision artifacts and post one Slack status automatically; Slack-post failures become `needs_attention`.
- The first screen has the accepted AdLume-branded minimal UI: logo, full-bleed brand video, one URL field, two audit CTAs, and compact integration controls.
- The accepted UI is deployed and live-smoked on Cloud Run. Browser visual QA from this sandbox remains blocked by Chromium macOS permission errors, so manual browser review is the fallback.

Not done:

- Local read-only manual snapshot adapters exist for Google Ads, Meta Ads, and GA4. They require sanitized JSON files and do not use OAuth or write tools.
- Local live read-only Google Ads and Meta Ads API adapters exist, but real credentials are not configured yet.
- No tester-owned Google Ads account has been validated through the live Pipedream read path yet. Native Lumy Slack self-service is deployed and ready for live tester validation.
- Meta Flyweel CPA/ROAS advice is guarded: spend/traffic/campaign/objective/event-breakdown evidence can be used as context, but efficiency claims stay blocked until event mapping is validated and `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true`.
- No external write action to ad/tracking accounts is enabled.
- Public billing and multi-client workspace model do not exist.
- Live self-service OAuth is deployed, but real tester account connection and Google Ads read validation still need to be run.
- Meta Ads should use Flyweel for the MVP tester path. Pipedream only exposes `facebook_graph_api` for Meta, which asks testers for app credentials, so it stays disabled.
## Live Service

- Service: `adlume-vision-mvp`
- URL: `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`
- Latest verified live revision: `adlume-vision-mvp-00038-6hx`
- Smoke status: public demo gate `401`, `GET /api/health` `200`, authenticated root `200`, Firestore backend, OpenAI `gpt-4.1-mini`, Slack OAuth configured but currently disconnected, and no Cloud Run `ERROR` logs in the post-deploy window.

## Production Deploy

Revision `adlume-vision-mvp-00022-mbv` includes Audit Contract v0, scorecard UI, and plan-preview fixes:

- Every audit now returns `audit_contract_v0` with source coverage, evidence-backed findings, confidence, missing proof, and max 3 repair tasks.
- The first audit view is a compact scorecard: one overall 1-100 readiness score, per-source scores, and expandable checks for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`.
- The duplicate audit header is removed.
- `Ask Lumy` remains available but no longer opens over the first audit view automatically.
- `Go to plan` moves users into the `Plan` workspace after the scorecard.
- The `Plan` workspace now previews the repair plan before approval: score summary, first blocker, ordered expandable steps, and the approval gate.

Verification passed locally and in production: `npm run check` (`44/44` tests), `bash verify_package.sh`, authenticated UI `200`, integrations/provider/context/watch smoke, website/full-audit smoke, and no Cloud Run `ERROR` logs after deploy. Production smoke did not invoke plan approval, so it did not send an external Slack message.

Revision `adlume-vision-mvp-00021-q6n` included the connector-routing, connector UX, context, task queue, and watch-loop fixes:

- Slack OAuth completion now returns to the main screen with `?slack=connected`, not `#connect`.
- First-screen Google Ads and Meta Ads clicks always start the Flyweel connector handoff/manage flow, even if provider readiness already says the workspace has readable data.
- Flyweel `already connected` returns now land on `/?ads=meta_connected` or `/?ads=google_connected`, not the integrations hash route.
- First-screen connector cards no longer show misleading `Connect account` / connected-status microcopy.
- Google/Meta connector handoff supports JSON mode so already-connected responses can refresh local state without a full-page reload.
- The result screen now has sidebar navigation for `Audit`, `Plan`, `Integrations`, and `Context`.
- `GET /api/context` returns generated or saved company context and anomaly flags.
- `/api/tasks/update` and `/api/watch/run` are deployed for operator task state and read-only watch reports.
- Missing audit/approval state now returns `404` instead of a generic `500`.

Verification passed locally and in production: `npm run check` (`42/42` tests), `bash verify_package.sh`, authenticated UI `200`, integrations/provider/context/plan/watch smoke, invalid task update `404`, and no Cloud Run `ERROR` logs after deploy. The current Flyweel workspace already has Google/Meta connected, so those providers cannot replay a true fresh OAuth screen unless Flyweel provides disconnect/revoke or a clean workspace is used.

## Current Build

- Production 2026-05-19 handoff build:
  - `DEV_TICKET_SET_MAY_MVP.md` is the GitHub handoff ticket set.
  - `board_status` persists task board state across refreshes.
  - `/api/tasks/run` moves Lumy work through `start` and `finish`.
  - Task cards are lightweight; explanations live in the task modal.
  - Verification passed: `npm run check` (`81/81` tests), desktop/mobile browser QA, no console errors.
  - Deployment status: deployed to Cloud Run revision `adlume-vision-mvp-00038-6hx`. No Slack send, provider mutation, tester reset, or ad-account write was performed during smoke.

- Added `docs/AUDIT_CONTRACT.md` as the minimum private-demo audit standard.
- Added `audit_contract_v0` normalization to every audit output: `source_coverage`, `findings`, evidence, confidence, missing proof, and max 3 repair tasks.
- Updated the LLM audit prompt so every strong conclusion needs evidence or a missing-proof label. CPA/ROAS/scale decisions remain blocked when conversion mapping is unvalidated.
- Removed Slack notification from the audit task contract; Slack stays an automatic side effect after plan approval.
- Reworked the audit result into a compact 1-100 scorecard with per-source scores for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`.
- Replaced the source table with drill-down tabs and expandable sections. Website now includes checks like first impression, conversion path, SEO basics, speed/technical proof, and trust; ads and analytics sources expose their own proof checks.
- Removed the redundant audit header and duplicate score copy. Score bands now use levels instead of `blocked` wording.
- Kept `Ask Lumy` visible as a floating action without auto-opening the chat panel over the first audit view.
- Added a `Go to plan` CTA under the scorecard.
- Reworked the `Plan` workspace into a previewable repair plan with score summary, first blocker, expandable steps, and an approval gate.
- Added `/api/context`:
  - `GET /api/context?audit_id=...` returns generated or saved decision context.
  - `POST /api/context` saves `user_notes` and edited answers for that audit.
- Added result-screen sidebar navigation: `Audit`, `Plan`, `Integrations`, and `Context`.
- Added `Company context` as its own workspace section. It is not a Website/Ads/GTM/GA4 source tab and it is not shown first after `Run audit`.
- Added a result-screen `Integrations` section so users can return to connector status and provider handoff after an audit.
- Added editable company questions: offer, persona, USP, primary conversion, pricing, market, channels, budget, campaign focus, tracking stack, proof, and approval constraints.
- Added deterministic anomaly flags for spend with unvalidated conversions, zero conversions, concentrated spend, missing requested proof, invisible tracking, and CTA-without-form checks.
- Cleaned company-context inference so raw rendered-source artifacts are not treated as client facts.
- Added a local task queue: plan approval creates task state, and individual tasks can be approved, blocked, or marked done in the panel.
- Added Slack task commands: `approve task 01`, `block task 02`, `done task 01`, `status`, and `watch`.
- Added `/api/watch/run`, a read-only operator check that combines anomalies, missing company facts, task queue state, and Slack readiness without changing campaigns.
- Upgraded the plan-approval Slack report generator to include the first anomaly and first missing-proof item.
- Plan approval now auto-saves generated company context, so users do not need a separate save click for Lumy to preserve company memory.
- Added Slack text approval: `approve latest` or `approve <audit_id>` uses the same approval path as the panel button.
- Verification: `npm run check` (`44/44` tests), `bash verify_package.sh`, local `GET /api/context`, local `POST /api/context`, local `audit -> approve plan -> approve task -> watch` smoke, and local audit-contract API smoke.
- Production runs revision `adlume-vision-mvp-00022-mbv` with `Audit Contract v0`, scorecard UI, and plan preview deployed.

## Run Locally

Use any free port. Port `5207` may still be occupied by an old local run.

```bash
npm install --cache /tmp/adlume-npm-cache
PORT=5208 npm run dev
```

To test Flyweel MCP locally without pasting secrets:

```bash
PORT=5209 npm run dev:flyweel
```

This reads `.mcp.local.json` from the Biznes workspace, sets `LUMY_FLYWEEL_MCP_URL` and `LUMY_FLYWEEL_API_KEY` only for the local Node process, and does not print the key.

Open:

```text
http://127.0.0.1:5208/
```

Default test URL:

```text
https://adlume.co
```

## LLM Config

Local `.env` can use:

```text
LUMY_LLM_PROVIDER=auto
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
```

Without an LLM key the demo still runs with heuristic fallback.

## Slack

Cloud Run uses product-like Slack OAuth + Events API. See `SLACK_SETUP.md`.

Useful Slack test:

```text
audit https://adlume.co
```

The setup/integration screen remains available as the direct fallback route `/#connect`, but it is no longer exposed from the first-screen top bar. Non-configured tools use local selected state; Slack uses real OAuth when configured.

## Flyweel Provider

Production uses direct remote Flyweel MCP HTTP:

```text
LUMY_ADS_PROVIDER=auto
LUMY_FLYWEEL_MCP_URL=https://api.flyweel.co/functions/v1/mcp-server/mcp
LUMY_FLYWEEL_API_KEY=<Secret Manager: adlume-vision-flyweel-api-key>
LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=false
```

Local runtime can still use a tiny bridge if direct remote MCP is not desired:

```bash
LUMY_FLYWEEL_BRIDGE_TOKEN=local-dev-token node scripts/flyweel_mcp_bridge.mjs
```

Then run the MVP with:

```text
LUMY_ADS_PROVIDER=flyweel
LUMY_FLYWEEL_BRIDGE_URL=http://127.0.0.1:8787/query_metrics
LUMY_FLYWEEL_BRIDGE_TOKEN=local-dev-token
```

The bridge delegates to the existing `scripts/run_flyweel_mcp.sh` runner unless `LUMY_FLYWEEL_MCP_COMMAND` is set. Do not add or rotate provider secrets without explicit approval.

Local private-tester readiness endpoint:

```text
GET /api/integrations/status
```

Expected current `npm run dev:flyweel` shape:

- `website.readable=true`
- `ads.full_audit_ready=true`
- `ads.readable_sources=["Meta Ads"]`
- `ads.providers.meta_ads.connected=true`
- `ads.providers.meta_ads.selected_account_count=4`
- `ads.providers.google_ads.connected=false`

This endpoint is read-only. It must not trigger OAuth, account selection, sync jobs, or ad-account writes.

## Demo Narrative

1. Enter a company website.
2. Lumy pulls real public website data.
3. Lumy turns the scan into an audit and proposed task plan.
4. Ask Lumy why a task is first or what data is missing.
5. Approve the plan.
6. Lumy creates artifacts, records the decision, and posts or flags Slack status.

## Session Handoff - 2026-05-12

Safe to close the session here. There is no unfinished destructive/cloud action in progress.

Closed this session:

- Added local `/api/integrations/status` readiness for Website, Slack, Google Ads, and Meta Ads.
- Extended the Flyweel remote MCP client to read setup/status/account state through read-only tools.
- Local `npm run dev:flyweel` smoke confirms Meta Ads is connected/readable with 4 selected accounts; Google Ads needs OAuth.
- The first screen now unlocks `Run full audit` from real readable ads status instead of manual card selection.
- The result next step is now `Approve plan`; one click creates task artifacts and attempts Slack notification. Local `dev:flyweel` shows Slack as waiting because OAuth is not configured locally.
- Deployed revision `adlume-vision-mvp-00017-p85` to production after explicit approval.
- Production smoke confirms Meta Ads readiness, Google Ads OAuth handoff, approval artifacts, Slack status send, and `audit_id` plan restore.
- Fixed the next local bug: fresh sessions no longer inherit runtime-connected Meta/Slack UI state, Flyweel ads connect now has an OAuth handoff endpoint, and Slack approval links now carry `audit_id` into `#implementation`.
- Added a self-service tester `Reset` control: it clears browser connector state and app-side Slack installation, while ads reset remains local-only because Flyweel does not expose provider disconnect/revoke.
- Deployed revision `adlume-vision-mvp-00018-g49` with the connector-routing hotfix after explicit approval.
- Deployed revision `adlume-vision-mvp-00019-grc` with the connector UX polish after explicit approval.
- `npm run check` passes with 32 tests.

Open loops:

1. Meta CPA/ROAS remains intentionally guarded until event mapping is validated; do not set `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true` without a separate proof.
2. Local ports may be occupied by old Node processes from testing. Use a fresh port if needed, for example `PORT=5214 npm run dev:flyweel`.
3. Browser visual QA is still blocked in this sandbox by macOS Chromium permission errors; manual browser review is the fallback.

## Next Session

Recommended order:

1. Have the private tester run the prod URL end to end: demo token, `Reset`, connect Google/Meta/Slack, `Run full audit`, `Approve plan`, and Slack receipt.
2. If testing locally, run `PORT=5214 npm run dev:flyweel` and open `http://127.0.0.1:5214/`.
3. Decide whether Meta needs a clean Flyweel workspace for a truly fresh OAuth demo; the current Flyweel workspace already has Meta connected, so its connect tool returns "already connected".
4. Later, validate Meta event mapping before enabling `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true`.
5. Do not add provider write tools until a separate approval gate exists.
