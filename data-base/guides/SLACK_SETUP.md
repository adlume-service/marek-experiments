# Slack Setup - Lumy MVP

Use native Slack OAuth for the user-facing `Connect to Slack` flow. This is the Lumy Slack app path, not the Pipedream Slack connector.

Cloud Run uses Slack Events API. Socket Mode is only for local development when there is no public request URL. OAuth state and installations are stored per tester/workspace, so a private tester should install and see Lumy in their own Slack workspace.

Current Cloud Run URL:

```text
https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app
```

## Create Slack App

For the Cloud Run demo, start from `slack-app-manifest.cloud-run.json`.

1. Create a Slack app for the test workspace.
2. Import the manifest or configure the same settings manually.
3. Add an OAuth redirect URL:

```text
https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app/api/slack/callback
```

4. Add bot scopes:
   - `app_mentions:read`
   - `chat:write`
   - `channels:history` for public test channels, or `groups:history` for private test channels
   - `im:history` for direct messages with Lumy
5. In Event Subscriptions, set request URL:

```text
https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app/api/slack/events
```

6. Subscribe to bot events:
   - `app_mention`
   - `message.channels` if the test channel is public and you want `audit https://...` without mentioning the bot
   - `message.groups` if the test channel is private
   - `message.im` if you want direct messages with Lumy
7. In App Home, enable the Messages tab and make sure it is not read-only.
8. Install the app to the workspace once through Lumy's `Connect to Slack` button.
9. Invite the bot to the test channel.
10. Copy the channel ID to `SLACK_CHANNEL_ID` if you want approved tasks to post into a fixed channel.

Socket Mode is optional for local development. The Cloud Run target uses Slack Events API.

## Values Needed

After creating the Slack app, copy these values from Slack into local files. Do not paste secret values into chat or docs.

```text
.credentials/slack_client_id.txt
.credentials/slack_client_secret.txt
.credentials/slack_signing_secret.txt
.credentials/slack_channel_id.txt # optional, C... or G...
```

Cloud Run env values after deploy:

```text
PUBLIC_BASE_URL=https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app
SLACK_CLIENT_ID=from Secret Manager
SLACK_CLIENT_SECRET=from Secret Manager
SLACK_SIGNING_SECRET=from Secret Manager
SLACK_CHANNEL_ID=from Secret Manager # optional
```

`SLACK_APP_TOKEN=xapp-...` is only needed if we run local Socket Mode with `npm run slack`.

Manual bot tokens are still supported for development, but they are not the product workflow.

## Cloud Run Setup After Slack App Exists

These commands change GCP secrets, IAM, and Cloud Run. They require explicit approval before running.

```bash
scripts/apply_slack_secrets_to_gcp.sh
scripts/deploy_cloud_run_with_slack.sh
```

After deploy, smoke test:

```bash
curl -s https://adlume-vision-mvp-tf5xtxpx3a-lm.a.run.app/api/health
```

Then open the dashboard, enter the demo token, and click `Connect to Slack`.

If Slack shows `Sending messages to this app has been turned off`, go to `App Home`, enable the Messages tab, and disable read-only mode for that tab. Direct messages also require `im:history` and `message.im`.

## Local Env

```text
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_CHANNEL_ID=C...
```

## Run

Stop `npm run dev` first if it is already running on port `5187`. `npm run slack` starts both the local dashboard server and the Slack bot.

```bash
npm run slack
```

Open the dashboard and click:

```text
Connect to Slack
```

## Test

In Slack:

```text
audit https://adlume.co
```

Expected result:

- Lumy replies that it is working.
- Lumy runs the same website audit as the dashboard.
- Lumy replies with the primary blocker and dashboard link.

If the dashboard is not reachable from another machine, screen share the local browser at:

```text
http://127.0.0.1:5187/
```
