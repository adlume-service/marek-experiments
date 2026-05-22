# AdLume Vision MVP API Inventory

> Last updated: 2026-05-22

## GCP

| Resource | Value |
|---|---|
| Project | `adlume-prod` |
| Region | `europe-central2` |
| Cloud Run service | `adlume-vision-mvp` |
| Public URL | `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app` |
| Latest verified revision | `adlume-vision-mvp-00064-pxv` |
| Runtime | Dockerfile, Node.js, Playwright Chromium |
| Max instances | `2` |
| CPU / memory | `1 CPU`, `1Gi` |
| Storage backend | Firestore |
| Firestore namespace | `adlume_vision_mvp` |
| Secret | `adlume-vision-openai-api-key` |
| Secret | `adlume-vision-demo-access-token` |
| Secret | `adlume-vision-slack-client-id` |
| Secret | `adlume-vision-slack-client-secret` |
| Secret | `adlume-vision-slack-signing-secret` |
| Secret | `adlume-vision-flyweel-api-key` |
| Secret | `adlume-vision-pipedream-client-id` |
| Secret | `adlume-vision-pipedream-client-secret` |
| Secret | `adlume-vision-pipedream-project-id` |
| Secret | `adlume-vision-adweave-mcp-api-token` active for AdWeave Meta Ads runtime; valid latest version `4`, bad versions `1`, `2`, and `3` disabled |
| Secret | `adlume-vision-pipeboard-mcp-api-token` active for Pipeboard MCP runtime; version `1` active, secret-level accessor binding granted to Cloud Run runtime service account |
| Runtime service account | `697835143971-compute@developer.gserviceaccount.com` |

## Live vs Local

| Surface | Status |
|---|---|
| Live Cloud Run | Verified on revision `adlume-vision-mvp-00064-pxv` |
| Accepted UI pass | Scorecard audit, per-source scores, expandable checks, `Fix issues` CTA, concrete fix picker, functional taskboard, real audit PDF export, floating `Ask Lumy`, integration readiness, one-click approval, tester reset, Slack deep-link restore, connector UX polish, sidebar workspace, company context, task queue, weekly Lumy check, Slack lifecycle messaging, Marek-style Slack voice, humanized Slack first messages, natural `co masz na tapecie?` / `nad czym pracujesz?` current-work replies, generic `why` evidence control, Slack audit thread details, Slack audit-thread replies, concrete Polish audit answers, contextual Slack safety-line gate, fast same-thread no-URL Slack replies before ack, deterministic `conversion_mapping_status`, Slack thread cleanup for raw provider fields, Slack conversion-mapping confirmation from thread replies, latest-runtime-evidence integration readiness, and pilot review API deployed to Cloud Run. The internal pilot review UI is hidden from the main workflow. |
| Slack test workspace | OAuth and Events are configured; private-tester `/api/integrations/status` reports Slack ready for the approved tester. Production full-audit Slack test `adlume-co-1779469039669` sent 1 main message and `6/6` thread replies on revision `adlume-vision-mvp-00060-9w8`; controlled signed thread reply `CompleteRegistration = lead` returned `200 ok`, Lumy replied in the same thread, and the audit context now stores the mapping as confirmed. Strict Pipeboard retest `adlume-co-1779472181722` on revision `adlume-vision-mvp-00063-m7f` also sent `6/6` thread replies, with no fallback provider evidence. |
| First real ad/tracking provider | Final paid-ads connector direction is Pipeboard for both Google Ads and Meta Ads. Revision `adlume-vision-mvp-00064-pxv` is strict Pipeboard in runtime (`active_ads_provider.requested=pipeboard`, `order=pipeboard`, `forced=true`) and fixes the dashboard handoff so Google Ads / Meta Ads connect clicks return `configured_externally` plus `https://mcp.pipeboard.co/auth/signin` instead of a dead authorization-action toast. The latest strict production retest reports no readable Google Ads customers and no readable Meta ad accounts from Pipeboard, so the next required step is Pipeboard reconnect/account mapping before a provider-backed Slack quality gate. AdWeave, Flyweel, and Pipedream remain fallback/legacy code paths and are no longer used implicitly for the strict pilot. Slack uses native Lumy OAuth so the installed Slack app identity is Lumy, not Pipedream. |
| Pipedream Connect | Deployed and configured in production for the older Google Ads tester flow, but no longer the final MVP direction. Slack is no longer the target Pipedream path after the native Lumy Slack patch is deployed. |
| Private-tester readiness | `/api/integrations/status` is deployed and read-only; revision `adlume-vision-mvp-00064-pxv` keeps strict Pipeboard ads readiness as not ready until Google Ads / Meta Ads are readable in Pipeboard. Cookie-based `/api/integrations/connect?provider=google|meta&mode=json` smoke returns `configured_externally` and the Pipeboard signin handoff URL. Earlier latest-runtime-evidence merging remains available, but strict Pipeboard pilot now deliberately avoids using Flyweel fallback evidence as readiness proof. |
| Editable company context | `/api/context` is deployed for per-audit company facts: offer, persona, USP, conversion, pricing, market, channels, budget, campaign focus, tracking, proof, constraints, and anomaly flags; latest production smoke returned 12 questions, 10 answered/inferred, and 2 missing |
| Operator task queue | `/api/tasks/update`, `/api/tasks/run`, and `/api/watch/run` are deployed for per-task status, Lumy task lifecycle, and read-only weekly checks; latest UI smoke uses `Check now`, while Slack still accepts `watch` as a backwards-compatible alias |
| Audit contract | `audit_contract_v1` is deployed with source coverage, evidence-backed scorecard checks, source/section/check IDs, confidence, missing proof, mapped repair tasks, and a 1-100 readiness scorecard UI |
| Execution-provider layer | Local Action Registry and guarded GTM adapter are implemented; official Meta MCP remains preferred in principle but backend dynamic client registration is blocked for this client, AdWeave Meta Ads MCP is frozen as a cost-limited fallback despite being deployed/readable, and Pipeboard is now the chosen Meta + Google Ads managed OAuth/MCP direction. Pipeboard is wired behind the existing provider evidence interface with a read-only MCP allowlist and status/readiness support. Production full-audit smoke `adlume-co-1779442006768` on revision `adlume-vision-mvp-00046-6cd` returned Google + Meta provider evidence, score `32`, quality `pass`, and no external-write task. Slack send and any provider write/paused-draft smoke remain separately approval-gated. |

## Endpoints

| Endpoint | Purpose | Status |
|---|---|---|
| `GET /` | Dashboard UI | protected by demo gate; verified 401 without token, 200 after access cookie |
| `GET /api/health` | Health, storage, LLM, Slack status | verified 200 |
| `POST /api/audit/run` | Website scrape + screenshot + LLM audit plus read-only provider evidence | protected by demo gate; strict Pipeboard production Slack retest `adlume-co-1779472181722` on revision `adlume-vision-mvp-00063-m7f` sent `operator_notification.thread_replies.sent=6/6` and returned Pipeboard-only invalid ads evidence because no readable Google Ads customers or Meta ad accounts were available in Pipeboard runtime; no fallback provider evidence and no external-write task |
| `GET /api/audit/current` | Latest audit from Firestore | verified 200 |
| `GET /api/audit/pdf` | Generate a client-facing audit PDF for an `audit_id` | production verified 200 with `application/pdf`; no external writes |
| `GET /api/plan/status` | Restore an approved plan by `audit_id` for Slack/deep links | production verified 200 |
| `GET /api/context` | Return generated or saved company context and deterministic anomaly flags for an audit | production verified 200 |
| `POST /api/context` | Save editable company-context answers for an audit | deployed; local verified 200; no external writes |
| `POST /api/conversion-mapping/confirm` | Save a user-confirmed provider event to business conversion mapping for one audit | deployed on revision `adlume-vision-mvp-00060-9w8`; writes only Lumy audit/context state, no GTM/provider/campaign/budget writes |
| `POST /api/chat` | Ask Lumy about the current audit | verified 200 |
| `POST /api/plan/approve` | Generate task artifacts, record approval decision, and attempt Slack update | deployed; previously verified 200; latest 2026-05-13 production smoke intentionally did not invoke this endpoint to avoid sending an external Slack message |
| `POST /api/tasks/update` | Update one approved-plan task state: approve, start, block, done, or reset | deployed; local A-Z smoke verified positive path; production smoke remains read-only after latest deploy; no external writes |
| `POST /api/tasks/run` | Move one approved-plan task through Lumy work lifecycle: start or finish | deployed on revision `adlume-vision-mvp-00038-6hx`; local tests verify `to_do`, `in_progress`, `needs_action`, and `done`; production smoke did not invoke it to avoid changing live task state |
| `POST /api/watch/run` | Generate a read-only watch report from anomalies, company-context gaps, task queue state, and Slack readiness | production verified 200; no ad account changes |
| `POST /api/pilot/review` | Produce a deterministic pilot-readiness review, quality score, and next action from an audit, approved plan, task queue, and watch state | deployed; local and unit verified; production deploy smoke stayed read-only and did not approve a live plan |
| `GET /api/providers/actions` | List local low-cost execution actions across GTM, GA4, Meta Ads, Google Ads, and fallback adapters | local only; unit verified; no external writes |
| `GET /api/providers/gtm/actions` | List full GTM adapter capabilities, including reads, writes, preview, version, and publish actions | local only; unit verified |
| `POST /api/providers/gtm/actions` | Prepare or execute guarded GTM actions through proposal/diff, approval phrase, executor bridge, and verification log | local only; publish is separated behind `TAK_GTM_PUBLISH`; no runtime executor is configured by default |
| `GET /api/providers/status` | Read-only provider availability and write policy | production verified on revision `adlume-vision-mvp-00064-pxv`; `active_ads_provider.requested=pipeboard`, `order=pipeboard`, `forced=true`; Pipeboard Google + Meta MCP read allowlists configured/runtime available with redacted endpoints |
| `GET /api/integrations/status` | Private-tester integration readiness for Website, Slack, Google Ads, and Meta Ads | production verified on revision `adlume-vision-mvp-00064-pxv` with strict Pipeboard ads readiness requiring reconnect/account mapping; no provider writes |
| `GET /api/integrations/connect` | Self-service connector handoff for Slack / Google Ads / Meta Ads | production routes Slack to Lumy OAuth and Google Ads / Meta Ads to externally managed Pipeboard readiness; cookie-based production smoke on revision `00064-pxv` returns `configured_externally` with `external_url=https://mcp.pipeboard.co/auth/signin`; Pipedream is fallback/legacy only |
| `POST /api/tester/reset-connections` | Private tester reset for browser connector state and per-tester Pipedream state | local code can delete only the current Pipedream external user when `LUMY_ALLOW_PIPEDREAM_TEST_RESET=true`; production smoke has not invoked it |
| `GET /api/slack/connect` | Slack OAuth start | protected by demo gate; verified 302 to Slack OAuth after access token |
| `GET /api/slack/status` | Slack connection status | verified 200 |
| `POST /api/slack/events` | Slack Events API | configured and verified with signed `url_verification`; DM audit verified in test workspace; controlled signed thread-reply test on revision `adlume-vision-mvp-00057-4pv` returned `200 ok` and produced a same-thread Lumy answer without the safety line on a low-risk headline question |

Slack text commands implemented:

- `audit https://example.com` runs an audit from Slack.
- `approve latest` approves the latest plan through the same backend path as the panel button.
- `approve <audit_id>` approves a specific plan by audit id.
- `approve task 01`, `block task 02`, `done task 01`, `status`, and `check` operate on the approved task queue. `watch` remains accepted as a backwards-compatible alias.
- Natural phrases such as `dawaj`, `OK, działaj`, `brzmi dobrze`, `możesz działać`, `dawaj 01`, `sprawdź jeszcze raz`, `co masz na tapecie?`, and `nad czym pracujesz?` are accepted for the same approval/task/current-work/watch controls when the intent is clear.
- Conversion mapping confirmations such as `CompleteRegistration = lead` are accepted inside audit threads and update only the local audit/company context.

## Secrets

Secrets are stored in GCP Secret Manager, not in source files.

| Secret | Purpose |
|---|---|
| `adlume-vision-openai-api-key` | OpenAI API key for audit/chat generation |
| `adlume-vision-demo-access-token` | Private demo access token |

| Secret | Purpose |
|---|---|
| `adlume-vision-slack-client-id` | Slack OAuth client ID |
| `adlume-vision-slack-client-secret` | Slack OAuth client secret |
| `adlume-vision-slack-signing-secret` | Slack Events signature verification |
| `adlume-vision-flyweel-api-key` | Flyweel remote MCP API key for read-only Google Ads / Meta Ads evidence |
| `adlume-vision-slack-channel-id` | Optional fixed Slack channel for task notifications; not configured |
| `adlume-vision-pipedream-client-id` | Pipedream Connect client ID |
| `adlume-vision-pipedream-client-secret` | Pipedream Connect client secret |
| `adlume-vision-pipedream-project-id` | Pipedream Connect project ID |
| `adlume-vision-adweave-mcp-api-token` | AdWeave MCP API token for Meta Ads; valid latest version `4` active in Cloud Run, bad versions `1`, `2`, and `3` disabled |
| `adlume-vision-pipeboard-mcp-api-token` | Pipeboard MCP API token for Meta Ads production evidence and Google Ads inventory smoke; version `1` active and scoped to Cloud Run runtime service account |

## Pending

- Validate Meta event mapping before allowing CPA/ROAS-style recommendations; production now exposes this explicitly through `conversion_mapping_status`, and audit `adlume-co-1779469039669` has a confirmed `CompleteRegistration = lead` mapping for this test context.
- Test approval notifications only during an intentional live pilot approval, because it sends an external Slack message and creates live approval state.
- Keep Slack test-workspace verification on the approved tester path; current full-audit thread smoke `adlume-co-1779469039669` passed with `6/6` thread replies and signed-event conversion confirmation. Approval-command smoke remains intentionally untested to avoid creating live approval state.
- Reconnect or remap Google Ads and Meta Ads in Pipeboard for the production runtime, then rerun one strict Pipeboard full-audit Slack quality gate.
- Keep Pipedream Google/Meta work parked unless Pipeboard fails and Marek explicitly approves the fallback.
- Wire the local GTM adapter to the actual MCP executor only after proposal/diff and approval logging are production-safe.
- Do not spend more AdWeave calls by default. Next Pipeboard step is validating a production full-audit or Slack dry run only when intentionally approved; any additional account inventory, insights pull, create/update/activate/budget action, paid checkout, Slack send, production secret change, or deploy remains separately approval-gated.
- Expand the audit taxonomy beyond the current scorecard MVP once the source contract stays stable.
