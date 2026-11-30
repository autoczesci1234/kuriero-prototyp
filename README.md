# KURIERO v0.1 — darmowy prototyp

Pierwsza wersja aplikacji do:
- dodawania paczek,
- przypisywania paczek do firm,
- automatycznego nadawania ID,
- generowania QR,
- drukowania etykiety przez okno drukowania,
- skanowania QR aparatem telefonu,
- oznaczania paczek jako posortowane,
- definiowania tras miastami,
- przypisywania paczki do trasy po zgodności miejscowości,
- eksportu paczek do CSV.

## Ważne
To jest prototyp PWA. Dane są przechowywane lokalnie w przeglądarce (`localStorage`).
Na kolejnym etapie zamienimy to na wspólną bazę danych, aby 4 użytkowników widziało te same paczki.

QR i skaner korzystają z darmowych bibliotek ładowanych z CDN, więc przy pierwszym uruchomieniu potrzebny jest internet.

## Uruchomienie
Najprościej opublikować folder jako darmową stronę statyczną (np. GitHub Pages). Po otwarciu strony na iPhone/Android można dodać ją do ekranu głównego.

## Następny etap
1. Wspólna baza dla Ciebie, 2 kierowców i sortowni.
2. Konta/role użytkowników.
3. Firmy i punkty odbioru.
4. Import danych z SMS/tekstu.
5. Odczyt papierowej listy ze zdjęcia.
6. Geokodowanie adresów.
7. Automatyczne przypisywanie do istniejących tras z limitem zjazdu 100 km.
8. Optymalizacja kolejności adresów.
9. Integracja/eksport do Google Maps.
10. Drukowanie bezpośrednio na wybranej drukarce termicznej.
