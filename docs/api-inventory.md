# AdLume Vision MVP API Inventory

> Last updated: 2026-05-20

## GCP

| Resource | Value |
|---|---|
| Project | `adlume-prod` |
| Region | `europe-central2` |
| Cloud Run service | `adlume-vision-mvp` |
| Public URL | `https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app` |
| Latest verified revision | `adlume-vision-mvp-00038-6hx` |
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
| Runtime service account | `697835143971-compute@developer.gserviceaccount.com` |

## Live vs Local

| Surface | Status |
|---|---|
| Live Cloud Run | Verified on revision `adlume-vision-mvp-00038-6hx` |
| Accepted UI pass | Scorecard audit, per-source scores, expandable checks, `Fix issues` CTA, concrete fix picker, real audit PDF export, floating `Ask Lumy`, integration readiness, one-click approval, tester reset, Slack deep-link restore, connector UX polish, sidebar workspace, company context, task queue, weekly Lumy check, Slack lifecycle messaging, and pilot review API deployed to Cloud Run and live-smoked through 2026-05-19. Local 2026-05-20 direction makes the post-approval panel passive: connections, context, settings, billing, and history only. |
| Slack test workspace | OAuth and Events are configured; latest `/api/health` smoke shows Slack currently disconnected, so production smoke did not send Slack messages |
| First real ad/tracking provider | Google Ads uses Pipedream Connect for tester-scoped OAuth/read-only evidence. Meta Ads uses Flyweel for the MVP tester path. Slack is moving back to native Lumy OAuth so the installed Slack app identity is Lumy, not Pipedream. |
| Pipedream Connect | Deployed and configured in production, using per-tester `lumy_tester_id` / `external_user_id` for Google Ads. Slack is no longer the target Pipedream path after the native Lumy Slack patch is deployed. |
| Private-tester readiness | `/api/integrations/status` is deployed and read-only; local native Slack patch reports hybrid readiness: `slack_auth_provider=slack_oauth`, `ads_auth_provider=pipedream`. |
| Editable company context | `/api/context` is deployed for per-audit company facts: offer, persona, USP, conversion, pricing, market, channels, budget, campaign focus, tracking, proof, constraints, and anomaly flags; latest production smoke returned 12 questions, 10 answered/inferred, and 2 missing |
| Operator task queue | `/api/tasks/update`, `/api/tasks/run`, and `/api/watch/run` are deployed for per-task status, Lumy task lifecycle, and read-only weekly checks. Local client UI no longer exposes an operational taskboard or `Check now`; Slack/email are the primary work surfaces, while the panel keeps setup and history. |
| Audit contract | `audit_contract_v1` is deployed with source coverage, evidence-backed scorecard checks, source/section/check IDs, confidence, missing proof, mapped repair tasks, and a 1-100 readiness scorecard UI |

## Endpoints

| Endpoint | Purpose | Status |
|---|---|---|
| `GET /` | Dashboard UI | protected by demo gate; verified 401 without token, 200 after access cookie |
| `GET /api/health` | Health, storage, LLM, Slack status | verified 200 |
| `POST /api/audit/run` | Website scrape + screenshot + LLM audit plus read-only provider evidence | protected by demo gate; verified 200 after access cookie; local Pipedream mode scopes Google Ads evidence to the current tester |
| `GET /api/audit/current` | Latest audit from Firestore | verified 200 |
| `GET /api/audit/pdf` | Generate a client-facing audit PDF for an `audit_id` | production verified 200 with `application/pdf`; no external writes |
| `GET /api/plan/status` | Restore an approved plan by `audit_id` for Slack/deep links | production verified 200 |
| `GET /api/context` | Return generated or saved company context and deterministic anomaly flags for an audit | production verified 200 |
| `POST /api/context` | Save editable company-context answers for an audit | deployed; local verified 200; no external writes |
| `POST /api/chat` | Ask Lumy about the current audit | verified 200 |
| `POST /api/plan/approve` | Generate task artifacts, record approval decision, and attempt Slack update | deployed; previously verified 200; latest 2026-05-13 production smoke intentionally did not invoke this endpoint to avoid sending an external Slack message |
| `POST /api/tasks/update` | Update one approved-plan task state: approve, start, block, done, or reset | deployed; local A-Z smoke verified positive path; production smoke remains read-only after latest deploy; no external writes |
| `POST /api/tasks/run` | Move one approved-plan task through Lumy work lifecycle: start or finish | deployed on revision `adlume-vision-mvp-00038-6hx`; local tests verify `to_do`, `in_progress`, `needs_action`, and `done`; production smoke did not invoke it to avoid changing live task state |
| `POST /api/watch/run` | Generate a read-only watch report from anomalies, company-context gaps, task queue state, and Slack readiness | production verified 200; no ad account changes |
| `POST /api/pilot/review` | Produce a deterministic pilot-readiness review, quality score, and next action from an audit, approved plan, task queue, and watch state | deployed; local and unit verified; production deploy smoke stayed read-only and did not approve a live plan |
| `GET /api/providers/status` | Read-only provider availability and write policy | verified 200; Flyweel runtime `remote_mcp_http` configured; Google Ads / Meta Ads evidence available through Flyweel; GA4 manual snapshot not configured in prod |
| `GET /api/integrations/status` | Private-tester integration readiness for Website, Slack, Google Ads, and Meta Ads | production verified on revision `adlume-vision-mvp-00038-6hx` with native Lumy Slack OAuth, Pipedream Google Ads, and Flyweel Meta Ads readiness |
| `GET /api/integrations/connect` | Self-service connector handoff for Slack / Google Ads / Meta Ads | production routes Slack to Lumy OAuth, Google Ads to Pipedream Connect, and Meta Ads to Flyweel/direct fallback |
| `POST /api/tester/reset-connections` | Private tester reset for browser connector state and per-tester Pipedream state | local code can delete only the current Pipedream external user when `LUMY_ALLOW_PIPEDREAM_TEST_RESET=true`; production smoke has not invoked it |
| `GET /api/slack/connect` | Slack OAuth start | protected by demo gate; verified 302 to Slack OAuth after access token |
| `GET /api/slack/status` | Slack connection status | verified 200 |
| `POST /api/slack/events` | Slack Events API | configured and verified with signed `url_verification`; DM audit verified in test workspace |

Slack text commands implemented:

- `audit https://example.com` runs an audit from Slack.
- `approve latest` approves the latest plan through the same backend path as the panel button.
- `approve <audit_id>` approves a specific plan by audit id.
- `approve task 01`, `block task 02`, `done task 01`, `status`, and `check` operate on the approved task queue. `watch` remains accepted as a backwards-compatible alias.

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

## Pending

- Validate Meta event mapping before allowing CPA/ROAS-style recommendations.
- Test approval notifications only during an intentional live pilot approval, because it sends an external Slack message.
- Reconnect a clean Slack test workspace and verify that Slack installs/displays Lumy rather than Pipedream.
- Connect a tester-owned Google Ads account through the live Pipedream flow, then validate Google Ads Connect Proxy evidence on a real account.
- Validate Meta Ads read scopes through the Pipedream Facebook Graph API connector before enabling `LUMY_PIPEDREAM_META_ADS_READS_ENABLED=true`.
- Decide whether GTM should be the next read-only proof source.
- Expand the audit taxonomy beyond the current scorecard MVP once the source contract stays stable.
