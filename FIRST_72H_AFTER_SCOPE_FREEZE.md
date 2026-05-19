# First 72h After Scope Freeze - Lumy Operator MVP

> Data: 2026-05-10.
> Status: plan wykonawczy po decyzji Marka, nie zgoda na dzialania zewnetrzne.
> Cel: po scope freeze przejsc od planowania do pierwszego realnego audytu i decyzji provider go/no-go bez builder trap.

## 1. Entry criteria

Nie startujemy 72h run, dopoki nie ma jednego z ponizszych:

1. Marek odpowiedzial na P1-P10 z `INTERVIEW_95_PERCENT_SCOPE_FREEZE.md`, albo
2. Marek zaakceptowal 5 decyzji z `DECISION_BRIEF_FOR_MAREK.md`, albo
3. Marek jawnie napisal: "akceptuje rekomendowane defaulty CTO".

Dodatkowo przed jakimkolwiek provider/cloud/external action potrzebne jest osobne TAK.

## 2. Default scope, jesli Marek zatwierdzi rekomendacje

- Cel 31.05: proof + dogfooding.
- Pierwszy user: Marek na koncie AdLume, potem 2-3 cieple kontakty.
- Pierwszy problem: tracking / conversion clarity.
- Kanal: mail first.
- Dane: CSV/manual export + concierge.
- Autonomia: T0/T1 only, czyli read-only + draft.
- Publiczna obietnica: "operator testowany na realnych danych, wieksze zmiany wymagaja zgody".

## 3. 72h outcome

Po 72h maja istniec:

1. pierwszy realny audit folder w `audits/YYYY-MM-DD_firma/`,
2. `lumy_audit.md` na realnych danych,
3. `plan.json` z maksymalnie 3 akcjami,
4. `decision_log.md` z decyzja usera: approve/edit/reject/ask why,
5. provider spike decyzja: continue / pause / reject,
6. backlog tylko dla rzeczy, ktore odblokowuja kolejne 4 audyty.

Jesli po 72h nie ma decyzji usera, to nie mamy jeszcze operatora. Mamy generator raportu.

## 4. Day 0 - 30-60 min

Owner: Marek + CTO.

Inputs needed:

- wybrane konto/firma do pierwszego audytu,
- URL landingu,
- glowny cel kampanii: lead / purchase / signup / trial,
- definicja prawdziwej konwersji,
- dane reklamowe 7-30 dni albo zgoda na ich reczne zebranie,
- tracking notes: GA4, GTM, Meta Pixel/CAPI, Google Ads conversions,
- decyzja, czy provider spike ma ruszac rownolegle.

Outputs:

- scope freeze note,
- folder audytu skopiowany z `audits/_template/`,
- decyzja: Day 1 audit first, provider spike second.

Stop if:

- nie wiadomo, co jest konwersja,
- nie ma realnego spendu ani realnej strony,
- ktos chce zaczac od OAuth zamiast od pierwszego outputu,
- publiczna obietnica wykracza poza T0/T1.

## 5. Day 1 - Real audit without provider

Owner: operator + CTO review.

Use:

- `DAY1_SAMPLE_AUDIT_RUNBOOK.md`
- `AUDIT_RULES_AND_PROMPT_V0.md`
- `audits/_template/`

Tasks:

1. Uzupelnic `input_company.md`.
2. Uzupelnic `ads_export.csv`.
3. Uzupelnic `tracking_notes.md`.
4. Uruchomic deterministyczne reguly v0 recznie albo przez minimalny runner.
5. Wygenerowac `lumy_audit.md`.
6. Wygenerowac `plan.json`.
7. Zrobic CTO review przeciw release gate.
8. Wyslac albo pokazac draft tylko po manualnej zgodzie.
9. Zapisac decyzje usera w `decision_log.md`.

Quality gate:

- 1 primary blocker,
- maksymalnie 3 akcje,
- kazda akcja T0/T1,
- missing data oznaczone jawnie,
- zero rekomendacji scale przy unknown tracking,
- zero auto-write.

## 6. Day 2 - Provider spike only after Day 1 output

Owner: CTO/dev.

Use:

- `PROVIDER_SPIKE_MATRIX_2026-05-10.md`
- `PROVIDER_COST_NOTES_2026-05-10.md`
- `provider_spike/_template/`

Priority:

1. Composio: Meta Ads read + GA4 read, jesli auth burden jest niski.
2. Pipedream: Google Ads / GA4 / GTM inventory, jesli dev/free mode wystarczy.
3. Zapier/n8n: tylko notification/approval glue, jesli mail draft/link nie wystarcza.

Outputs:

- `provider_inventory.md`,
- `read_tools_allowlist.json`,
- `provider_go_no_go.md`.

Stop provider path if:

- wymaga platnej produkcji przed proofem,
- nie da sie ograniczyc write tools,
- auth/business review przekracza 2 dni,
- koszt 10 pilotow jest niejasny,
- spike zaczyna blokowac drugi realny audyt.

## 7. Day 3 - Operator loop v0

Owner: product/dev/operator.

Tasks:

1. Poprawic audit/prompt po pierwszym realnym feedbacku.
2. Ustalic format mail notification draft.
3. Spiac minimalny status: `created`, `waiting_for_data`, `running`, `plan_ready`, `waiting_for_approval`, `closed`.
4. Wybrac kolejne 4 audyty.
5. Zaktualizowac dev ticket priority tylko na bazie realnego bolu z Day 1.

Outputs:

- drugi audit candidate,
- poprawiony prompt/rules backlog,
- provider go/no-go,
- decision: concierge v0 do konca maja albo provider-backed v1.

## 8. Decision rules after 72h

### Continue concierge v0 if:

- Day 1 audit dal userowi konkretna decyzje,
- provider spike jest niejasny albo za wolny,
- kolejne audyty mozna robic recznie bez duzego kosztu.

### Continue provider-backed v1 if:

- provider read dziala szybko,
- read-only allowlist jest mozliwy,
- koszt 10 pilotow jest znany,
- provider skraca czas audytu bez psucia jakosci.

### Pause build if:

- output jest generyczny,
- user nie podejmuje decyzji,
- tracking/conversion clarity nie jest realnym bolem,
- wiecej energii idzie w integracje niz w 5 audytow.

## 9. Non-negotiables

- Nie placimy za provider production bez osobnego TAK.
- Nie kontaktujemy testerow z obietnica produktu bez osobnego TAK.
- Nie wykonujemy auto-write do Meta, Google, GTM, GA4, Slack ani maila.
- Nie obiecujemy pelnej autonomii w maju.
- Nie uznajemy demo na fake danych za sukces.
