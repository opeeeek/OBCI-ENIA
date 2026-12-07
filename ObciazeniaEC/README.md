# ObciążeniaEC – zestawienie obciążeń wg Eurokodów (PL)

Program do kompletnego zestawiania obciążeń konstrukcji budowlanych w Polsce – wg PN-EN 1990 i PN-EN 1991-1-1, -1-3, -1-4, -1-5, -1-6 z Załącznikami krajowymi. Wygląd i sposób pracy jak w **BelkaŻB** (ciemny pasek narzędzi, zakładki, dane po lewej – wyniki, schematy i tok obliczeń po prawej, klikane odwołania do punktów normy, raport), zakres obliczeń rozszerzony względem **ObciążeniaEC1**.

## Uruchomienie

| Plik | Opis |
|---|---|
| `dist/ObciazeniaEC.exe` | wersja dla Windows 10/11 (WebView2, jak BelkaŻB 2.14), z ikoną aplikacji: okna zapisu/otwarcia Windows (`.obc`, `.html`, `.odt`, `.csv`), nazwa pliku i znacznik zmian ● na pasku tytułu, skalowanie DPI, autozapis do `%LOCALAPPDATA%\ObciazeniaEC\autosave.json`. Bez WebView2 otwiera program w przeglądarce. |
| `dist/ObciazeniaEC.html` | ten sam program jako jeden plik – otwórz w Edge/Chrome/Firefox (działa offline). |
| `src/index.html` | wersja źródłowa (moduły w `src/js/`). |
| `dist/ObciazeniaEC-online.html` | wariant online (artefakt claude.ai): bez szkieletu dokumentu, z flagą `window.__OEC_ARTIFACT`. **Moje projekty** – zapis na koncie (prywatnie, `data/users/<id>`), lista z podsumowaniem, otwieranie, usuwanie; plik `.json` (zgodny z `.obc` programu); raport HTML/.odt/CSV przez mechanizm pobierania artefaktu (druk – z pobranego raportu HTML); bez pobierania wysokości terenu z internetu (A wpisuje się ręcznie); motyw jasny/ciemny jak w przeglądarce. |

Budowanie: `node build.js` (HTML + wariant online) lub `./build-desktop.sh` (HTML + EXE, wymaga Go). Testy: `npm test`.

## Zakres

* **Projekt i lokalizacja** (bez metryki projektu) – wyszukiwarka ~950 miast (z wysokością n.p.m.) i ~2470 gmin, mapa stref śniegowych i wiatrowych z **przełącznikiem pasów przejściowych ±10 km** (wyłączone: mapa bez pasów, strefa wg granicy biegnącej środkiem pasa) (klik na mapie → strefy, opcjonalnie wysokość z internetu), **mapa stref przemarzania gruntu** (h_z = 0,8 / 1,0 / 1,2 / 1,4 m wg PN-81/B-03020 – poza zakresem Eurokodu, informacyjnie dla głębokości posadowienia; wartość z mapy lub ręcznie, w raporcie), współczynniki γ, ξ, K_FI (RC1–RC3), EQU, edytowalne ψ, **kreator** tworzący pełne zestawienie typowego budynku.
* **G – stałe** – układy warstw z bazą **283 materiałów** (PN-EN 1991-1-1 zał. A tabl. A.1–A.12, gęstości śniegu zał. E, dane orientacyjne producentów: mury, izolacje, pokrycia, stropy systemowe, ścianki, fasady, sufity, instalacje, materiały składowane z kątem zsypu), tryby: γ·t, ciężar powierzchniowy, elementy w rozstawie γ·b·h/a (krokwie, legary); elementy liniowe (γ·A, ściana g·H·(1−ω), wartość); przeliczenie na rzut połaci; materiały własne. **Generator przegród** – typowe stropy, dachy, stropodachy, ściany, podłogi na gruncie i ścianki z przykładowymi warstwami (dodanie jako nowej przegrody lub zastąpienie warstw wybranej). **Klikany schemat przegrody**: kliknięcie warstwy na przekroju (lub wiersza tabeli) otwiera jej edytor – materiał, opis, sposób liczenia, grubość, γ/g (z zakresem z bazy i przywróceniem wartości), kolejność, wstawianie, duplikowanie, usuwanie; zmiany od razu na schemacie, w tabeli po lewej i w wynikach.
* **Q – użytkowe** – kategorie A–I (tabl. 6.2, 6.4, 6.8, 6.10) z zakresami, redukcje α_A i α_n, ścianki działowe (6.3.1.2(8)), bariery (tabl. 6.12), wózki widłowe FL1–FL6 (φ, siły poziome), składowanie (γ·h), obciążenia montażowe przy betonowaniu (PN-EN 1991-1-6, tabl. 4.2), inne z własnym ψ.
* **S – śnieg** – s_k wg ZK (strefy 1–5, pas przejściowy: średnia/większa/ręcznie), C_e, C_t; dachy jedno-, dwu-, wielospadowe (kosz), walcowe, przy wyższej budowli (μ_w, μ_s), zaspy przy attykach, nawisy, bariery przeciwśnieżne – każdy rodzaj w osobnej **podzakładce** (rodzaj bez przypadku: wartości domyślne i podgląd wyników; pierwsza zmiana danych dodaje go do projektu).
* **W – wiatr** – v_b,0 wg ZK (strefy 1–3, wysokość, pas przejściowy), q_p wg ZK tabl. NA.3 **lub** wzorów ogólnych CEN (c_o, k_I, ρ) **lub** ręcznie + tabela porównawcza; ściany (strefy A–E, profil dla h > b, brak korelacji), dachy płaskie (attyka, zaokrąglenie, mansarda), jedno-, dwu-, czterospadowe, wiaty jedno- i dwuspadowe (φ), ściany wolnostojące i attyki, tablice, siły z c_f, tarcie – każdy rodzaj w osobnej **podzakładce**; c_pe,1…c_pe,10, c_pi (standard, ściana dominująca, μ, ręcznie). **Interaktywny schemat**: rzut budynku z wymiarami (L, B, b, d, e) i łańcuchami wymiarów stref, przekrój/elewacje, barwy wg ciśnienia; przełącznik normowych kierunków wiatru θ = 0°/90° (dla dachu jednospadowego także 180°) – wyniki i tabela stref aktualizują się od razu; kliknięcie strefy pokazuje c_pe,10/c_pe,1, w_e, w_i, w_net, w_d i pole strefy; okno powiększenia. **Schematy 3D** (aksonometria) dla każdego rodzaju – budynek z dachem i attyką, wiaty, ściany wolnostojące, tablice, siły c_f, tarcie – ze strefami w barwach ciśnienia, kierunkiem wiatru i wymiarami; przełącznik widoku 3D / rzut / oba; w raporcie schemat 3D przed rzutem.
* **T – termiczne** – **mapy izoterm T_max i T_min** (odczyt dla lokalizacji lub wartości ręczne), elementy budynków (tabl. 5.1–5.3, także w gruncie), pomosty typu 1–3 (rys. 6.1, tabl. 6.1–6.2, ω_N, ω_M), dowolne ΔT; wydłużenia, krzywizna, naprężenia przy skrępowaniu.
* **Σ – zestawienia i kombinacje** – dla elementu (strop, dach, krokiew, ściana): bez przeliczeń, na rzut poziomy lub składowe ⟂/∥ do połaci; na m² albo na m bieżący (pasmo b); wszystkie kombinacje SGN (6.10 lub 6.10a/b), SGU (charakterystyczna, częsta, quasi-stała), odrywanie STR i EQU; kat. H nie łączy się ze śniegiem i wiatrem; obciążenia użytkowe sumowane jako jedno oddziaływanie, przypadki S/W jako alternatywy.
* **Podsumowanie** – wszystkie pozycje z wartościami, przejście do pozycji, wybór pozycji do raportu (☑ „w raporcie”, także dla zestawień Σ).
* **Raport** (jak w BelkaŻB 2.14) – trzy rodzaje: **pełny** (wartości, schematy, tok obliczeń), **zestawienie** (bez toku obliczeń) i **własny** – edytowalny tekst zapisywany w projekcie (pogrubienie/kursywa/podkreślenie, nagłówki, listy, cofnij/ponów, wstawienie aktualnego raportu pełnego lub zestawienia, daty). Bez metryki (bez daty, autorów, lokalizacji i podstawy prawnej); odwołania do punktów i tablic norm domyślnie pomijane (opcja „odwołania do norm”), mapy stref – opcjonalnie. Zapis: **HTML**, **.odt** (LibreOffice Writer / Word – edytowalny, z rysunkami i proporcjonalnymi kolumnami tabel), **CSV**; druk / PDF na A4 bez nagłówków i stopek przeglądarki (marginesy z dokumentu).
* **Układ** – na szerokim ekranie kolumna danych i kolumna wyników przewijają się niezależnie (nagłówek zakładki zostaje na miejscu), przycisk „Tryb przewijania” na pasku narzędzi przełącza na przewijanie całej strony, podział kolumn regulowany.
* **Pliki** – Nowy / Otwórz / Zapisz / Zapisz jako (`.obc`, JSON), pytanie o niezapisane zmiany, nazwa pliku i znacznik ● w tytule (stan zmian liczony z treści projektu), przeciągnij-upuść pliku, autozapis, tryb ciemny. Skróty: F2 – raport, Ctrl+S, Ctrl+Shift+S, Ctrl+O, Ctrl+N, Ctrl+P, Esc.

Z BelkaŻB 2.14 nie przeniesiono funkcji specyficznych dla projektowania belek żelbetowych (optymalizacja przekroju, eksport DXF zbrojenia, widok 3D, osie i koty belki, wiele belek w projekcie) – ich odpowiednikiem są tu pozycje obciążeń i zestawienia Σ.

Każda wartość wynikowa ma tok obliczeń ze wzorem, podstawieniem i odwołaniem do normy (kliknięcie → streszczenie punktu normy). Każdy parametr można zmienić ręcznie.

## Porównanie z eurocodeapplied.com

Zob. [docs/POROWNANIE_eurocodeapplied.md](docs/POROWNANIE_eurocodeapplied.md) – główna różnica to metoda q_p (ZK tabl. NA.3 vs wzory CEN): dla kat. terenu III/IV i małych wysokości ZK daje do +28%.

## Ikona

`src/icon.svg` – belka/strop na podporach z obciążeniem ciągłym. Używana w pasku aplikacji, jako ikona karty przeglądarki i ikona pliku `.exe` (`desktop/winres/`, zasób `rsrc_windows_amd64.syso`, generowany przez `go-winres`).

## Źródła danych

Mapy stref i baza miejscowości – z programu ObciążeniaEC1 (granice wg map ZK do PN-EN 1991-1-3 i 1991-1-4, PRG 2025, Copernicus DEM). Objaśnienia punktów norm to streszczenia własne – nie zastępują tekstu norm.

Mapy stref przemarzania (PN-81/B-03020 rys. 1) i izoterm T_max/T_min (ZK do PN-EN 1991-1-5, rys. NA.1–NA.2) to **orientacyjne rekonstrukcje** (granice i punkty kontrolne wg dostępnych opisów i map poglądowych, interpolacja jądrem Gaussa) – przed przyjęciem wartości sprawdź je z mapami normowymi; wartość można wpisać ręcznie.
