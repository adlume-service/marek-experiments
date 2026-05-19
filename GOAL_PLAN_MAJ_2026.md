# AdLume Vision MVP - Goal Plan na maj 2026

> Status: draft roboczy do decyzji Marka, nie plan wdrozenia bez zgody.
> Data: 2026-05-10.
> Cel dokumentu: przyciac klikany mockup do takiego zakresu, ktory moze realnie dzialac jeszcze w maju jako operator audytu, planowania i approval-loop.

## 1. Cel

Do 31.05.2026 uruchomic minimalny, realnie uzywalny wariant `Lumy Operator MVP` dla waskiej grupy zaufanych uzytkownikow, ktory:

- przyjmuje URL firmy i opcjonalne materialy,
- pobiera albo przyjmuje dane z Google Ads / Meta Ads / GTM w najtanszy mozliwy sposob,
- generuje konkretny audyt i 3-krokowy plan dzialan,
- prowadzi approval-loop przez Slack albo mail,
- nie wykonuje zmian wysokiego ryzyka bez zgody czlowieka.

## 2. Co mockup faktycznie obiecuje

Z `index.html` wynikaja nie tyle "dashboardy", co sekwencja operatora:

1. `Start setupu`: URL firmy, opcjonalne pliki, kanal powrotu.
2. `Polacz narzedzia`: Google Ads, Meta Ads, GTM.
3. `Lumy jest w pracy`: analiza w tle.
4. `Audyt gotowy`: co dziala, co nie dziala, co robic teraz.
5. `Roadmapa`: plan mozliwy do edycji.
6. `Chat`: user moze dopytac albo zmienic plan.
7. `Plan zaakceptowany`: Lumy wraca z decyzjami i pokazuje co czeka na zgode.

Najkrotsza interpretacja produktu: `Lumy = operator, ktory zamienia dane reklamowe i kontekst biznesu w nastepna decyzje`, a nie kolejny panel z metrykami.

## 3. Zakres majowego MVP

### W scope

- Read-only audyt: URL + reklamy + podstawowe tracking signals.
- Jeden typ diagnozy jako domyslny pierwszy use case: `czy wiemy, ktore zakupy/leady pochodza z reklam i co blokuje nastepna decyzje`.
- Plan `3 next actions`, posortowany po impact / risk / effort.
- Approval-loop: `zatwierdz`, `edytuj`, `odrzuc`, `zapytaj dlaczego`.
- Kanal powrotu: Slack albo mail. Jeden kanal wystarczy na MVP.
- Decision log per audyt: co Lumy znalazl, co rekomendowal, co user zatwierdzil.
- Human-in-the-loop za kulisami, jesli to przyspiesza majowy proof.

### Poza scope na maj

- Pelna autonomia zmian w kampaniach.
- Automatyczne podnoszenie budzetow.
- Auto-publish GTM / CAPI / zmian trackingowych.
- Publiczny self-serve dla szerokiego rynku.
- Teams, multi-channel inbox, pelne RBAC, offboarding wizard.
- Creative auto-generation i auto-push do Meta / Google.
- Pelny `AdLume MCP` jako osobny tier sprzedazowy.

## 4. Metric

Primary metric:

- minimum 5 realnych audytow wykonanych na zaufanych kontach do 31.05.2026.

Supporting metrics:

- minimum 3 audyty zakonczone planem, ktory user uznal za sensowny,
- minimum 2 approval-loopi zakonczone konkretna decyzja usera,
- minimum 1 uzytkownik deklaruje chec platnego pilota albo dalszej pracy,
- czas do pierwszego sensownego outputu: ponizej 30 minut w concierge v0, docelowo ponizej 5 minut po integracjach.

Baseline:

- obecny mockup jest klikany, ale nie wykonuje realnej pracy.
- z planu operacyjnego: priorytet Q2 to lepszy transfer do produktu, proof i pierwsze revenue; builder trap jest wysokim ryzykiem.

## 5. Proponowana architektura minimalna

### Warstwa A - UI / intake

Najmniejszy wariant:

- obecny mockup jako frontend flow,
- formularz intake zapisujacy: URL, email/user, wybrany kanal, opcjonalne pliki/linki,
- status audytu i roadmapa w prostym JSON / DB.

### Warstwa B - dane

Kolejnosc od najtanszej do najbardziej zautomatyzowanej:

1. CSV / eksporty / screeny od usera - najszybsze, zero OAuth.
2. Provider MCP / integration layer - Pipedream, Composio, Zapier lub n8n.
3. Wlasne OAuth tylko tam, gdzie provider nie dowozi krytycznego zakresu.

Robocza rekomendacja: na maj nie budowac wlasnego OAuth, jesli da sie zrobic proof przez eksporty albo providerow.

### Warstwa C - analysis engine

Minimalny pipeline:

1. crawl URL / pobierz HTML i podstawowe sygnaly strony,
2. wczytaj dane reklamowe / eksporty,
3. sprawdz minimalny zestaw regulek:
   - tracking zakupu/leada,
   - spend vs conversions,
   - kampanie z wydatkiem i zerowym efektem,
   - mismatch reklama -> landing,
   - najwiekszy blocker nastepnej decyzji,
4. LLM uklada werdykt i roadmap.

### Warstwa D - approval-loop

Minimalne eventy:

- `audit_created`
- `plan_generated`
- `plan_approved`
- `plan_edited`
- `action_waiting_for_approval`
- `action_rejected`

Na maj kazda akcja jest `T0/T1`: read-only albo draft. `T2+` tylko jako reczna praca po osobnej zgodzie.

## 6. Provider strategy

Do szybkiego sprawdzenia, bez commitowania sie:

| Provider | Po co | Ryzyko |
|---|---|---|
| Pipedream MCP | szybkie OAuth, wiele API, Slack/Gmail/Google Ads | trzeba potwierdzic realny zakres narzedzi Meta/GTM i koszt produkcyjny |
| Composio | AI-native tool router, Google Ads toolkit, OAuth | Google Ads toolkit moze byc za waski dla pelnego audytu; Meta do weryfikacji |
| Zapier MCP | szybka automatyzacja mail/Slack/CRM | koszt per task i mniejsza kontrola nad glebsza analityka |
| n8n MCP | workflow jako narzedzia, dobra kontrola | trzeba hostowac/utrzymywac instance albo placic za cloud |

Decyzja techniczna na maj: provider ma sluzyc jako skrot do integracji, nie jako rdzen produktu. Rdzeniem jest diagnoza + plan + approval-loop.

## 7. Guardrails

- Zero zmian w kontach reklamowych bez osobnego zatwierdzenia.
- Zero auto-send do klientow koncowych.
- Zero obietnicy "pelnej autonomii" w komunikacji majowego MVP.
- Dane klienta: minimalizowac zakres, nie logowac niepotrzebnych PII.
- Kazdy audyt ma zapisac zrodla danych i poziom pewnosci.
- Jesli dane sa niepelne, output ma mowic: `[BRAK DANYCH - do weryfikacji]`.
- Koszt providerow / cloud wymaga decyzji przed produkcyjnym uzyciem.

## 8. Approval gates

Wymaga zgody Marka przed wykonaniem:

- wybor platnego providera,
- uruchomienie OAuth dla zewnetrznych userow,
- kontakt do testerow z obietnica produktu,
- publiczna zmiana landing/copy obiecujaca operatora,
- jakikolwiek auto-write do Meta, Google, GTM, Slack albo maila,
- deploy produkcyjny lub zapis sekretow w cloud.

## 9. Work loop

1. Potwierdzic cel majowego MVP i pierwszy segment uzytkownikow.
2. Wybrac jeden kanal powrotu: Slack albo mail.
3. Wybrac pierwszy use case audytu.
4. Zrobic 2-dniowy provider spike: Google Ads, Meta Ads, GTM, Slack/mail.
5. Jesli provider dowozi: skleic concierge+provider v1.
6. Jesli provider nie dowozi: concierge v0 na eksportach i recznym review.
7. Przeprowadzic 5 realnych audytow.
8. Po kazdym zapisac: output, czas, co bylo trafne, co bylo generyczne, co user zatwierdzil.
9. 31.05 zrobic decision memo: build dalej / pivot / kill.

## 10. Majowy harmonogram roboczy

### 10-12.05 - decyzje i scope freeze

- odpowiedzi Marka na discovery,
- wybor pierwszego use case'u,
- wybor kanalow: `Slack` albo `mail`,
- decyzja: concierge v0 czy provider-backed v1.

### 13-15.05 - spike integracyjny

- sprawdzic providerow pod realne potrzeby:
  - Google Ads read,
  - Meta Ads read,
  - GTM read,
  - Slack/mail send draft albo notification,
  - koszt i ograniczenia.
- wynik: `provider go/no-go`.

### 16-22.05 - dzialajacy operator v0/v1

- intake,
- pipeline audytu,
- generowanie planu,
- approval-loop,
- kanal powrotu.

### 23-31.05 - realne testy

- 5-10 audytow,
- minimum 3 rozmowy po audycie,
- decyzja, czy produkt rzeczywiscie generuje proof / revenue.

## 11. Pytania blokujace do 95% pewnosci

1. Jaki jest prawdziwy cel 31.05: proof dla inwestorow, pierwszy platny SaaS, klient Agency, czy dogfooding?
2. Kto jest pierwszym uzytkownikiem: Marek, zaufany beta-tester, agencja z IDI, obecny klient Agency, czy zimny lead?
3. Co ma byc pierwszym problemem, ktory Lumy naprawia: tracking, wasted spend, landing, struktura kampanii, czy follow-up po audycie?
4. Czy akceptujemy concierge/human-in-loop przez pierwsze 2-4 tygodnie?
5. Jaki kanal wybieramy na MVP: Slack czy mail?
6. Czy pierwszy user da OAuth, czy tylko eksporty/screeny/pliki?
7. Czy w maju Lumy ma cokolwiek wykonywac po zatwierdzeniu, czy tylko generowac plan i drafty?
8. Ile godzin Dawida i Lukasza realnie jest dostepne do 31.05?
9. Czy pierwsze testy maja byc pod marka `AdLume`, `Lumy`, czy jako wewnetrzny pilot/concierge?
10. Co jest najwiekszym ryzykiem, ktore chcesz minimalizowac: reputacja, dane klientow, koszt, czas dev, czy overpromise?

## 12. Rekomendacja CTO

Najlepsza sciezka na maj:

1. Nie budowac pelnego autonomicznego agenta.
2. Zbudowac `Lumy Operator MVP` jako read-only + draft + approval-loop.
3. Najpierw dowiezc 5 realnych audytow i feedback, potem automatyzowac.
4. Providerow traktowac jako skrot do OAuth i narzedzi, ale nie uzalezniac value proposition od MCP.
5. Jesli majowy MVP nie generuje decyzji uzytkownika, problem nie jest techniczny - problem jest w offer / ICP / proof.
