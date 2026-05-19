# Provider Spike Matrix - Lumy Operator MVP

> Data: 2026-05-10.
> Status: research + checklist do 2-dniowego spike, nie decyzja zakupowa.
> Cel: szybko sprawdzic, czy mozemy zbudowac majowy MVP na istniejacych providerach zamiast budowac wlasne OAuth/API od zera.
> Koszty i kill switche: `PROVIDER_COST_NOTES_2026-05-10.md`.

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
