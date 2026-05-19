# Pipedream vs Flyweel decision note

Date: 2026-05-13

## Recommendation

Use Pipedream Connect as the preferred OAuth/user-auth path for replayable tester flows across Slack, Google Ads, and Meta. Keep Flyweel as the production fallback until Pipedream secrets are deployed and Meta Ads read scopes are validated.

## Why Pipedream is better for auth UX

- Pipedream Connect has explicit `external_user_id` scoping, so a tester can connect, list, and delete their own accounts without sharing a global workspace state.
- Connect Link gives us a hosted authorization URL, so the dashboard can redirect directly into OAuth and back into AdLume.
- Development mode is free to start with, but limited to 10 external users and personal testing.
- Pipedream exposes account listing and account/user deletion APIs, which matches the private-tester reset flow.

## Why it is not a full Flyweel replacement yet

- Google Ads has a Pipedream app slug: `google_ads`, with a documented special Connect Proxy request shape.
- Meta OAuth can use Pipedream's Facebook Graph API app slug: `facebook_graph_api`.
- Meta read evidence is still not production-ready until the connected app is validated with `ads_read` / `read_insights` on a real tester account.

## Current implementation

- Added `providers/pipedream-connect-client.mjs`.
- Added `LUMY_ADS_AUTH_PROVIDER=pipedream` support for `/api/integrations/connect`.
- Added local Google Ads read evidence through Pipedream Connect Proxy.
- Added a guarded Meta Graph read adapter behind `LUMY_PIPEDREAM_META_ADS_READS_ENABLED=true`; it is disabled by deploy default.
- Added `.env.example` settings for Pipedream Connect.
- Added optional tester reset guard: `LUMY_ALLOW_PIPEDREAM_TEST_RESET=true` deletes the Pipedream external user on reset.
- No ad account writes are enabled. This is auth/account-link groundwork only.

## Next technical step

1. Create a Pipedream project and OAuth client.
2. Add `PIPEDREAM_CLIENT_ID`, `PIPEDREAM_CLIENT_SECRET`, `PIPEDREAM_PROJECT_ID`, `PIPEDREAM_ENVIRONMENT=development`.
3. Set `LUMY_ADS_AUTH_PROVIDER=pipedream`.
4. Test Slack, Google Ads, and Meta OAuth from the dashboard.
5. Validate Google Ads read evidence through the Connect Proxy.
6. Validate Meta `ads_read` / `read_insights` through Facebook Graph API before enabling Meta read evidence.
