# Provider Cost Notes - 2026-05-10

> Status: research z oficjalnych pricing/docs, nie decyzja zakupowa.
> Cel: sprawdzic, czy provider strategy spina sie z wymogiem "malym kosztem".

## 1. Summary

Najbezpieczniejszy kosztowo wariant majowy nadal jest:

1. `CSV/manual export` jako fallback.
2. Provider spike w trybie free/dev.
3. Zero produkcyjnego provider commitment bez osobnego TAK.

## 2. Provider cost readout

| Provider | Cost signal | Majowy wniosek |
|---|---|---|
| Pipedream | Free/dev mode istnieje, ale Connect w produkcji jest rozliczany przez API usage + external users. Pricing page pokazuje Connect jako platny plan z auth dla external users. | Dobry do spike, ostroznie z produkcja. Nie blokowac MVP na Pipedream, dopoki nie znamy tool inventory i kosztu 10 pilotow. |
| Composio | Free tier: 20K tool calls/mo. Paid: $29/mo for 200K tool calls/mo + additional calls. | Najlepszy kosztowo kandydat do Meta/GA4 spike, jesli auth burden jest akceptowalny. |
| Zapier MCP | Jeden successful MCP tool call = 2 Zapier tasks. Dostepne na wszystkich kontach, ale task quota moze sie szybko zuzywac. | Dobry do prostego notification glue, slaby jako core audit engine. |
| n8n Cloud | Starter 20 EUR/mo annually, 2.5K executions; Pro 50 EUR/mo annually, 10K executions. | Sensowny, jesli chcemy workflow control, ale na maj moze byc za ciezki vs prosty backend/concierge. |

## 3. Practical cost guardrails

### For May MVP

- Nie placimy za provider production przed pierwszym realnym audytem.
- Nie uzywamy providera jako krytycznej sciezki, jesli CSV/manual fallback wystarczy do proofu.
- Spike ma odpowiedziec na koszt `10 pilotow / 100 audytow miesiecznie`.
- Provider musi miec jasny kill switch: token revoke / endpoint rotate / plan cancel.

### Cost kill switches

Stop provider path if:

- wymaga platnego planu przed pierwszym realnym audytem,
- ma niejasny koszt per tool call / per user,
- wymaga dlugiego auth/business review,
- nie pozwala ograniczyc write tools,
- koszt przekracza wartosc proofu na tym etapie.

## 4. Notes per provider

### Pipedream

Official docs state:

- free access to Connect in development,
- Connect pricing uses API usage and external users,
- MCP tool calls consume credits,
- listing apps/actions/accounts does not consume credits.

Implication:

- Pipedream is useful for dev spike.
- Production use likely requires plan review before external users.
- Must estimate credits per audit.

Source:

- https://pipedream.com/docs/pricing
- https://pipedream.com/pricing?plan=Connect

### Composio

Official pricing page shows:

- Free: 20K tool calls/mo,
- $29/mo: 200K tool calls/mo,
- $229/mo: 2M tool calls/mo.

Implication:

- Best candidate for cheap tool-call experimentation.
- Cost is not the main blocker; auth/security/tool restriction is.

Source:

- https://composio.dev/pricing

### Zapier MCP

Official MCP usage docs state:

- one Zapier MCP tool call uses two Zapier tasks,
- successful external app calls count,
- listing tools, setup/auth, action history, and failed configuration calls do not count.

Implication:

- Good for simple mail/Slack path.
- Bad if a single audit needs many tool calls.

Source:

- https://docs.zapier.com/mcp/usage

### n8n

Official pricing page shows:

- Starter: 20 EUR/mo annually, 2.5K executions,
- Pro: 50 EUR/mo annually, 10K executions,
- pricing is by monthly workflow executions, not per step/user.

Implication:

- Predictable if workflow count is low.
- Adds setup/maintenance complexity compared with Day 1 concierge.

Source:

- https://n8n.io/pricing/

## 5. Recommendation

For May:

1. Run Day 1 audit without provider.
2. Spike Composio for Meta/GA4 if auth is easy.
3. Spike Pipedream for Google Ads/GA4/GTM if production cost can be deferred.
4. Use Zapier/n8n only if notification/approval-loop is faster than a simple mail draft/link.

Do not buy/activate production plans until:

- one real audit proves the output is useful,
- provider inventory confirms needed tools,
- read-only allowlist is possible,
- cost for 10 pilots is explicit.
