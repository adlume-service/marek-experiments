# Changelog

## 2026-05-23 - Production deploy: mock ads Slack thread copy hotfix

- Deployed commit `2b9e38a` to Cloud Run revision `adlume-vision-mvp-00066-gfx`; revision `00066-gfx` is serving `100%` traffic in `adlume-prod/europe-central2`.
- Tightened Slack audit thread copy for the communication-first mock: Google Ads / Meta Ads scorecard rows from mock mode are no longer presented as real account findings, and the thread now uses one transparent `Google Ads / Meta Ads` handoff note instead of separate fake provider sections.
- Added regression coverage so mock Google/Meta Slack output does not leak `Open connector`, raw missing-provider English, Pipeboard copy, `No readable account`, or wording that implies real ad-account evidence.
- Controlled production full-audit Slack retest `adlume-co-1779541753027` for `https://adlume.co/` returned `provider_data_status=requested_not_connected`, Google Ads + Meta Ads `mock_ads_handoff`, and `operator_notification.thread_replies.sent=5/5`.
- Production smoke verified public dashboard gate `401`, public `GET /api/health` `200`, authenticated dashboard `200`, private-tester Slack `Ready`, Google/Meta connect JSON returning `mock_pending_implementation` with no external URL, revision `Ready`, `100%` traffic, and no Cloud Logging `ERROR` entries for revision `00066-gfx`.
- No provider write, ad-account mutation, campaign activation, budget change, GTM write, GTM publish, tracking change, Secret Manager value change, paid Pipeboard/Pipedream/AdWeave/Flyweel call, or standalone IAM change was performed; the only external message was the approved controlled Slack retest.

## 2026-05-23 - Production deploy: communication-first ads handoff mock

- Deployed commit `9b6bfb4` to Cloud Run revision `adlume-vision-mvp-00065-bfv`; revision `00065-bfv` is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped the communication-first ads mock/handoff mode: production now has `LUMY_ADS_PROVIDER=mock`, `LUMY_ADS_CONNECT_MODE=mock`, `LUMY_META_CONNECT_AUTH_PROVIDER=mock`, and `LUMY_GOOGLE_CONNECT_AUTH_PROVIDER=mock`.
- Production smoke verified public dashboard gate `401`, public `GET /api/health` `200`, authenticated dashboard `200`, `/api/integrations/status` with `ads_auth_provider=mock_handoff`, and Google Ads / Meta Ads connect JSON returning `mock_pending_implementation` with no external Pipeboard URL.
- Cloud Logging check found no `ERROR` entries for revision `00065-bfv` after deploy.
- No Slack send, audit run, provider write, ad-account mutation, campaign activation, budget change, GTM write, GTM publish, tracking change, Secret Manager value change, paid Pipeboard/Pipedream/AdWeave/Flyweel call, or standalone IAM change was performed; Cloud Run deploy reused the existing allow-unauthenticated deployment path.

## 2026-05-23 - Local: communication-first ads handoff mock

- Froze the user-facing Pipeboard connector path for the MVP and added `LUMY_ADS_CONNECT_MODE=mock` / `LUMY_ADS_PROVIDER=mock` support for Google Ads and Meta Ads.
- Dashboard Google Ads / Meta Ads rows now show a handoff/mock state instead of sending testers into Pipeboard. Clicking them stays in Lumy and explains that the real connector is an implementation task.
- Provider evidence in mock mode returns explicit `mock_ads_handoff` missing-data items and does not call Pipeboard, Pipedream, AdWeave, Flyweel, or live ad APIs.
- Updated the deploy script default so the next approved Cloud Run deploy keeps ads connectors in mock/handoff mode unless an operator explicitly overrides it.
- Local only: no Cloud Run deploy, Slack send, provider write, paid provider call, GTM publish, tracking change, budget change, IAM change, or Secret Manager change was performed.

## 2026-05-22 - Production deploy: Pipeboard connector handoff UX hotfix

- Deployed commit `adb1959` to Cloud Run revision `adlume-vision-mvp-00064-pxv`; revision `00064-pxv` is serving `100%` traffic in `adlume-prod/europe-central2`.
- Fixed the live dashboard connect flow for Pipeboard-managed Google Ads / Meta Ads sources. Clicking connect now returns an explicit `configured_externally` handoff with `external_url=https://mcp.pipeboard.co/auth/signin` instead of the dead `Connector did not return an authorization action` toast.
- Post-deploy smoke verified public dashboard gate `401`, public `/api/health` `200`, authenticated dashboard `200`, revision `Ready`, `100%` traffic, strict Pipeboard provider status, cookie-based connect handoff for Google Ads and Meta Ads, and no Cloud Logging `ERROR` entries for revision `00064-pxv`.
- No Slack send, provider write, ad-account mutation, campaign activation, budget change, GTM write, GTM publish, tracking change, IAM change, Secret Manager change, or paid action was performed; Cloud Run deploy reused the existing deploy script.

## 2026-05-22 - Local: Pipeboard connector handoff UX hotfix

- Fixed the dashboard connect flow for externally managed Pipeboard connectors: Google Ads / Meta Ads no longer throw `Connector did not return an authorization action` when the backend correctly returns `configured_externally`.
- Added an explicit Pipeboard handoff URL (`https://mcp.pipeboard.co/auth/signin`, overridable with `LUMY_PIPEBOARD_CONNECT_URL`) and deployed-script env support so tester clicks can open Pipeboard instead of dead-ending in Lumy.
- Updated the dashboard integration row copy/action for Pipeboard-managed ads sources so the user sees the real next step: reconnect or select the account in Pipeboard.
- Added regression coverage for managed external connector payloads and the frontend handling path.
- Verification: `npm run check` passed with `138/138` tests.
- Local only: no Cloud Run deploy, Slack send, provider write, GTM publish, tracking change, budget change, IAM change, or Secret Manager change was performed.

## 2026-05-22 - Production deploy: strict Pipeboard runtime proof

- Deployed strict Pipeboard default commit `d3b829e` to Cloud Run revision `adlume-vision-mvp-00062-bdh`, then deployed Pipeboard null-row/isolation hotfix commit `4c967c0` to revision `adlume-vision-mvp-00063-m7f`; revision `00063-m7f` is serving `100%` traffic in `adlume-prod/europe-central2`.
- Runtime `/api/providers/status` now reports `active_ads_provider.requested=pipeboard`, `order=pipeboard`, and `forced=true` when deployed with `LUMY_ENABLE_PIPEBOARD_ADS=true`, so the pilot no longer silently falls back to Flyweel/AdWeave/Pipedream evidence.
- Controlled full-audit Slack test `adlume-co-1779471781426` on revision `00062-bdh` sent `6/6` thread replies and exposed a strict Pipeboard adapter bug: empty MCP account rows crashed account selection with `Cannot read properties of null (reading 'id')`.
- Controlled full-audit Slack retest `adlume-co-1779472181722` on revision `00063-m7f` sent `6/6` thread replies, did not fall back to Flyweel, and now reports the real blocker: Pipeboard returned no readable Google Ads customers and no readable Meta ad accounts in production runtime.
- Post-hotfix smoke verified public dashboard gate `401`, public `/api/health` `200`, authenticated dashboard `200`, revision `Ready`, `100%` traffic, private-tester Slack `Ready`, strict Pipeboard provider status, and no Cloud Logging `ERROR` entries for revision `00063-m7f`.
- No provider write, ad-account mutation, campaign activation, budget change, GTM write, GTM publish, tracking change, standalone IAM change, Secret Manager change, paid action, approval-command smoke, or tester reset was performed; Cloud Run deploy reused the existing deploy script.

## 2026-05-22 - Local: Pipeboard strict runtime null-row hotfix

- Fixed Pipeboard account/customer selection so empty `null` rows from MCP payloads no longer crash the read-only adapter with `Cannot read properties of null (reading 'id')`.
- Changed Pipeboard provider evidence collection to isolate Google Ads and Meta Ads reads per provider, so a Google customer-selection failure does not incorrectly mark Meta Ads as failed.
- Added regression coverage for strict Pipeboard mode with an empty Google customer row and a valid Meta account row.
- Verification: `node --test tests/slack-url.test.mjs` passed with `108/108` tests; `npm run check` passed with `136/136` tests.
- Local only: no Cloud Run deploy, Slack send, provider write, GTM publish, tracking change, budget change, IAM change, or Secret Manager change was performed in this patch.

## 2026-05-22 - Local: Pipeboard strict deploy default

- Changed the Cloud Run deploy script so `LUMY_ENABLE_PIPEBOARD_ADS=true` now defaults `LUMY_ADS_PROVIDER=pipeboard` instead of leaving runtime evidence in `auto` mode.
- This keeps the next Pipeboard-enabled production deploy from silently falling through to Flyweel/AdWeave/Pipedream evidence when the pilot requirement is strict Pipeboard source-of-truth.
- Operators can still opt into fallback mode explicitly by running the deploy with `LUMY_ADS_PROVIDER=auto`.
- Verification: `node --test tests/slack-url.test.mjs` passed with `107/107` tests, including a regression check that the deploy script no longer hardcodes `LUMY_ADS_PROVIDER=auto` for Pipeboard-enabled deploys; `bash -n scripts/deploy_cloud_run_with_slack.sh` passed.
- Local only: no Cloud Run deploy, Slack send, provider write, GTM publish, tracking change, budget change, IAM change, or Secret Manager change was performed.

## 2026-05-22 - Production deploy: Slack conversion mapping confirmation loop

- Deployed conversion-mapping confirmation commit `c94718f` to Cloud Run revision `adlume-vision-mvp-00060-9w8`, then deployed readiness hotfix commit `a230dbd` to revision `adlume-vision-mvp-00061-5j4`; revision `00061-5j4` is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped a read-only conversion-mapping confirmation loop: a Slack thread reply such as `CompleteRegistration = lead` is parsed, saved to the audit context, reflected in `/api/context`, and recalculates `conversion_mapping_status` to `validated` without changing GTM, Meta Ads, Google Ads, campaigns, budgets, or tracking.
- Added `POST /api/conversion-mapping/confirm` for the same local-context-only confirmation path outside Slack.
- Fixed `/api/integrations/status` so it can mark ads readiness from the latest read-only runtime evidence, even when the latest audit used a managed fallback adapter instead of the connector-state readiness probe.
- Controlled production full-audit Slack test `adlume-co-1779469039669` for `https://adlume.co/` returned score `32`, `2` proposed tasks, `operator_notification.thread_replies.sent=6/6`, candidate event `CompleteRegistration`, and no external-write task.
- Controlled signed Slack Events test in the audit thread returned `200 ok`; Lumy replied in the same Slack thread with: `Git, zapisuję to w kontekście audytu: CompleteRegistration = lead.`
- Post-test verification confirmed `conversion_mapping_status.status=validated`, candidate confidence `confirmed`, `blocked_decisions=0`, and `/api/context` has `primary_conversion=lead` plus `meta_event_mapping=Confirmed: CompleteRegistration = lead`.
- Post-hotfix smoke verified public dashboard gate `401`, public `/api/health` `200`, authenticated dashboard `200`, revision `Ready`, `100%` traffic, private-tester Slack `Ready`, `/api/integrations/status` `private_tester_workflow_ready=true`, Google Ads + Meta Ads readable from latest runtime evidence, and no Cloud Logging `ERROR` entries for revision `00061-5j4`.
- No provider write, ad-account mutation, campaign activation, budget change, GTM write, GTM publish, tracking change, standalone IAM change, Secret Manager change, paid action, approval-command smoke, or tester reset was performed; Cloud Run deploy reused the existing deploy script.

## 2026-05-22 - Production deploy: conversion mapping pilot gate and Slack thread cleanup

- Deployed conversion-mapping pilot commits `610fb4a` and `66c8f41` to Cloud Run revision `adlume-vision-mvp-00059-bxg`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped deterministic `conversion_mapping_status` in the audit contract so pilot runs expose the candidate conversion event, missing proof, blocked CPA/ROAS/scale decisions, and next validation checklist.
- Tightened the Slack audit thread formatter after the first production test on revision `adlume-vision-mvp-00058-s9n` exposed a raw provider field and duplicated safety line in the final thread reply.
- Controlled full-audit Slack retest `adlume-co-1779466842782` for `https://adlume.co/` returned score `32`, `2` proposed tasks, Google Ads + Meta Ads provider evidence through Pipeboard, and `operator_notification.thread_replies.sent=6/6`.
- Slack quality check passed on the retest: measurement status is present, the candidate event `CompleteRegistration` is clearly treated as a hypothesis, CPA/ROAS/scale are blocked until mapping validation, no raw fields such as `meta_ads.account_scope_validation` reached Slack, and the safety line appears only once in the main message.
- Verification: `npm run check` passed with `130/130` tests before deploy; post-deploy smoke verified public dashboard gate `401`, public `/api/health` `200`, authenticated dashboard `200`, `/api/providers/status` `200`, `/api/integrations/status` `200`, private-tester Slack `Ready`, revision `Ready`, `100%` traffic, and no Cloud Logging `ERROR` entries after the Slack retest.
- No `dawaj` / approval smoke, provider write, ad-account mutation, campaign activation, budget change, GTM write, GTM publish, tracking change, standalone IAM change, Secret Manager change, or paid action was performed; deployment used the existing Cloud Run deploy script.

## 2026-05-22 - Local: conversion mapping pilot quality gate

- Added deterministic `conversion_mapping_status` to the audit contract so one-client pilot runs show the current event-mapping state, candidate event, missing proof, blocked efficiency decisions, and validation checklist.
- Added the mapping status to pilot review summaries and pilot audit reports, so the next quality gate can judge whether Lumy is safe to discuss CPA/ROAS/scale.
- Tightened Slack thread detail output with a short measurement-status line instead of relying only on raw missing fields.
- Verification: `node --test tests/slack-url.test.mjs tests/pilot-review.test.mjs tests/pilot-audit-run.test.mjs` passed with `108/108` tests; `npm run check` passed with `130/130` tests.
- Local only: no Cloud Run deploy, Slack send, provider write, GTM publish, tracking change, budget change, IAM change, or Secret Manager change was performed.

## 2026-05-22 - Production deploy: Slack voice gate and fast thread replies

- Deployed Slack voice-gate commits `470937b` and `c2227b0` to Cloud Run revision `adlume-vision-mvp-00057-4pv`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped the contextual Slack safety-line gate: low-risk audit-thread answers such as headline, hero, copy, and communication examples no longer repeat the budget/campaign/tracking warning, while action-risk topics still keep that boundary.
- Changed no-URL Slack thread replies and simple Slack commands to finish before the Slack Events `200 ok` acknowledgement; URL-triggered audits remain async to avoid Slack timeouts.
- Intermediate revision `adlume-vision-mvp-00056-47l` was superseded because the signed Slack Events endpoint returned `200 ok`, but no new Slack reply landed in the thread, consistent with post-ack background work being cut off.
- Verification: `node --test tests/slack-url.test.mjs` passed with `101/101` Slack tests; `npm run check` passed with `129/129` tests.
- Post-deploy smoke verified public dashboard gate `401`, public `/api/health` `200`, authenticated dashboard `200`, `/api/providers/status` `200`, `/api/integrations/status` `200`, private-tester Slack `Ready`, revision `Ready`, `100%` traffic, and no Cloud Logging `ERROR` entries.
- Controlled signed Slack Events test on the approved tester workspace returned `200 ok`; the latest Lumy reply landed in the same audit thread with a concrete headline recommendation and without the safety line or command-bot language.
- No `dawaj` / approval smoke, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, tracking change, standalone IAM change, Secret Manager change, or provider write was performed; deployment used the existing Cloud Run deploy script.

## 2026-05-22 - Local: Slack voice safety-line gate

- Added a contextual Slack voice gate so Lumy no longer appends the budget/campaign/tracking safety line to low-risk audit-thread answers such as headline, hero, copy, and communication examples.
- Kept the same safety boundary for action-risk topics such as tracking, GTM, budget, campaign, approval, scaling, publish/write, and task/queue contexts.
- Changed fast Slack Events handling so no-URL thread replies and simple Slack commands finish before the `200 ok` acknowledgement; URL-triggered audits stay async to avoid Slack timeouts.
- Added regression coverage for the exact live-feedback case: a headline suggestion now stays focused on the answer, while a tracking/GTM question still keeps the safety boundary.
- Verification: `node --test tests/slack-url.test.mjs` passed with `101/101` Slack tests; `npm run check` passed with `129/129` tests.
- Local only: no Cloud Run deploy, Slack send, ad-account mutation, activation, budget change, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed.

## 2026-05-22 - Production deploy: Slack thread replies and concrete audit answers

- Deployed Slack thread-reply hotfix commits `74fd175` and `199ff6c` to Cloud Run revision `adlume-vision-mvp-00055-d7l`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Fixed Slack replies inside Lumy's audit threads: direct thread messages and Slack `message_replied` events are normalized, the latest human reply can be loaded through `conversations.replies`, and Lumy replies back in the original thread via `thread_ts`.
- Questions inside an audit thread without a URL now use the audit-context answer path instead of falling through to `Podeślij adres strony...`.
- Headline/hero/copy questions now prefer a concrete Polish artifact over a generic LLM answer; the controlled test response included `Wybrałbym taki nagłówek:`, `Lumy pilnuje Twoich reklam i mówi Ci w Slacku`, and `Dlaczego tak:`.
- Intermediate revision `adlume-vision-mvp-00054-cc9` was technically valid for same-thread replies, but the controlled Slack test exposed answer-quality drift toward a generic explanation. It was superseded by `adlume-vision-mvp-00055-d7l` before closing the deploy.
- Verification: `npm run check` passed with `127/127` tests, `bash verify_package.sh` passed, public dashboard gate returned `401`, public `/api/health` returned `200`, authenticated dashboard returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00055-d7l` is `Ready`, receives `100%` traffic, and Cloud Logging returned no `ERROR` entries for the new revision after the Slack test.
- Controlled signed Slack Events test on the approved tester workspace returned `200 ok` and the latest Lumy reply landed in the same audit thread.
- No `dawaj` / approval smoke, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this deploy.

## 2026-05-22 - Local: Slack thread reply handler hotfix

- Fixed the Slack Events path for user replies inside Lumy's audit threads. Thread replies are now normalized before command parsing, `message_replied` events can load the latest human reply through `conversations.replies`, and Lumy replies back in the same Slack thread via `thread_ts`.
- Changed the no-URL fallback inside audit threads from `Podeślij adres strony...` to an audit-context answer path, so questions such as `rozwiń komunikację` or `pokaż przykład dla hero` get a concrete Polish recommendation instead of a new-audit prompt.
- Added a Polish Slack audit-question fallback that can produce practical first-screen, CTA/conversion, and tracking examples while preserving the safety line and avoiding command-bot language; headline/hero/copy questions now prefer this deterministic artifact over a generic LLM answer.
- Verification: `npm run check` passed with `127/127` tests.
- Local only: no Cloud Run deploy, Slack send, ad-account mutation, activation, budget change, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed.

## 2026-05-22 - Production deploy: Polish Slack thread copy hotfix

- Deployed the Polish Slack thread copy hotfix to Cloud Run revision `adlume-vision-mvp-00053-v9v`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped the customer-facing wording fix from the local hotfix: the main audit message now says details are already in the thread, thread replies translate raw audit/provider labels into Polish, and awkward wording such as `bebeszki` / `kubełki` is removed.
- Production controlled full-audit Slack test `adlume-co-1779456052053` for `https://adlume.co/` returned score `32`, `2` proposed tasks, and `operator_notification.thread_replies.sent=6/6` with `failed=0`.
- Verification: `npm run check` passed with `123/123` tests, `bash verify_package.sh` passed, public dashboard gate returned `401`, public `/api/health` returned `200`, authenticated dashboard returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00053-v9v` is `Ready`, receives `100%` traffic, and Cloud Logging returned no `ERROR` entries for the new revision after the Slack test.
- Intermediate revisions `adlume-vision-mvp-00051-8vb` and `adlume-vision-mvp-00052-h5p` were superseded before Slack testing because smoke caught `/api/integrations/status` null-account readiness regressions.
- No `dawaj` / approval smoke, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this deploy.

## 2026-05-22 - Local: Polish Slack thread copy hotfix

- Tightened Lumy's Slack audit copy after live tester feedback: the main audit message now says that details are already in the thread instead of offering to expand them later.
- Humanized thread replies so raw audit labels, mixed English/Polish snippets, `efficiency_claims`, `date_range.start_date/end_date`, and other provider-field names are translated into client-readable Polish before reaching Slack.
- Replaced awkward Slack wording such as `bebeszki` and `kubełki` with plain professional language.
- Deduped repeated thread bullets so each topic shows the clearest 1-2 points instead of repeating the same issue.
- Verification: `npm run check` passed with `123/123` tests.
- Local only: no Cloud Run deploy, Slack send, ad-account mutation, activation, budget change, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed.

## 2026-05-22 - Production deploy: Lumy Slack thread details

- Deployed the Slack thread-details runtime to Cloud Run revision `adlume-vision-mvp-00050-7jm`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped the Slack-first message shape: one lightweight main audit message plus grouped thread replies for `Komunikacja / social proof`, `Ścieżka konwersji`, `Tracking`, `Google Ads`, `Meta Ads`, and `Co zrobiłbym najpierw`.
- Production controlled full-audit Slack test `adlume-co-1779453714839` for `https://adlume.co/` returned score `32`, `2` proposed tasks, Google Ads + Meta Ads readable through Pipeboard, and `operator_notification.thread_replies.sent=6/6`.
- Signed Slack Events smoke returned `200 ok` for `co masz na tapecie?` and `czemu?`.
- Verification: `npm run check` passed with `123/123` tests, `bash verify_package.sh` passed, public dashboard gate returned `401`, public `/api/health` returned `200`, authenticated dashboard returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00050-7jm` is `Ready`, receives `100%` traffic, and Cloud Logging returned no `ERROR` entries for the new revision in the post-deploy window.
- `dawaj` / approval smoke was intentionally not run because it would create live approval state.
- No ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this deploy.

## 2026-05-22 - Local: Slack thread details for Lumy audit updates

- Added a local Slack thread model for plan-ready audit notifications: one lightweight main message plus grouped thread replies for `Komunikacja / social proof`, `Ścieżka konwersji`, `Tracking`, `Google Ads`, `Meta Ads`, and `Co zrobiłbym najpierw`.
- Reused the existing audit scorecard, findings, missing-proof, Slack OAuth, and plan-ready notification paths instead of adding a parallel audit or messaging engine.
- Extended Slack posting helpers to support `thread_ts`; successful audit Slack notifications now report thread reply counts in `operator_notification.thread_replies`.
- Added golden-copy coverage so main messages stay light, details move to the thread, command syntax stays out of customer-facing copy, and CPA/ROAS/scale claims remain blocked until conversion mapping is validated.
- Verification: `npm run check` passed with `123/123` tests.
- Local only: no Cloud Run deploy, Slack send, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed.

## 2026-05-22 - Production deploy: Lumy current-work Slack replies

- Deployed source commit `b45eb40` to Cloud Run revision `adlume-vision-mvp-00049-g5t`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped natural Slack replies for questions such as `co masz na tapecie?`, `nad czym pracujesz?`, `czym się zajmujesz?`, and `co teraz robisz?`.
- When there is no approved plan yet, Lumy now falls back to the latest audit and answers with the current bottleneck, business impact, safest next step, grouped background work, and the safety line instead of failing the task-status command.
- Verification: `npm run check` passed with `122/122` tests, `bash verify_package.sh` passed, public dashboard gate returned `401`, public `/api/health` returned `200`, authenticated dashboard returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00049-g5t` is `Ready`, receives `100%` traffic, and Cloud Logging returned no `ERROR` entries for the new revision in the post-deploy window.
- Controlled Slack Events smoke on the approved tester workspace returned `200 ok` for `co masz na tapecie?` and `czemu?`. `dawaj` / approval smoke was intentionally not run because it would create live approval state.
- No ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this deploy.

## 2026-05-22 - Production deploy: Humanized Lumy Slack first messages

- Deployed source commit `4d7891b` to Cloud Run revision `adlume-vision-mvp-00048-mq7`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped humanized Lumy Slack onboarding and first-audit copy: Lumy now opens like a virtual performance manager and no longer leads customer-facing proactive messages with command syntax such as `approve latest`, `why`, or `co masz w kolejce?`.
- Added natural approval parsing for phrases such as `dawaj`, `OK, działaj`, `brzmi dobrze`, and `możesz działać`, while keeping explicit commands as backwards-compatible operator fallbacks.
- Verification: `npm run check` passed with `121/121` tests, `bash verify_package.sh` passed, public dashboard gate returned `401`, authenticated dashboard returned `200`, `/api/health` returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00048-mq7` is `Ready`, receives `100%` traffic, and Cloud Logging returned no `ERROR` entries for the new revision in the post-deploy window.
- Production readiness still reports Google Ads and Meta Ads readable through `pipeboard_mcp`; Slack OAuth is configured but currently disconnected.
- No Slack send, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this deploy.

## 2026-05-22 - Local: Humanized Lumy Slack first messages

- Reworked Lumy's customer-facing Slack onboarding and first-audit copy so it opens like a human performance manager, not a command bot.
- Removed customer-visible prompts such as `approve latest`, `why`, and `co masz w kolejce?` from proactive messages; those commands remain supported internally/backwards-compatibly.
- Added natural approval parsing for phrases such as `dawaj`, `OK, działaj`, `brzmi dobrze`, and `możesz działać`, plus natural task/watch examples like `dawaj 01` and `sprawdź jeszcze raz`.
- Updated the Slack operating model to make natural language the primary UX and command syntax an operator fallback.
- Verification: `npm run check` passed with `121/121` tests.
- No deploy, Slack send, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this local patch.

## 2026-05-22 - Production deploy: Lumy Slack voice and why control

- Deployed source commit `bd6fcfa` to Cloud Run revision `adlume-vision-mvp-00047-tzh`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped the Lumy Slack communication patch: Marek-style concise operator voice, small-task queue transparency, natural queue commands (`co masz w kolejce?`, `pokaż drobnicę`), and generic `why` / `dlaczego` / `pokaż dowody` evidence control.
- Generic Slack `why` now answers from the latest audit with the selected issue, supporting evidence, missing proof, safest next step, and approval safety line instead of falling through to the audit-URL prompt.
- Verification: `npm run check` passed with `121/121` tests, `bash verify_package.sh` passed, public dashboard gate returned `401`, authenticated dashboard returned `200`, public `/api/health` returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00047-tzh` is `Ready`, and Cloud Logging returned no `ERROR` entries for the new revision in the post-deploy window.
- Production readiness still reports Google Ads and Meta Ads readable through `pipeboard_mcp`; Slack OAuth is configured but currently disconnected, so the next external step remains reconnecting the approved test workspace.
- No Slack send, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, Secret Manager change, or provider write was performed in this deploy.

## 2026-05-22 - Production deploy: Slack-first Pipeboard MVP

- Deployed source commit `cc17a70` to Cloud Run revision `adlume-vision-mvp-00046-6cd`; it is serving `100%` traffic in `adlume-prod/europe-central2`.
- Shipped the Slack-first / communicator-first MVP direction with Pipeboard-first ads evidence: `/api/providers/status` reports ads provider order `pipeboard -> pipedream -> adweave -> flyweel -> direct -> snapshot`.
- Production `/api/integrations/status` now reports both Google Ads and Meta Ads readable through `pipeboard_mcp`: Google Ads selected account `6714478717` / `BF+FRR (Compani)`, Meta Ads selected account `act_370635011704123` / `Firmowy Rajd Rowerowy`.
- Production `/api/integrations/connect?provider=google&mode=json` and `provider=meta` return `auth_provider=pipeboard`, `source=pipeboard_mcp`, and `write_policy=read_only_mcp_no_external_writes`; no Pipedream handoff is used for the Pipeboard-ready path.
- Production full-audit smoke `adlume-co-1779442006768` for `https://adlume.co` with Google Ads + Meta Ads and `notify_slack=false` returned `audit_contract_v1`, score `32`, `2` tasks, quality `pass`, `watch_status=needs_attention`, and no external-write task.
- Verification: public dashboard gate returned `401`, public `/api/health` returned `200`, authenticated dashboard returned `200`, `/api/providers/status` returned `200`, `/api/integrations/status` returned `200`, revision `adlume-vision-mvp-00046-6cd` is `Ready`, and Cloud Logging returned no `ERROR` entries for the new revision in the post-deploy window.
- No Slack send, ad-account mutation, activation, budget change, paid checkout, GTM write, GTM publish, IAM change, or Secret Manager change was performed in this deploy.

## 2026-05-22 - Production deploy: Pipeboard Meta runtime enabled

- Created GCP Secret Manager secret `adlume-vision-pipeboard-mcp-api-token` with version `1` from the local gitignored Pipeboard API key; the secret value was not printed.
- Granted Cloud Run runtime service account `697835143971-compute@developer.gserviceaccount.com` `roles/secretmanager.secretAccessor` only on the new Pipeboard secret after the first deploy attempt failed at revision creation due missing secret access.
- Deployed Cloud Run revision `adlume-vision-mvp-00045-ft2`, now serving `100%` traffic.
- Production `/api/providers/status` now reports ads provider order `pipedream -> pipeboard -> adweave -> flyweel -> direct -> snapshot` and `pipeboard_ads_mcp` as configured/runtime available with read tools only.
- Production `/api/integrations/status` now reports Meta Ads `auth_provider=pipeboard`, `source=pipeboard_mcp`, `readable=true`, selected account `act_370635011704123` / `Firmowy Rajd Rowerowy`. Google Ads remains Pipedream and not connected for the current tester.
- Verification: authenticated `/api/health` returned `ok=true`, Firestore storage and OpenAI runtime; revision `adlume-vision-mvp-00045-ft2` is `Ready`; Cloud Logging returned no `ERROR` entries for the new revision in the post-deploy window.
- No Slack send, ad-account mutation, activation, budget change, paid checkout, GTM write, or GTM publish was performed.

## 2026-05-22 - Local: Pipeboard full-audit predeploy pass

- Ran a local full audit for `https://adlume.co` with `LUMY_ADS_PROVIDER=auto`, Pipedream kept for Google Ads, and Pipeboard selected for Meta before AdWeave/Flyweel.
- Audit `adlume-co-1779435208130` passed the pilot quality gate with score `31`, `2` grouped tasks, no external-write task, and no Slack notification.
- Provider evidence confirmed Meta via `pipeboard_mcp_meta_ads_readonly`: `act_370635011704123`, spend `1140.84`, `91881` impressions, `1388` clicks, `6` conversions, `5` purchases, and `4576.59` conversion value for `2026-05-15` to `2026-05-21`.
- Google Ads stayed unavailable locally because the current tester has no connected Pipedream Google Ads account; this is reported as missing data and no fallback claim is made.
- Fixed evidence hygiene so a Pipedream Google failure no longer creates a false Meta missing-data row when Pipeboard Meta evidence is available.
- Added deployment-script support for `adlume-vision-pipeboard-mcp-api-token` behind `LUMY_ENABLE_PIPEBOARD_ADS=true`, with secret validation and Pipeboard MCP endpoint envs.
- No Cloud Run deploy, GCP secret write, Slack send, provider mutation, activation, budget change, paid checkout, or GTM publish was performed in this step.

## 2026-05-22 - Local: Pipeboard Meta read adapter wired

- Added Pipeboard to the ads provider strategy as `pipeboard`, ordered before AdWeave/Flyweel in auto mode after Pipedream.
- Added a Pipeboard Meta MCP read-only client with an allowlist for `get_ad_accounts`, `get_campaigns`, `get_ads`, `get_adsets`, `get_insights`, and `bulk_get_insights`; mutating tools remain blocked by default.
- Mapped Pipeboard Meta account, account-level insights, campaign-level insights, `purchase_conversions`, and `purchase_conversion_value` into the existing provider evidence shape with CPA/ROAS claims still blocked until conversion mapping is validated.
- Updated integration readiness and provider status so local Meta can report `auth_provider=pipeboard` / `source=pipeboard_mcp`; tokenized MCP URLs are redacted in status output.
- Live local smoke through the saved gitignored Pipeboard env returned `act_370635011704123` / `Firmowy Rajd Rowerowy`, date range `2026-05-15` to `2026-05-21`, spend `1140.84`, `91881` impressions, `1388` clicks, `6` conversions, `5` purchases, and `4576.59` conversion value.
- Verification: `npm run check` passed with `116/116` tests.
- No Cloud Run deploy, production secret write, Slack send, ad mutation, activation, budget change, paid checkout, or GTM publish was performed.

## 2026-05-22 - Local: Pipeboard Meta claim release verified

- Retested Pipeboard Meta MCP after Pipeboard support released the stale claim on `act_370635011704123`.
- Read-only smoke now passes for Meta: `get_ad_accounts` returns `act_370635011704123` / `Firmowy Rajd Rowerowy`, `bulk_get_insights` returns `last_7d` account metrics, campaign-level metrics, and `get_campaigns` returns campaign rows.
- Verified account-level `last_7d` sample: `1140.84` spend, `91880` impressions, `1388` clicks, CTR `1.510666`, CPC `0.821931`, and `5` purchase actions for `2026-05-15` to `2026-05-21`.
- Verified campaign-level `last_7d` sample: `NBF Sales - Consolidated` spend `844.31`, `1177` clicks; `MD / PUR / FRRuuu` spend `296.53`, `211` clicks.
- Safety: read-only only (`initialize`, `tools/list`, `get_ad_accounts`, `bulk_get_insights`, `get_campaigns`); no write, mutate, pause, enable, budget, Slack send, deploy, or production secret change.
- Decision update: Pipeboard Meta is now a viable local read-only backend candidate for Lumy on the released FRR account. Production wiring and any write/paused-draft test remain separately approval-gated.

## 2026-05-21 - Local: Pipeboard selected for next Meta + Google Ads MCP smoke

- Selected Pipeboard as the next provider candidate after official Meta MCP backend auth stayed blocked and AdWeave free-tier calls were frozen.
- Added `scripts/pipeboard_mcp_smoke.mjs` and `npm run smoke:pipeboard`.
- The Pipeboard smoke checks Meta and Google MCP endpoints, then with a scoped token will call only `initialize` and `tools/list`.
- No-token smoke passed the expected safety shape: both endpoints returned MCP-only `POST` availability, no tools were called, no external mutations happened, and no token was printed or stored.
- Token smoke passed: Meta Ads listed `93` tools with `47` local write-candidate names; Google Ads listed `60` tools with `33` local write-candidate names.
- After explicit `TAK_PIPEBOARD_READ`, read-only inventory passed: Meta returned `8` ad accounts including `act_1063237829107593` / `Health Being Lab`; Google returned `3` queryable customers including `3035488431` / `Health Being Lab` and `6714478717` / `BF+FRR (Compani)`.
- Saved the Pipeboard API key only to gitignored local `.credentials/pipeboard.env` with mode `600`, then used it for local smokes without printing the value.
- Read-only insights smoke: Meta `get_insights` is blocked for `Health Being Lab` and `Firmowy Rajd Rowerowy` because those ad accounts are linked to a different Pipeboard account; Google `BF+FRR (Compani)` returned live `LAST_30_DAYS` metrics (`7556.84394` PLN cost, `3613` clicks, `25` conversions), while Google `Health Being Lab` returned a valid zero-spend response.
- Saved the tokenized Pipeboard Meta MCP URL only to the same gitignored local `.credentials/pipeboard.env`; `scripts/pipeboard_mcp_smoke.mjs` now redacts sensitive endpoint query params and can authenticate with a token-scoped MCP URL without a Bearer header.
- Tokenized Meta MCP URL smoke: `tools/list` passed with `93` tools and `get_ad_accounts` returned only `act_370635011704123` / `Firmowy Rajd Rowerowy`, matching the single-account Pipeboard AI Reports view. However, backend data reads are still not usable: `get_account_info`, `get_campaigns`, and `get_insights` returned only `success` without rows, and `bulk_get_insights` returned `ad_account_claimed` for the same account. The Pipeboard web UI can show campaign data, but this MCP URL is not yet a usable Lumy backend Meta data path.
- New API key single-account check: after saving a fresh Pipeboard API key from clipboard, the default Meta MCP endpoint listed tools and returned exactly one ad account (`act_370635011704123` / `Firmowy Rajd Rowerowy`), but `bulk_get_insights` still returned `ad_account_claimed`. This makes the "Google Ads consumes the only free account slot" hypothesis unlikely; the blocker is still Pipeboard Meta account ownership/API access for that ad account.
- Added Pipeboard to provider/action status as `selected_next_smoke_auth_required`.
- Not done: no paid checkout, no Slack send, no production secret write, no Cloud Run deploy, and no ad-account mutation.

## 2026-05-21 - Provider decision: official Meta MCP still blocked for Lumy backend

- Re-spiked the official Meta Ads MCP/CLI path without AdWeave calls, Slack sends, ad-account writes, or cloud deploy.
- Official MCP endpoint still returns OAuth protected-resource metadata for `https://mcp.facebook.com/ads` with ads read/write/catalog/business scopes.
- OAuth authorization metadata now exposes a registration endpoint, but backend dynamic client registration with a loopback redirect still returns `invalid_client_metadata: Dynamic registration is not available for this client`.
- Official PyPI `meta-ads` 1.0.1 was installed in an isolated `/private/tmp` Python 3.12 venv for help/auth inspection only. It exposes the expected command surface, but `meta auth` still only supports `status`; real use requires `ACCESS_TOKEN` and `AD_ACCOUNT_ID`.
- Decision: official Meta MCP remains preferred, but only as a manual/pre-registered connector path until Meta provides a backend-safe OAuth bridge for Lumy. AdWeave is frozen as the default fallback because the Compani pilot/debug flow used `26/50` free monthly calls.
- Next provider candidate must support managed OAuth without a custom Meta Developer App, without copied Meta access tokens, and with predictable MVP pricing/call usage.

## 2026-05-21 - Local: Compani pilot quality patch after AdWeave smoke

- Ran the production read-only Compani pilot without Slack send or provider writes. Audit `compani-pl-1779386616480` passed the quality guardrail with score `46`, but showed missing recent Meta performance metrics and too many overlapping tracking tasks.
- Verified AdWeave Meta insights directly: `last_14d` and `last_30d` returned no rows for Compani, while `last_month` returned spend, traffic, and action rows.
- Added a local AdWeave fallback from the requested recent range to a historical range, while marking the evidence as partial and noting that it is historical context, not current performance.
- Tightened source coverage so campaign inventory is not labeled as spend, traffic, or conversion proof unless those metrics are actually present.
- Collapsed overlapping tracking/conversion repair tasks into one `Validate conversion chain` bottleneck task.
- Verification: `npm run check` passed with `112/112` tests; live read-only AdWeave smoke resolved `last_14d -> last_month`, with spend/traffic/conversion fields present and CPA/ROAS still blocked behind mapping validation.
- No cloud deploy, Slack send, ad-account mutation, GTM publish, live spend change, or production task approval was performed.

## 2026-05-21 - Production deploy: AdWeave Meta runtime enabled

- Added valid Secret Manager version `4` for `adlume-vision-adweave-mcp-api-token`; versions `1`, `2`, and `3` remain disabled because they contained non-token payloads. No secret value was printed.
- Deployed Cloud Run revision `adlume-vision-mvp-00043-9gf`, serving 100% traffic.
- Production Meta Ads readiness now uses `auth_provider=adweave` / `source=adweave_mcp`, selected account `act_1063237829107593` (`Health Being Lab` / Compani), `readable=true`, `runtime_error=null`.
- `/api/providers/status` reports AdWeave configured with the read-only allowlist; Flyweel remains configured as fallback.
- Verification: `/api/health` returns `ok=true`, `/api/providers/status` and `/api/integrations/status` return 200 with AdWeave Meta ready, `npm run check` passed with `110/110` tests, and Cloud Run logs for revision `00043-9gf` showed no `ERROR` entries in the post-deploy smoke window.
- No Slack send, ad-account mutation, GTM publish, live spend change, IAM change, or production task approval was performed.

## 2026-05-21 - Production deploy: AdWeave code shipped, runtime fallback kept on Flyweel

- Deployed AdWeave Meta Ads read-only backend code to Cloud Run, then immediately redeployed a safe fallback revision because the GCP AdWeave secret versions created during the interrupted run contained non-token text with non-ASCII characters.
- Current serving revision: `adlume-vision-mvp-00042-jrq`, 100% traffic.
- Production status after fallback: `/api/health` returns `ok=true`, `/api/providers/status` reports AdWeave code available but `configured=false`, and `/api/integrations/status` reports Meta Ads readable through Flyweel.
- Disabled bad Secret Manager versions `1` and `2` for `adlume-vision-adweave-mcp-api-token`; no secret value was printed. Next AdWeave production attempt needs a fresh correct token version and `LUMY_ENABLE_ADWEAVE_META=true` during deploy.
- Verification: revision `00042-jrq` is Ready, 100% traffic, and Cloud Run logs for the revision show no `ERROR` entries in the post-deploy smoke window.
- No Slack send, ad-account mutation, GTM publish, live spend change, IAM broadening beyond the new secret accessor binding, or production audit/task approval was performed.

## 2026-05-21 - Local: AdWeave Meta Ads backend read path

- Wired AdWeave Meta Ads MCP into the existing ads-provider layer as `adweave`, ordered after Pipedream and before Flyweel in auto mode.
- Added a read-only AdWeave MCP client with an allowlist for account, account info, campaign, ad set, ad, and insights tools; mutating tools are blocked by default.
- Mapped AdWeave Meta account/insights payloads into the same provider evidence shape used by Pipedream, Flyweel, direct API, and snapshots.
- Updated integration readiness/provider status so Meta can report `auth_provider=adweave` and surface AdWeave/Meta OAuth errors instead of silently pretending Meta is readable.
- After AdWeave reconnect, read-only smoke listed 8 Meta ad accounts and local Lumy evidence could read Compani / `act_1063237829107593` campaign inventory through AdWeave. The last-14-days insights response was empty, so the adapter now treats that as inventory-only evidence instead of fake zero-spend performance proof.
- Verification: `npm run check` passed with `110/110` tests.
- No cloud deploy, Secret Manager write, Slack send, ad-account mutation, GTM publish, or live spend change was performed.

## 2026-05-21 - Local: low-cost execution stack replay after main update

- Replayed the low-cost execution-provider work on top of the latest `origin/main` AdLume docs, keeping the remote production/taskboard status as authoritative.
- Added the AdLume Action Registry and full guarded GTM adapter surface for reads, writes, previews, version creation, and publish separation.
- Added `npm run smoke:adweave`; after Marek connected AdWeave, the read-only smoke listed 66 Meta Ads tools and executed no tool calls or external mutations.
- Kept AdWeave as a managed OAuth fallback candidate, not a live Lumy backend path yet.
- Verification: `npm run check` passed with `106/106` tests.
- No cloud deploy, Slack send, production secret write, ad-account mutation, GTM publish, or live spend change was performed.

## 2026-05-19 - Production deploy: functional taskboard lifecycle

- Deployed source commit `8067b36` to Cloud Run revision `adlume-vision-mvp-00038-6hx`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Shipped Functional Taskboard v1 to production: persisted `board_status`, `To do` / `In progress` / `Needs action` / `Done` columns, `/api/tasks/run`, lightweight task cards, and task-detail modal context.
- Production smoke: public root returned the expected demo-gate `401 text/html`, public `GET /api/health` returned `200`, and authenticated root returned `200 text/html`.
- Cloud Run revision status is `Ready`, with 100% traffic on `adlume-vision-mvp-00038-6hx`.
- Cloud Run logs for revision `adlume-vision-mvp-00038-6hx` showed no `ERROR` entries in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `81/81` tests and `git diff --check` passed.
- No ad-account writes, Slack message send, Secret Manager write, IAM broadening, tester reset, or production task approval was performed. Cloud Run deploy reapplied the existing unauthenticated service access policy.

## 2026-05-19 - Local: functional taskboard lifecycle

- Added persisted task board states: `to_do`, `in_progress`, `needs_action`, and `done`.
- Added `/api/tasks/run` so the mockup can show Lumy starting and finishing work without relying on browser-only state.
- Kept cards lightweight and task details in the modal; manual `Mark done` and `Hold` actions now also update board state.
- Added board counts under `task_summary.board` for implementation handoff.
- Verification: `npm run check` passed with `81/81` tests; browser QA covered desktop and mobile taskboard views, task modal opening, persisted board counts, no card paragraphs, no console errors, and clean diff whitespace.
- Local only: no Cloud Run deploy, no Slack send, no provider mutation, and no ad-account write.

## 2026-05-18 - Local: mockup workflow and implementation handoff cleanup

- Tightened the post-audit mockup flow around `Select fixes -> Approve -> Lumy prepares -> Review`.
- Added a workflow strip to the Fixes screen so the approval handoff is clear for implementation.
- Reworked approval copy to say that selected fixes create local tasks/artifacts and do not change Google or Meta accounts.
- Reworked the execution board to `To do`, `In progress`, `Needs action`, and `Done`.
- Reduced board cards to title plus actions, moved explanations into a task detail modal, and removed `Prepared output` from board cards.
- Added local UI motion so tasks can move from `To do` to `In progress`, then into `Done` or `Needs action`.
- Updated `DEV_TICKET_SET_MAY_MVP.md` into a current GitHub handoff ticket set for Dawid/Lukasz.
- Local only: no Cloud Run deploy, no Secret Manager write, no Slack send, no provider mutation, and no ad-account write.

## 2026-05-17 - Production deploy: audit PDF export

- Deployed commit `35cc8bc` to Cloud Run revision `adlume-vision-mvp-00037-5lk`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Shipped real `Download PDF` export for audit results through `GET /api/audit/pdf?audit_id=...`.
- Production smoke: public root returned the expected `401`, public `/api/health` returned `200`, authenticated root returned `200`, authenticated `/api/integrations/status` returned `200`, and authenticated audit PDF returned `200 application/pdf` with a valid `%PDF-1.4` header.
- Cloud Run revision status is `Ready`, with 100% traffic on `adlume-vision-mvp-00037-5lk`.
- Cloud Run logs for revision `adlume-vision-mvp-00037-5lk` showed no `ERROR` entries in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `80/80` tests and `git diff --check` passed.
- No ad-account writes, Slack message send, Secret Manager write, tester reset, or production task approval was performed. Cloud Run deploy reapplied the existing unauthenticated service access policy.

## 2026-05-17 - Local: real audit PDF export

- Replaced the `Download PDF` placeholder with a real audit PDF download flow.
- Added `GET /api/audit/pdf?audit_id=...`, which renders the client-facing audit summary, score, source checks, missing proof, fix queue, and safety note.
- Uses Playwright/Chromium for the styled PDF when available, with a valid text-PDF fallback when Chromium is blocked in a local sandbox.
- Updated the frontend button to download the generated PDF blob and show a concise status.
- Added PDF export tests for client-facing content, escaping, and filename behavior.
- Verification: `npm run check` passed with `80/80` tests; local endpoint smoke returned `200 application/pdf` with `%PDF-1.4`.
- No deploy, Slack message, provider mutation, Secret Manager write, IAM change, or ad-account write was performed.

## 2026-05-17 - Production deploy: audit fixes execution board

- Deployed commit `6dcadfd` to Cloud Run revision `adlume-vision-mvp-00036-fj9`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Imported the Adloom audit catalog into the runtime scorecard: Google Ads one-time `117`, Meta Ads one-time `119`, Google Ads recurring `92`, Meta Ads recurring `58`.
- Changed `Fixes` from a renamed plan screen into a concrete failed/review check picker with per-check selection.
- Changed `Fix selected` so it starts the selected work directly and shows a simple `Working` / `Needs you` / `Done` execution board instead of asking for approval again.
- Added the `Download PDF` audit CTA as a placeholder for the client-facing export.
- Production smoke: public `GET /api/health` returned `200`, root with demo token returned `200`, authenticated `/api/integrations/status` returned `200`, and new revision traffic is `100%`.
- Cloud Run logs for revision `adlume-vision-mvp-00036-fj9` showed no `ERROR` entries in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `77/77` tests and `git diff --check` passed.
- No ad-account writes, Slack message send, secret rotation, IAM change, tester reset, or production task approval was performed during this deploy smoke.

## 2026-05-15 - Local: Adloom audit rubric mapped into scorecard

- Imported the four Adloom audit CSVs into `data/audit-task-catalog.json`: Google Ads one-time `117`, Meta Ads one-time `119`, Google Ads recurring `92`, Meta Ads recurring `58`, total `386`.
- Added `scripts/import_audit_task_catalog.mjs` so the catalog can be regenerated from the source CSVs.
- Extended audit checks with `manual_review_required`, `review_mode`, `score_weight`, `catalog_task_id`, `catalog_category`, `cadence`, and `frequency`.
- Changed scorecard scoring to use weighted averages from `Base points` instead of equal check weights.
- Mapped Adloom one-time task categories into Google Ads and Meta Ads source tabs.
- Mapped recurring hygiene checks only when readable campaign evidence exists, such as top campaigns, spend, clicks, or impressions.
- Changed repair-plan generation from single-check tasks to grouped audit-section repair tasks, with up to 5 concise repair sections by default.
- Removed technical `proof` wording from repair-plan task titles and copy; disconnected Google/Meta sources now stay as missing data/connectivity, not fake repair tasks.
- Removed automatic visual highlighting from the first two plan rows so priority is not implied by row order alone.
- Changed the visible workflow from `Plan` to `Fixes`: audit CTA is now `Fix issues`, and `Fixes` lists concrete failed/review checks with per-check selection.
- Changed the approval flow so `Fix selected` starts the selected work directly instead of showing a second approval screen.
- Added a simple execution board with `Working`, `Needs you`, and `Done` states so the user can see what Lumy is doing without verbose output blocks.
- Added a `Download PDF` audit CTA as a placeholder for the client-facing audit export.
- Kept the UI rule simple: only manual checks show `Needs manual review`; API/source-checkable items do not show a technical label.
- Verification: `npm run check` passed with `77/77` tests.
- Deployment status: local only. No Cloud Run deploy, account write, Slack send, or provider mutation was performed.

## 2026-05-15 - Production deploy: native Lumy Slack self-service

- Deployed commit `26b3619` to Cloud Run revision `adlume-vision-mvp-00035-fmp`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Moved the main Slack connector path from Pipedream-managed Slack OAuth back to native Lumy Slack OAuth, while keeping tester-scoped self-service installs.
- Production `/api/integrations/status` now reports `auth_provider=hybrid`, `slack_auth_provider=slack_oauth`, `ads_auth_provider=pipedream`, Google Ads `auth_provider=pipedream`, and Meta Ads `auth_provider=flyweel`.
- Kept Google Ads on Pipedream Connect and Meta Ads on Flyweel; no ad-account write path was enabled.
- Production smoke: authenticated root returned `200`, `GET /api/health` returned `200`, authenticated `/api/integrations/status` returned `200`, and new revision traffic is `100%`.
- Cloud Run logs for revision `adlume-vision-mvp-00035-fmp` showed no `ERROR` entries in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `73/73` tests.
- No Slack message, Slack OAuth connect click, tester reset, ad account write, Secret Manager write, IAM change, or production plan approval was performed during this deploy smoke.

## 2026-05-15 - Local: native Lumy Slack self-service

- Changed the Slack connector direction from Pipedream-managed Slack OAuth to native Lumy Slack OAuth for the main tester path.
- Added tester-scoped Slack OAuth state and tester-scoped Slack installations, plus a Slack workspace-to-tester index for Events API replies.
- Kept Google Ads on Pipedream Connect and Meta Ads on Flyweel; only Slack moved back to the Lumy app identity.
- Updated `/api/integrations/connect?provider=slack&mode=json` to return a Slack OAuth URL for Lumy (`auth_provider=slack_oauth`) instead of a Pipedream Connect link.
- Updated `/api/integrations/status` to report `auth_provider=hybrid`, `slack_auth_provider=slack_oauth`, and `ads_auth_provider=pipedream`.
- Verification: `npm run check` passed with `73/73` tests, and local handoff smoke confirmed Slack authorization host `slack.com` with Lumy scopes.
- Deployment status: local only. No production deploy, Slack message, Secret Manager write, IAM change, tester reset, or ad-account write was performed.

## 2026-05-15 - Production deploy: Slack welcome hotfix

- Deployed commit `26093ac` to Cloud Run revision `adlume-vision-mvp-00034-r5d`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Fixed the Pipedream Slack welcome path so Lumy tries multiple safe Slack targets instead of failing silently after the first target mismatch.
- Added server-side Slack notification outcome logging with sanitized tester hashes and no token/PII output.
- Added per-tester welcome send state so a refresh can retry a missed welcome without spamming duplicate messages after success.
- Updated the frontend to surface Slack welcome send success/failure and to retry once Slack status becomes connected.
- Production smoke: authenticated root returned `200`, `GET /api/health` returned `200`, authenticated `/api/integrations/status` returned `200`, new revision traffic is `100%`, Slack OAuth remains `pipedream_connect`, and Meta Ads remains `auth_provider=flyweel`.
- Cloud Run logs for revision `adlume-vision-mvp-00034-r5d` showed no `ERROR` entries in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `73/73` tests.
- No ad account writes, Slack test message, secret rotation, IAM broadening, tester reset, or production plan approval was performed during this deploy smoke.

## 2026-05-15 - Production deploy: Meta Ads through Flyweel

- Deployed commit `a380d57` to Cloud Run revision `adlume-vision-mvp-00033-655`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Switched the MVP connector path to hybrid mode: Slack and Google Ads stay on Pipedream Connect, while Meta Ads uses Flyweel MCP because Pipedream only exposes the generic `facebook_graph_api` app for Meta.
- Kept direct Meta OAuth as a fallback path, not the first tester flow.
- Added the Slack connected callback notification path and updated Lumy Slack copy to a more casual performance-marketer voice.
- Production smoke: root without demo access returned expected `401`, `GET /api/health` returned `200`, authenticated `/api/integrations/status` returned `200`, Firestore backend is active, Meta Ads reports `auth_provider=flyweel`, `source=flyweel_mcp`, `readable=true`, `selected_account_count=4`, and `full_audit_ready=true`.
- Cloud Run logs for revision `adlume-vision-mvp-00033-655` showed no `ERROR` entries in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `72/72` tests.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, tester reset, production plan approval, or external Slack message was performed during this deploy smoke.

## 2026-05-14 - Production deploy: connector success return

- Deployed commit `7481806` to Cloud Run revision `adlume-vision-mvp-00032-gq9`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Changed successful Pipedream connector redirects for Google Ads, Meta Ads, and Slack to return to the main screen instead of the legacy `#connect` integrations screen. Error redirects still land on `#connect`.
- Added a small success toast such as `Google Ads connected.` after the return URL is consumed.
- Production smoke: `GET /api/health` returned `200`, root without demo access returned expected `401`, `/?ads=google_connected` returned `200`, static assets and `/api/integrations/status` returned `200`, and Cloud Run logs showed no errors in the post-deploy smoke window.
- Verification before deploy: `npm run check` passed with `69/69` tests.
- No ad account writes, secret rotations, IAM broadening, Slack send, Pipedream account deletion, or production plan approval was performed during this deploy.

## 2026-05-14 - Production deploy: Pipedream self-service connectors

- Deployed commit `44e25d8` to Cloud Run revision `adlume-vision-mvp-00031-tnk`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Created the three Pipedream Secret Manager secrets for Connect API auth: `adlume-vision-pipedream-client-id`, `adlume-vision-pipedream-client-secret`, and `adlume-vision-pipedream-project-id`.
- Granted the Cloud Run runtime service account `697835143971-compute@developer.gserviceaccount.com` `roles/secretmanager.secretAccessor` on only those three new Pipedream secrets after the first revision attempt failed on missing secret access.
- Activated the Pipedream-first production workflow for Slack, Google Ads, and Meta Ads. `/api/integrations/status` now reports `auth_provider=pipedream`, per-tester cookie state, Google app slug `google_ads`, Meta app slug `facebook_graph_api`, and Slack OAuth through Pipedream.
- Production smoke: public demo gate `401`, `GET /api/health` `200 application/json`, authenticated `/api/integrations/status` `200`, Firestore backend, `pipedream_connect` Slack mode, Pipedream OAuth configured for Slack/Google/Meta, tester cookie set, and no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00031-tnk` in the post-deploy window.
- Expected current live state: `full_audit_ready=false` until the current tester connects at least one readable ad account through Pipedream.
- No ad account writes, Meta read enablement, Slack send, Pipedream external user deletion, IAM broadening beyond the three secret-level bindings, or production plan approval was performed during smoke.

## 2026-05-14 - Local self-service Pipedream auth and Google Ads read path

- Changed the connector direction from Flyweel-first demo readiness to Pipedream-first self-service onboarding.
- Added a per-tester `lumy_tester_id` cookie and use it as the Pipedream `external_user_id`, so one tester link no longer needs to share global Google/Meta/Slack connection state.
- Routed Slack, Google Ads, and Meta Ads connector clicks through `/api/integrations/connect?provider=...` with Pipedream Connect as the default auth provider. Native Slack OAuth and Flyweel connector fallback remain legacy paths, not the main workflow.
- Wired Google Ads read-only evidence through the Pipedream Connect Proxy for the current tester's connected account. In self-service Pipedream mode, missing tester accounts now stay `requested_not_connected` instead of silently falling back to Flyweel.
- Kept Meta Ads honest: Pipedream Meta OAuth uses the official Facebook Graph API app slug (`facebook_graph_api`), but read evidence remains disabled until `ads_read` / `read_insights` are validated on a real tester account.
- Updated tester reset so Pipedream mode resets the current tester scope and does not delete the global app-side Slack installation.
- Updated the Cloud Run deploy script to prefer `LUMY_CONNECT_AUTH_PROVIDER=pipedream`, `LUMY_ADS_AUTH_PROVIDER=pipedream`, `LUMY_PIPEDREAM_GOOGLE_ADS_READS_ENABLED=true`, and to enable Pipedream automatically when the three Pipedream Secret Manager secrets exist.
- Verification: `npm run check` passed with `68/68` tests.
- Deployment status: local only. No Cloud Run deploy, no Secret Manager write, no Slack message, no Pipedream account deletion, and no ad-account write was performed.

## 2026-05-14 - Production deploy: simplified approval UI

- Deployed Cloud Run revision `adlume-vision-mvp-00029-jqq` to `adlume-prod/europe-central2`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Shipped the UI cleanup from commit `3cd9826`: removed the visible `Pilot` workspace, removed duplicate Slack connected/status cards, removed empty `Tasks / Decision / Chat` outcome labels, shortened Google/Meta/Slack connector states, and renamed the visible watch action to `Check now`.
- Updated Slack/operator wording from `watch`-first to `check`-first while keeping the backend watch endpoint and aliases intact.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated static UI bundle `200`, revision traffic `100%`, Firestore backend, OpenAI `gpt-4.1-mini`, Slack OAuth connected with Events/channel target, and no Cloud Run `ERROR` logs in the post-deploy window.
- Authenticated UI bundle smoke confirmed no `Pilot` nav/panel, no old `Run watch`, no repeated `Chat connected` / `Lumy can work from Slack` copy, and simplified approval copy: `Tasks ready.` + `Nothing changed in Google or Meta.`
- Verification before deploy: `npm run check` passed with `61/61` tests.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, production plan approval, or external Slack message were performed during this deploy smoke.

## 2026-05-14 - Production deploy: pilot review workflow

- Deployed Cloud Run revision `adlume-vision-mvp-00028-26w` to `adlume-prod/europe-central2`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Shipped the pilot review workflow: `POST /api/pilot/review`, the `Pilot` UI tab, shared quality scoring, and focused next-action recommendations for live MVP dogfooding.
- Production smoke: demo gate `401`, `/api/health` `200`, revision traffic `100%`, Firestore backend, OpenAI `gpt-4.1-mini`, Slack OAuth connected with Events/channel target, and no Cloud Run `ERROR` logs in the post-deploy window.
- Verification before deploy: `npm run check` passed with `61/61` tests and local headless pilot-review smoke passed.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, production plan approval, or external Slack message were performed during this deploy smoke.

## 2026-05-14 - Production deploy: operator workflow MVP

- Deployed Cloud Run revision `adlume-vision-mvp-00027-bgw` to `adlume-prod/europe-central2`; it is serving 100% of traffic at `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app`.
- Shipped the Website + Google Ads + Meta Ads + Slack operator workflow: audit, AI-generated one-time and recurring repair tasks, approval-gated plan handoff, and Lumy Slack lifecycle messaging.
- Kept the MVP connector scope narrow: no GTM, GA4, Teams, Mail, or Pipedream onboarding path was enabled. Pipedream Connect remains disabled by deploy default unless explicitly enabled with `LUMY_ENABLE_PIPEDREAM_CONNECT=true`.
- Production smoke: demo gate `401`, `/api/health` `200`, revision traffic `100%`, Firestore backend, OpenAI `gpt-4.1-mini`, Slack OAuth connected, Slack Events configured, Slack channel configured, and no Cloud Run `ERROR` logs in the post-deploy window.
- Verification before deploy: `npm run check` passed with `58/58` tests and local `BASE_URL=http://127.0.0.1:5230 npm run pilot:audit` passed the MVP quality bar.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, production plan approval, or external Slack message were performed during this deploy smoke.

## 2026-05-14 - Core operator workflow and local pilot runner

- Added `npm run pilot:audit`, a read-only one-client pilot runner for Faza 4. It runs a full audit, fetches company context and watch status, and grades the result against the May MVP quality bar without approving a plan or sending Slack.
- Added deterministic pilot quality checks for one blocker, source trust, decision clarity, action limit, risk honesty, user language, time saved, and approval safety.
- Restricted the product workflow surface to Website + Google Ads + Meta Ads + Slack, removing GTM/GA4/Teams/Mail from the visible onboarding path.
- Plan approval now creates one-time repair tasks and registers a recurring Lumy watch task for weekly follow-up.
- Added Slack lifecycle messaging for Slack connected, plan ready, plan approved, and needs-action watch notifications.
- Verification: `npm run check` passed with `58/58` tests.
- Local pilot smoke: `BASE_URL=http://127.0.0.1:5230 npm run pilot:audit` passed with `audit_contract_v1`, score `27`, 3 tasks, quality bar `pass`, `watch_status=review`, and no critical quality failures.
- Deployment status: local only; no Cloud Run deploy, no secret change, no Slack send, no provider write action.

## 2026-05-13 - Local execution adapter boundary

- Added an explicit execution adapter boundary for repair tasks: `draft_only`, `connector_required`, `external_write_required`, and `manual_action`.
- Connector-required tasks now stay blocked/needs-attention instead of pretending that proof was produced.
- External-write-required tasks are represented as approval-gated write proposals and do not execute account changes.
- Extended task artifacts and execution payloads with adapter metadata, required connector, approval gate, and write policy.
- Updated the A-Z smoke script so it verifies safe task policies without assuming every task is draft-only.
- Verification: `npm run check` (`53/53` tests), `bash verify_package.sh`, and local Flyweel-backed `BASE_URL=http://127.0.0.1:5207 npm run smoke:a-z` passed with score `42`, 3 tasks, first task `done`, first artifact `tracking_checklist`, watch `needs_attention`, and write policy `read_only_no_external_writes`.
- Deployment status: local only; production still runs revision `adlume-vision-mvp-00026-rbc`.

## 2026-05-13 - Local Slack operator handoff

- Changed the plan-approval Slack message from a passive status into an operator handoff: it now includes the first repair tasks with stable `01`, `02`, `03` references.
- Added the working Slack commands directly in the approval message: `approve task 01`, `done task 01`, `block task 01`, `watch`, and `status`.
- Kept the write guard visible in Slack: ad/tracking account writes remain blocked until a separate approval.
- Verification: `npm run check` (`51/51` tests), `bash verify_package.sh`, and local Flyweel-backed `BASE_URL=http://127.0.0.1:5207 npm run smoke:a-z` passed with score `42`, 3 tasks, first task `done`, first artifact `tracking_checklist`, watch `needs_attention`, and write policy `read_only_no_external_writes`.
- Deployment status: local only; production still runs revision `adlume-vision-mvp-00026-rbc`.

## 2026-05-13 - Production deploy: Slack DM target fix

- Deployed Cloud Run revision `adlume-vision-mvp-00026-rbc` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Fixed Slack approval delivery: Slack OAuth now requests `im:write`, stores the installing Slack user, and can fall back to opening a DM/App Home channel when no fixed channel is configured.
- Updated Slack readiness so the UI no longer treats `connected=true` as message-ready unless a post target is configured.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200`, `/api/slack/status` `200`, `/api/integrations/status` `200`, revision traffic `100%`, and no Cloud Run `ERROR` logs for the new revision in the post-deploy window.
- Current production state at smoke: existing Slack install is connected but still has `channel_configured=false`, so reconnect Slack once to grant the new `im:write` scope and store the DM target.
- Verification: `npm run check` (`51/51` tests), `bash verify_package.sh`.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, production plan approval, or external Slack message were performed during this deploy smoke.

## 2026-05-13 - Production deploy: A-Z workflow smoke and draft execution loop

- Deployed Cloud Run revision `adlume-vision-mvp-00025-g8k` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the local A-Z workflow guardrails: audit -> plan approval -> safe task artifact -> task action -> watch report -> plan restore.
- Shipped compact task output previews so prepared draft-only tasks expose what Lumy produced without adding another approval layer.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200`, `/api/providers/status` `200`, `/api/integrations/status` `200`, revision traffic `100%`, and no Cloud Run `ERROR` logs for the new revision in the post-deploy window.
- Current production state at smoke: Google Ads and Meta Ads remain readable through Flyweel remote MCP; Slack OAuth is configured but app-side Slack installation is currently disconnected; Pipedream remains inactive because its GCP secrets are not present yet.
- Verification: `npm run check` (`50/50` tests), `bash verify_package.sh`, local Flyweel-backed `BASE_URL=http://127.0.0.1:5222 npm run smoke:a-z` passed with score `46`, 3 tasks, first task `done`, first artifact `tracking_checklist`, watch `needs_attention`, and write policy `read_only_no_external_writes`.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, tester reset, production plan approval, or external Slack message were performed during this deploy smoke.

## 2026-05-13 - Local A-Z workflow smoke and draft execution loop

- Added a testable local A-Z workflow script: `npm run smoke:a-z` runs audit -> plan approval -> task artifact creation -> first task approval -> watch report -> plan restore.
- Changed prepared draft-only tasks so approving the task closes it in one click when Lumy has already produced a safe local artifact.
- Kept true manual tasks manual: `requires_manual_action` tasks move to `approved`, not `done`, so connector/account work is not falsely marked complete.
- Added task execution artifacts to the approval payload with kind, summary, preview, source, section, check id, and `draft_only_no_external_write` policy.
- Updated the implementation UI to show a compact task output preview behind an `Output` disclosure inside each task row.
- Verification: `npm run check` (`50/50` tests), local website-only `BASE_URL=http://127.0.0.1:5221 npm run smoke:a-z` passed, and local Flyweel-backed `BASE_URL=http://127.0.0.1:5222 npm run smoke:a-z` passed with `audit_contract_v1`, score `46`, 3 tasks, first task `done`, first artifact `tracking_checklist`, watch `needs_attention`, and write policy `read_only_no_external_writes`.
- Browser UI QA: local Playwright smoke opened the start page successfully after sandbox escalation; gstack browse stayed blank in this sandbox, matching the known Chromium sandbox limitation.
- Deployment status: deployed to production in revision `adlume-vision-mvp-00025-g8k`.

## 2026-05-13 - Production deploy: compact plan cleanup and Pipedream-ready auth

- Deployed Cloud Run revision `adlume-vision-mvp-00024-5xx` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the compact plan cleanup: removed the rejected `Action Proposal v1` layer, removed `/api/action/decide`, and kept plan rows focused on why it matters, task, and definition of done.
- Shipped the Pipedream Connect adapter and `/api/integrations/connect?auth_provider=pipedream` routing, with Google Ads app slug `google_ads` ready for OAuth replay once Pipedream credentials exist.
- Kept Flyweel as the active production ads provider because GCP Secret Manager does not yet contain the required Pipedream secrets: `adlume-vision-pipedream-client-id`, `adlume-vision-pipedream-client-secret`, and `adlume-vision-pipedream-project-id`.
- Production smoke: demo gate `401`, authenticated UI `200`, `/api/providers/status` `200`, `/api/integrations/status` `200`, explicit Pipedream handoff returned the expected `503 Pipedream Connect is not configured`, and no unexpected Cloud Run `ERROR` logs remained after filtering that intentional smoke request.
- Current production state at smoke: Flyweel remote MCP is configured and readable; Google Ads has 1 selected account, Meta Ads has 4 selected accounts, Slack is disconnected, and Pipedream is deployed but inactive until credentials are added.
- Verification: `npm run check` (`48/48` tests), `bash verify_package.sh`, local audit-to-plan smoke, revision traffic `100%`.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, tester reset, plan approval, `/api/plan/notify`, or external Slack message were performed during this deploy smoke.

## 2026-05-13 - Local Pipedream Connect auth spike and compact plan cleanup

- Removed the local `Action Proposal v1` surface after product feedback: no extra next-action card, no `/api/action/decide`, no duplicate decision layer.
- Simplified plan step details to the actual operator fields: why it matters, task, and definition of done.
- Added a Pipedream Connect client for replayable per-user OAuth links, starting with Google Ads app slug `google_ads`.
- Added `LUMY_ADS_AUTH_PROVIDER=pipedream` support for `/api/integrations/connect` and a guarded Pipedream tester reset path behind `LUMY_ALLOW_PIPEDREAM_TEST_RESET=true`.
- Added `docs/PIPEDREAM_VS_FLYWEEL.md`: Pipedream is better for OAuth/testing UX, but Flyweel remains the Meta Ads fallback until a Pipedream Meta Marketing API app/custom adapter is proven.
- Deployment status: local only; not deployed to production yet.

## 2026-05-13 - Local Audit Contract v1 and audit-to-plan mapping

- Promoted the local audit contract to `audit_contract_v1` with a backend-generated `audit_scorecard_v1`.
- Added deterministic scorecard sections for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`, each with grouped checks, stable check IDs, pass/review/fail status, source score, and overall weighted score.
- Changed repair task generation so the visible plan is mapped from failed/review scorecard checks, not from a generic LLM task list.
- Each generated repair task now carries `source`, `section`, `check_id`, `outcome`, `actions`, `done`, and `finding_area`, so the `Plan` view can point back to the exact audit problem it is solving.
- Updated the UI adapters so the audit scorecard uses backend v1 sections when present, while keeping the previous frontend fallback.
- Added `docs/AUDIT_CONTRACT.md` as the local v1 contract source of truth.
- Verification: `npm run check` (`46/46` tests), `bash verify_package.sh`, local `GET /api/health` `200`, local UI `GET /` `200 text/html`, and local API smoke for `https://adlume.co` returned `audit_contract_v1`, `audit_scorecard_v1`, a 1-100 score, four source sections, and 3 repair tasks mapped to source/section/check IDs.
- Browser visual QA remains blocked in this sandbox by Chromium `MachPortRendezvousServer` permission errors.
- Deployment status: local only; not deployed to production yet.

## 2026-05-13 - Production deploy: optional chat updates and compact plan

- Deployed Cloud Run revision `adlume-vision-mvp-00023-lmz` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the optional Slack/Teams prompt, removed Slack as a plan-approval blocker, compacted repair-plan rows with `?` rationale popovers, and excluded chat-status work from visible repair task counts.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200` with `plan-comms-card` and optional chat copy, `/api/providers/status` `200`, `/api/integrations/status` `200`, and site audit `200` with 3 repair tasks.
- Verification: `npm run check` (`46/46` tests), `bash verify_package.sh`, revision traffic `100%`, and no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00023-lmz` in the post-deploy window.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, plan approval, `/api/plan/notify`, or external Slack message were performed during this deploy smoke.
- Rollback anchor before deploy: `bd39b7f`.

## 2026-05-13 - Local optional chat updates and compact plan

- Changed the `Plan` workspace so Slack is no longer an approval blocker: `Approve plan` always creates local task artifacts, while chat updates stay optional.
- Added a compact Slack/Teams prompt in `Plan`: it explains that connecting chat lets Lumy send progress outside the dashboard, without making that setup mandatory.
- Simplified repair steps so each row shows the problem-to-outcome promise first, with the longer rationale hidden behind a small `?` popover and only the shortest next/done details in the expanded body.
- Excluded chat-status work from the visible task queue and watch task counts, so a missing Slack connection no longer makes the repair plan look blocked.
- Slack OAuth now accepts a local `return_to` path and returns the user to the current audit and result view, for example `?audit_id=...&view=plan#result`, after the workspace is connected.
- Added `/api/plan/notify` so an approved plan with `Slack waiting` can send or retry the Slack status after Slack is connected, without recreating task artifacts.
- Added safe local return-path validation for Slack OAuth redirects and test coverage for preserving the audit plan target while rejecting external return paths.
- Added `Event mapping` to company context. Lumy now infers the likely primary conversion event from website intent plus Meta event breakdown first, and the user only edits it if the inference is wrong.
- Styled the event-mapping context card as a highlighted review item when the inference still needs attention.
- Verification: `npm run check` (`46/46` tests), `bash verify_package.sh`, local `GET /api/health`, local site-audit smoke, local plan approval smoke with chat counted separately from actionable tasks, local watch smoke, local `GET /api/context` with inferred event mapping, local `POST /api/context`, and local `/api/plan/notify` smoke. Browser visual QA remains blocked in this sandbox; `gstack browse` returned a blank screenshot and then crashed while stopping.
- Deployment status: deployed to production in revision `adlume-vision-mvp-00023-lmz`.

## 2026-05-13 - Production deploy: Audit Contract v0, scorecard, and plan preview

- Deployed Cloud Run revision `adlume-vision-mvp-00022-mbv` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped `audit_contract_v0`, the compact 1-100 audit scorecard, per-source scores for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`, expandable pass/review/fail checks, the `Go to plan` CTA, and the previewable `Plan` workspace with score summary, first blocker, ordered repair steps, and the approval gate.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200` with the new scorecard/plan markup, `/api/integrations/status` `200`, `/api/providers/status` `200`, site audit `200`, full read-only audit `200` with Google Ads + Meta Ads evidence, `/api/context?audit_id=...` `200`, and `/api/watch/run` `200`.
- Current production state at smoke: Google Ads readable with 1 selected account, Meta Ads readable with 4 selected accounts, Slack OAuth configured but app-side Slack installation disconnected, Meta CPA/ROAS claims still guarded until event mapping is validated.
- Verification: `npm run check` (`44/44` tests), `bash verify_package.sh`, revision traffic `100%`, and no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00022-mbv` in the post-deploy window.
- No ad account writes, account selection, sync trigger, IAM changes, secret rotations, tester reset, plan approval, or external Slack message were performed during this deploy smoke.

## 2026-05-13 - Local Audit Contract v0

- Added `docs/AUDIT_CONTRACT.md` as the minimum standard for private-demo audit output.
- Added `audit_contract_v0` normalization so every audit output includes source coverage, evidence-backed findings, confidence, missing proof, and max 3 repair tasks.
- Updated the LLM audit prompt to require evidence or missing-proof labels and to block CPA/ROAS/scale decisions when conversion mapping is unvalidated.
- Removed Slack notification from the audit task contract. Slack remains an automatic side effect after plan approval, not a repair task the user has to manage.
- Reworked the first audit result view into a 1-100 `Lumy readiness` scorecard with scored sections and pass/review/fail checks. Source-level tabs remain as drill-down, not the main audit surface.
- Reworked the scorecard again after product feedback: removed the redundant audit header, removed duplicate `score/100` copy, replaced `blocked` language with levels, added per-source scores for `Website`, `Meta Ads`, `Google Ads`, and `Analytics`, and changed the drill-down into tabs with expandable sections and green/red/review checks.
- Kept the Lumy chat as a visible floating action, but the panel no longer auto-opens over the first audit view.
- Added a clear `Go to plan` / `Improve the score` CTA below the scorecard. It switches to the `Plan` workspace without another audit run.
- Reworked the `Plan` workspace from a single approve card into a repair-plan view: score summary, first blocker, expandable ordered repair steps, and an approval gate at the end. `Approve plan` still creates task artifacts and attempts Slack status; it still does not write to ad accounts.
- Verification: `npm run check` (`44/44` tests), `bash verify_package.sh`, and local API smoke with `LUMY_LLM_PROVIDER=none` returned `audit_contract_v0` with source coverage, findings, and 3 repair tasks.
- Additional local UI smoke: HTML contains `audit-score-card`, `audit-score-gauge`, and `audit-section-grid`; sample `https://adlume.co` audit returned scoreable contract data with 3 findings and 3 tasks. Automated Chromium visual QA is still blocked by macOS `MachPortRendezvousServer` permission errors in this sandbox.
- Deployment status: deployed to production in revision `adlume-vision-mvp-00022-mbv`.

## 2026-05-12 - Production deploy: context, task queue, and watch loop

- Deployed Cloud Run revision `adlume-vision-mvp-00021-q6n` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the sidebar result workspace, editable company context, per-task approval/status queue, Slack task command parser, and read-only watch report.
- Fixed missing audit/approval state handling so missing records return `404` instead of falling through to `500`.
- Production smoke: `/api/health` `200`, authenticated UI `200`, `/api/integrations/status` `200`, `/api/providers/status` `200`, `/api/context?audit_id=...` `200`, `/api/plan/status?audit_id=...` `200`, `/api/watch/run` `200`, and invalid `/api/tasks/update` now returns `404`.
- Current production state at smoke: Google Ads and Meta Ads both report readable/connected through Flyweel remote MCP; Google Ads has 1 selected account, Meta Ads has 4 selected accounts, and Slack OAuth is configured but the app-side Slack installation is currently disconnected.
- Verification: `npm run check` (`42/42` tests), `bash verify_package.sh`, and no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00021-q6n` in the post-deploy window. No ad account writes, account selection, sync trigger, secret rotation, Slack reset, or external Slack message were performed.

## 2026-05-12 - Local task queue and watch loop

- Added per-task operator state after plan approval: `pending_approval`, `approved`, `in_progress`, `blocked`, `done`, and `queued`.
- Added `/api/tasks/update` so individual tasks can be approved, blocked, marked done, or reset without changing ad accounts.
- Added Slack task command parsing for `approve task 01`, `block task 02`, `done task 01`, `status`, and `watch`. These commands use the same local task queue as the panel.
- Added `/api/watch/run` for a read-only watch report that combines anomaly flags, missing company context, task queue state, and Slack readiness. It does not make external account changes.
- Updated the implementation screen with task action buttons and a `Run watch` control.
- Verification: `npm run check` (`42/42` tests), local API smoke `audit -> approve plan -> approve task -> watch`. Browser interaction smoke is still intermittently blocked by Chromium macOS `MachPortRendezvousServer` permission errors in this sandbox.
- Deployment status: deployed to production in revision `adlume-vision-mvp-00021-q6n`.

## 2026-05-12 - Local sidebar workspace and editable company context

- Reworked the result screen into a sidebar workspace with `Audit`, `Plan`, `Integrations`, and `Context`. `Audit` stays the default post-run view; company context is discoverable without becoming the first task.
- Reworked context from an audit-source tab into a separate `Company context` workspace section.
- Added a company knowledge questionnaire generated from the website and connected accounts: offer, persona, USP, primary conversion, pricing, market, active channels, budget, campaign focus, tracking stack, proof, and approval constraints.
- Added `/api/context` with `GET` and `POST` support for per-`audit_id` company context records. Local storage writes to `demo/state/contexts/`; Firestore writes use the `contexts` collection under the existing MVP namespace.
- Added deterministic anomaly flags for early operator risk detection: spend with unvalidated conversions, spend with zero conversions, concentrated spend, missing requested proof, invisible tracking, and CTA-without-form checks.
- Upgraded the plan-approval Slack report generator so the future Slack update includes the first anomaly and first missing-proof item, not only the blocker and next task.
- Added Slack text approval parsing: `approve latest` or `approve <audit_id>` runs the same approval path as the panel button when Slack Events are connected.
- Plan approval now auto-saves the generated company context, so Lumy does not require a separate `Save company context` click before preserving the current facts.
- Kept the context layer read-only toward external systems. Saving context does not send Slack messages, change ad accounts, trigger provider sync, or approve any write action.
- Added validation for editable company-context answers and tests for context generation from partial Meta Ads evidence.
- Cleaned company-context inference so raw rendered-source artifacts like React prop fragments are not saved as company facts.
- Verification: `npm run check` (`39/39` tests), `bash verify_package.sh`, local `GET /api/context`, and local `POST /api/context`. Browser visual QA remains blocked by Chromium macOS `MachPortRendezvousServer` permission errors in this sandbox.
- Deployment status: deployed to production in revision `adlume-vision-mvp-00021-q6n`.

## 2026-05-12 - Production deploy: connector UX polish

- Deployed Cloud Run revision `adlume-vision-mvp-00019-grc` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the connector UX polish: first-screen connector cards no longer show misleading `Connect account` / connected-status microcopy, and Google/Meta handoff supports JSON mode for no-reload already-connected handling.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200`, `/api/integrations/status` `200`, Google connector JSON `already_connected`, Meta connector JSON `already_connected`, Meta redirect fallback `302` to `/?ads=meta_connected`, and `curl -I /` `200 text/html`.
- Current production state at smoke: Google Ads and Meta Ads both report readable/connected through Flyweel; Meta has 4 selected accounts; Slack OAuth is configured but the app-side Slack installation is currently disconnected and needs reconnect before Slack notifications can send.
- Verification: no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00019-grc` in the post-deploy window. No ad account writes, account selection, sync trigger, IAM changes, secret rotations, Slack reset, or external Slack message were performed.

## 2026-05-12 - Local connector UX polish

- Removed misleading `Connect account` / connected-status microcopy from first-screen connector cards; the cards now rely on title, icon, and state styling while the summary line carries readiness context.
- Added JSON mode to the Google/Meta connector endpoint so the frontend can distinguish `authorization_required` from `already_connected`.
- Changed the Google/Meta card click handler to use the JSON handoff first: Google still navigates to the external Flyweel/Google OAuth URL, while Meta already-connected can mark the account ready and refresh local state without a full page reload.
- Verification status: local only; requires `npm run check`, package verification, and explicit production deploy approval before going live.

## 2026-05-12 - Production deploy: connector routing hotfix

- Deployed Cloud Run revision `adlume-vision-mvp-00018-g49` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the connector-routing hotfix: Slack OAuth returns to the main screen with `?slack=connected`; Google Ads and Meta Ads card clicks always start the Flyweel connector handoff/manage flow; Flyweel already-connected returns land on the main screen with `?ads=...`.
- Kept the existing runtime and cost shape: max instances `2`, `1 CPU`, `1Gi`, Firestore backend, OpenAI model `gpt-4.1-mini`, and Slack/Flyweel secrets from Secret Manager.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200`, `/api/integrations/status` `200`, Google Ads connect `302` to `accounts.google.com`, Meta Ads connect `302` to `/?ads=meta_connected`, and `/api/slack/status` `200`.
- Verification: no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00018-g49` in the post-deploy window. No ad account writes, account selection, sync trigger, IAM changes, secret rotations, or tester reset were performed.

## 2026-05-12 - Local connector routing hotfix

- Changed Slack OAuth completion to return to the main screen with `?slack=connected`, instead of reopening the integrations screen.
- Changed first-screen Google Ads and Meta Ads card clicks to always start the connector handoff, even when the card already shows a connected/readable provider state.
- Changed the Flyweel already-connected return for Meta/Google to land on the main screen with `?ads=...`, not `#connect`.
- Verification: `npm run check` (`32/32` tests), `bash verify_package.sh`, and local Flyweel redirect smoke: Google Ads `302` to `accounts.google.com`; Meta Ads `302` to `/?ads=meta_connected`.
- Deployment status: deployed to production in revision `adlume-vision-mvp-00018-g49`.

## 2026-05-12 - Production deploy: tester reset and deep-link restore

- Deployed Cloud Run revision `adlume-vision-mvp-00017-p85` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Shipped the self-service tester `Reset` control, session-based connector state, Flyweel ads OAuth handoff endpoint, approval persistence, and Slack `audit_id` implementation deep links.
- Kept the existing cost and runtime shape: max instances `2`, `1 CPU`, `1Gi`, Firestore backend, OpenAI model `gpt-4.1-mini`, Slack/Flyweel secrets from Secret Manager.
- Production smoke: demo gate `401`, `/api/health` `200`, authenticated UI `200`, `/api/integrations/status` `200`, Google Ads connect `302` to Google OAuth, `/api/plan/status?audit_id=...` `200`, and `/api/plan/approve` `200` with Slack status sent.
- The new reset endpoint was not invoked on production during smoke because it intentionally deletes the app-side Slack installation.
- Verification: no Cloud Run `ERROR` logs in the post-deploy window. No ad account writes, account selection, sync trigger, IAM changes, or secret rotations were performed.

## 2026-05-12 - Self-service tester reset

- Added a small `Reset` control on the first-screen integration header for private testing.
- Reset clears the browser's connector state so a tester can replay the new-user flow without asking an operator to clear local state.
- Reset also deletes the app-side Slack installation in the current runtime, so Slack can be connected again through OAuth.
- Ads reset is intentionally browser-state-only because the current Flyweel MCP exposes connect, account list, account selection, and sync tools, but no provider disconnect/revoke tool. A Flyweel workspace with Meta already connected still cannot replay the true Meta OAuth screen from AdLume alone.
- Verification: `npm run check` (`32/32` tests), local `/api/tester/reset-connections` smoke, and local `/api/slack/status` smoke after reset.

## 2026-05-12 - New-user auth state and Slack deep-link fix

- Split provider runtime readiness from the current user's onboarding state. A fresh browser session now sees Google Ads, Meta Ads, and Slack as `Connect account` until the user starts or completes that connector flow.
- Added `/api/integrations/connect?provider=google|meta`, which asks Flyweel for the provider OAuth handoff instead of treating runtime readiness as a completed user action.
- Added approval persistence and `/api/plan/status`, so shared links can restore the exact audit and approved task state.
- Slack approval messages now link to `/?audit_id=...#implementation` instead of only `/#implementation`, preventing the empty `Waiting for repair plan` screen after opening the Slack link in a fresh page.
- Verification: `npm run check` (`32/32` tests), local Flyweel connect handoff smoke (`google -> accounts.google.com`, `meta -> local connected return`), and local approval/status smoke. Browser automation remains blocked by Chromium `MachPortRendezvousServer` permission errors in this sandbox.

## 2026-05-12 - Production deploy: integration readiness and one-click approval

- Deployed Cloud Run revision `adlume-vision-mvp-00016-hx2` to `adlume-prod/europe-central2`; it is serving 100% of traffic.
- Kept the existing cost and runtime shape: max instances `2`, `1 CPU`, `1Gi`, Firestore backend, OpenAI model `gpt-4.1-mini`, Slack/Flyweel secrets from Secret Manager.
- Production `/api/integrations/status` is live and read-only. Smoke shows Meta Ads connected/readable with 4 selected accounts, Google Ads requiring OAuth, and Slack connected.
- Production full-audit smoke for `https://adlume.co` returned `plan_ready` with Flyweel Meta Ads evidence and `provider_data_status=partial`.
- Production plan approval smoke created 5 task artifacts in Firestore, recorded the approval decision, and sent the Slack status message.
- Verification: `npm run check` (`30/30` tests), `bash verify_package.sh`, `curl -I /` demo gate `401`, `GET /api/health` `200`, authenticated UI `200`, authenticated `/api/integrations/status` `200`, `/api/audit/run` `200`, `/api/plan/approve` `200`, and no Cloud Run `ERROR` logs in the post-deploy window.
- No ad account writes, account selection, sync trigger, IAM changes, or secret rotations were performed.

## 2026-05-12 - One-click plan approval and Slack handoff

- Replaced the misleading result CTA copy from roadmap-building to `Approve plan`, because that click is the user approval that starts the local workflow.
- Plan approval now always creates/updates a Slack notification task and attempts one Slack status message after approval, even if the LLM did not include a Slack task.
- After approval, the result CTA becomes `View status` instead of a disabled `Approved`, so the user can return to the post-approval state after going back to the audit.
- Added a compact post-approval outcome row: task artifacts created, decision recorded, and Slack sent/waiting.
- Reduced the post-approval screen: the top state now says whether Slack was notified or needs connection, while ad-account writes remain blocked behind separate approval.
- Adjusted the repair plan so it does not ask to connect Meta Ads when Meta evidence is already present; it focuses on remaining missing account proof.
- Verification: `npm run check` (`30/30` tests), local full-audit smoke with Meta Ads evidence, and local `/api/plan/approve` smoke. The local Slack result is `needs_attention` because Slack OAuth is not configured in `dev:flyweel`.

## 2026-05-12 - Local integration readiness workflow

- Added `/api/integrations/status` as the private-tester readiness contract for Website, Slack, Google Ads, and Meta Ads.
- Extended the Flyweel remote MCP HTTP client to call read-only setup/status/account tools, not only `query_metrics`.
- The first-screen integration cards now use real Google/Meta readiness: `Run full audit` unlocks only when a readable ads source exists. In the current Flyweel-backed local smoke, Meta Ads is connected with 4 selected accounts; Google Ads still needs OAuth.
- Kept all provider actions read-only. No account selection, sync trigger, provider connect, cloud deploy, secret change, or Slack send was performed.
- Verification: `npm run check` (`30/30` tests), local `/api/integrations/status` smoke without secrets, and local `npm run dev:flyweel` smoke showing `full_audit_ready=true` through Meta Ads. Browser visual QA remains blocked by macOS Chromium `MachPortRendezvousServer` permission errors.

## 2026-05-12 - Local approval endpoint guardrail

- Added `audit_id` validation before plan approval reads audit state.
- `/api/plan/approve` now returns `400` with a clear error when called without an audit id instead of trying to load `audits/undefined.json`.
- Hardened audit id format validation before local file/Firestore lookup.
- Updated `/api/providers/status` Flyweel copy so it no longer says the Node runtime needs a bridge when direct remote MCP HTTP is supported.
- Verification: `npm run check` (`28/28` tests), `bash verify_package.sh`, fallback local API smoke for missing `audit_id` (`400`), valid approval (`ok: true`), and provider status.

## 2026-05-11 - Meta event breakdown guardrail

- Expanded the Flyweel ads query to include campaign `objective` and Meta event-breakdown metrics such as purchases, leads, registration, add to cart, initiate checkout, actions, and action values.
- Added `data_quality.objective_summary` and `data_quality.conversion_breakdown` to provider evidence.
- The Meta source tab now shows event-breakdown context, so the user can see why Meta is still partial even when purchases/leads-style metrics exist.
- Ran a sanitized read-only proof against Flyweel remote MCP: Meta now returns objective and event-breakdown evidence, but no configured business-event goal.
- Decision: keep `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=false`; Meta remains usable for spend/traffic/campaign context and event presence, not CPA/ROAS budget recommendations.
- Verification: `npm run check`; local full-audit API smoke returned `provider_data_status=partial` and kept Meta efficiency claims blocked.

## 2026-05-11 - Flyweel remote MCP Cloud Run deploy

- Added direct remote Flyweel MCP HTTP runtime support behind the existing swappable ads-provider boundary.
- Created GCP Secret Manager secret `adlume-vision-flyweel-api-key` and granted the Cloud Run runtime service account read access.
- Deployed Cloud Run revision `adlume-vision-mvp-00015-5rl` with `LUMY_ADS_PROVIDER=auto`, remote Flyweel MCP URL, date preset `last_14_days`, query limit `50`, and `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=false`.
- Production smoke: demo gate `401` without token, authenticated UI `200`, `/api/health` `200`, `/api/providers/status` shows Flyweel runtime `remote_mcp_http`, and full audit for `https://adlume.co` returned `plan_ready` with `provider_data_status=partial`.
- Full-audit smoke found Google Ads and Meta Ads evidence from Flyweel; Google Ads efficiency claims are allowed, while Meta Ads CPA/ROAS-style efficiency claims remain blocked until business-event mapping is validated.
- Verification: no Cloud Run `ERROR` logs for revision `adlume-vision-mvp-00015-5rl` in the post-deploy window. No ad account writes or provider write tools were enabled.

## 2026-05-11 - Flyweel MCP bridge sidecar

- Added `scripts/flyweel_mcp_bridge.mjs`, a local read-only HTTP bridge that exposes `/query_metrics` and delegates to the existing Flyweel MCP runner.
- Added bridge env knobs for host, port, MCP command, MCP args, and timeout while keeping production bridge URL/token unconfigured.
- Added unit tests for bridge auth, payload validation, and MCP tool-result normalization without calling external accounts.
- Fixed bridge runtime issues found in the local proof: force `npx` to use a safe `/tmp` npm cache, parse Flyweel MCP JSON responses that include a text footer, and keep Flyweel query dimensions within the provider limit.
- Documented the known Meta conversion reliability risk from local archives: Flyweel remains the fastest MVP path, but Meta CPA/ROAS claims need direct-field validation before budget advice.
- Verification: `npm run check`; local bridge `/health`; direct bridge `query_metrics`; local full audit with `LUMY_ADS_PROVIDER=flyweel` returned `plan_ready`, `provider_data_status=available`, and available `Google Ads` + `Meta Ads` provider evidence. No production deploy or secret setup was performed.

## 2026-05-11 - Meta Flyweel conversion guardrail

- Ran a sanitized Meta evidence validation pass through the local Flyweel bridge without storing account names, campaign names, spend, or conversion totals.
- Confirmed Flyweel returns Meta conversion-like fields and mathematically consistent CPA rows, but not the business-event mapping needed for budget advice.
- Added `data_quality` to paid ads evidence and blocked Meta Flyweel efficiency claims until `LUMY_META_FLYWEEL_CONVERSIONS_VALIDATED=true`.
- Updated the audit prompt and source-tab UI so blocked efficiency evidence becomes a validation task, not scale/spend advice.
- Added `provider_spike/flyweel_mcp/meta_conversion_validation.md`.
- Verification: `npm run check`; bridge-backed `collectProviderEvidence` returned Meta status `partial`, `efficiency_claims=blocked_until_mapping_validated`, and explicit missing field `meta_ads.conversion_mapping_validation`.

## 2026-05-11 - Flyweel-first ads provider abstraction

- Added `LUMY_ADS_PROVIDER` strategy selection with `auto`, `flyweel`, `direct`, and `snapshot` modes.
- Added Flyweel MCP read-only adapter mapping for campaign-level ads metrics into the existing `provider_evidence` contract.
- Added a runtime Flyweel bridge client behind `LUMY_FLYWEEL_BRIDGE_URL` and `LUMY_FLYWEEL_BRIDGE_TOKEN`; production bridge credentials are not configured yet.
- Kept direct Google Ads / Meta Ads API and manual snapshots as swappable fallback adapters.
- Forced provider modes no longer silently fall back to another provider, so provider failures stay visible.
- Added Flyweel provider inventory, go/no-go, and MVP stack decision docs.
- Updated provider status output to expose the active ads provider strategy.
- Verification: `npm run check`; `bash verify_package.sh`. Tests cover provider strategy switching, Flyweel metric mapping, runtime bridge calls, and forced-provider no-fallback behavior.

## 2026-05-11 - Live Ads read-only provider path start

- Added local read-only Google Ads API and Meta Marketing API adapters behind the existing provider evidence boundary.
- Google Ads live reads require customer ID, developer token, and either access token or refresh-token OAuth env vars; Meta live reads require ad account ID and access token.
- Provider collection now prefers live API when configured, falls back to manual snapshots, then returns explicit `requested_not_connected` missing fields.
- `/api/providers/status` now reports live adapter readiness without exposing secret values.
- Added Goal Plan, provider inventory, and go/no-go docs under `provider_spike/live_ads_oauth/`.
- Verification: `npm run check`; `bash verify_package.sh`. Tests include mocked Google Ads and Meta Ads API reads. No real provider account was called.

## 2026-05-11 - Repair plan UI Cloud Run deploy

- Deployed audit tabs, floating `Ask Lumy`, and the repair-plan roadmap UI to Cloud Run revision `adlume-vision-mvp-00014-qf8`.
- Kept existing Cloud Run shape: `max-instances=2`, `1 CPU`, `1Gi`, Firestore backend, OpenAI model `gpt-4.1-mini`, Slack OAuth/Event secrets from Secret Manager.
- Production provider snapshot env paths remain unconfigured; `/api/providers/status` shows Google Ads, Meta Ads, and GA4 manual snapshots as unavailable unless explicit paths are provided.
- Verification: no-token dashboard `401`, token-authenticated dashboard `200`, `/api/health` `200`, authenticated background video `200 video/mp4`, `/api/audit/run` `200` with screenshot captured and OpenAI, `/api/chat` reply OK, signed Slack `url_verification` OK, and no Cloud Run `ERROR` logs for the new revision.
- Skipped `/api/plan/approve` post-deploy smoke to avoid sending a Slack notification without separate approval.

## 2026-05-11 - Post-audit operator report polish

- Reworked only the post-audit screen into a calmer audit-first workbench: compact audit header, source tabs, table-based checks, a next-step roadmap CTA, and a floating `Ask Lumy` chat.
- Removed the post-audit meta pills, `New audit`, `Connect data`, screenshot-missing card, and separate Data Sources panel.
- Source tabs now cover `Website`, `Google Ads`, `Meta Ads`, `GTM`, and `GA4`; missing source tabs show an inline add-source prompt without routing to the old integrations dashboard.
- Quick chat prompts now live inside the floating assistant panel and send directly into the conversation instead of just filling the input.
- Moved the full recommended roadmap behind `Build roadmap` so the current-state audit can stay readable even when provider checks later expand into hundreds of tasks.
- Removed the duplicate top `Build roadmap` button; the gradient bottom card is now the single roadmap CTA on the audit result.
- Reworked the roadmap screen again into a simple repair plan with expandable steps, inspired by the local `audyt_rajdrowerowy_pl.pdf` structure: immediate blockers, quick wins, account proof, weekly checks, and a 14-day decision.
- Removed the separate `How this stays useful` cadence card to keep the roadmap focused on the action checklist.
- Kept the accepted first URL/integrations screen unchanged.
- Reduced AI-showcase cues: no oversized result slogan, less badge-heavy hierarchy, more table/checklist density.
- Verification: `npm run check`; `bash verify_package.sh`; local site-audit and full-audit API smoke. Browser screenshot QA is blocked in this sandbox by Chromium macOS permission error.

## 2026-05-11 - Ads-first result checklist correction

- Reworked the post-audit screen from a single next-action card into a categorized checklist: current state, evidence, repair plan, and ask-Lumy before approval.
- Made Google Ads and Meta Ads the primary full-audit unlock sources; GTM/GA4 now support tracking/measurement proof instead of leading the provider story.
- Added read-only manual snapshot adapters for Google Ads and Meta Ads through `LUMY_GOOGLE_ADS_SNAPSHOT_PATH` and `LUMY_META_ADS_SNAPSHOT_PATH`.
- Added Ads-first provider spike artifacts with sample sanitized Google Ads / Meta Ads snapshots, read allowlist, and partial go/no-go.
- Verification: `npm run check`; `bash verify_package.sh`; local full-audit API smoke with Google Ads + Meta Ads snapshots returned `provider_data_status=available` and source-backed claims for both ad platforms.

## 2026-05-11 - FAZA 3 GA4 provider boundary start

- Added a read-only GA4 manual snapshot adapter behind the provider boundary.
- `Run full audit` can now carry `provider_evidence` into the audit record and LLM/fallback prompt without pretending that selected integrations are live accounts.
- Added provider spike artifacts for GA4 manual snapshot: inventory, read-tool allowlist, go/no-go, and a sanitized sample snapshot.
- Added `LUMY_GA4_SNAPSHOT_PATH` as the local/staging input for first real GA4 evidence tests.
- Verification: `npm run check`; `bash verify_package.sh`; local fallback full-audit smoke with the sample GA4 snapshot returned `provider_data_status=partial`, GA4 claims, and explicit Meta Ads missing-field output.

## 2026-05-11 - Accepted UI Cloud Run deploy

- Deployed the accepted first-screen/result/execution UI to Cloud Run revision `adlume-vision-mvp-00013-dpk` after explicit `OK PROD` approval and cloud-safety preflight.
- Commit checkpoint before deploy: `268ecae`.
- Kept existing Cloud Run shape: `max-instances=2`, `1 CPU`, `1Gi`, Firestore backend, OpenAI model `gpt-4.1-mini`, Slack OAuth/Event secrets from Secret Manager.
- Verification: no-token dashboard `401`, `/api/health` `200`, token-authenticated dashboard `200`, background video `video/mp4`, Slack status connected, signed Slack `url_verification` `200`, `/api/audit/run` `200` for `https://adlume.co` with `screenshot=captured` and `model_used=openai:gpt-4.1-mini`, and no Cloud Run `ERROR` logs in the post-deploy window.

## 2026-05-11 - Decision-first result and execution cleanup

- Reduced the audit result screen to one headline, one website preview area, one next best action, three short tasks, visible chat, and one approval CTA.
- Removed duplicate Lumy/logo treatment, `Show plan`, extracted-facts panel, dense gap/works/next cards, repeated rationale copy, and success toasts that covered mobile content.
- Simplified execution after approval to a short task status list and hid the verbose activity log from the main flow.
- Added a compact first-screen `Integrations` section under the URL input with logo-style icons for `GA4`, `GTM`, `Google Ads`, `Meta Ads`, `Slack`, `Teams`, and `Mail`.
- Added local selected state for non-configured tools, kept Slack routed to real OAuth when configured, and fixed hash routing for `/#connect`.
- Split the first-screen CTA into `Run site audit` and `Run full audit`; full audit is disabled until `GA4`, `GTM`, `Google Ads`, or `Meta Ads` is selected.
- Added progressive fill to `Run full audit` so it reflects selected full-audit data sources from 0/4 to 4/4.
- Split first-screen integrations into `Full audit` data sources and `Communication` channels, and added a hover/focus tooltip to `Run full audit` explaining the unlock requirement.
- Passed audit mode and selected integration sources into the audit request/context without pretending that real provider data exists before the providers are connected.
- Removed the visible first-screen `Sources` top-bar link because integrations now live directly on the first screen; `/#connect` remains available as a direct fallback route.
- Verification: `npm run check`, `bash verify_package.sh`, desktop result screenshot, mobile result screenshot, first-screen two-CTA desktop/mobile QA, full-audit API smoke, and approve-plan execution screenshot all pass locally.

## 2026-05-11 - Local mobile QA and fallback screenshot polish

- Ran local desktop, tablet, mobile, and 320px first-screen QA with gstack browse.
- Verified the fallback audit flow with `LUMY_LLM_PROVIDER=fallback` to avoid LLM spend during QA.
- Changed screenshot fallback handling so the UI shows the generated fallback image instead of raw Playwright runtime errors.
- Sanitized screenshot fallback messages in generated SVGs and audit context.
- Fixed fallback screenshot rendering so fallback SVGs use `object-fit: contain`.
- Changed execution task status cards from three cramped columns to readable full-width rows.
- Raised toast stacking order so status messages stay visible above result/execution panels.
- Verification: `npm run check`, `bash verify_package.sh`, first-screen responsive screenshots, result-screen mobile/desktop flow, and approve-plan execution flow all pass locally.

## 2026-05-10 - Session closure and next-session handoff

- Updated `START_HERE.md` with the accepted local UI state, live-vs-local distinction, Slack status, run commands, and next-session order.
- Updated `docs/ROADMAP.md` to close the Slack fallback item and separate current-phase closure from next-phase work.
- Updated `docs/api-inventory.md` so Slack Events are no longer marked pending after DM audit verification.
- Removed leftover first-screen ring CSS and unused ring assets from the final accepted UI path.
- Remaining work is intentionally scoped to: approval-gated Cloud Run deploy, mobile visual QA, and FAZA 3 read-only provider spike.

## 2026-05-10 - FAZA 2 local acceptance

- Marek manually reviewed and accepted the AdLume-branded minimal first screen in local browser.
- Roadmap updated with a closure note and next-stage handoff.
- Open items are intentionally left for the next phase: approval-gated Cloud Run deploy, mobile visual QA, and FAZA 3 provider decision.

## 2026-05-10 - Full-bleed background cleanup

- Removed the rotating outline/logo ring images from the first screen.
- Made the animated background video full-viewport instead of a cropped top band.
- Reduced the background overlay so the flowing motion remains visible without fighting the form.
- Verification: `npm run check` passes, static checks confirm no ring image references in the first-screen HTML, and the background video CSS is full-bleed.

## 2026-05-10 - Hero flow correction

- Changed headline to `From first click to campaign in minutes.`
- Forced `Try for free.` to stay on one line.
- Moved the animated background to a visible layer above the page background and reduced overlay darkness.
- Changed audit error fallback so `Run audit` never routes users to the integration screen; success goes to audit result, error returns to start with a toast.
- Verification: `npm run check` passes, `assets/adlume-bg-flow.mp4` returns `Content-Type: video/mp4`, and static checks confirm no audit-error path to `connect`.

## 2026-05-10 - Hero input fit and copy pass

- Changed first-screen copy to: `From first click to a campaign in minutes. Try for free.`
- Applied the AdLume gradient only to `Try for free.`
- Changed the primary button label to `Run audit`.
- Added `No credit card required.` below the input.
- Swapped the hero background to `BgVideo 2-big.mp4` as `assets/adlume-bg-flow.mp4`.
- Fixed the button/input grid so the primary button stays inside the glass field.
- Verification: `npm run check` passes, all referenced assets exist, local dashboard returns `200`, and `assets/adlume-bg-flow.mp4` returns `Content-Type: video/mp4`.

## 2026-05-10 - AdLume brand alignment pass

- Aligned the minimal first screen with the AdLume brandbook: Night background, chartreuse gradient, lighter typography, rounded pill controls, and glassmorphism.
- Added local brand assets from the identity folder: `adlume-bg.webm`, `adlume-outline-1.png`, and `adlume-outline-3.png`.
- Added a subtle animated background video layer and dotted-outline ring accents behind the command panel.
- Added `.webm` and `.mp4` MIME support to the local server.
- Verification: `npm run check` passes, all referenced assets exist, local dashboard returns `200`, and `assets/adlume-bg.webm` returns `Content-Type: video/webm`.

## 2026-05-10 - Minimal first screen correction

- Removed first-screen technical status widgets, Sources, Reset, workflow rail, and Evidence/Plan/Approval cards.
- Reduced the entry UI to logo, one headline, one URL field, and one `Run` button.
- Removed dead JavaScript hooks for first-screen status widgets and rail state.
- Verification: `npm run check` passes, local dashboard returns `200`, and all remaining JS `#id` hooks exist.

## 2026-05-10 - Lightweight operator UI correction

- Reduced the first screen to one URL command, two runtime statuses, a compact workflow rail, and three short outcome cards.
- Removed dense explanatory panels from the landing state.
- Lowered typography weight across the first screen and softened borders/backgrounds for a calmer operator-app feel.
- Verification: `npm run check` passes, local dashboard returns `200`, all JS `#id` hooks exist, and the first screen copy is down to 58 words.

## 2026-05-10 - FAZA 2 operator console local pass

- Replaced the landing-style first screen with a working operator console.
- Added workflow rail: Intake, Sources, Analysis, Plan, Approval, Execution.
- Made the first-screen URL form call the live audit flow directly.
- Added source readiness, evidence preview, approval queue, execution log, chat preview, and reset control.
- Updated rail state handling for direct hashes and back/edit navigation.
- Verification: `npm run check` passes, local dashboard returns `200`, and all JS `#id` hooks exist in `index.html`. Browser visual QA is pending manual review because the current Codex sandbox blocks Playwright/Chromium/WebKit startup.

## 2026-05-10 - Slack URL parser fix

- Fixed Slack URL extraction for Slack autolink markup like `<http://adlume.co|adlume.co>`.
- Added a Node test covering plain URLs, Slack autolinks, punctuation stripping, and missing URL fallback.
- Deployed Cloud Run revision `adlume-vision-mvp-00012-m8l`.
- Verified `/api/health`, Slack OAuth status with `im:history`, signed Slack autolink event acceptance, and latest revision logs.

## 2026-05-10 - Slack DM support prep

- Added `im:history` to requested Slack OAuth bot scopes.
- Added `message.im` to Slack app manifests and setup docs.
- Enabled Slack App Home Messages tab in manifests for direct-message interaction.

## 2026-05-10 - Slack client secret fix

- Added Secret Manager version 2 for `adlume-vision-slack-client-secret` after Slack OAuth returned `bad_client_secret`.
- Created Cloud Run revision `adlume-vision-mvp-00011-hxs` using the updated Slack client secret.
- Verified `/api/health`, Slack OAuth redirect, and latest revision logs.

## 2026-05-10 - Slack Cloud Run deploy

- Created GCP Secret Manager secrets for Slack OAuth client ID, client secret, and signing secret.
- Granted the Cloud Run runtime service account read access to the Slack secrets.
- Deployed revision `adlume-vision-mvp-00010-gt4` with Slack OAuth and Events env vars.
- Verified `/api/health`: `slack.oauth_configured=true`, `slack.events_configured=true`, demo access still enabled, OpenAI still configured.
- Verified both current Cloud Run URL and Slack App URL respond to `/api/health`.
- Verified signed Slack `url_verification` smoke test returns `200` and the expected challenge.
- Verified `GET /api/slack/connect` returns `302` to Slack OAuth when demo access is supplied.

## 2026-05-10 - Slack operator prep

- Added Cloud Run-ready Slack app manifest with concrete OAuth callback and Events API URLs.
- Added approval-gated scripts for Slack Secret Manager setup and Cloud Run deploy with demo gate secret preserved.
- Updated Slack setup docs and roadmap for FAZA 1 execution.
- Fixed Slack OAuth configuration copy and Cloud Run fallback base URL detection.
- Added `.gcloud-config/` to `.gcloudignore` so local gcloud auth state is not uploaded during source deploys.

## 2026-05-10 - Roadmap discipline

- Replaced the placeholder roadmap with a MAILE-style phased execution roadmap.
- Defined Goal Plan, metrics, scope, guardrails, approval gates, phases, and Definition of Done.
- Set FAZA 0 as current next step: private demo hardening before wider sharing.
- Added local code support for `DEMO_ACCESS_TOKEN` private demo gate. Cloud redeploy and secret creation remain approval-gated.
- Verified locally on port `5199`: no-token UI returns access screen, protected API returns `401`, token sets cookie and unlocks UI/API, `/api/health` remains public, Slack Events verification remains public.
- Created GCP Secret Manager secret `adlume-vision-demo-access-token` and granted scoped read access to the Cloud Run runtime service account.
- Deployed private demo gate to Cloud Run.
- Fixed gate transport after smoke test found that query-string tokens appear in Cloud Run request logs. The gate now uses `POST /demo/access` and an HttpOnly cookie.
- Rotated the demo access token after the query-string smoke test. The old token is invalid.
- Verified revision `adlume-vision-mvp-00009-gzh`: no-token dashboard `401`, health `200`, POST access `302`, authenticated dashboard/API `200`, audit run `200` with `screenshot=captured`, no `ERROR` logs for latest revision.

## 2026-05-10

- Deployed `adlume-vision-mvp` to Cloud Run in `adlume-prod` / `europe-central2`.
- Runtime: Dockerfile based on Playwright image, Node server on Cloud Run `PORT`.
- Storage: Firestore namespace `adlume_vision_mvp`.
- AI: OpenAI via Secret Manager secret `adlume-vision-openai-api-key`.
- Verified:
  - `/` returns `200` with `text/html; charset=utf-8`.
  - `/api/health` returns `200`, `storage=firestore`, `llm=openai:gpt-4.1-mini`.
  - `/api/audit/run` returns `200` for `https://adlume.co` and captures a real screenshot.
  - `/api/chat` returns `200`.
  - `/api/plan/approve` returns `200` and stores task artifacts in Firestore.
  - latest revision `adlume-vision-mvp-00006-5nl` has no `ERROR` logs.
