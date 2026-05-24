# AdLume Vision MVP

Status: private Cloud Run operator demo for Lumy, now being reframed from a read-only audit/taskboard into an Agency Operator MVP.

Current handoff source of truth:

- `AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md`
- `LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`
- `docs/ROADMAP.md`
- `DEV_TICKET_SET_MAY_MVP.md`

Product direction as of 2026-05-20:

- Lumy is a proactive AI performance marketing operator for a business that starts from a website URL and connected Google Ads / Meta Ads accounts.
- Slack is the first primary communication surface; later this can expand to the user's chosen communicator. The dashboard is only setup, integrations, editable context, permissions, and history.
- The expected user flow is: enter website -> connect accounts -> review/manage context in a simple dashboard -> talk with Lumy in Slack while Lumy proactively monitors website, tracking, Google Ads, and Meta Ads.
- Lumy should compress analysis into a small number of meaningful messages. One proactive message should contain one insight, one business impact, one next action, and no dashboard dump.
- Every external change requires Marek approval in the pilot.
- Client-facing messages must explain business impact in plain language, not performance jargon.
- Provider writes are allowed only through Action Registry, approval, verification, and log. If an adapter cannot execute a change, Lumy must provide assisted/manual fallback.
- Task taxonomy for Google/Meta audit and recurring checks lives in `data/task-taxonomy.json`.

This is no longer only a clickable mockup. The current MVP already does real local work:

1. User enters any website URL.
2. Lumy fetches the page, follows redirects, extracts HTML/source signals and CTA copy.
3. Lumy attempts a Playwright screenshot. If the local runtime blocks Chromium, it writes a visible fallback screenshot artifact.
4. Lumy generates an audit with OpenAI when `OPENAI_API_KEY` is configured, Anthropic when `ANTHROPIC_API_KEY` is configured, otherwise a deterministic fallback.
5. The audit is saved to `demo/state/audits/` and `demo/state/latest_audit.json`.
6. User can ask Lumy questions about the current audit in the chat, but the target product loop is Slack-first.
7. User approves from Slack or the operator flow. Lumy writes approval/history artifacts and only then attempts execution or assisted/manual fallback.

## Run

```bash
npm install --cache /tmp/adlume-npm-cache
npm run dev
```

Open:

```text
http://127.0.0.1:5187/
```

Useful checks:

```bash
npm run check
bash verify_package.sh
curl -s http://127.0.0.1:5187/api/health
```

## Optional LLM

Without an API key, the MVP still works with a fallback audit. Recommended local setup:

```bash
cp .env.example .env
```

Then set one provider:

```text
LUMY_LLM_PROVIDER=auto
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
```

`server.mjs` loads `.env.local` and `.env` automatically.

Provider priority in `auto` mode:

```text
OpenAI -> Anthropic -> deterministic fallback
```

Anthropic is still supported:

```text
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-3-5-haiku-20241022
```

## Slack First

Slack has a product-style OAuth connect path:

```text
Connect to Slack -> Slack OAuth -> token stored in Firestore on Cloud Run -> Lumy can post updates
```

Cloud Run uses Slack Events API. Socket Mode is only for local development when there is no public Events API endpoint.

Detailed setup: `SLACK_SETUP.md`.

For local Socket Mode development only:

```bash
PUBLIC_BASE_URL=https://your-demo-url.example \
SLACK_CLIENT_ID=... \
SLACK_CLIENT_SECRET=... \
SLACK_APP_TOKEN=xapp-... \
npm run slack
```

Then click `Connect to Slack` in the dashboard.

After the app is installed, send Lumy:

```text
audit https://example.com
```

The bot will run the same website audit and reply with the primary blocker plus the local dashboard link.

The dashboard link is a details/history fallback, not the place where daily work should happen.

## Cloud Run

For a real product-like demo, use Cloud Run + Slack OAuth + Slack Events API:

- `CLOUD_RUN_MVP_PLAN.md`
- `CLOUD_DEPLOY_APPROVAL.md`
- `scripts/apply_slack_secrets_to_gcp.sh`
- `scripts/deploy_cloud_run_with_slack.sh`

This repo is prepared for Cloud Run, but deployment is approval-gated. Do not deploy or create cloud resources without explicit approval.

## Provider/MCP Slot

The current build keeps provider access behind an adapter boundary. It exposes provider readiness in `/api/providers/status`.
The local private-tester flow also exposes user-facing readiness in `/api/integrations/status`.

Current provider state:

- Production is verified on Cloud Run revision `adlume-vision-mvp-00046-6cd`.
- Google Ads and Meta Ads read-only evidence now use Pipeboard MCP: Google account `6714478717` / `BF+FRR (Compani)` and Meta account `act_370635011704123` / `Firmowy Rajd Rowerowy`.
- Final ads connector direction is Pipeboard for both Meta Ads and Google Ads. Production full-audit smoke `adlume-co-1779442006768` verified both sources with `notify_slack=false`, score `32`, quality `pass`, and no external-write task.
- Pipedream remains legacy/transitional for the older Google Ads tester flow, not the default next path.
- AdWeave and Flyweel remain fallback code paths, not the default next path for MVP work.
- `Run full audit` unlocks from real readable provider status when `/api/integrations/status` reports a connected account source.
- Local manual snapshots exist for Google Ads, Meta Ads, and GA4.
- Low-cost execution stack: guarded GTM adapter plus provider-specific ads adapters behind the Action Registry; official Meta MCP remains preferred in principle, but backend auth is blocked for Lumy until Meta supports a backend-safe OAuth path.
- GTM read-only inventory was verified locally on the Compani web/server containers on 2026-05-21. The runtime now exposes a full GTM adapter for tags, triggers, variables, workspace sync/preview, container version creation, and publish/remove boundaries through `/api/providers/gtm/actions`.
- GTM is not limited to read-only in the product model. It is `full_propose_dry_run_execute_guarded`: Lumy can prepare full MCP tool calls and store the latest proposal for Marek Slack approval, but actual writes require `TAK_GTM_WRITE`, deletes require `TAK_GTM_DELETE`, and publish requires `TAK_GTM_PUBLISH` plus a configured executor bridge.
- Stape GA4 and official Meta MCP endpoints are verified as auth-gated, but their account tool inventories are not configured in the current session. Official Google Ads MCP is a read-only candidate and is not locally installed/exposed yet.
- Meta CPA/ROAS advice stays blocked until the business conversion event mapping is validated.
- `/api/providers/actions` exposes the local Action Registry capability matrix. It does not execute provider actions.

Local Flyweel runtime helper:

```bash
npm run dev:flyweel
```

This reads `.mcp.local.json` from the Biznes workspace and does not print the API key.

Environment placeholders:

```text
LUMY_MCP_PROVIDER
LUMY_ADS_PROVIDER
LUMY_FLYWEEL_MCP_URL
LUMY_FLYWEEL_API_KEY
PIPEDREAM_MCP_URL
PIPEDREAM_API_KEY
COMPOSIO_API_KEY
ZAPIER_MCP_URL
```

Write policy for the MVP: `draft_or_requires_approval`. No account write action should run without a separate approval gate.

## State

Runtime artifacts are intentionally local and ignored by git:

```text
demo/state/latest_audit.json
demo/state/audits/
demo/state/tasks/
demo/state/tasks.jsonl
demo/state/decisions.jsonl
demo/state/chat.jsonl
demo/state/screenshots/
```

## Legacy

`demo_server.py` is the old static demo backend. Use `server.mjs` for the live operator MVP.
