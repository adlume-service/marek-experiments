# Day 1 Runbook - Sample Audit bez providera

> Data: 2026-05-10.
> Status: instrukcja operacyjna do pierwszego testu po scope-freeze.
> Cel: zrobic pierwszy realny audyt Lumy na manualnych danych, zanim zaczniemy provider/OAuth spike.

## 1. Dlaczego to jest pierwsze

Jesli Lumy nie potrafi wygenerowac uzytecznego planu na podstawie manualnych danych, providerzy tego nie naprawia. Providerzy tylko przyspiesza ingest.

Pierwszy test ma sprawdzic wartosc decyzji:

- czy Lumy widzi prawdziwy blocker,
- czy plan jest konkretny,
- czy user wie, co zatwierdzic,
- czy output nie jest generyczny.

## 2. Input minimalny

### 2.1 Dane firmy

- URL firmy / landingu.
- Co sprzedaje firma.
- Jaki jest glowny cel kampanii: lead, purchase, signup, trial.
- Jaki event jest "prawdziwa konwersja".

### 2.2 Dane reklamowe

CSV albo tabela z ostatnich 7-30 dni:

| Field | Required | Notes |
|---|---:|---|
| Platform | tak | Google Ads / Meta Ads |
| Campaign name | tak | nazwa kampanii |
| Status | tak | active / paused / removed |
| Spend | tak | kwota + waluta |
| Impressions | tak | jesli dostepne |
| Clicks | tak | jesli dostepne |
| Conversions | tak | jesli znane; jesli brak, wpisac `[BRAK DANYCH]` |
| Conversion value | nie | jesli e-commerce |
| Landing page URL | tak | albo campaign final URL |
| Date range | tak | np. 2026-05-01 - 2026-05-07 |

### 2.3 Tracking / analytics

Minimum:

- czy jest GA4,
- czy jest GTM,
- czy platformy widza conversion events,
- czy event zakup/lead jest oznaczony jako key event / conversion,
- czy Meta Pixel/CAPI albo Google conversion import dziala.

Jesli brak danych, wpisujemy jawnie `[BRAK DANYCH - do weryfikacji]`.

## 3. Folder audytu

Rekomendowany lokalny format:

```text
PROJEKTY/ADLUME_VISION_MVP/audits/YYYY-MM-DD_firma/
  audit_request.json
  input_company.md
  ads_export.csv
  tracking_notes.md
  audit_input.json
  rule_output.json
  lumy_audit.md
  plan.json
  mail_draft.md
  decision_log.md
```

Day 1 musi miec przynajmniej:

- `input_company.md`,
- `ads_export.csv`,
- `tracking_notes.md`,
- `lumy_audit.md`,
- `plan.json`,
- `decision_log.md`.

Dev v0 dodatkowo powinien wypelniac:

- `audit_request.json`,
- `audit_input.json`,
- `rule_output.json`,
- `mail_draft.md`.

Nie tworz tego folderu bez realnych danych. Runbook definiuje format.

Gotowy pusty template znajduje sie w:

```text
PROJEKTY/ADLUME_VISION_MVP/audits/_template/
```

Przed pierwszym audytem skopiuj `_template/` do folderu z data i nazwa firmy, potem uzupelnij realnymi danymi. Nie traktuj `_template/` jako audytu.

## 4. Audit steps

### Step 1 - Intake sanity

Sprawdz:

- czy wiadomo, co jest konwersja,
- czy jest date range,
- czy sa wydatki,
- czy sa landing URLs,
- czy dane sa z realnego konta.

Fail if:

- brak realnego spendu,
- brak URL/landingu,
- brak definicji konwersji.

### Step 2 - Tracking clarity check

Odpowiedz:

1. Czy wiemy, ktore zakupy/leady pochodza z reklam?
2. Czy Google/Meta widza ten sam typ konwersji?
3. Czy GA4/GTM potwierdza event?
4. Czy da sie bezpiecznie zwiekszyc budzet?

Output:

- `tracking_clear`: true/false/unknown
- `blocker`: jedno zdanie
- `missing_data`: lista

### Step 3 - Spend without result

Flaguj kampanie, gdzie:

- spend > 0,
- conversions = 0 albo brak conversion data,
- landing page istnieje,
- kampania aktywna.

Nie mow "kampania jest zla", jesli tracking jest nieznany. Mow:

> Nie wiemy, czy kampania nie dowozi, czy pomiar nie widzi wyniku.

### Step 4 - Landing light check

Tylko szybki check:

- czy landing jasno mowi co sprzedaje,
- czy CTA jest widoczne,
- czy oferta matchuje kampanie,
- czy strona wyglada na dzialajaca.

Nie rob pelnego CRO audytu.

### Step 5 - Generate plan

Plan ma miec maksymalnie 3 kroki:

1. napraw / potwierdz tracking,
2. dopiero potem ocen kampanie,
3. dopiero potem landing/offer.

Jesli inny problem jest ewidentnie wazniejszy, zapisz dlaczego.

## 5. Output format

### 5.1 `lumy_audit.md`

```md
# Audyt Lumy: [firma]

## Werdykt
[jedno zdanie]

## Pewnosc
High / Medium / Low

## Najwiekszy blocker
[jedno zdanie]

## Co dziala
- ...

## Co nie dziala / czego nie wiemy
- ...

## Zrodla
- ...

## Plan
1. ...
2. ...
3. ...

## Decyzja potrzebna od usera
Zatwierdz / Edytuj / Odrzuc / Zapytaj dlaczego
```

### 5.2 `plan.json`

```json
{
  "audit_id": "YYYY-MM-DD_firma",
  "primary_blocker": "",
  "confidence": "low",
  "actions": [
    {
      "title": "",
      "why": "",
      "tier": "T1",
      "risk": "low",
      "effort": "S",
      "requires_approval": true,
      "status": "proposed"
    }
  ],
  "missing_data": [],
  "sources": []
}
```

### 5.3 `decision_log.md`

```md
# Decision Log - [firma]

## Request
- Date:
- User:
- Data sources:

## Lumy recommendation
- Primary blocker:
- Confidence:
- Plan:

## User decision
- Approved / Edited / Rejected / Asked why:
- Notes:

## Next step
- Owner:
- Deadline:
```

## 6. Quality bar

Audyt przechodzi quality bar tylko gdy:

- ma realne zrodla,
- nie zmysla brakujacych danych,
- daje 1 glowny blocker,
- plan ma maksymalnie 3 kroki,
- user moze zatwierdzic albo edytowac plan,
- nie sugeruje auto-write do Meta/Google/GTM.

Audyt nie przechodzi, jesli:

- brzmi jak ogolny raport PPC,
- ma 10+ rekomendacji,
- mowi o ROAS bez conversion value,
- mowi "zwieksz budzet" przy niepewnym trackingu,
- nie wiadomo, co user ma zrobic dalej.

## 7. Completion criteria for Day 1

Day 1 jest zaliczony, gdy istnieje:

- jeden `lumy_audit.md` na realnych danych,
- jeden `plan.json`,
- jeden `decision_log.md`,
- jedna decyzja usera: approve/edit/reject/ask why.

Jesli nie ma decyzji usera, test nie potwierdza operatora. Potwierdza tylko generator raportu.
