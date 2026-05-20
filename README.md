# AdLume Vision MVP

Status: private Cloud Run operator demo for Lumy, now being reframed from a read-only audit/taskboard into an Agency Operator MVP.

Current handoff source of truth:

- `AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md`
- `LUMY_SLACK_OPERATING_MODEL_2026-05-20.md`
- `docs/ROADMAP.md`
- `DEV_TICKET_SET_MAY_MVP.md`

Product direction as of 2026-05-20:

- Lumy is a proactive AI performance marketing operator for existing Google Ads / Meta Ads accounts.
- Slack/email is the primary communication surface; dashboard is only setup, integrations, editable context, and change history.
- Every external change requires Marek approval in the pilot.
- Client-facing messages must explain business impact in plain language, not performance jargon.
- Provider writes are allowed only through Action Registry, approval, verification, and log. If an adapter cannot execute a change, Lumy must provide assisted/manual fallback.
- Task taxonomy for Google/Meta audit and recurring checks lives in `data/task-taxonomy.json`.

This is no longer only a clickable mockup. The current MVP flow does real local work:

1. User enters any website URL.
2. Lumy fetches the page, follows redirects, extracts HTML/source signals and CTA copy.
3. Lumy attempts a Playwright screenshot. If the local runtime blocks Chromium, it writes a visible fallback screenshot artifact.
4. Lumy generates an audit with OpenAI when `OPENAI_API_KEY` is configured, Anthropic when `ANTHROPIC_API_KEY` is configured, otherwise a deterministic fallback.
5. The audit is saved to `demo/state/audits/` and `demo/state/latest_audit.json`.
6. User can ask Lumy questions about the current audit in the chat.
7. User approves from Slack/email or the operator flow. Lumy writes approval/history artifacts and only then attempts execution or assisted/manual fallback.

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

## Optional Slack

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

- Google Ads and Meta Ads can be read through Flyweel MCP when `LUMY_FLYWEEL_MCP_URL` + `LUMY_FLYWEEL_API_KEY` are configured.
- `Run full audit` unlocks from real readable Google/Meta status when `/api/integrations/status` reports a connected account source.
- Local manual snapshots exist for Google Ads, Meta Ads, and GA4.
- GTM is still a supporting proof source candidate; the read adapter is not implemented yet.
- Meta CPA/ROAS advice stays blocked until the business conversion event mapping is validated.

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
