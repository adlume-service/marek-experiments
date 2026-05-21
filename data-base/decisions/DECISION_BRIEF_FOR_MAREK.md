# Decision Brief dla Marka - Lumy Operator MVP

> Data: 2026-05-10.
> Cel: jedna strona decyzji przed startem jakiegokolwiek dev/spike.

## Rekomendacja

Zatwierdzic majowy zakres jako:

**Lumy Operator MVP = proof + dogfooding, ktory robi realny audyt tracking/conversion clarity i prowadzi approval-loop przez mail, bez auto-write do kont reklamowych.**

## Dlaczego tak

Pelna autonomia w maju jest za szeroka i latwo wpadnie w builder trap. Najszybszy dowod wartosci to nie "Lumy ma wszystkie integracje", tylko:

- widzi realny blocker,
- nie halucynuje brakujacych danych,
- uklada 3-krokowy plan,
- user podejmuje decyzje,
- mamy proof, czy to warte dalszego budowania.

## 5 decyzji do zatwierdzenia

Odpowiedz TAK/NIE:

1. **Cel 31.05 = proof + dogfooding**, a platnosc jest bonusem, nie warunkiem sukcesu.
2. **Pierwszy use case = tracking/conversion clarity**.
3. **Mail first**, Slack tylko jako opcja po spike.
4. **CSV/manual fallback OK**, providerzy nie blokuja pierwszych audytow.
5. **Concierge/human-in-loop przez 2-4 tygodnie OK**.

Jesli 5x TAK:

- scope jest zamrozony,
- pierwsza akcja = `DAY1_SAMPLE_AUDIT_RUNBOOK.md`,
- dev ticket set = `DEV_TICKET_SET_MAY_MVP.md`,
- provider spike = tylko 2 dni, nie wiecej.

## Co dokladnie powstaje

1. Intake: URL + email + kanal + pliki/CSV + zgoda.
2. Manual data ingest.
3. Deterministyczny audit v0.
4. LLM plan generator.
5. Plan max 3 kroki.
6. Approval actions: approve / edit / reject / ask why.
7. Mail notification draft.
8. Decision log.

## Co nie powstaje w maju

- publiczny self-serve OAuth dla wszystkich,
- auto-publish GTM,
- auto-pause kampanii,
- auto-budget changes,
- creative generation,
- Teams,
- pelny dashboard multi-client,
- publiczny `AdLume MCP` tier,
- pelny chat agent z nieograniczonymi toolami.

## Success by 31.05

Sukces:

- 5 realnych audytow,
- 3 plany ocenione jako przydatne,
- 2 approval-loopi z realna decyzja,
- 1 pilot / case study / mocny paid intent,
- decision memo: build dalej / pivot / kill.

Porazka:

- tylko demo na fake danych,
- generyczne rekomendacje,
- brak decyzji usera po audycie,
- ugrzezniecie w OAuth/providerach,
- publiczna obietnica wieksza niz produkt.

## Nastepny ruch

Po zatwierdzeniu 5 decyzji:

1. wybierz pierwsze konto / firme do testu,
2. przygotuj minimalny CSV albo dane recznie wedlug `DAY1_SAMPLE_AUDIT_RUNBOOK.md`,
3. zrob pierwszy audyt bez providera,
4. dopiero potem rob provider spike.
