# Scope Freeze Sign-off - Lumy Operator MVP

> Data: 2026-05-10.
> Status: formularz decyzji Marka przed startem Day 1 / dev / spike.
> Cel: zamienic rekomendacje CTO w jednoznaczne TAK/NIE, bez ukrytych zgod na koszty, cloud albo kontakt z testerami.

## 1. Decision

Scope freeze jest aktywny tylko gdy wszystkie pola ponizej sa wypelnione.

```text
Decision date:
Owner:

P1. Cel 31.05 = proof + dogfooding:
TAK / NIE / ZMIANA:

P2. Pierwszy user = Marek, potem cieple kontakty:
TAK / NIE / ZMIANA:

P3. Pierwszy use case = tracking / conversion clarity:
TAK / NIE / ZMIANA:

P4. Kanal = mail first:
TAK / NIE / ZMIANA:

P5. Dane = CSV/manual fallback + concierge OK:
TAK / NIE / ZMIANA:

P6. Human-in-loop 2-4 tygodnie:
TAK / NIE / ZMIANA:

P7. Autonomia = T0/T1 only:
TAK / NIE / ZMIANA:

P8. Primary risk to minimize:

P9. Capacity do 31.05:
- Marek:
- Dawid:
- Lukasz:
- Inni:

P10. Publiczna obietnica:
```

## 2. First audit target

```text
Firma/konto:
URL:
Cel kampanii:
Prawdziwa konwersja:
Zakres dat danych:
Czy jest realny spend: TAK / NIE
Czy mamy CSV/manual export: TAK / NIE
Czy mamy tracking notes: TAK / NIE
```

Start Day 1 jest zablokowany, jesli:

- nie wiadomo, co jest prawdziwa konwersja,
- nie ma realnego URL/landingu,
- nie ma realnego spendu ani realnych danych,
- user oczekuje auto-write albo pelnej autonomii w maju.

## 3. Separate approvals

Te zgody NIE sa objete scope freeze. Kazda wymaga osobnego TAK.

```text
Platny provider / paid plan:
TAK / NIE

Provider OAuth na zewnetrznym koncie:
TAK / NIE

Cloud deploy / zapis sekretow poza lokalnym workspace:
TAK / NIE

Kontakt do testerow z obietnica produktu:
TAK / NIE

Wysylka maila do kogokolwiek poza Markiem/testowym adresem:
TAK / NIE

Jakikolwiek auto-write do Meta / Google / GTM / GA4 / Slack / mail:
TAK / NIE
```

Default, jesli puste: `NIE`.

## 4. Start condition

Mozna zaczac Day 1 tylko gdy:

- sekcja 1 ma decyzje,
- sekcja 2 ma pierwsze konto/firme,
- wszystkie ryzykowne zgody w sekcji 3 sa jawnie `NIE` albo osobno zatwierdzone,
- pierwsza akcja to realny audyt bez providera, zgodnie z `DAY1_SAMPLE_AUDIT_RUNBOOK.md`.

## 5. Stop condition

Stopujemy i wracamy do decyzji, jesli:

- pojawia sie potrzeba platnego providera przed pierwszym audytem,
- dane sa fake albo zbyt niepelne do decyzji,
- output jest generyczny i nie prowadzi do decyzji usera,
- scope zaczyna obejmowac publiczny self-serve, auto-write, Teams albo full MCP tier.

## 6. After sign-off

Kolejnosc:

1. Skopiowac `audits/_template/` do `audits/YYYY-MM-DD_company-slug/`.
2. Uzupelnic `input_company.md`, `ads_export.csv`, `tracking_notes.md`.
3. Wygenerowac `audit_input.json` i `rule_output.json`.
4. Wygenerowac `lumy_audit.md`, `plan.json`, `mail_draft.md`.
5. Zapisac decyzje usera w `decision_log.md`.
6. Dopiero po tym zdecydowac, czy provider spike ma sens.
