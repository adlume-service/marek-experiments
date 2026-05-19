# Interview do 95% pewnosci - Lumy Operator MVP

> Data: 2026-05-10.
> Cel: zebrac minimalny zestaw odpowiedzi Marka potrzebny do scope freeze.
> Uzycie: odpowiedz krotko pod kazdym pytaniem. Jesli odpowiedz brzmi "nie wiem", wpisz "nie wiem" - to tez jest informacja produktowa.

## 1. Prawdziwy cel

**P1. Co ma byc niepodwazalnym dowodem, ze MVP dziala 31.05?**

Wybierz jedno:

- A. Proof dla inwestorow: pokazujemy, ze Lumy realnie pracuje na danych i prowadzi decyzje.
- B. Dogfooding: Marek/AdLume Agency uzywa Lumy do realnej pracy na wlasnych/klienckich kontach.
- C. Pierwszy platny SaaS: user placi za samodzielne uzycie produktu.
- D. Agency revenue: Lumy pomaga domknac lub obsluzyc klienta Agency.

Moja rekomendacja CTO: **A + B jako primary, C/D jako bonus**.

Odpowiedz:

```text

```

## 2. Pierwszy uzytkownik

**P2. Kto konkretnie ma byc pierwszym userem testu?**

Wybierz jedno:

- A. Marek na koncie AdLume.
- B. Obecny klient / klient Agency.
- C. Cieply beta-tester z IDI.
- D. Zimny lead z reklamy.

Moja rekomendacja CTO: **A, potem C**. Zimny lead dopiero po pierwszym realnym audycie.

Odpowiedz:

```text

```

## 3. Pierwszy problem

**P3. Jaki problem Lumy ma rozwiazac jako pierwszy, zeby user poczul "to dziala"?**

Wybierz jedno:

- A. Tracking/conversion clarity: czy wiemy, ktore zakupy/leady sa z reklam.
- B. Wasted spend: gdzie wydajemy bez wyniku.
- C. Landing/offer: czy strona blokuje konwersje.
- D. Struktura kampanii: co poprawic w koncie.
- E. Follow-up po audycie: jak domknac klienta.

Moja rekomendacja CTO: **A**, bo bez tego reszta jest niepewna.

Odpowiedz:

```text

```

## 4. Kanal operatora

**P4. Gdzie Lumy ma wracac z decyzjami w majowym MVP?**

Wybierz jedno:

- A. Mail.
- B. Slack.
- C. In-app tylko.

Moja rekomendacja CTO: **A mail first**, Slack jako opcja po spike.

Odpowiedz:

```text

```

## 5. Dane i tarcie

**P5. Jaki poziom tarcia danych jest akceptowalny w pierwszym tescie?**

Wybierz jedno:

- A. Manual CSV/screeny/exporty sa OK.
- B. Musi byc OAuth / provider od razu.
- C. Moze byc concierge: Marek dostarcza dane recznie, user widzi tylko output.

Moja rekomendacja CTO: **A + C**, provider spike rownolegle, ale nie jako blocker.

Odpowiedz:

```text

```

## 6. Human-in-loop

**P6. Czy akceptujesz, ze przez 2-4 tygodnie Lumy jest czesciowo concierge/human-in-loop pod spodem?**

Wybierz:

- TAK
- NIE

Moja rekomendacja CTO: **TAK**. To nie jest oszustwo, jesli komunikacja nie obiecuje pelnej autonomii.

Odpowiedz:

```text

```

## 7. Poziom autonomii

**P7. Co Lumy moze robic w maju po zatwierdzeniu planu?**

Wybierz jedno:

- A. Tylko zapisac decyzje i przygotowac draft/spec zmiany.
- B. Wykonac low-risk zmiane po manualnej zgodzie.
- C. Wykonywac wybrane akcje automatycznie.

Moja rekomendacja CTO: **A**. B/C po realnym proofie i guardrails.

Odpowiedz:

```text

```

## 8. Najwieksze ryzyko

**P8. Czego najbardziej nie wolno popsuc?**

Wybierz maks 2:

- A. Reputacja / overpromise.
- B. Dane klientow / security.
- C. Koszt providerow/cloud.
- D. Czas dev / builder trap.
- E. Jakosc rekomendacji.
- F. Szybkosc majowego launchu.

Moja rekomendacja CTO: **A + D**, przy twardym minimum security.

Odpowiedz:

```text

```

## 9. Capacity

**P9. Ile realnie czasu dev/ops jest dostepne do 31.05?**

Wpisz:

- Marek: ___ h
- Dawid: ___ h
- Lukasz: ___ h
- Inni: ___ h

Moja rekomendacja CTO: jesli lacznie < 20-30 h, robimy concierge v0 + minimalny UI, bez pelnego provider stacku.

Odpowiedz:

```text

```

## 10. Publiczna obietnica

**P10. Jak ostro mozemy to nazwac wobec testerow?**

Wybierz jedno:

- A. "Nowy operator Lumy testowany na realnych danych, wieksze zmiany wymagaja zgody."
- B. "Autonomiczny agent performance marketingu."
- C. "Concierge audit powered by AdLume."

Moja rekomendacja CTO: **A**. B jest za mocne na maj.

Odpowiedz:

```text

```

## 11. Scope freeze rule

Jesli odpowiedzi sa zgodne z rekomendacja CTO:

- cel = proof + dogfooding,
- user = Marek / ciepli testerzy,
- use case = tracking/conversion clarity,
- channel = mail first,
- data = CSV/manual + concierge OK,
- autonomy = T0/T1,

to scope freeze = TAK i pierwsza akcja to `DAY1_SAMPLE_AUDIT_RUNBOOK.md`.

Jesli minimum 2 odpowiedzi ida w przeciwnym kierunku, trzeba zaktualizowac `SCOPE_FREEZE_DRAFT_2026-05-10.md` przed dev.
