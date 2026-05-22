# Provider Cost Notes - 2026-05-10

> Status: research z oficjalnych pricing/docs, plus 2026-05-21 low-cost MVP decision.
> Cel: sprawdzic, czy provider strategy spina sie z wymogiem "malym kosztem".

## 1. Summary

Najbezpieczniejszy kosztowo wariant majowy nadal jest:

1. `CSV/manual export` jako fallback.
2. Provider spike w trybie free/dev/open-beta.
3. Zero produkcyjnego provider commitment bez osobnego TAK.
4. Zero all-in-one providera za ~$299/mo na MVP, dopoki nie ma dowodu, ze oszczedza wiecej pracy niz kosztuje.

## 2. Provider cost readout

| Provider | Cost signal | Majowy wniosek |
|---|---|---|
| Stape GTM / GA4 MCP | Free/dev signal; 2026-05-21 local smoke verified GTM read-only inventory on Compani; Stape GTM/GA4 endpoints are auth-gated. | Pierwszy wybor dla GTM/GA4 w tanim MVP. GTM read is verified; GTM write and GA4 tool inventory still require explicit setup/approval before client write. |
| Official Meta Ads MCP / Ads CLI | Recent public signal: open beta / free, endpoint `https://mcp.facebook.com/ads`; 2026-05-21 endpoint returned OAuth metadata and ads scopes. | Najlepszy kandydat dla Meta write bez platnego providera, ale status konta Marka i local tool inventory musza byc zweryfikowane. Do tego czasu [BRAK DANYCH - do weryfikacji]. |
| Official Google Ads API MCP | Official Google Ads Developer Blog: initial release read-only; no local CLI/tool was installed or exposed during 2026-05-21 smoke. | Dobry tani read/diagnostic adapter after setup. Do writes uzywac direct Google Ads API / Pipedream Proxy dopiero dla waskiej listy akcji po approval. |
| Pipedream | Free/dev mode istnieje, ale Connect w produkcji jest rozliczany przez API usage + external users. Pricing page pokazuje Connect jako platny plan z auth dla external users. | Dobry do spike, ostroznie z produkcja. Nie blokowac MVP na Pipedream, dopoki nie znamy tool inventory i kosztu 10 pilotow. |
| Composio | Free tier: 20K tool calls/mo. Paid: $29/mo for 200K tool calls/mo + additional calls. | Najlepszy kosztowo kandydat do Meta/GA4 spike, jesli auth burden jest akceptowalny. |
| Synter-style all-in-one provider | Researched as broad Google/Meta/GTM/GA4 candidate, but pricing signal around ~$299/mo for meaningful write/execution tier. | `NO-GO` for current MVP budget. Revisit only if low-cost stack fails and paid provider has clear ROI. |
| Zapier MCP | Jeden successful MCP tool call = 2 Zapier tasks. Dostepne na wszystkich kontach, ale task quota moze sie szybko zuzywac. | Dobry do prostego notification glue, slaby jako core audit engine. |
| n8n Cloud | Starter 20 EUR/mo annually, 2.5K executions; Pro 50 EUR/mo annually, 10K executions. | Sensowny, jesli chcemy workflow control, ale na maj moze byc za ciezki vs prosty backend/concierge. |

## 3. Practical cost guardrails

### For May MVP

- Nie placimy za provider production przed pierwszym realnym audytem.
- Nie uzywamy providera jako krytycznej sciezki, jesli CSV/manual fallback wystarczy do proofu.
- Spike ma odpowiedziec na koszt `10 pilotow / 100 audytow miesiecznie`.
- Provider musi miec jasny kill switch: token revoke / endpoint rotate / plan cancel.
- Preferujemy kilka darmowych/tanich adapterow za jednym Action Registry zamiast jednego drogiego providera.

### Cost kill switches

Stop provider path if:

- wymaga platnego planu przed pierwszym realnym audytem,
- kosztuje okolice `$299/mo` bez udowodnionego zwrotu,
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
