# AdLume Agency Operator MVP - handoff dla Dawida i Lukasza

> Data: 2026-05-20
> Status: glowne zrodlo prawdy dla nowego kierunku MVP
> Cel: zbudowac w 2-3 tygodnie najprostsza wersje Lumy jako proaktywnego operatora performance marketingu dla istniejacych kont reklamowych.

## 1. Decyzja produktowa

Stary kierunek:

> "User robi audyt, wybiera poprawki, Lumy tworzy task board."

Nowy kierunek:

> "Lumy przejmuje role operatora: monitoruje konto, wykrywa problemy, rekomenduje konkretne zmiany i po akceptacji Marka wdraza je przez dostepne narzedzia/MCP."

To nie ma byc kolejny dashboard dla klienta. Glowna interakcja klienta i operatora ma sie dziac w Slacku, mailu albo innym komunikatorze.

Dashboard/panel ma byc pasywnym zapleczem: polaczenia, kontekst firmy, ustawienia, billing i historia zmian. Nie ma byc operacyjnym taskboardem ani miejscem codziennej pracy klienta. Po pierwszym audycie i pierwszych fixach glownym doswiadczeniem ma byc: "Lumy pisze do mnie tylko wtedy, gdy cos jest warte uwagi". Audyt pozostaje takeover/health-checkiem uruchamianym na starcie i okresowo, ale nie powinien byc stalym centrum produktu.

Nowy krytyczny wymog:

> Lumy ma tlumaczyc techniczne decyzje performance marketingowe na jasny jezyk biznesowy dla nietechnicznego end-customera.

Pod spodem Lumy moze tworzyc tagi, triggery, negative keywords, kampanie, ad sety, kreacje i taski techniczne. Na zewnatrz klient ma slyszec, co to zmieni w jego biznesie, ryzyku, wyniku albo spokoju operacyjnym.

### Sprint alignment - 2026-05-21 / context refresh 2026-05-22

Pierwotnie ten sprint byl tylko alignmentem wykonawczym MVP, bez finalnego pozycjonowania `SaaS vs AI-native agency`. Po decyzji 2026-05-22 live kierunek systemu to Agency-first: ten dokument pozostaje glownym handoffem dla budowy operatora, ale public-facing story, deck copy i investor-facing one-liner nadal wymagaja osobnej warstwy marketing/fundraising review przed uzyciem na zewnatrz.

Co zostaje jako `AI-native operator`:

- Slack/email-first daily experience: Lumy przerywa tylko wtedy, gdy znalazla istotny blocker, safe action, decyzje do zatwierdzenia albo wynik zatwierdzonej pracy.
- Cross-source bottleneck selection przed pierwsza wiadomoscia: tracking, wasted spend, campaign structure, landing page, creative, missing context albo stable account. Nie hardcodujemy tracking jako pierwszego scenariusza.
- Dwa tryby komunikacji: `client mode` dla prostego jezyka biznesowego i `operator mode` dla Marka z payloadem, ryzykiem, evidence, preview/diff, verification i rollback/recovery note.
- Approval-to-execution loop: finding -> recommended action -> risk tier -> preview/diff -> approval Marka -> execution/assisted/manual -> verification -> history log.
- Action Registry jako granica egzekucji. Provider writes sa dozwolone tylko jako zarejestrowane akcje z approvalem, logiem i fallbackiem `assisted_execute` albo `manual_execute`, jesli automatyzacja nie jest gotowa.
- Recurring operator loop na bazie `data/task-taxonomy.json`, ale pierwsza implementacja ma pokazac kilka pelnych klas akcji, nie probowac od razu automatyzowac wszystkich taskow.

Co jest tylko admin panelem:

- Website URL / first setup.
- Integrations: Slack/email, Google Ads, Meta Ads, GA4, GTM i pozniejsze zrodla klienta.
- Context: business facts, approval constraints, tracking assumptions i braki kontekstu.
- History: kto zatwierdzil, co Lumy zrobila, na jakiej podstawie, jaki byl status, co wymaga recznego follow-upu.
- Minimalny workspace po setupie, ktory prowadzi do weryfikacji kontekstu i podpiecia zrodel, ale nie staje sie miejscem codziennej pracy.

Czego nie budujemy przed odbiciem z Aleksem:

- Nowego dashboardu operacyjnego, score/fix cockpit, taskboardu albo kolejnej iteracji panelu dla samego polishu.
- Finalnej narracji `AI Native Agency`, deck copy, public-facing positioning ani investor-facing one-linera.
- Autonomii bez Marka. W MVP kazda zewnetrzna zmiana wymaga approvalu Marka, niezaleznie od risk tieru.
- Nowego frontu `US end-customer / AI Native Agency prospecting`.
- Provider-write obietnic bez spike'u i fallbacku. Jesli adapter nie potrafi wykonac akcji, Lumy ma generowac assisted/manual path, nie udawac auto-execution.
- Rozszerzania zakresu poza Slack/email communication quality, approval payload, action proposal record, execution/history log i kilka pierwszych klas akcji.

## 2. Dlaczego obecna roadmapa jest niespojna z nowym kierunkiem

Obecny MVP jest dobrym fundamentem technicznym, ale dokumenty nadal opisuja bezpieczny model read-only:

- `START_HERE.md` mowi, ze istnieje live Cloud Run, Slack OAuth, Google Ads read-only przez Pipedream i Meta przez Flyweel.
- `START_HERE.md` mowi tez, ze nie jest wlaczona zadna zewnetrzna akcja write do kont reklamowych lub trackingowych.
- `docs/ROADMAP.md` ma aktywny cel one-client pilot, ale domyslnym klientem jest `AdLume`, a nie Compani.
- `docs/ROADMAP.md` oraz `DEV_TICKET_SET_MAY_MVP.md` traktuja provider writes jako osobny, zablokowany zakres.
- `DEV_TICKET_SET_MAY_MVP.md` ustawia flow jako audit -> selected fixes -> local task board.
- `AUDIT_RULES_AND_PROMPT_V0.md` zabrania proponowania auto-write do Meta, Google Ads i GTM w maju.
- `DECISION_BRIEF_FOR_MAREK.md` rekomendowal proof + dogfooding bez auto-write.

Wniosek: nie trzeba wyrzucac obecnego MVP, ale trzeba nadpisac definicje maja. Obecny system jest baza pod operatora, nie finalnym modelem produktu.

## 3. Nowa definicja MVP

**Lumy Agency Operator MVP**:

Lumy dla istniejacego klienta:

1. laczy Website, Google Ads, Meta Ads, GTM, GA4 i Slack/email,
2. robi pelna diagnoze tracking + account setup + struktura kampanii + kreacje + biezaca optymalizacja,
3. pokazuje tylko najwazniejsze problemy i nastepne akcje,
4. wysyla proaktywne komunikaty do operatora,
5. przygotowuje konkretna zmiane,
6. po akceptacji operatora wykonuje ja przez MCP/API,
7. zapisuje co zrobilo, dlaczego, na podstawie jakich danych i jaki byl status.

Pierwszy pilot roboczy: **Compani**.

Nie zamykamy MVP na Compani. System ma dzialac dla dowolnego klienta, ktory ma istniejace konta reklamowe i mozna go podpiac do Google Ads, Meta Ads, GA4, GTM, domeny oraz Slack/email. Compani jest klientem pod reka, nie jedynym targetem produktu.

Pierwszy operator approval layer: **Marek**. Klient koncowy nie musi jeszcze sam zatwierdzac wszystkich zmian.

## 4. Zasada UX

Nie mowimy:

> "5 rzeczy wymaga decyzji."

Mowimy:

> "12 search terms nie pasuje do biznesu. Rekomenduje je wykluczyc, bo nie chcemy sie pojawiac na takie hasla. Zatwierdzic?"

Albo:

> "Przeanalizowalem GTM i strone. Konwersja `purchase` nie dziala, bo w GTM brakuje tagu Google Ads Conversion oraz event nie jest wysylany na thank-you page. Przygotowalem plan naprawy. Po akceptacji wdroze tag, trigger i test."

Approval nie ma przerzucac myslenia na usera. Lumy ma wykonac diagnoze i pokazac operatorowi gotowa, konkretna rekomendacje. Decyzja ma byc binarna: approve / edit / reject / ask why.

### Zasada komunikacji do end-customera

Lumy nie komunikuje sie z klientem jak performance specialist do performance specialist. Klient jest nietechniczny i chce wiedziec:

- co jest problemem,
- dlaczego to szkodzi biznesowi,
- co Lumy zrobi,
- czy to jest bezpieczne,
- kiedy dostanie update,
- czego od niego potrzebujemy, jesli cokolwiek.

Przyklad zle:

> "CTR spadl o 2 pp, a tCPA learning jest niestabilny."

Przyklad dobrze:

> "W tym tygodniu reklamy przyciagaly mniej osob, ktore faktycznie chca kupic. Zanim zwiekszymy budzet, poprawie kierowanie i sprawdze, czy pomiar sprzedazy dziala poprawnie."

Przyklad tracking:

> "Nie widzimy wiarygodnie, ktore reklamy koncza sie zakupem. To znaczy, ze system moze wydawac budzet na zle kampanie. Naprawie pomiar zakupu i dam znac, kiedy bedziemy mogli bezpiecznie optymalizowac reklamy."

Raporty tez maja byc biznesowe, nie metrykowe. Metryki sa dowodem pod spodem, ale komunikat dla klienta ma odpowiadac na pytanie: "czy marketing idzie w dobra strone i co zostalo zrobione?".

## 5. Docelowy "wow moment"

Klient lub operator laczy konta. Po kilku minutach Lumy pisze:

> "Znalazlem 3 problemy, ktore realnie blokuja marketing:
> 1. Purchase tracking nie dziala w Google Ads.
> 2. 12 search terms nie pasuje do oferty i przepala budzet.
> 3. Jedna kampania ma spend bez wyniku przez 7 dni.
>
> Najpierw naprawie tracking, potem wyklucze oczywiste search terms, a kampanie ze spendem bez wyniku oznacze do przegladu. Potwierdzasz?"

Po akceptacji:

> "OK. Wdrazam. Zapisze log zmian i dam znac po tescie."

To jest roznica wzgledem audytu: wartoscia nie jest raport, tylko poczucie, ze ktos realnie przejal operacje.

## 6. Core product loops

### Loop A - takeover audit

Uruchamiany po podpieciu klienta.

Sprawdza:

- Website i landing path,
- GTM,
- GA4,
- Google Ads,
- Meta Ads,
- conversion events,
- kampanie, budzety, strukture, search terms, kreacje,
- braki w kontekscie biznesowym.

Output:

- 1 glowny blocker,
- 2-5 kolejnych akcji,
- konkretne propozycje zmian,
- informacja, ktore akcje moga byc wdrozone automatycznie po approvalu,
- lista brakow, ktore blokuja pewnosc.

### Loop B - recurring operator

Uruchamiany cyklicznie.

Zrodlo taskow:

- `/Users/marekdabrowski/Downloads/Task list with weight.xlsx`
- `data/task-taxonomy.json` jako repo-self-contained eksport do GitHuba,
- arkusz `Recurring`: 92 taski Google Ads recurring,
- arkusz `Meta Ads - Recurring`: 58 taskow Meta Ads recurring,
- arkusz `clean copy`: 117 taskow Google Ads audit/setup po eksporcie rekordow z tytulem,
- arkusz `Meta Ads`: 119 taskow Meta Ads audit/setup.

Ten Excel jest zrodlem taksonomii recurring taskow na MVP. Nie wymyslamy listy od zera.

Przyklady z arkuszy:

- daily search terms review,
- daily tracking health check,
- spend without conversions,
- campaign learning / volume issues,
- budget pacing,
- disapproved ads,
- broken URLs,
- creative fatigue,
- missing or weak conversion signal,
- account structure anomalies,
- audience/keyword expansion opportunities.

Nie wybieramy jednego recurring taska jako finalnego zakresu. Budujemy szeroki operator loop i sprawdzamy, gdzie Lumy realnie dowozi, a gdzie potrzebuje Marka.

MVP nie musi od razu wykonywac wszystkich 150 recurring taskow automatycznie. Musi miec importer/model, ktory pozwala zamienic katalog taskow w:

- check definition,
- frequency,
- required data,
- recommended action,
- approval message,
- execution capability: auto / assisted / manual,
- client-facing explanation.

### Loop C - approval to execution

Kazda propozycja przechodzi przez:

1. finding,
2. recommended action,
3. risk tier,
4. preview/diff,
5. approval,
6. execution,
7. verification,
8. log.

Pierwszy tryb:

- Lumy proponuje zmiane,
- Marek akceptuje, edytuje albo odrzuca,
- po akceptacji Lumy wykonuje zmiane,
- Marek moze pozniej wlaczyc zaplanowane recurring checks, np. "sprawdzaj to co tydzien".

W pilocie kazda zewnetrzna zmiana wymaga approvalu Marka. Nie ma jeszcze pelnej autonomii bez kontroli.

Planowanie recurring taskow:

- Lumy moze zasugerowac: "Moge sprawdzac to co tydzien. Wlacz harmonogram?",
- po akceptacji tworzy scheduled task,
- scheduled task generuje rekomendacje albo update,
- wykonanie zmian nadal przechodzi przez approval Marka.

## 7. Kluczowa architektura: Action Registry

Nie ograniczamy produktu do jednej akcji end-to-end, jesli MCP daje wiecej mozliwosci. Ograniczamy ryzyko przez rejestr akcji.

Kazda akcja w systemie powinna miec:

- `action_id`,
- provider: Google Ads / Meta Ads / GTM / GA4 / Slack / Email / internal,
- opis,
- wymagane inputy,
- preconditions,
- risk tier,
- czy mozna zrobic dry-run,
- czy mozna pokazac diff,
- czy wymaga approvalu,
- kto moze zatwierdzic,
- execution adapter,
- verification step,
- rollback lub recovery note,
- log fields.

Risk tiers sa wewnetrzna metadana techniczna, nie decyzja produktowa i nie przepustka do autonomii w pilocie. Pomagaja dev teamowi ustalic UI, logi, required preview/diff i przyszly permission model.

Przykladowe risk tiers:

- **T0 read-only**: pobranie danych, analiza, status.
- **T1 draft/local**: plan, draft, task, rekomendacja, bez zewnetrznego write.
- **T2 low-risk write**: negative keyword/search term exclusion, label, naming cleanup, status note, Slack update.
- **T3 medium-risk write**: GTM tag/trigger, conversion mapping, campaign pause under clear guardrails.
- **T4 high-risk write**: budget changes, bid strategy changes, large structure rebuild, launch new campaigns, server-side tracking production rollout.

Na start wszystkie zewnetrzne writes ida po approvalu Marka, niezaleznie od tieru. T2/T3/T4 rozrozniaja poziom ryzyka i sposob prezentacji, ale nie zdejmuja approval gate.

## 8. Provider / MCP execution research

To jest najwieksze ryzyko wykonawcze MVP.

Nie zakladamy, ze jedno MCP pokryje Google Ads, Meta Ads, GTM, GA4 i kreacje. Dev team ma przygotowac warstwe adapterow, gdzie kazda akcja moze miec jeden z trybow:

- `auto_execute`: narzedzie potrafi wykonac akcje po approvalu,
- `assisted_execute`: narzedzie generuje payload/diff albo czesciowo wykonuje krok,
- `manual_execute`: Lumy mowi, co trzeba zrobic w panelu, i zapisuje to jako manual fallback.

Wstepne ustalenia z 2026-05-20:

- Google Ads API ma `mutate`, czyli technicznie potrafi tworzyc, aktualizowac i usuwac wiele zasobow przez `operations`.
- Pipedream Connect Proxy potrafi proxowac Google Ads API, ale obecny MVP uzywa go tylko do read-only evidence.
- Composio Google Ads toolkit pokazuje ograniczony zestaw 9 tools: m.in. `GOOGLEADS_MUTATE_CAMPAIGNS`, `GOOGLEADS_MUTATE_AD_GROUPS`, GAQL search stream, customer lists. To moze wystarczyc na czesc zmian, ale nie wyglada jak pelny creative/campaign builder.
- Meta Marketing API potrafi tworzyc campaign/ad set/ad/ad creative; Composio MetaAds toolkit ma narzedzia `CREATE_CAMPAIGN`, `CREATE_AD_SET`, `CREATE_AD`, `CREATE_AD_CREATIVE`, `UPLOAD_AD_IMAGE`, `GET_INSIGHTS` itd.
- GTM jest najlepszym kandydatem na szybka implementacje writes: lokalny GTM MCP/STAPE-style flow ma operacje create/list/update/remove dla tagow, triggerow, variable, workspace, version/publish.
- GA4 na MVP jest glownie zrodlem walidacji i proofu. Write do GA4 nie jest priorytetem.

Provider spike musi odpowiedziec na pytania:

1. Ktore narzedzie jest najlepsze dla Google Ads writes: direct Google Ads API, Pipedream Proxy, Composio, inne MCP?
2. Ktore narzedzie jest najlepsze dla Meta Ads writes: direct Marketing API, Composio MetaAds, inne MCP/CLI?
3. Czy da sie wygenerowac dry-run/diff przed wykonaniem kazdej mutacji?
4. Czy mozna bezpiecznie tworzyc kampanie/adsy w statusie paused?
5. Ktore recurring taski z Excela da sie zautomatyzowac, a ktore musza zostac manual fallback?

## 9. Guardrails strategiczne

Lumy nie moze optymalizowac chaotycznie. Musi znac ramy konta:

- glowny cel biznesowy,
- primary conversion,
- secondary conversions,
- target CPA/ROAS albo inna metryka sukcesu,
- budzet,
- okres decyzyjny,
- minimalny wolumen danych,
- co jest zakazane,
- co mozna robic bez pytania,
- kiedy nalezy zatrzymac kampanie,
- kiedy nie wolno skalowac.

Przyklady zasad:

- Nie rekomenduj zwiekszenia budzetu, jesli tracking jest czerwony lub niepotwierdzony.
- Nie rekomenduj zmiany strategii po kilku godzinach danych.
- Nie wykluczaj search termow, jesli nie masz pewnosci, ze nie pasuja do oferty.
- Jesli conversion tracking jest uszkodzony, najpierw napraw pomiar albo oznacz dalsza optymalizacje jako ryzykowna.
- Jesli kampania wydaje budzet bez konwersji przez ustalony prog, zaproponuj pause/review, ale pokaz dane i prog.

## 10. Panel / dashboard

Dashboard ma istniec, ale nie jest glownym produktem dla klienta.

Dashboard powinien pokazywac:

- polaczone zrodla danych,
- status Slack/email,
- kontekst firmy,
- historie zatwierdzen i zmian na koncie,
- ustawienia dostepu i permission mode,
- billing/plan.

To jest zaplecze administracyjne i miejsce audytu zaufania, nie miejsce, w ktorym klient ma codziennie pracowac. Domyslny kanal dla klienta to Slack/email.

## 11. Slack/email jako glowny interfejs

Lumy powinno pisac proaktywnie:

- "Znalazlem problem."
- "Rekomenduje taka zmiane."
- "Potwierdz?"
- "Wdrozone."
- "Test przeszedl / nie przeszedl."
- "Potrzebuje tej jednej informacji."

Kazdy komunikat do klienta powinien byc krotki:

- jedna glowna obserwacja,
- proste "dlaczego to ma znaczenie dla biznesu",
- jeden nastepny krok,
- brak listy technicznych checkow, jesli klient o nia nie poprosi,
- link do panelu tylko jako szczegoly/log, nie jako glowne miejsce pracy.

Minimalny Slack flow:

- `approve latest`,
- `reject latest`,
- `edit latest: ...`,
- `why`,
- `status`,
- `schedule weekly`,
- `pause schedule`.

Sa dwa tryby Slack/email:

1. **Operator mode**: Marek widzi techniczny konkret, preview/diff, ryzyko i approval.
2. **Client mode**: end-customer widzi biznesowe wyjasnienie bez zargonu.

Na poczatku operator mode moze byc pelniejszy. Client mode jest jednak core produktu, nie pozniejszy nice-to-have, bo sprzedajemy do end-customerow.

## 12. Kreatywy reklamowe

Modul kreatywny jest potrzebny na roadmapie, nawet jesli nie jest najwiekszym blokiem pierwszych 2-3 tygodni.

Zakres docelowy:

- analiza dotychczasowych reklam i assetow,
- wykrywanie creative fatigue,
- generowanie nowych angle/headline/body copy,
- briefy dla grafik/wideo,
- generowanie assetow przez OpenAI lub inny model,
- walidacja limitow platformy,
- publikacja lub przygotowanie kreacji do publikacji po approvalu.

W MVP:

- kreatywy sa co najmniej diagnozowane i wpisane do roadmapy,
- Lumy moze generowac copy/brief jako draft,
- pelna produkcja grafik/wideo moze wejsc po operator loop i tracking writes.

## 13. Co wykorzystac z obecnego MVP

Do zachowania:

- Cloud Run app i demo gate,
- obecny URL/site audit,
- Slack OAuth + Events API,
- Google Ads read-only przez Pipedream,
- Meta Ads path przez Flyweel,
- Firestore/task/decision artifacts,
- `/api/watch/run`,
- source scorecard/evidence model,
- company context,
- audit -> plan -> approval skeleton.

Do zmiany:

- primary UI z "audit result/task board" na Slack/email + pasywny account panel,
- plan approval z "tworzy local tasks" na "tworzy executable action proposals",
- task board ukryty przed klientem; panel pokazuje tylko historie/rekordy,
- watch loop z read-only reportu na recurring operator loop,
- pilot z `AdLume` na `Compani`,
- non-goal "no provider writes" na "provider writes tylko przez Action Registry + approval gate".

## 14. Zakres 2-3 tygodnie

### Week 1 - product shell + action model + provider spike

1. Zrobic Slack/email-first product shell:
   - krotki komunikat Lumiego: problem, biznesowy impact, jedna rekomendowana akcja, approval safety,
   - pasywny account panel: connections, context, settings, billing, history,
   - bez klientowego taskboardu, status columns i codziennej pracy w panelu.
2. Dolozyc Action Registry.
3. Zmapowac dostepne MCP/API actions dla Google Ads, Meta Ads, GTM, GA4.
4. Kazda akcje oznaczyc risk tierem i approval policy.
5. Zaimportowac albo odwzorowac katalog taskow z `Task list with weight.xlsx`.
6. Zmienic copy z "task board" na "Lumy update / account history / approved action".
7. Dodac client-facing message layer: techniczna akcja musi miec prosty opis biznesowy.

### Week 2 - first executable actions

1. Wdrozyc approval -> execute dla kilku realnych klas akcji.
2. Minimum:
   - search term/negative keyword proposal,
   - tracking issue diagnosis,
   - GTM repair plan/proposal + implementation path,
   - spend-without-result campaign review,
   - scheduled recurring task,
   - Slack approval command.
3. Jesli write adapter nie jest gotowy, akcja nadal musi miec preview/diff i jednoznaczny manual fallback.
4. Dla Meta sprawdzic Composio/direct API path dla create campaign/ad set/ad/ad creative.
5. Dla Google sprawdzic direct API/Pipedream/Composio path dla mutate campaigns, ad groups, ads, keywords i negatives.

### Week 3 - live pilot + recurring loop

1. Podpiac Compani albo innego gotowego klienta z dostepami.
2. Uruchomic takeover audit.
3. Uruchomic recurring operator loop.
4. Marek akceptuje/edytuje/odrzuca rekomendacje i zewnetrzne zmiany.
5. Zapisac, ktore rekomendacje byly trafne, ktore byly za plytkie, ktore byly niewykonalne.
6. Wyslac/prototypowac client-facing Slack/email updates bez zargonu.
7. Na koniec zrobic decision memo: co automatyzujemy dalej, co wymaga human-in-loop, co usuwamy.

## 15. Acceptance scenarios

### Scenario 1 - tracking blocker

Given klient ma podpiety GTM, GA4 i Google Ads,
When Lumy wykryje, ze primary conversion nie dziala,
Then Lumy pokazuje techniczna przyczyne operatorowi, proponuje konkretna naprawe, pokazuje plan/diff i pyta Marka o approval.

Success:

- Lumy nie mowi ogolnie "tracking jest zly".
- Lumy mowi, ktory event/tag/trigger jest problemem.
- Lumy nie rekomenduje skalowania przed naprawa trackingu.
- Lumy potrafi wyslac klientowi proste wyjasnienie biznesowe bez zargonu.

### Scenario 2 - search terms

Given Google Ads ma search terms z wydatkiem,
When Lumy znajdzie hasla oczywiscie niepasujace do biznesu,
Then proponuje negative keywords z uzasadnieniem i po approvalu wdraza albo przygotowuje diff/manual action.

Success:

- Nie pokazuje setek rzeczy.
- Grupuje podobne termy.
- Rekomenduje konkretna zmiane.
- Approval jest binarny.

### Scenario 3 - recurring monitoring

Given konto dziala codziennie,
When Lumy uruchamia daily watch,
Then wysyla tylko wazne zmiany i akcje, nie pelny dashboard.

Success:

- Marek dostaje 1-3 najwazniejsze akcje, nie 100 taskow.
- Kazda akcja ma source, reason, risk i next step.
- Klient dostaje tylko biznesowy status, jesli update jest potrzebny.

### Scenario 4 - execution log

Given Marek zatwierdza akcje,
When Lumy ja wykonuje,
Then system zapisuje kto zatwierdzil, co zostalo zmienione, kiedy, przez jaki adapter i jaki byl wynik weryfikacji.

Success:

- Mozna odtworzec decyzje.
- Nie ma ukrytych zmian bez logu.
- Risky actions nie przechodza bez approvalu.

### Scenario 5 - client-facing explanation

Given Lumy chce wykonac techniczna zmiane,
When zmiana dotyczy klienta albo wymaga jego zaufania,
Then system generuje dwa komunikaty:

1. operator brief dla Marka,
2. client message dla end-customera.

Success:

- client message nie zawiera niepotrzebnego zargonu,
- nie ukrywa ryzyka,
- tlumaczy biznesowy sens zmiany,
- nie zalewa klienta technicznymi szczegolami.

### Scenario 6 - scheduled recurring task

Given Lumy wykrywa task, ktory warto powtarzac,
When Marek akceptuje harmonogram,
Then system tworzy scheduled task z frequency, next_run, source data i approval policy.

Success:

- task odpala sie zgodnie z harmonogramem,
- wynik jest rekomendacja albo status update,
- wykonanie zewnetrznej zmiany nadal wymaga approvalu Marka.

## 16. Co nie jest teraz priorytetem

- publiczny self-serve dla wielu klientow,
- ladny PDF report jako glowne value,
- pelny pricing,
- pelna autonomia bez Marka,
- wszystkie kanaly komunikacji naraz,
- rozbudowany client dashboard,
- viral/free audit jako osobny produkt.

Viral/free audit moze byc pozniejszym kanalem akwizycji. MVP ma najpierw udowodnic, ze Lumy potrafi realnie prowadzic operacje marketingowe.

## 17. Definition of Done dla MVP

MVP jest gotowe do pracy Dawida i Lukasza, gdy:

1. Repo na GitHubie ma jeden aktualny handoff i nie ma sprzecznego read-only-only scope jako glownego kierunku.
2. App dziala lokalnie i ma instrukcje uruchomienia bez sekretow w repo.
3. Operator view pokazuje findings, recommendations, approvals, schedules i execution log.
4. Task taxonomy z Excela jest odwzorowana w danych lub kontrakcie.
5. Co najmniej kilka akcji ma pelny flow: finding -> recommendation -> client message -> operator approval -> execute/assisted/manual -> verification/log.
6. GTM tracking repair ma diagnoze + plan + implementation path.
7. Google/Meta provider spike mowi, co wykonujemy automatycznie, a co zostaje manual fallback.
8. Slack/email ma operator mode i client-facing mode.
9. Pilot da sie odpalic na Compani lub innym gotowym kliencie z dostepami.

## 18. Pozostale niewiadome

To nie sa niewiadome koncepcyjne, tylko wykonawcze:

1. Finalny wybor Google Ads write adaptera.
2. Finalny wybor Meta Ads write adaptera.
3. Dokladna lista akcji auto/assisted/manual po provider spike.
4. Dostepy konkretnego pilota w dniu startu.
5. Czy pierwsza wersja ma wysylac client-facing Slack/email do realnego klienta, czy tylko generowac zatwierdzany draft.

## 19. Rekomendacja CTO

Nie robic kolejnej wersji audytu. Robic operatora.

Najkrotsza droga:

1. zostawic obecny MVP jako baze,
2. przerobic narracje i UI na operator inbox,
3. dodac Action Registry,
4. zbudowac communication bridge do end-customera,
5. podpiac realne MCP/API actions tam, gdzie sie da,
6. dla reszty dac manual fallback bez udawania automatyzacji,
7. wszystko uruchomic w trybie Marek-approval,
8. przetestowac na Compani albo innym gotowym kliencie,
9. dopiero po tym zdecydowac, ktore akcje mozna automatyzowac bez pytania.

## 20. Zrodla

- `START_HERE.md`
- `docs/ROADMAP.md`
- `DEV_TICKET_SET_MAY_MVP.md`
- `AUDIT_RULES_AND_PROMPT_V0.md`
- `DECISION_BRIEF_FOR_MAREK.md`
- `/Users/marekdabrowski/Downloads/adlume-agency-workflow-v2.html`
- `/Users/marekdabrowski/Downloads/Task list with weight.xlsx`
- `data/task-taxonomy.json`
- Google Ads API mutate docs: https://developers.google.com/google-ads/api/rest/common/mutate
- Google Ads API campaign docs: https://developers.google.cn/google-ads/api/docs/campaigns/overview
- Pipedream Connect API Proxy docs: https://pipedream.com/docs/connect/api-proxy
- Composio Google Ads toolkit: https://docs.composio.dev/toolkits/googleads
- Composio MetaAds toolkit: https://composio.dev/toolkits/metaads/framework/cli
- Meta Marketing API campaign docs: https://developers.facebook.com/docs/marketing-api/reference/ad-campaign-group
- Google Tag Manager API docs: https://developers.google.com/tag-platform/tag-manager/api/reference/rest
