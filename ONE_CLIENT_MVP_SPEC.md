# Lumy One-Client MVP - spec v0

> Data: 2026-05-10.
> Status: scope startowy dla testowego MVP na jednym kliencie.
> Pierwszy klient testowy: AdLume.
> Zasada: szybko, tanio, realnie uzytecznie; bez pelnej autonomii i bez write do kont reklamowych.

## 1. Goal Plan

### Goal

W 7 dni uruchomic testowe `Lumy One-Client MVP`, ktore dla AdLume zamienia URL + dane reklamowe + kontekst biznesu w audyt, 3-krokowy plan i approval-loop odzwierciedlajacy flow z `index.html`.

### Primary metric

Do konca testu klient albo Marek ma odpowiedziec na pytanie: `czy Lumy oszczedzil mi czas i dal jasniejsza decyzje niz reczny przeglad konta?`

Target:

- 1 realny audyt na realnych danych klienta,
- 1 plan z maksymalnie 3 dzialaniami,
- 1 decyzja usera: approve / edit / reject,
- czas od danych do pierwszego sensownego wyniku: < 60 minut w concierge v0.

### Scope

Jeden klient testowy (`AdLume`), jeden projekt reklamowy, jeden kanal kontaktu, jeden problem startowy:

- `conversion clarity`: czy wiemy, ktore leady / zakupy pochodza z reklam i co blokuje kolejna decyzje.

### Non-goals

- publiczny self-serve,
- pelna autonomia,
- auto-write do Google Ads / Meta Ads / GTM,
- wlasny OAuth,
- pelny Slack bot dla wielu workspace'ow,
- Teams,
- multi-client billing,
- kompletny dashboard.

### Sources of truth

- `index.html` - docelowy flow i obietnica UX,
- `DATA/api-inventory.md` - istniejacy stack AWS/GCP,
- `WIEDZA/06_PRODUKT/00_PRODUKT_MASTER.md` - aktywny kontekst produktu,
- `WIEDZA/02_KLIENT/00_KLIENT_MASTER.md` - potrzeby ICP,
- realne eksporty / screeny / raporty klienta,
- decision log audytu w folderze klienta.

### Guardrails

- Brak akcji write w kontach reklamowych.
- Brak zmian w GTM / tracking bez osobnej zgody.
- Brak publicznej obietnicy "autonomii".
- Brak wysylki do klienta koncowego bez potwierdzenia Marka.
- Brak platnego providera / OAuth / deployu cloud bez decyzji.
- Kazdy output zawiera `missing_data` i poziom pewnosci.

### Approval gates

Wymagaja osobnego `TAK` Marka:

- wybor konkretnego klienta,
- uzycie danych klienta,
- Slack webhook / Slack app / OAuth,
- provider: Pipedream / Composio / Zapier / n8n,
- deploy do AWS/GCP,
- jakakolwiek akcja write do Google Ads / Meta Ads / GTM,
- kontakt lub wysylka wyniku do osoby spoza zespolu.

### Done when

Test jest domkniety, gdy mamy:

- realny output dla jednego klienta,
- decyzje usera po audycie,
- log: co bylo trafne, co bylo generyczne, czego brakowalo,
- decyzje: `build dalej`, `zrob drugi klient`, albo `kill/pivot`.

## 2. Produkt: co ma byc "realne" w mockupie

Na potrzeby screen share demo "realne" oznacza: flow klika sie, zmienia stany, pokazuje operator log, zapisuje decyzje w interfejsie i jasno pokazuje, gdzie w przyszlosci podpina sie realny silnik. Nie oznacza jeszcze prawdziwego write do kont reklamowych ani publicznego deploya.

Mockup obiecuje 6 rzeczy. W MVP v0 kazda musi miec realny odpowiednik:

| Mockup | Realne zachowanie v0 |
|---|---|
| URL firmy | zapisujemy URL + podstawowy opis biznesu |
| Opcjonalne pliki | przyjmujemy brief / eksport CSV / screeny / raporty |
| Polacz Google Ads / Meta Ads / GTM | w v0: manual export albo read-only provider spike, bez wlasnego OAuth |
| Lumy jest w pracy | job status: `created -> waiting_for_data -> running -> plan_ready` |
| Audyt gotowy | markdown/JSON z werdyktem, blockerem, missing data i zrodlami |
| Plan zaakceptowany | decyzja usera zapisana w decision log; zadna akcja write nie odpala sie automatycznie |

Najwazniejsza interpretacja: Lumy nie jest dashboardem. Lumy jest operatorem decyzji.

## 3. Najtansza architektura, ktora ma sens

### Faza 0 - concierge runner, 1-2 dni

Bez chmury i bez OAuth.

```text
client data folder
  -> audit_request.json
  -> ads_export.csv / screenshots / notes
  -> deterministic checks
  -> LLM plan generator
  -> lumy_audit.md + plan.json
  -> manual Slack/mail message
```

Po co: sprawdzic, czy diagnoza i plan sa wartosciowe, zanim dotkniemy integracji.

### Faza 1 - thin cloud wrapper, 2-4 dni po pierwszym outputcie

Tylko jesli Faza 0 daje sensowny wynik.

```text
Slack/manual trigger
  -> AWS Lambda/API Gateway
  -> SQS job
  -> DynamoDB audit state
  -> analysis runner
  -> Slack notification / mail draft
  -> approval recorded
```

Nie robimy jeszcze pelnego Slack OAuth. Na jednym kliencie wystarczy:

- Incoming Webhook albo prosty Slack app w jednym workspace,
- albo mail, jesli Slack ma spowolnic start.

### Faza 2 - provider read spike, rownolegle albo po Fazie 0

Cel: sprawdzic, czy provider oszczedza czas na danych.

Kolejnosc:

1. Meta Ads read: Composio albo Pipedream.
2. Google Ads read: Pipedream albo Zapier raw/API report.
3. GTM/GA4 read: tylko jesli tracking clarity wymaga potwierdzenia.

Provider nie jest core produktu. Core to diagnoza + plan + approval-loop.

## 4. Minimalny data contract

### audit_request.json

```json
{
  "audit_id": "client_slug_2026_05_10",
  "client_name": "string",
  "website_url": "https://example.com",
  "channel": "slack|mail|manual",
  "primary_goal": "lead|purchase|booking|other",
  "business_context": "short text",
  "approved_data_use": true,
  "created_at": "2026-05-10T00:00:00Z"
}
```

### ads_export.csv minimum

```text
platform,account_name,campaign_name,status,spend,currency,impressions,clicks,conversions,conversion_value,landing_page_url,date_range,source_row
```

### plan.json

```json
{
  "audit_id": "string",
  "summary": "string",
  "primary_blocker": "string",
  "confidence": "low|medium|high",
  "missing_data": [],
  "sources": [],
  "actions": [
    {
      "id": "A1",
      "title": "string",
      "why": "string",
      "risk": "low|medium|high",
      "effort": "S|M|L",
      "tier": "T0|T1",
      "requires_approval": true,
      "status": "proposed"
    }
  ]
}
```

## 5. Audit rules v0

Rules before LLM:

1. `tracking_unknown`: missing conversion field or untrusted conversion source.
2. `no_conversion_signal`: spend > 0 and conversions empty / zero.
3. `spend_without_result`: campaign spend > threshold and 0 conversions.
4. `landing_url_missing`: no landing URL, so landing diagnosis is blocked.
5. `next_decision_blocked`: data gaps prevent scaling / pausing / budget decision.

LLM can write the explanation, but cannot invent missing metrics.

Required output:

- `what_works`,
- `what_does_not_work`,
- `primary_blocker`,
- `why_this_first`,
- `3_next_actions`,
- `missing_data`,
- `confidence`,
- `decision_needed`.

## 6. First 72h execution

### Day 0 - scope lock, 30 min

Decisions needed:

1. Ktory klient?
2. Czy mamy zgode na uzycie jego danych?
3. Czy kanal testu to Slack, mail czy manual?
4. Czy zaczynamy z manual export, czy od razu provider spike?

Default CTO:

- jeden cieply klient / projekt, nie zimny lead,
- manual export first,
- Slack jako notification tylko jesli jest prosty webhook,
- zero write.

### Day 1 - real audit without provider

Steps:

1. Skopiowac `audits/_template/` do `audits/<client_slug>_2026-05-10/`.
2. Uzupelnic `audit_request.json`.
3. Wrzucic `ads_export.csv` albo screeny + notes.
4. Uruchomic deterministic checks.
5. Wygenerowac `lumy_audit.md` i `plan.json`.
6. Wyslac / pokazac wynik Markowi, nie klientowi koncowemu.

Exit criteria:

- wiemy, czy Lumy potrafi dac sensowna decyzje na realnych danych.

### Day 2 - approval-loop

Steps:

1. Pokazac plan w formacie z mockupu: blocker + 3 kroki.
2. Marek wybiera: approve / edit / reject.
3. Decyzja trafia do `decision_log.md`.
4. Jesli approve: Lumy przygotowuje tylko draft/spec dzialania, nie wykonuje write.

Exit criteria:

- mamy realny approval-loop, nawet jesli jeszcze manualny.

### Day 3 - cloud/provider decision

Decyzja:

- jesli output jest wartosciowy: budujemy thin cloud wrapper albo provider read spike,
- jesli output jest generyczny: poprawiamy rules/context, nie dotykamy AWS.

## 7. Backlog implementacyjny

P0:

- stworzyc folder realnego audytu,
- wypelnic request + dane,
- wygenerowac pierwszy audyt i plan,
- zapisac decyzje usera.

P1:

- prosty local runner `audit -> plan`,
- walidacja CSV,
- markdown + JSON output,
- Slack/mail message template.

P2:

- AWS thin wrapper,
- Slack incoming webhook / app mention,
- EventBridge schedule,
- provider read spike.

Out until proof:

- multi-client auth,
- wlasny OAuth,
- auto-write,
- public pricing/tier MCP,
- pelny dashboard.

## 8. CTO recommendation

Startujemy od Fazy 0, bo to jest najtansza droga do prawdy.

Jesli pierwszy realny audyt nie daje decyzji, cloud tylko przyspieszy produkowanie slabego outputu. Jesli daje decyzje, AWS/Slack/provider sa naturalnym drugim krokiem i wtedy warto je budowac.
