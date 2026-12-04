# KURIERO v0.2 — prototyp

Rozszerzenie prototypu KURIERO o:
- numer zlecenia i możliwość wyboru istniejącego zlecenia,
- rodzaj przesyłki i wagę,
- ręczny wybór ceny podstawowej,
- rabat 50% dla kolejnej paczki w tym samym zleceniu (pracownik zaznacza pole),
- dopłatę za odbicie od trasy (0 / 100 / 200 zł lub indywidualna),
- dopłatę za pobranie 20 zł,
- kwotę pobrania od odbiorcy,
- status płatności,
- automatyczne podsumowanie ceny przewozu,
- wyświetlanie kwot na ekranie paczki, w skanerze i eksporcie CSV.

## Ważne ograniczenia
To nadal prototyp lokalny: dane są zapisywane w localStorage przeglądarki. Nie jest to wspólna baza dla kilku użytkowników. Nie wpisuj prawdziwych danych klientów, dopóki nie dodamy logowania, wspólnej bazy i zabezpieczeń.
Ceny w przedziałach są wpisywane ręcznie. Pole rabatu 50% trzeba zaznaczyć dla kolejnej paczki w tym samym zleceniu. System nie weryfikuje jeszcze automatycznie, czy paczka faktycznie jest drugą w tym samym zleceniu.
Przypisywanie tras nadal opiera się wyłącznie na zgodności nazwy miejscowości; nie oblicza rzeczywistych objazdów.
