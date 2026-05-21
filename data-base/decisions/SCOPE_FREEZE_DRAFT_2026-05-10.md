# Lumy Operator MVP - Scope Freeze Draft

> Data: 2026-05-10.
> Status: rekomendacja CTO do zatwierdzenia, nie decyzja live.
> Cel: zamienic wizje z mockupu w zakres, ktory da sie dowiezc jeszcze w maju bez builder trap.

## 1. Rekomendowany zaklad majowy

**MVP ma udowodnic, ze Lumy potrafi wygenerowac realna decyzje operacyjna z danych marketingowych i poprowadzic usera przez approval-loop.**

Nie probujemy w maju udowodnic pelnej autonomii. Probujemy udowodnic:

- szybszy aha moment,
- mniej chaosu,
- jasny nastepny krok,
- zaufanie przez human-in-loop,
- potencjal do platnego pilota / proofu.

## 2. Rekomendowane odpowiedzi defaultowe

Te decyzje proponuje przyjac jako default, jesli Marek nie odwraca ich explicite.

| Decyzja | Rekomendacja | Dlaczego |
|---|---|---|
| Cel 31.05 | `proof + dogfooding`, nie od razu "pierwszy platny self-serve SaaS" | Najmniej ryzyka, najwieksza szansa na realny sygnal. Platnosc moze byc bonus, ale nie glowny warunek sukcesu. |
| Pierwszy user | Marek + 2-3 zaufanych testerow / cieple kontakty z IDI | Cold user wymaga brand promise i supportu, ktore moga spowolnic MVP. |
| Pierwszy use case | Tracking / conversion clarity | Mockup juz to pokazuje, a w produktowym kontekscie tracking jest warunkiem decyzji o skali. |
| Kanal | Mail first, Slack jako dogfooding opcjonalny | Mail ma mniejsze tarcie i mniej OAuth; Slack dobrze wyglada, ale moze zostac po spike. |
| Dane | CSV/manual export + provider spike | Najszybciej do realnych audytow; providerzy przyspieszaja, ale nie moga blokowac proofu. |
| Autonomia | T0/T1 tylko: read-only + draft | Minimalizuje ryzyko danych, reputacji i blednych akcji na kontach. |
| Marka | `Lumy by AdLume` w rozmowach pilotowych, bez publicznej obietnicy pelnej autonomii | Zachowuje kierunek z mockupu, ale nie przepala reputacji overpromisem. |
| Model operacyjny | Concierge/human-in-loop przez 2-4 tygodnie | Najtanszy sposob sprawdzenia, czy output jest wartosciowy przed automatyzacja. |

## 3. Scope frozen v0

### Build

1. Intake:
   - URL,
   - email,
   - kanal: mail/Slack,
   - pliki/CSV/linki,
   - zgoda na analize danych.

2. Data ingest:
   - CSV/manual upload jako fallback,
   - provider spike dla Google Ads / Meta Ads / GA4 / GTM,
   - explicit missing-data report.

3. Audit:
   - tracking unknown,
   - spend without result,
   - conversion signal missing,
   - landing mismatch light check,
   - next decision blocker.

4. Plan:
   - maksymalnie 3 akcje,
   - kazda akcja: why, risk, effort, tier, approval status,
   - no auto-write.

5. Approval-loop:
   - approve,
   - edit,
   - reject,
   - ask why.

6. Notification:
   - mail first,
   - Slack only if spike jest tani i szybki.

7. Decision log:
   - request,
   - data sources,
   - findings,
   - plan,
   - user decision,
   - next step.

### Do not build in May

- self-serve public OAuth for all users,
- auto-publish GTM,
- auto-pause / auto-budget changes,
- creative generation,
- Teams,
- role-based access,
- full multi-client dashboard,
- public `AdLume MCP` tier,
- full chat agent with unlimited tool access.

## 4. Success criteria

Majowy MVP jest wystarczajaco dobry, jesli do 31.05:

- wykonano 5 realnych audytow,
- minimum 3 plany zostaly ocenione przez usera jako przydatne,
- minimum 2 approval-loopi zakonczyly sie konkretna decyzja,
- minimum 1 osoba chce kontynuowac jako pilot / case study / platny klient,
- powstal decision memo: build dalej / pivot / kill.

Majowy MVP nie jest sukcesem, jesli:

- dziala tylko demo na fake danych,
- Lumy generuje generyczne porady bez zrodel,
- user nie podejmuje zadnej decyzji po audycie,
- dev ugrzeznie w OAuth/providerach bez realnych audytow,
- obietnica publiczna przekroczy realne mozliwosci produktu.

## 5. Plan od jutra

### Day 0 - decyzje Marka, 30 min

Marek odpowiada TAK/NIE:

1. Cel 31.05 = proof + dogfooding?
2. Pierwszy use case = tracking/conversion clarity?
3. Mail first?
4. CSV/manual fallback akceptowalny?
5. Concierge/human-in-loop akceptowalny przez 2-4 tygodnie?

Jesli 5x TAK, scope jest zamrozony.

### Day 1 - sample audit bez providera

Output:

- jeden realny audit na manualnych danych,
- plan JSON,
- mail notification draft,
- decision log.

Purpose:

- sprawdzic wartosc outputu zanim zaczniemy bawic sie OAuth.

### Day 2-3 - provider spike

Output:

- Pipedream inventory: Google Ads / GA4 / GTM,
- Composio inventory: Meta Ads / GA4,
- koszt,
- auth burden,
- read-only allowlist.

Decision:

- provider-backed v1 albo zostajemy przy concierge v0 do konca maja.

### Day 4-7 - operator v1

Output:

- intake,
- audit status,
- deterministic checks,
- LLM plan generator,
- approval status,
- decision log,
- mail notification.

### Week 2-3 - pilots

Output:

- 5-10 audytow,
- feedback,
- 1-2 pilot/case-study conversations.

## 6. First audit template

Minimalny output Lumy:

```md
# Audyt Lumy: [firma]

## Werdykt
[jedno zdanie: co blokuje nastepna decyzje]

## Pewnosc
High / Medium / Low

## Zrodla
- URL: ...
- Data range: ...
- Google Ads: dostepne / brak
- Meta Ads: dostepne / brak
- GA4/GTM: dostepne / brak

## Co dziala
1. ...

## Co nie dziala
1. ...

## Czego nie wiem
- [BRAK DANYCH - do weryfikacji] ...

## Plan 3 krokow
1. [T0/T1] ...
2. [T0/T1] ...
3. [T0/T1] ...

## Decyzja potrzebna od Ciebie
Zatwierdz / Edytuj / Odrzuc / Zapytaj dlaczego
```

## 7. Najwieksze ryzyko

Najwiekszym ryzykiem nie jest brak MCP. Najwiekszym ryzykiem jest zbudowanie ladnej automatyzacji, ktora nie zmienia decyzji uzytkownika.

Dlatego majowy MVP ma byc mierzony przez decyzje po audycie, nie przez liczbe integracji.
