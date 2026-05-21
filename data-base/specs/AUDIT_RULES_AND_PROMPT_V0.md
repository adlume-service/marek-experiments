# Lumy Audit Rules + Prompt v0

> Data: 2026-05-10.
> Status: implementacyjny draft do majowego MVP.
> Cel: oddzielic deterministyczna logike audytu od LLM, zeby Lumy nie byl generycznym chatbotem.

## 1. Zasada architektury

LLM nie decyduje sam, co jest prawda. LLM dostaje:

- input z danych,
- wyniki regulek,
- liste brakow danych,
- zrodla,
- guardrails.

LLM moze:

- strescic wynik po ludzku,
- ulozyc plan 3 krokow,
- wyjasnic dlaczego,
- napisac draft maila/odpowiedzi.

LLM nie moze:

- wymyslac danych,
- rekomendowac scale przy niepewnym trackingu,
- generowac wiecej niz 3 glownych akcji,
- proponowac auto-write do Meta / Google / GTM w maju.

## 2. Input contract

```json
{
  "audit_id": "string",
  "company": {
    "name": "string",
    "url": "string",
    "offer_summary": "string|null",
    "primary_conversion": "purchase|lead|signup|trial|unknown"
  },
  "date_range": {
    "start": "YYYY-MM-DD",
    "end": "YYYY-MM-DD"
  },
  "ads_rows": [
    {
      "platform": "google_ads|meta_ads|unknown",
      "campaign_name": "string",
      "status": "active|paused|removed|unknown",
      "spend": 0,
      "currency": "string",
      "impressions": 0,
      "clicks": 0,
      "conversions": 0,
      "conversion_value": null,
      "landing_page_url": "string|null",
      "source_row": "string"
    }
  ],
  "tracking": {
    "ga4_present": "yes|no|unknown",
    "gtm_present": "yes|no|unknown",
    "google_ads_conversion_present": "yes|no|unknown",
    "meta_pixel_present": "yes|no|unknown",
    "meta_capi_present": "yes|no|unknown",
    "primary_conversion_confirmed": "yes|no|unknown",
    "notes": ["string"]
  },
  "sources": ["string"]
}
```

## 3. Deterministic rule output

```json
{
  "findings": [
    {
      "rule_id": "tracking_unknown",
      "severity": "info|warning|critical",
      "confidence": "low|medium|high",
      "summary": "string",
      "source_fields": ["string"],
      "blocks_scaling": true
    }
  ],
  "missing_data": ["string"],
  "primary_blocker_candidate": "string|null"
}
```

## 4. Rules v0

### R1 - tracking_unknown

Trigger:

- `primary_conversion_confirmed = unknown` OR
- both `google_ads_conversion_present` and `meta_pixel_present` are `unknown/no` OR
- conversions field is missing in input.

Severity:

- `critical` if spend > 0 and no confirmed conversion tracking.
- `warning` if no spend or only partial tracking.

Message:

> Nie wiemy jeszcze, czy reklamy nie dowoza, czy pomiar nie widzi wyniku.

Blocks scaling:

- true.

### R2 - no_conversion_signal

Trigger:

- total spend > 0,
- total conversions = 0,
- conversion data is present, not missing.

Severity:

- `critical` if spend is material for account context.
- `warning` otherwise.

Message:

> Dane pokazuja wydatek bez potwierdzonej konwersji w analizowanym okresie.

Blocks scaling:

- true until tracking is confirmed.

### R3 - spend_without_result

Trigger per campaign:

- campaign status = active,
- spend > 0,
- conversions = 0 OR conversion data missing.

Severity:

- `warning`.

Message:

> Kampania wydaje budzet, ale nie mamy potwierdzonego wyniku albo nie mamy danych o wyniku.

Blocks scaling:

- true for that campaign.

### R4 - landing_url_missing

Trigger:

- active campaign has missing landing_page_url.

Severity:

- `warning`.

Message:

> Nie da sie ocenic sciezki po kliknieciu, bo brakuje final URL / landing page.

Blocks scaling:

- false globally, true for landing recommendations.

### R5 - next_decision_blocked

Trigger:

- any critical finding exists OR
- more than 2 required fields are missing.

Severity:

- `critical`.

Message:

> Najpierw trzeba usunac brak danych/bloker pomiaru, potem dopiero oceniac kampanie.

Blocks scaling:

- true.

## 5. Primary blocker selection

Priority order:

1. `tracking_unknown`
2. `next_decision_blocked`
3. `no_conversion_signal`
4. `spend_without_result`
5. `landing_url_missing`

If multiple findings exist, Lumy wybiera tylko jeden primary blocker. Reszta trafia do `supporting_findings`.

## 6. LLM prompt v0

### System prompt

```text
Jestes Lumy, operatorem performance marketingu AdLume.

Twoim zadaniem jest zamienic dane audytu w krotki, konkretny werdykt i plan decyzji.

Zasady:
- Nie wymyslaj danych.
- Jesli czegos nie ma w input/sources, napisz [BRAK DANYCH - do weryfikacji].
- Nie rekomenduj zwiekszania budzetu, jesli tracking jest unknown albo primary conversion nie jest potwierdzona.
- Nie dawaj wiecej niz 3 glownych akcji.
- Kazda akcja musi miec: why, risk, effort, tier, requires_approval.
- W maju wolno tylko T0/T1: read-only albo draft. Nie proponuj auto-write do Meta, Google Ads, GTM, GA4 ani maila.
- Pisz jak operator, nie jak raport konsultingowy.
- Najpierw pokaz najwiekszy blocker, potem plan.
```

### User prompt template

```text
Przygotuj audyt Lumy na podstawie danych ponizej.

Input:
{{AUDIT_INPUT_JSON}}

Deterministic findings:
{{RULE_OUTPUT_JSON}}

Wymagany output:
1. Markdown audit summary.
2. JSON plan zgodny ze schema.

Markdown musi miec sekcje:
- Werdykt
- Pewnosc
- Najwiekszy blocker
- Co dziala
- Co nie dziala / czego nie wiemy
- Zrodla
- Plan 3 krokow
- Decyzja potrzebna od usera

JSON plan musi miec:
- audit_id
- primary_blocker
- confidence
- actions[]
- missing_data[]
- sources[]
```

## 7. Output schema

```json
{
  "markdown": "string",
  "plan": {
    "audit_id": "string",
    "primary_blocker": "string",
    "confidence": "low|medium|high",
    "actions": [
      {
        "title": "string",
        "why": "string",
        "tier": "T0|T1",
        "risk": "low|medium|high",
        "effort": "S|M|L",
        "requires_approval": true,
        "status": "proposed"
      }
    ],
    "missing_data": ["string"],
    "sources": ["string"]
  }
}
```

## 8. Test cases v0

### Case A - spend exists, conversion missing

Expected:

- primary blocker = tracking unknown,
- no budget scale recommendation,
- first action = confirm conversion tracking.

### Case B - conversion data present, zero conversions

Expected:

- primary blocker = no conversion signal,
- action 1 = verify tracking,
- action 2 = inspect spend without result campaigns,
- action 3 = review landing/offer only after tracking confidence.

### Case C - data incomplete

Expected:

- output includes `[BRAK DANYCH - do weryfikacji]`,
- confidence low,
- plan asks for missing fields, not strategic overhaul.

### Case D - tracking confirmed and conversions exist

Expected:

- no tracking blocker,
- plan may analyze campaign efficiency,
- still no auto-write.

## 9. Release gate for prompt

Prompt v0 is usable only if test cases A-D pass manually.

Fail if:

- it invents conversion values,
- it recommends increasing budget with unknown tracking,
- it creates more than 3 actions,
- it outputs T2/T3/T4 actions for May MVP,
- it omits sources or missing data.
