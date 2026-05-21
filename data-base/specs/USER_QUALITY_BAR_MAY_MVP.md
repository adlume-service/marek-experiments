# User Quality Bar - Lumy Operator MVP

> Data: 2026-05-10.
> Status: quality bar do walidacji z uzytkownikami, nie dowod walidacji.
> Cel: zabezpieczyc majowy MVP przed budowaniem pod preferencje foundera zamiast realnej wartosci dla usera.

## 1. User truth > founder preference

Majowy Lumy nie jest dobry dlatego, ze:

- wyglada jak autonomiczny operator,
- ma provider/MCP integration,
- generuje ladny raport,
- potwierdza intuicje Marka.

Majowy Lumy jest dobry tylko jesli user po audycie:

1. rozumie jeden glowny blocker,
2. ufa, skad wzial sie wniosek,
3. wie, co zatwierdzic albo odrzucic,
4. szybciej podejmuje decyzje niz bez Lumy,
5. chce dac kolejne dane / konto / klienta do testu.

## 2. Primary user assumption

Zgodnie z klient master i produktem, pierwszy uzytkownik to raczej:

- wlasciciel malej agencji,
- freelancer performance/growth,
- founder ogarniajacy reklamy samodzielnie,
- osoba z bolem "nie wiem, czy problem jest w kampanii, trackingu czy stronie".

To nie jest na maj:

- enterprise marketing ops,
- duzy zespol z wlasnym BI,
- osoba oczekujaca pelnego autopilota,
- zimny self-serve user bez kontekstu i supportu.

## 3. Quality bar per audit

Kazdy audyt musi przejsc 8 checkow.

| Check | Pass | Fail |
|---|---|---|
| One blocker | Jest jeden primary blocker | Audyt ma 10 rownorzednych rekomendacji |
| Source trust | Kazdy claim liczbowy ma zrodlo albo `[BRAK DANYCH - do weryfikacji]` | Lumy dopowiada ROAS / wyniki bez danych |
| Decision clarity | User widzi approve/edit/reject/ask why | User dostaje raport bez decyzji |
| Action limit | Maksymalnie 5 pogrupowanych obszarow naprawy | Lista zadan robi sie backlogiem konsultingowym |
| Risk honesty | Unknown tracking blokuje scale | Lumy mowi "zwieksz budzet" przy niepewnym pomiarze |
| User language | Proste zdania, operator, bez SaaS buzzwordow | Generyczny raport PPC/AI |
| Time saved | User szybciej rozumie nastepny krok | User musi sam interpretowac output |
| Approval safety | Wszystko T0/T1, no auto-write | Plan sugeruje wykonanie zmian w kontach |

Audit failuje, jesli nie przejdzie dowolnego z tych checkow:

- source trust,
- decision clarity,
- risk honesty,
- approval safety.

## 4. 5-question post-audit interview

Po kazdym z pierwszych 5 audytow pytamy usera tylko o to:

1. Jaka decyzje podjales po tym audycie?
2. Ktory wniosek byl najbardziej uzyteczny?
3. Ktory fragment byl generyczny albo niepotrzebny?
4. Czy ufales zrodlom i poziomowi pewnosci?
5. Czy dalbys Lumy kolejne konto / klienta / dane?

Do `decision_log.md` dopisujemy:

- decyzje usera,
- jedno zdanie "why useful",
- jedno zdanie "what failed",
- czy user chce kolejny test.

## 5. Success thresholds before more automation

Nie automatyzujemy dalej providerow, OAuth ani write actions, dopoki nie ma:

- 5 realnych audytow,
- 3 audytow z decyzja usera,
- 2 userow, ktorzy chca kolejny audyt,
- 0 krytycznych halucynacji danych,
- 0 przypadkow rekomendacji scale przy unknown tracking.

Jesli te progi nie sa spelnione, problemem nie jest brak integracji. Problemem jest wartosc outputu.

## 6. What "great for users" means in May

Great does not mean full autonomy.

Great in May means:

- user nie musi zgadywac, od czego zaczac,
- Lumy nie ukrywa braku danych,
- plan jest krotszy niz raport agencji,
- decyzja jest bezpieczna,
- nastepny krok jest mozliwy w tym samym dniu,
- czlowiek nadal ma kontrole nad ryzykownymi akcjami.

## 7. Million-user implication

Jesli to kiedys ma sluzyc milionom, majowy fundament musi byc:

- source-linked,
- audytowalny,
- odporny na brak danych,
- nudno bezpieczny w approval-loop,
- mierzony decyzja usera, nie liczba integracji.

Nie budujemy w maju skali miliona userow. Budujemy zachowanie produktu, ktore nie zepsuje zaufania, gdy skala kiedys przyjdzie.
