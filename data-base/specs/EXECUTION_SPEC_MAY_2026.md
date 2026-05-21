# Lumy Operator MVP - Execution Spec na maj 2026

> Status: draft techniczno-produktowy, bez zgody na wdrozenie.
> Data: 2026-05-10.
> Powiazany plan: `GOAL_PLAN_MAJ_2026.md`.

## 1. Wersja produktu, ktora ma dzialac w maju

`Lumy Operator MVP` to nie pelny autonomiczny performance manager. To waski operator:

1. przyjmuje kontekst firmy,
2. laczy albo przyjmuje dane reklamowe,
3. generuje audyt,
4. proponuje 3-krokowy plan,
5. wraca na Slack/mail z decyzjami,
6. wykonuje tylko read-only i draft actions bez dodatkowej zgody.

Majowa wersja ma udowodnic, ze uzytkownik dostaje sensowna decyzje szybciej niz gdyby sam skladal Claude/Codex + eksporty + dashboardy.

## 2. Najmniejszy zakres funkcjonalny

### 2.1 Intake

UI:

- URL firmy,
- email uzytkownika,
- kanal powrotu: `Slack` albo `mail`,
- opcjonalne pliki/linki,
- checkbox: `Mam zgode na analize danych kont reklamowych`.

Backend:

- zapis `audit_request`,
- status: `created`, `waiting_for_data`, `running`, `plan_ready`, `waiting_for_approval`, `approved`, `closed`.

Acceptance criteria:

- request da sie zapisac bez OAuth,
- user widzi status requestu,
- brak danych oznacza jawne `waiting_for_data`, nie halucynowany audyt.

### 2.2 Data ingest

Priorytet majowy:

1. CSV/manual export jako fallback.
2. Provider spike dla OAuth/API.
3. Wlasne OAuth tylko jesli provider nie dowozi i jest zgoda.

Minimalne dane:

- `account_name`
- `campaign_name`
- `status`
- `spend`
- `impressions`
- `clicks`
- `conversions` albo `purchases/leads`
- `conversion_value` jesli dostepne
- `date_range`
- `landing_page_url`

Nice-to-have:

- ad copy,
- creative preview,
- events / tracking status,
- GTM container status,
- GA4 key events.

Acceptance criteria:

- pipeline umie powiedziec, ktore pola ma, a ktorych nie ma,
- kazdy output ma liste zrodel,
- brak conversion data blokuje twarde wnioski o ROAS.

### 2.3 Audit engine

Majowy audit engine ma byc deterministyczny + LLM, nie czysty LLM.

Reguly v0:

1. `no_conversion_signal`: spend > 0 i brak conversion events.
2. `tracking_unknown`: conversion field missing albo zrodlo niepotwierdzone.
3. `spend_without_result`: kampania wydala istotny budzet i ma 0 wynikow.
4. `landing_mismatch`: landing URL nie matchuje obietnicy reklamy albo brak jasnego CTA.
5. `next_decision_blocked`: brak danych uniemozliwia decyzje o skali.

LLM rola:

- streszcza wynik po ludzku,
- uklada 3-krokowy plan,
- tlumaczy `dlaczego zaczynamy od tego`,
- generuje pytania doprecyzowujace.

Acceptance criteria:

- plan nigdy nie ma wiecej niz 3 glownych krokow,
- kazdy krok ma `why`, `risk`, `effort`, `approval_required`,
- kazdy claim liczbowy linkuje sie do inputu albo ma `[BRAK DANYCH - do weryfikacji]`.

### 2.4 Plan and approval-loop

Plan schema:

```json
{
  "audit_id": "string",
  "summary": "string",
  "primary_blocker": "string",
  "confidence": "low|medium|high",
  "actions": [
    {
      "title": "string",
      "why": "string",
      "tier": "T0|T1|T2|T3|T4",
      "risk": "low|medium|high",
      "effort": "S|M|L",
      "requires_approval": true,
      "status": "proposed|edited|approved|rejected|done"
    }
  ],
  "missing_data": ["string"],
  "sources": ["string"]
}
```

Allowed in May:

- T0: read-only checks.
- T1: draft recommendation, draft client reply, draft tracking fix spec.

Blocked in May:

- T2/T3/T4 auto-execution.

Acceptance criteria:

- `Approve plan` zmienia status, ale nie wykonuje automatycznie zmian w ad accounts,
- Slack/mail notification zawiera tylko summary + CTA do decyzji,
- kazda decyzja zapisuje sie w decision log.

### 2.5 Communication channel

Recommended default: mail first.

Why:

- szybciej niz Slack OAuth,
- mniej tarcia dla agencji/freelancerow,
- zgodne z istniejacym MAILE/email-ops doswiadczeniem,
- latwiej utrzymac human-in-loop.

Slack as option:

- tylko dla dogfooding albo zaufanych testerow,
- dobry do analogii "Wiktor zyje w Slacku",
- wymaga decyzji OAuth/scopes.

Acceptance criteria:

- channel jest jeden per pilot,
- notification nie wysyla sie do klienta koncowego bez potwierdzenia,
- reply/edit trafia z powrotem do audytu.

## 3. Provider spike

### 3.1 Pipedream

Use case do sprawdzenia:

- czy da sie bez budowania OAuth pobrac Google Ads data potrzebne do audytu,
- czy da sie obsluzyc Slack/mail notification,
- czy production mode ma akceptowalny koszt i security model.

Evidence z oficjalnych docs:

- Pipedream MCP for developers deklaruje built-in user authentication i brak potrzeby samodzielnej obslugi token storage/refresh.
- Pipedream deklaruje 3000+ APIs i 10000+ tools przez MCP.
- Google Ads ma publiczny MCP server page, ale lista narzedzi nie byla widoczna w statycznym renderze dokumentacji.

Spike questions:

- Jakie dokladnie Google Ads tools sa dostepne?
- Czy jest Meta Ads?
- Czy mozna ograniczyc tools do read-only?
- Ile kosztuje produkcyjne uzycie na 10 pilotow?

Verdict before spike:

- najlepszy kandydat do szybkiego OAuth layer,
- nie opierac planu na nim bez tool inventory.

### 3.2 Composio

Use case do sprawdzenia:

- Meta Ads insights,
- ewentualnie Slack/Gmail,
- Google Ads tylko jako pomocnicze, nie pelny audit.

Evidence z oficjalnych docs:

- Composio Connect deklaruje MCP server z dostepem do 1000+ apps przez 7 meta-tools.
- Meta Ads toolkit ma 52 tools, w tym `Get Insights`, `Read Ad Sets`, `List Ads`, `Get Ad Accounts`.
- Meta Ads toolkit ma notatke: `Composio Managed App not available`, czyli trzeba sprawdzic auth burden.
- Google Ads toolkit publicznie pokazuje tylko 5 tools, glownie customer lists i get campaign by id/name; to wyglada za wasko na pelny audit.

Spike questions:

- Czy Meta Ads auth da sie zrobic bez Meta Business Verification AdLume?
- Czy read-only scopes sa wystarczajace?
- Czy Google Ads ma wiecej tools po zalogowaniu, czy publiczny toolkit faktycznie jest waski?
- Czy mozna wymusic approval przed write tools?

Verdict before spike:

- mocny kandydat dla Meta read,
- slaby kandydat jako jedyny provider calego MVP.

### 3.3 Zapier MCP

Use case do sprawdzenia:

- notification,
- draft mail,
- prosty routing danych do sheet/CRM,
- szybki operator workflow bez dev.

Evidence z oficjalnych docs:

- Zapier MCP daje dostep do prawie 8000 apps.
- Kazdy successful MCP tool call zuzywa 2 Zapier tasks.
- MCP server URL jest sekretem i trzeba go traktowac jak haslo.
- Tools musza byc jawnie skonfigurowane per endpoint.

Spike questions:

- Czy task cost jest akceptowalny przy 5-10 audytach?
- Czy da sie bezpiecznie ograniczyc akcje do draft/notify?
- Czy jest wystarczajacy audit history?

Verdict before spike:

- dobry szybki workflow glue,
- nie rdzen analityki reklamowej.

### 3.4 n8n MCP

Use case do sprawdzenia:

- wystawienie wlasnych workflow jako narzedzi,
- kontrola nad approval-loop,
- ewentualnie self-host gdy provider lock-in boli.

Evidence z oficjalnych docs:

- n8n MCP pozwala klientom MCP laczyc sie z workflowami.
- Klienci moga wyszukiwac workflow, interagowac z workflowami dostepnymi w MCP, triggerowac/testowac je oraz tworzyc/edytowac workflow i data tables.
- Workflowy domyslnie nie sa widoczne dla MCP; trzeba je jawnie wlaczyc.

Spike questions:

- Czy n8n cloud/self-host jest szybszy niz prosta serverless funkcja?
- Czy koszt utrzymania nie zjada "maly koszt"?
- Czy approval-loop da sie zrobic bez nadmiernej konfiguracji?

Verdict before spike:

- dobry, jesli chcemy kontrolowac workflow,
- moze byc za ciezki na maj, jesli celem jest proof.

## 4. Build plan: wariant najtanszy

### Sprint 0: Scope freeze, 0.5 dnia

Inputs:

- odpowiedzi Marka na 5-10 pytan,
- wybor pierwszego use case,
- wybor pierwszego kanalu.

Outputs:

- frozen one-pager,
- lista 5 pilotow,
- data access format.

### Sprint 1: Concierge v0, 1-2 dni

Build:

- intake form z mockupu,
- upload/link/manual data input,
- local/admin runner do audytu,
- plan JSON,
- mail notification.

No OAuth.

Success:

- Marek moze przeprowadzic audyt dla jednego realnego konta bez przepisywania wszystkiego recznie.

### Sprint 2: Provider spike, 2 dni

Build/test:

- Pipedream account + tool inventory,
- Composio Meta tool inventory,
- Zapier/n8n only if needed for channel.

Success:

- `provider_go_no_go.md` z odpowiedzia: co bierzemy, co odrzucamy, dlaczego.

### Sprint 3: Operator v1, 3-5 dni

Build:

- audit request status,
- deterministic checks,
- LLM plan generator,
- approval status,
- decision log,
- notification channel.

Success:

- 3 realne audyty end-to-end,
- kazdy ma plan i decyzje usera.

### Sprint 4: Pilot, do 31.05

Run:

- 5-10 audytow,
- review call po audycie,
- log feedbacku.

Success:

- decyzja: build dalej / pivot / kill,
- minimum 1 platny albo mocno zainteresowany pilot.

## 5. Wymagane decyzje przed startem dev

1. Cel MVP: proof / SaaS paid / Agency / dogfooding.
2. Pierwszy user segment.
3. Pierwszy use case audytu.
4. Kanal: mail czy Slack.
5. Data access: eksporty czy OAuth.
6. Czy concierge/human-in-loop jest akceptowalny.
7. Ile czasu dev jest realnie dostepne.
8. Czy komunikujemy to jako `Lumy`, `AdLume`, czy wewnetrzny pilot.

## 6. Non-negotiable safety rules

- No auto-write to Meta / Google / GTM in May.
- No auto-send to end clients.
- No hidden paid provider usage.
- No public promise of full autonomy.
- Every recommendation has source and confidence.
- Missing data is explicit.
- Any production deploy/cloud write needs normal CTO cloud safety protocol.

## 7. Definition of Done for May MVP

Done only if all are true:

- [ ] One intake path works.
- [ ] One data ingest path works.
- [ ] One audit use case produces useful output.
- [ ] One approval-loop works.
- [ ] One notification channel works.
- [ ] Decision log exists.
- [ ] 5 real audits completed.
- [ ] 3 users/plans validated as useful.
- [ ] Clear decision memo exists by 31.05.
