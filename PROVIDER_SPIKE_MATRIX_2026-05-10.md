# Provider Spike Matrix - Lumy Operator MVP

> Data: 2026-05-21 update.
> Status: v1 read-only spike matrix plus v2 execution-provider update plus low-cost provider decision plus 2026-05-21 read-only and paused write smoke.
> Cel: sprawdzic, ktore provider paths pozwola Lumy wykonywac lub wspierac akcje po approvalu Marka.
> Koszty i kill switche: `PROVIDER_COST_NOTES_2026-05-10.md`.
> Current source of truth: `AGENCY_OPERATOR_MVP_HANDOFF_2026-05-20.md`.

## 0.1 Low-cost provider decision - 2026-05-21

Decision after Marek budget check:

Do not buy a single paid execution provider at ~$299/mo for the MVP. Synter-style all-in-one provider is too expensive for the current stage unless it replaces substantially more work than the MVP needs.

New default: low-cost multi-provider stack behind one AdLume Action Registry.

Product/runtime must see one action interface:

```text
Lumy -> Action Registry -> provider adapter -> preview/diff -> approval -> execute/assist/manual -> verify -> history log
```

Provider-specific MCPs must not leak into Slack copy, audit prompts, approval parsing, history schema, or client-facing product logic.

### Target stack

| Surface | MVP adapter bet | Execution mode | Cost stance | Notes |
|---|---|---|---|---|
| GTM | Stape GTM MCP | `auto_execute` for workspace/tag/trigger/variable/version/publish after approval; `assisted_execute` if preview/diff is not reliable | Free/dev first | Marek already has working Stape context historically; local archive says Stape GTM MCP supported full CRUD for tags/triggers/versions. Must validate current OAuth and tool list before any client container write. |
| GA4 | Stape GA4 MCP | `auto_execute`/`read` for reporting/admin reads; writes are not priority | Free/dev first | GA4 remains proof/verification source in MVP, not the main mutation surface. |
| Meta Ads | Official Meta Ads MCP / official `meta-ads` CLI | Candidate `auto_execute` for read/write only if backend-safe auth is solved; otherwise `assisted_execute` or Flyweel/managed OAuth fallback | Free/open beta signal, but backend access must be verified | Official MCP capability is verified externally on Marek's account, and official PyPI `meta-ads` 1.0.1 is locally verified as a full command surface. Blocker: Lumy/Slack still lacks a backend token/OAuth bridge; CLI requires `ACCESS_TOKEN` and `AD_ACCOUNT_ID`. |
| Google Ads read | Official Google Ads API MCP server | `read` diagnostics/reporting | Free/open source | Official Google Ads Developer Blog says the initial MCP release is read-only. Good for diagnostics, not account mutation. |
| Google Ads write | Direct Google Ads API or Pipedream Connect Proxy | `assisted_execute` first; `auto_execute` only for narrow approved actions | No new paid provider commitment | Google Ads API `mutate` supports create/update/remove. For MVP, prefer payload/diff + manual or narrow direct API action rather than paid all-in-one provider. |
| Paid ads fallback | Existing Flyweel / Pipedream read-only paths | `read`/`assisted_execute` only | Already configured / dev mode | Keep existing adapters as fallback. Do not replace working read-only evidence until the cheaper stack is proven. |

### Budget rule

- Default target cost for provider spike: `$0/mo`.
- Acceptable temporary cost without a new decision: only free/dev/open-beta paths.
- Any paid provider plan, paid OAuth platform, production user billing, or new secret/cloud deploy needs explicit approval.
- `$299/mo` all-in-one providers are `NO-GO` for MVP unless a later proof shows they remove enough delivery work to justify the spend.

### Immediate spike order

1. Verify Stape GTM MCP tool inventory and OAuth access.
2. Verify Stape GA4 MCP reporting/admin reads.
3. Verify whether Marek's Meta account has official MCP/Ads CLI enabled.
4. Verify Google Ads official MCP read-only setup.
5. Build a 20-action matrix with columns: `action_id`, platform, adapter, `read/propose/dry_run/execute/verify`, risk tier, approval copy, manual fallback.

No external account write is allowed during this spike. If a tool exposes writes, first action is inventory/dry-run/paused draft only.

### Read-only smoke result - 2026-05-21

Scope: local/free read-only smoke only. No OAuth setup, no secret write, no paid plan, no Slack send, no cloud deploy, and no ad/tracking account mutation.

| Surface | Smoke result | MVP implication |
|---|---|---|
| GTM | GO for read-only inventory on the Compani account. Local GTM MCP listed accounts, web/server containers, workspaces, latest versions, and sample tags/triggers/variables. | GTM can be the first real proof source and the most promising low-cost write candidate, but writes still require preview/diff, explicit approval, and a separate dry-run/write smoke. |
| GTM web container | Found one web container with latest version `109`: `71` tags, `50` triggers, `52` variables, `7` custom templates. | Enough signal to audit existing conversion/consent/ads tags without adding a new paid provider. |
| GTM server container | Found one server-side container with latest version `27`: `8` tags, `11` triggers, `28` variables, `2` custom templates, `2` clients. | Server-side tracking can be included in the Compani tracking audit, but raw tag code/PII mappings must stay out of client copy. |
| Stape GTM endpoint | `https://gtm-mcp.stape.ai/mcp` returned `401`, so the endpoint exists and is auth-gated. | Endpoint verification is positive, but runtime should rely on the already exposed local GTM MCP session until Stape OAuth is intentionally configured. |
| Stape GA4 endpoint | `https://mcp-ga.stape.ai/mcp` returned `401` with OAuth protected resource metadata. No GA4 MCP tool was exposed locally. | GA4 remains the next OAuth/tool setup candidate; do not mark GA4 MCP as operational yet. |
| Meta official MCP / CLI | `https://mcp.facebook.com/ads` returned `401` with OAuth protected resource metadata and scopes including `ads_management`, `ads_read`, `catalog_management`, `business_management`, and `pages_show_list`. Generic `mcp-remote` and native `codex mcp add` both stopped before login with `Dynamic registration is not available for this client`. 2026-05-21 re-spike confirmed the current OAuth metadata exposes `registration_endpoint=https://mcp.facebook.com/.well-known/register/ads`, but a backend registration attempt with a loopback redirect still returned `invalid_client_metadata: Dynamic registration is not available for this client`. Marek verified an external pre-registered connector UI: it exposes read inventory, insights/anomaly/benchmark tools, account/campaign/ad set/ad/creative/catalog/page tools, and mutating tools including paused-by-default create campaign/ad set/ad/creative plus update/activate/custom-audience/catalog operations. Official PyPI `meta-ads` 1.0.1 installed locally in isolated Python 3.12/3.13 venvs and exposes campaign/ad set/ad/creative/catalog/dataset/insights commands, but its documented/current auth requires `ACCESS_TOKEN` and `AD_ACCOUNT_ID`; `meta auth` only exposes `status`. | Capability GO, backend access still blocked. Lumy Slack does not inherit the external connector token, official MCP dynamic client registration is unavailable to this backend client, and the CLI does not provide a login bridge from that session. Official MCP can be a manual/sidecar operator path, but not a Slack backend path until Meta provides a backend-safe OAuth bridge or pre-registered Lumy client path. |
| AdWeave Meta MCP | Public pricing page shows a free tier with one ad account and 50 plugin tool calls/month, plus a $29/mo launch unlimited tier. Endpoint `https://mcp.adweave.ai/meta-ads-mcp` returns 401 with Bearer auth; resource metadata advertises `mcp:tools`, Bearer header auth, and docs at `https://app.adweave.ai/mcp`. Added `scripts/adweave_mcp_smoke.mjs` / `npm run smoke:adweave`: without token it verifies metadata and returns `token_missing`; with `ADWEAVE_MCP_API_TOKEN` it only calls `initialize` and `tools/list`. Marek connected AdWeave and the read-only smoke listed 66 tools, including 27 write-candidate tools. A production Compani pilot/debug pass consumed `26/50` free monthly calls and recent ranges returned empty insight rows, with only historical `last_month` returning performance rows. | Freeze as active fallback candidate for MVP. It is tool-inventory verified, but the free call budget is too tight for iterative pilot work and the paid plan needs a separate budget decision. Do not run more AdWeave calls, paid checkout, write tools, live activation, budgets, financial scope, Slack sends, or production secret changes without separate approval. |
| Google Ads official MCP | No local `ads` / `google-ads-mcp` CLI or MCP tool was installed/exposed. Public official source says initial release is read-only. | Use it only as a read-only diagnostics candidate after install/config. For immediate app evidence keep existing Pipedream/Flyweel read paths and manual fallback. |

### AdWeave tool inventory smoke result - 2026-05-21

After Marek connected AdWeave and provided an API token, `npm run smoke:adweave`
called only JSON-RPC `initialize` and `tools/list`.

- Endpoint: `https://mcp.adweave.ai/meta-ads-mcp`.
- Protocol: `2025-06-18`.
- Tool count: `66`.
- Write-candidate count by local classifier: `27`.
- Safety: `0` tool calls executed, `0` external mutations, token not printed or stored.

Implication after the Compani usage check: AdWeave is no longer the default
managed fallback for MVP iteration. The free tier is useful for one-off inventory
smokes, but not for repeated Lumy audits or debugging; the paid plan requires a
separate budget approval. Keep the adapter code as a fallback, but do not spend
remaining AdWeave calls unless explicitly approved.

### Full GTM adapter decision - 2026-05-21

GTM should not stay read-only in the MVP. It is the first surface where real execution can be useful quickly, because the local MCP exposes workspace, tag, trigger, variable, version, preview, and publish operations.

Runtime rule:

```text
GTM action -> proposal/diff -> approval phrase -> executor bridge -> verify -> history log
```

Approval phrases:

- `TAK_GTM_WRITE` for create/update/revert/sync/container-version creation.
- `TAK_GTM_DELETE` for remove operations.
- `TAK_GTM_PUBLISH` for container version publish. Publish is never bundled with tag/trigger/variable creation.

Local runtime endpoint:

- `GET /api/providers/gtm/actions` lists full GTM capabilities.
- `POST /api/providers/gtm/actions` prepares dry-run/proposal by default. It executes only when a runtime executor bridge is configured and the required confirmation phrase is supplied.

No GTM write, delete, version creation, or publish was executed during this wiring step.

### Paused GTM write smoke result - 2026-05-21

After explicit Marek approval, the local GTM MCP session created one workspace-only smoke tag in Compani:

- Account/container/workspace: `6214771888` / `176152339` / `112`.
- Tag: `AdLume Smoke - Do not publish - 2026-05-21` (`tagId: 273`).
- Safety shape: custom HTML comment-only tag, `paused: true`, no firing triggers, no blocking triggers.
- Verification: read-after-write confirmed `paused: true`; workspace status showed the tag as `added`.
- Not done: no publish, no container version creation, no delete/revert, no workspace sync, no quick preview.

Implication: GTM write access is proven for workspace-level draft changes. Live-site changes still require proposal/diff, explicit approval, verification, and a separate `TAK_GTM_PUBLISH` gate.

Sources checked 2026-05-21:

- Stape GA4 MCP: https://stape.io/solutions/mcp-server-ga4
- Stape GTM MCP setup: https://stape.io/blog/mcp-server-for-google-tag-manager
- Stape MCP overview: https://stape.io/helpdesk/documentation/overview-of-model-context-protocol-mcp-server
- Google Ads API MCP server announcement: https://ads-developers.googleblog.com/2025/10/open-source-google-ads-api-mcp-server.html
- Meta official announcement URL was attempted but blocked by login/temporary block: https://www.facebook.com/business/news/meta-ads-ai-connectors
- Official Meta Ads CLI PyPI package: https://pypi.org/project/meta-ads/
- Secondary Meta MCP signal, to verify on account before trusting: https://mcp.directory/blog/meta-ads-cli-mcp
- AdWeave public docs: https://www.adweave.ai/ and https://www.adweave.ai/pricing
- AdWeave MCP registry mirror: https://mcp.so/server/adweave-meta-ads

Meta backend provider decision - 2026-05-21:

- Preferred: official Meta MCP, because the external pre-registered UI proved full read/write inventory and paused-by-default creation without a custom developer app. Companion candidate: official PyPI `meta-ads` 1.0.1 CLI, which exposes the needed command surface but still requires `ACCESS_TOKEN` and `AD_ACCOUNT_ID`. Blocker: Lumy backend/Codex cannot complete MCP OAuth because Meta rejects dynamic client registration for this client, and the CLI does not inherit the external MCP OAuth session.
- Re-spike result: official MCP dynamic client registration still returns `Dynamic registration is not available for this client`; official CLI `meta auth` still only exposes `status` and requires `ACCESS_TOKEN` for actual use. This means official MCP remains excellent for a manual/pre-registered connector workflow, but it is not yet callable from Lumy Slack backend.
- AdWeave fallback status changed after usage check: freeze by default. The Compani debug/audit path used `26/50` free monthly calls, so it is too expensive in free-tier calls for MVP iteration unless Marek explicitly approves the $29/mo plan or a one-off call.
- Next fallback to evaluate: a managed OAuth provider that does not require Marek to create a Meta Developer App, does not require copied Meta access tokens, exposes backend-callable credentials for Lumy, and has a cheaper/more predictable call model than AdWeave free tier. Pipeboard remote MCP is the first candidate only if it satisfies those constraints.
- Rejected for MVP runtime: PyPI `meta-ads-cli` 0.1.0 and npm `meta-ads` 0.17.0. Both are third-party/developer-app or copied-access-token style paths, which reintroduce the account-risk class Marek explicitly wants to avoid.
- Still approval-gated: any ad mutation, activation, budget change, financial scope, billing access, client-facing send, or production secret/config change.

Initial Pipeboard desk check - 2026-05-21:

- Pipeboard Meta Ads MCP has backend-callable API-token access for direct MCP calls and exposes 30+ tools including account/campaign/ad set/ad/ad creative/insights operations.
- Pricing page shows Free with `30` weekly AI tool executions and up to `2` ad accounts; Pro is `US$29.90/mo` with `500` weekly executions, up to `3` accounts, API access, permission-scoped tokens, and a 7-day free trial; Premium is `US$99/mo` with unlimited weekly executions.
- Permission-scoped / read-only tokens are documented as Pro+ features, which matters because Lumy should not receive broad write access before approval gates are proven.
- Open questions before using it: whether signup/connect requires no custom Meta Developer App for Marek, whether the free tier includes enough backend API token capability for one Compani smoke, whether insights for `last_14d` work on the Compani account, and whether token/account scoping can be enforced before any Slack-driven run.

Cross-platform MCP shortlist - 2026-05-21:

Goal: find one backend-callable provider for Lumy Slack that covers Meta Ads
and preferably Google Ads, without requiring Marek to create a Meta Developer
App or paste copied Meta access tokens.

| Provider | Platforms | Price signal | Backend/Lumy fit | Decision |
|---|---|---:|---|---|
| Pipeboard | Meta Ads, Google Ads, TikTok Ads, Snap Ads | Free `30` weekly executions; Pro `US$29.90/mo` with `500` weekly executions; Premium `US$99/mo` | Strongest low-cost candidate. Public docs show direct MCP URLs, OAuth, API-token direct access, permission-scoped/per-account tokens, Meta 30+ tools, Google Ads 35+ tools, and paused-by-default Google campaign creation. | First candidate to smoke. Use Free or Pro trial only after Marek approval; no campaign writes until read-only plus paused-draft smokes pass. |
| Blend MCP | Google Ads, Meta Ads, TikTok Ads, Microsoft Ads, Pinterest Ads | `US$29/mo` Launch with `500` marketing operations/month and 1 account per platform | Good price/platform signal, but public pricing page does not clearly prove backend API-token/direct MCP access or granular token scoping. | Second candidate if Pipeboard fails auth, data quality, or backend-token tests. |
| MarketingMCP | Google Ads, Meta Ads, GA4, GSC, Sheets | Pricing not visible in public extract | Broad tool count (`360+`) and clear read/write marketing scope, but cost and backend/token model need verification before trusting it for MVP. | Watchlist; do not subscribe before pricing/security check. |
| Markifact | Google Ads, Meta Ads, GA4, TikTok, LinkedIn Ads, Shopify, HubSpot, Slack, and more | Free signup credits; Pro `US$79/mo`; Team `US$249/mo` | Very strong workflow/agent layer, OAuth 2.1, explicit approvals on writes, and Slack/custom agent story. More of a marketing automation OS than a cheap MCP. | Premium fallback if we decide a broader workflow product is worth the extra cost. |
| AdWhiz | Google Ads, Meta Ads | Pro `US$79/mo` with 1 ad account and 500 API calls/month | Has dashboard + MCP API, but costs more than Pipeboard/Blend and gives fewer accounts. | Not first choice for MVP. |
| Composio | Metaads + Google Ads + many apps | Free `20K` tool calls/month; paid `US$29/mo` for `200K` calls | Google Ads looks useful, but Metaads FAQ says Metaads requires configuring your own OAuth credentials. That violates the no-custom-Meta-app constraint. | Reject for Meta runtime; possible future generic auth layer only. |
| Pipedream | Google Ads and many apps; existing stack | Credit/end-user pricing | Already useful for Google/Slack style integrations, but not a deep ad-operator MCP and previous testing showed gaps for campaign/ad creation. | Keep as existing read/connect fallback, not the new paid ads execution provider. |

Recommended next smoke: Pipeboard, in read-only mode first. Required evidence:

1. Can create a Pipeboard connection without Marek creating a Meta Developer App or copying a Meta access token.
2. Can get backend-callable MCP access via `Authorization: Bearer ...` or equivalent without relying on a human chat client session.
3. Can scope the token/account/tool permissions before Lumy sees it.
4. Can read Meta and Google account inventory plus last `7/14/30d` insights for one account.
5. Can prepare a paused draft/campaign object only after separate approval; no publish/activate/budget changes.

Pipeboard tool-list smoke result - 2026-05-21:

- `scripts/pipeboard_mcp_smoke.mjs` called only MCP `initialize` and `tools/list` for Meta Ads and Google Ads.
- Meta Ads endpoint `https://meta-ads.mcp.pipeboard.co/` listed `93` tools, including `47` local write-candidate names.
- Google Ads endpoint `https://google-ads.mcp.pipeboard.co/` listed `60` tools, including `33` local write-candidate names.
- Good signal: both platforms expose substantially broader surfaces than AdWeave's previous Meta-only smoke, and Google includes campaign/ad group/keyword/search terms/GAQL/mutate/reporting tools.
- Safety: `0` tool calls executed, `0` account inventory reads, `0` insights reads, `0` external mutations, token not printed or stored.
- Next gate: read-only account inventory for Meta and Google requires explicit approval because it touches connected ad account data and may consume Pipeboard executions.

Pipeboard account inventory smoke result - 2026-05-21:

- After `TAK_PIPEBOARD_READ`, called only read-only inventory tools: Meta `get_ad_accounts` and Google `list_google_ads_customers`.
- Meta Ads returned `8` accounts from `1` connection, including Compani target `act_1063237829107593` / `Health Being Lab` with active status (`1`), plus `Firmowy Rajd Rowerowy`, `AdLume`, `Gimpson`, and historical/disabled/closed accounts.
- Google Ads returned `3` customers from `1` connection, all queryable: `6714478717` / `BF+FRR (Compani)`, `3035488431` / `Health Being Lab`, and `9311397178` / `Między Projektami`.
- Safety: called `2` read-only tools, `0` insights reads, `0` external mutations, `0` Slack sends, token not printed or stored.
- Next gate: one-account insights smoke for Compani Meta `act_1063237829107593` and one selected Google customer requires explicit approval because it consumes more Pipeboard executions and reads performance data.

Pipeboard insights smoke result - 2026-05-21:

- Local Pipeboard API key was saved only in gitignored `.credentials/pipeboard.env` with file mode `600`; it was not printed, committed, or copied to production secrets.
- Meta Ads `get_insights` for Compani target `act_1063237829107593` / `Health Being Lab` returned an account-claim blocker: the ad account is currently linked to a different Pipeboard account.
- Meta Ads control smoke for `act_370635011704123` / `Firmowy Rajd Rowerowy` returned the same Pipeboard account-claim blocker. This means Pipeboard Meta can list accessible accounts, but cannot read insights for these accounts from the current Pipeboard account until the Pipeboard account/connection ownership is fixed or upgraded to a team/shared-account plan.
- Google Ads `get_google_ads_campaign_metrics` for `3035488431` / `Health Being Lab` returned a valid response but `0` spend/click/conversion metrics in `LAST_30_DAYS`.
- Google Ads control smoke for `6714478717` / `BF+FRR (Compani)` returned real `LAST_30_DAYS` metrics: `172558` impressions, `3613` clicks, `7556.84394` PLN cost, `25` conversions, `94639.56` conversion value, average CTR `0.020937887550852467`, average CPC `2.0915704234707997`.
- Safety: only read-only insights/metrics tools were called; no write, mutate, pause, enable, budget, Slack send, deploy, or production secret change.
- Provider implication: Pipeboard is a strong Google Ads MCP candidate now. It is not yet a working Meta Ads backend for the current account setup; next Meta step is to fix Pipeboard account ownership/connection, not write more adapter code.

Pipeboard tokenized Meta MCP URL follow-up - 2026-05-21:

- Marek provided the Meta Ads MCP URL with a query token; it was saved only in gitignored local `.credentials/pipeboard.env`, mode `600`.
- `scripts/pipeboard_mcp_smoke.mjs` now masks sensitive query params in endpoint output and supports token-scoped MCP URLs without sending the generic Bearer API key.
- Tokenized URL auth passed `initialize` + `tools/list` with `93` tools using URL-token-only auth.
- `get_ad_accounts` through the tokenized URL returned exactly one account: `act_370635011704123` / `Firmowy Rajd Rowerowy`, which matches the single-account Pipeboard AI Reports screenshot.
- Data-read result is still blocked/insufficient for Lumy: `get_account_info`, `get_campaigns`, and `get_insights` returned only `success` without rows; `bulk_get_insights` returned an explicit `ad_account_claimed` error for `act_370635011704123`.
- Interpretation: Pipeboard web UI can read Meta data, but the current backend-callable MCP token still does not expose usable Meta campaign/insight payloads to Lumy. Do not build the Meta runtime adapter on this token until Pipeboard account ownership/support resolves the mismatch. Keep Pipeboard for Google Ads; continue Meta provider search or ask Pipeboard support whether API access requires Pro/team/shared-account ownership.

Fresh Pipeboard API key single-account check - 2026-05-21:

- Marek generated a new Pipeboard API key after investigating the one-active-account hypothesis. The key was saved only in gitignored local `.credentials/pipeboard.env`, mode `600`.
- Default Meta MCP endpoint auth passed `initialize` + `tools/list` with `93` tools.
- `get_ad_accounts` returned exactly one account: `act_370635011704123` / `Firmowy Rajd Rowerowy`.
- `bulk_get_insights` for that account still returned `ad_account_claimed`.
- Interpretation: disconnecting/limiting Google Ads is unlikely to fix this. The current Pipeboard API key already sees only one Meta account, but that Meta account is still claimed by another Pipeboard account/API ownership context. Next action is Pipeboard support or a different Meta provider, not more local adapter work.

Pipeboard Meta claim release verification - 2026-05-22:

- Pipeboard support released the stale claim on `act_370635011704123`.
- Local read-only smoke now works through the default Pipeboard Meta MCP endpoint with the saved API key.
- `get_ad_accounts` returns one account: `act_370635011704123` / `Firmowy Rajd Rowerowy`.
- `bulk_get_insights` at account level for `last_7d` returns success: spend `1140.84`, impressions `91880`, clicks `1388`, CTR `1.510666`, CPC `0.821931`, and `5` purchase actions for `2026-05-15` to `2026-05-21`.
- `bulk_get_insights` at campaign level returns two active campaign rows for the same date window: `NBF Sales - Consolidated` and `MD / PUR / FRRuuu`.
- `get_campaigns` returns campaign inventory rows, including active `MD / PUR / FRRuuu`, paused `NBF Remarketing`, and active `NBF Sales - Consolidated`.
- Safety: read-only only; no mutations, write tools, budget changes, activation, Slack send, production secret write, or deploy.
- Decision update: Pipeboard Meta is unblocked as a local read-only backend candidate for the released FRR account. Next implementation step is a guarded Pipeboard read adapter behind the Action Registry/provider evidence layer. Any production wiring, Slack execution path, or write/paused-draft smoke still needs a separate approval gate.

## 0. V2 provider thesis - 2026-05-20

V1 szukalo glownie read-only evidence. V2 potrzebuje execution layer.

Nie zakladamy jednego magicznego MCP. Budujemy adapter layer:

- `auto_execute`: provider potrafi wykonac akcje po approvalu,
- `assisted_execute`: provider potrafi wygenerowac payload/diff albo wykonac czesc pracy,
- `manual_execute`: Lumy mowi, co zrobic w panelu, i zapisuje to jako manual fallback.

Wstepne ustalenia:

| Surface | Current best bet | Notes |
|---|---|---|
| Google Ads read/write | Direct Google Ads API or Pipedream Connect Proxy; Composio as candidate | Google Ads API `mutate` supports create/update/remove. Pipedream can proxy Google Ads API. Composio has `MUTATE_CAMPAIGNS` and `MUTATE_AD_GROUPS`, but looks narrower than full campaign/creative management. |
| Meta Ads read/write | Official Meta MCP/`meta-ads` CLI first; AdWeave managed OAuth fallback; direct Marketing API only after explicit risk acceptance | Official external connector inventory and official CLI command surface are verified, but backend OAuth/token bridge is missing. AdWeave has public free-tier/API-token/OAuth/paused-launch docs and should be the next cheap smoke if the official path cannot provide a safe backend token source. Third-party copied-token CLIs are rejected for MVP runtime. |
| GTM write | GTM/STAPE-style MCP | Local MCP discovery shows create/list/update/remove for tags, triggers, variables, workspaces and version/publish operations. This is likely the fastest real write path. |
| GA4 | Read/proof first | GA4 is validation/proof source in this MVP. Write is not top priority. |
| Creative generation | OpenAI API + Meta/Google publish path later | MVP should at least generate copy/briefs and diagnose fatigue. Full asset generation/publishing can be roadmap. |

Provider spike output must be an action matrix, not only a provider preference:

- action name,
- platform,
- source task from Excel if applicable,
- required data,
- adapter candidate,
- execution mode,
- dry-run/diff possible,
- approval copy,
- client-facing message,
- verification method,
- manual fallback.

Primary sources checked on 2026-05-20:

- Google Ads API mutate docs: https://developers.google.com/google-ads/api/rest/common/mutate
- Google Ads API campaign docs: https://developers.google.cn/google-ads/api/docs/campaigns/overview
- Google Ads API create ads docs: https://developers.google.cn/google-ads/api/docs/ads/create-ads
- Pipedream Connect API Proxy docs: https://pipedream.com/docs/connect/api-proxy
- Composio Google Ads toolkit: https://docs.composio.dev/toolkits/googleads
- Composio MetaAds toolkit: https://composio.dev/toolkits/metaads/framework/cli
- Meta Marketing API campaign docs: https://developers.facebook.com/docs/marketing-api/reference/ad-campaign-group
- Meta Marketing API ad creatives docs: https://developers.facebook.com/docs/marketing-api/reference/ad-account/adcreatives
- Google Tag Manager API docs: https://developers.google.com/tag-platform/tag-manager/api/reference/rest

Everything below is the original v1 read-only provider matrix and should be treated as historical context unless updated above.

## 1. Teza robocza

Najbezpieczniejszy wariant majowy:

1. `CSV/manual export` jako fallback i pierwsza sciezka concierge.
2. `Pipedream` jako pierwszy spike dla Google Ads / GA4 / GTM / notification.
3. `Composio` jako pierwszy spike dla Meta Ads i GA4.
4. `Zapier` albo `n8n` tylko jako workflow glue, nie jako core audit engine.

Powod: mockup obiecuje operatora decyzji, nie koniecznie natychmiastowy, pelny OAuth self-serve.

## 2. Minimalne potrzeby MVP

| Capability | Must-have na maj | Nice-to-have |
|---|---:|---:|
| Google Ads read | tak | write later |
| Meta Ads read | tak | write later |
| GTM read | tak, jesli obietnica tracking audit zostaje | publish later |
| GA4 read | tak, jesli mamy weryfikowac zakupy/leady | write/send events later |
| Slack/mail notify | tak | threaded chat later |
| OAuth/token storage | najlepiej provider | wlasne OAuth pozniej |
| Tool restriction | read-only/draft | granular role policy |
| Audit log | tak | immutable journal later |

## 3. Provider fit

### Pipedream

Fit:

- Google Ads: publiczny MCP server page istnieje.
- Google Analytics: publiczny MCP server page istnieje.
- Google Tag Manager: publiczny MCP server page istnieje.
- Developer docs deklaruja built-in auth dla userow, bez samodzielnego token storage/refresh.
- Developer docs deklaruja remote MCP server `https://remote.mcp.pipedream.net/v3`, 3000+ APIs i 10000+ tools.

Ryzyka:

- Publiczne pages dla Google Ads/GTM laduja "Available tools" dynamicznie, wiec statycznie nie potwierdzilem listy narzedzi.
- Trzeba sprawdzic, czy da sie ograniczyc tools do read-only.
- Trzeba sprawdzic production pricing i wymogi OAuth credentials.

Spike tasks:

- [ ] Zrobic konto/projekt Pipedream w development mode.
- [ ] Pobierz tool list dla `google_ads`.
- [ ] Pobierz tool list dla `google_analytics`.
- [ ] Pobierz tool list dla `google_tag_manager`.
- [ ] Sprawdz, czy da sie wykonac read-only query bez write scopes.
- [ ] Sprawdz Slack/mail notification path.
- [ ] Spisz koszt produkcyjny dla 10 pilotow / 100 audytow miesiecznie.

Go if:

- Google Ads + GA4 + GTM read dzialaja bez wlasnego OAuth,
- mozna trzymac production cost pod kontrola,
- narzedzia da sie ograniczyc tak, by agent nie mial auto-write.

No-go if:

- brakuje GTM/GA4 read dla tracking audit,
- tool inventory jest zbyt ogolny albo niestabilny,
- koszt albo auth flow jest wiekszy niz proste CSV concierge na maj.

Sources:

- https://pipedream.com/docs/connect/mcp/developers
- https://pipedream.com/docs/pricing
- https://pipedream.com/pricing?plan=Connect
- https://mcp.pipedream.com/app/google_ads
- https://mcp.pipedream.com/app/google_analytics
- https://mcp.pipedream.com/app/google_tag_manager

### Composio

Fit:

- Meta Ads toolkit ma 52 tools.
- W Meta Ads sa read tools potrzebne do MVP: `METAADS_GET_INSIGHTS`, `METAADS_READ_ADSETS`, `METAADS_LIST_ADS`, `METAADS_GET_AD_ACCOUNTS`.
- GA4 toolkit ma 69 tools i Composio Managed App available.
- Composio Connect deklaruje 1000+ apps przez MCP i meta-tools do discovery/auth/execution.

Ryzyka:

- Meta Ads docs mowia: `Composio Managed App not available`, wiec auth moze wymagac wlasnej konfiguracji Meta.
- Publiczny Google Ads toolkit pokazuje tylko 5 tools i wyglada zbyt wasko na pelny Google Ads audit.
- Toolkit zawiera write tools; trzeba wymusic read-only / approval.
- Composio examples czesto ustawiaja `require_approval: never`; dla AdLume majowo to jest nieakceptowalne przy write actions.

Spike tasks:

- [ ] Sprawdz Meta Ads auth: czy wystarczy API key/user token, czy potrzebna aplikacja Meta i business verification.
- [ ] Pobierz schema dla Meta read tools.
- [ ] Wykonaj test `get insights` na jednym ad account.
- [ ] Sprawdz, czy write tools da sie wylaczyc na poziomie session/toolkit/tool allowlist.
- [ ] Sprawdz GA4 `Run Report`, `List Key Events`, `List Google Ads Links`.
- [ ] Zweryfikuj, czy Google Ads ma szersze tools po zalogowaniu niz publiczne 5.

Go if:

- Meta read dziala szybko i bez dlugiego review Meta,
- mozna twardo allowlistowac tylko read tools,
- GA4 read jest latwy do uruchomienia.

No-go if:

- Meta auth wymaga dlugiego procesu business/app review,
- nie da sie bezpiecznie odciac write tools,
- Google Ads zostaje za waski i wymaga osobnego providera.

Sources:

- https://docs.composio.dev/docs/composio-connect
- https://docs.composio.dev/toolkits/metaads
- https://composio.dev/toolkits/googleads
- https://docs.composio.dev/toolkits/google_analytics
- https://composio.dev/pricing

### Zapier MCP

Fit:

- Najszybszy dla notification/workflow.
- Ma prawie 8000 apps.
- Tools sa jawnie konfigurowane per MCP server.
- Ma history tab dla akcji.

Ryzyka:

- Kazdy successful tool call zuzywa 2 Zapier tasks.
- MCP server URL jest jak haslo.
- To raczej glue do komunikacji, nie gleboki audit Google/Meta/GTM.

Spike tasks:

- [ ] Skonfigurowac endpoint tylko z mail/slack draft/notify.
- [ ] Sprawdzic task usage dla 1 pelnego audytu.
- [ ] Sprawdzic, czy history wystarczy do decision log albo trzeba wlasny log.

Go if:

- potrzebujemy natychmiastowego kanalu mail/Slack bez dev,
- task usage jest niski.

No-go if:

- robi sie drozej niz prosta wlasna funkcja,
- wymaga zbyt wielu tool calls per audyt.

Sources:

- https://help.zapier.com/hc/en-us/articles/36265392843917-Use-Zapier-MCP-with-your-client
- https://docs.zapier.com/mcp/usage

### n8n MCP

Fit:

- Dobre do wlasnych workflowow jako narzedzia.
- MCP access pozwala wyszukiwac workflow, interagowac z udostepnionymi workflowami, triggerowac/testowac je oraz tworzyc/edytowac workflow/data tables.
- Workflowy trzeba jawnie wlaczyc dla MCP.

Ryzyka:

- Moze dodac maintenance zamiast skracac droge.
- Wymaga decyzji cloud/self-host.
- Dla majowego proofu moze byc ciezsze niz serverless endpoint + CSV.

Spike tasks:

- [ ] Sprawdzic cloud/self-host koszt i czas uruchomienia.
- [ ] Zrobic 1 workflow: input JSON -> audit plan JSON.
- [ ] Wystawic workflow przez MCP.
- [ ] Sprawdzic, czy approval-loop jest prosty czy wymaga custom app.

Go if:

- chcemy szybko orkiestracji workflow z dobra kontrola,
- nie chcemy pisac backendu od zera.

No-go if:

- konfiguracja zajmuje wiecej niz 0.5-1 dnia,
- hosting/security zaczyna byc osobnym projektem.

Sources:

- https://docs.n8n.io/advanced-ai/mcp/accessing-n8n-mcp-server/
- https://n8n.io/pricing/

## 4. Recommended 2-day spike plan

### Day 1 - data read coverage

1. Pipedream: Google Ads, GA4, GTM tool inventory.
2. Composio: Meta Ads read test + auth burden.
3. Composio: GA4 read test.
4. Decision: czy provider stack pokrywa `tracking audit`.

Output:

- `provider_inventory.md`
- `read_tools_allowlist.json`
- sample response z kazdego providera.

Pusty template:

```text
PROJEKTY/ADLUME_VISION_MVP/provider_spike/_template/provider_inventory.md
PROJEKTY/ADLUME_VISION_MVP/provider_spike/_template/read_tools_allowlist.json
```

### Day 2 - operator loop

1. Wybrac jeden channel: mail first.
2. Zrobic test notification z planem audytu.
3. Zrobic test `approve/edit/reject` jako link/form/reply.
4. Spisac koszt i risk.

Output:

- `provider_go_no_go.md`
- `mvp_stack_decision.md`
- backlog "co robimy po maju".

Pusty template decyzji:

```text
PROJEKTY/ADLUME_VISION_MVP/provider_spike/_template/provider_go_no_go.md
PROJEKTY/ADLUME_VISION_MVP/provider_spike/_template/mvp_stack_decision.md
```

## 5. Default stack if no spike passes

Jesli providerzy nie dowoza w 2 dni:

- intake z mockupu,
- CSV/manual export,
- local/admin audit runner,
- LLM plan generator,
- mail notification,
- reczny review Marka.

To nadal moze byc realny majowy MVP, jesli dowiezie 5 audytow i decyzje userow.
