# MVP Data Contract v0 - Lumy Operator

> Data: 2026-05-10.
> Status: kontrakt implementacyjny do majowego MVP, po scope freeze.
> Cel: zdefiniowac minimalne dane i statusy potrzebne do audytu, planu i approval-loop bez budowania pelnego SaaS backendu.

## 1. Principle

Majowy MVP ma byc local-first / low-cost:

1. dane mozna zapisac jako JSON/CSV/Markdown w folderze audytu,
2. backend moze pozniej przeniesc te same struktury do SQLite/Postgres,
3. providerzy moga uzupelniac dane, ale nie zmieniaja kontraktu,
4. kazdy output musi wiedziec, z jakiego inputu powstal.

## 2. Storage layout v0

Jeden audyt = jeden folder:

```text
audits/YYYY-MM-DD_company-slug/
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

Required for Day 1:

- `input_company.md`
- `ads_export.csv`
- `tracking_notes.md`
- `lumy_audit.md`
- `plan.json`
- `decision_log.md`

Required for dev v0:

- `audit_request.json`
- `audit_input.json`
- `rule_output.json`

## 3. `audit_request.json`

Created from intake.

```json
{
  "audit_id": "2026-05-10_company-slug",
  "created_at": "2026-05-10T10:00:00+02:00",
  "status": "created",
  "user": {
    "name": "string|null",
    "email": "string",
    "company": "string|null"
  },
  "company_url": "https://example.com",
  "return_channel": "mail",
  "return_target": "marek@example.com",
  "consent": {
    "can_analyze_ads_data": true,
    "can_contact_external_tester": false,
    "can_use_provider_oauth": false
  },
  "provided_files": [
    {
      "type": "ads_csv",
      "path": "ads_export.csv"
    }
  ],
  "notes": "string|null"
}
```

Allowed statuses:

- `created`
- `waiting_for_data`
- `ready_for_audit`
- `running_rules`
- `generating_plan`
- `plan_ready`
- `waiting_for_approval`
- `approved`
- `edited`
- `rejected`
- `closed`
- `failed`

Status rule:

- missing required data -> `waiting_for_data`,
- invalid CSV -> `failed` with reason,
- plan generated -> `plan_ready`,
- mail/draft shown to user -> `waiting_for_approval`,
- user decision logged -> `approved`, `edited`, or `rejected`.

## 4. `ads_export.csv`

Minimal columns:

```csv
platform,account_name,campaign_name,status,spend,currency,impressions,clicks,conversions,conversion_value,landing_page_url,date_range,source_row
google_ads,Account A,Brand Search,active,120.50,EUR,1000,120,3,450.00,https://example.com,2026-05-01..2026-05-07,manual_row_1
```

Rules:

- `conversions` must be numeric or `[BRAK DANYCH]`.
- `[BRAK DANYCH]` conversions are not the same as `0`.
- `spend` must be numeric.
- `currency` is required if spend > 0.
- `landing_page_url` is required for active campaigns unless source lacks it.
- `date_range` must be explicit.

## 5. `tracking_notes.md`

Minimum:

```md
# Tracking Notes

- GA4 present: yes/no/unknown
- GTM present: yes/no/unknown
- Google Ads conversion present: yes/no/unknown
- Meta Pixel present: yes/no/unknown
- Meta CAPI present: yes/no/unknown
- Primary conversion confirmed: yes/no/unknown
- Primary conversion definition: purchase/lead/signup/trial/unknown
- Notes:
  - ...
```

If any field is unknown, output must carry `[BRAK DANYCH - do weryfikacji]`.

## 6. `audit_input.json`

Canonical input passed to rules and LLM.

```json
{
  "audit_id": "2026-05-10_company-slug",
  "company": {
    "name": "Company",
    "url": "https://example.com",
    "offer_summary": "string|null",
    "primary_conversion": "purchase"
  },
  "date_range": {
    "start": "2026-05-01",
    "end": "2026-05-07"
  },
  "ads_rows": [
    {
      "platform": "google_ads",
      "account_name": "Account A",
      "campaign_name": "Brand Search",
      "status": "active",
      "spend": 120.5,
      "currency": "EUR",
      "impressions": 1000,
      "clicks": 120,
      "conversions": 3,
      "conversion_value": 450,
      "landing_page_url": "https://example.com",
      "source_row": "ads_export.csv:2"
    }
  ],
  "tracking": {
    "ga4_present": "yes",
    "gtm_present": "unknown",
    "google_ads_conversion_present": "yes",
    "meta_pixel_present": "unknown",
    "meta_capi_present": "unknown",
    "primary_conversion_confirmed": "yes",
    "notes": ["string"]
  },
  "sources": [
    "input_company.md",
    "ads_export.csv",
    "tracking_notes.md"
  ]
}
```

## 7. `rule_output.json`

Generated before LLM.

```json
{
  "audit_id": "2026-05-10_company-slug",
  "findings": [
    {
      "rule_id": "tracking_unknown",
      "severity": "critical",
      "confidence": "high",
      "summary": "Nie wiemy jeszcze, czy reklamy nie dowoza, czy pomiar nie widzi wyniku.",
      "source_fields": [
        "tracking.primary_conversion_confirmed",
        "ads_rows[].conversions"
      ],
      "blocks_scaling": true
    }
  ],
  "missing_data": [
    "primary_conversion_confirmed"
  ],
  "primary_blocker_candidate": "tracking_unknown"
}
```

Allowed `rule_id` in May:

- `tracking_unknown`
- `no_conversion_signal`
- `spend_without_result`
- `landing_url_missing`
- `next_decision_blocked`

## 8. `plan.json`

The plan is the approval object.

```json
{
  "audit_id": "2026-05-10_company-slug",
  "summary": "string",
  "primary_blocker": "tracking_unknown",
  "confidence": "low",
  "actions": [
    {
      "id": "A1",
      "title": "Potwierdz primary conversion tracking",
      "why": "Bez tego nie wiemy, czy kampania nie dowozi, czy pomiar nie widzi wyniku.",
      "tier": "T1",
      "risk": "low",
      "effort": "S",
      "requires_approval": true,
      "status": "proposed"
    }
  ],
  "missing_data": [
    "primary_conversion_confirmed"
  ],
  "sources": [
    "audit_input.json",
    "rule_output.json"
  ],
  "created_at": "2026-05-10T10:30:00+02:00"
}
```

Plan rules:

- max 3 actions,
- every action is `T0` or `T1`,
- every action has `why`, `risk`, `effort`, `requires_approval`,
- `approved` does not execute external changes,
- if confidence is `low`, action 1 must reduce uncertainty.

## 9. `decision_log.md`

Append-only human-readable log.

```md
# Decision Log - 2026-05-10_company-slug

## 2026-05-10T10:00:00+02:00 - audit_created
- User:
- Company:
- Sources:

## 2026-05-10T10:30:00+02:00 - plan_generated
- Primary blocker:
- Confidence:
- Actions:

## 2026-05-10T10:45:00+02:00 - user_decision
- Decision: approved / edited / rejected / asked_why
- Notes:
- Next owner:
- Next deadline:
```

Allowed events:

- `audit_created`
- `data_received`
- `rules_completed`
- `plan_generated`
- `mail_draft_created`
- `plan_approved`
- `plan_edited`
- `plan_rejected`
- `asked_why`
- `audit_closed`
- `audit_failed`

## 10. `mail_draft.md`

No auto-send by default.

```md
Subject: Lumy audit ready: [Company]

Hi [Name],

Lumy found one main blocker:

[primary_blocker_summary]

Recommended next steps:

1. ...
2. ...
3. ...

Decision needed:

- Approve
- Edit
- Reject
- Ask why
```

Mail rules:

- draft only unless explicitly approved,
- never send to end client without separate approval,
- no claims not present in `plan.json`,
- no promise of full autonomy.

## 11. Implementation order

1. Create/read `audit_request.json`.
2. Parse `ads_export.csv` into `audit_input.json`.
3. Parse `tracking_notes.md` into `audit_input.json`.
4. Generate `rule_output.json`.
5. Generate `lumy_audit.md` and `plan.json`.
6. Create `mail_draft.md`.
7. Append decisions to `decision_log.md`.

## 12. Release gate

Do not run with a tester if:

- required files are missing,
- invalid CSV can still generate a plan,
- empty conversions are treated as zero conversions,
- `plan.json` has more than 3 actions,
- any action has tier above `T1`,
- `approve` triggers external write,
- `decision_log.md` is missing.
