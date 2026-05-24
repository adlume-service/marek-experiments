# Incidents

## 2026-05-22 - Slack thread reply accepted but Lumy did not answer

- Symptom: Marek replied in the Slack thread under a Lumy audit message, Slack Events returned `200`, but Lumy did not answer in the thread.
- Impact: Slack-first operator proof was incomplete; Lumy could send an audit thread but did not reliably continue the conversation in that thread.
- Root cause: `/api/slack/events` handled raw Slack message events directly. A thread reply without a URL fell through to the new-audit URL prompt, and Slack `message_replied` events were not normalized to the latest human reply before bot/subtype filtering. Replies were also posted without preserving the inbound `thread_ts`.
- Fix: added Slack event normalization for direct thread replies and `message_replied`, added `conversations.replies` lookup for the latest human thread reply, preserved `thread_ts` for responses, and routed no-URL audit-thread questions to a Polish audit-context answer path.
- Verification: `npm run check` passed with `126/126` tests.
- Prevention: regression tests now cover direct thread reply normalization, `message_replied` normalization, and a concrete Polish audit-thread fallback answer.
- Safety: local code only; no deploy, Slack send, provider write, tracking write, budget change, IAM change, or Secret Manager change was performed during the fix.
