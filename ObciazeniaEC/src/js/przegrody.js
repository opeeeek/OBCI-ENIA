/* =====================================================================
   ObciążeniaEC – GENERATOR PRZEGRÓD
   Katalog typowych przegród z przykładowymi (klasycznymi) układami warstw – od góry (strona zewnętrzna / wierzch)
   do dołu (strona wewnętrzna / spód). Materiały z bazy programu; grubości typowe, do zmiany po wstawieniu.
   Warstwa: [klucz materiału lub '@param', grubość t [cm] albo '@param', opis, {dodatkowe pola}] – dla materiałów
   „na m²” grubość 0 = typowa z bazy (np. strop Teriva 24 cm);
   elementy w rozstawie (krokwie, legary, belki): ['@rib', materiał, b, h, a [cm], opis, materiał wypełnienia].
   Parametr wyboru: [etykieta, wartość domyślna, 'sel', [[wartość, opis], …]].
   u – rodzaj przegrody do sprawdzenia U (EC.UK), tin – temperatura wewnętrzna t_i [°C] (domyślnie 20).
   ===================================================================== */
(function (root) {
'use strict';
const PG_GROUPS = { strop: 'Stropy', dach: 'Dachy skośne', plaski: 'Stropodachy i dachy płaskie', sciana: 'Ściany', inne: 'Balkony, schody, podłogi' };
const P_T = (n, v) => ['grubość płyty ' + n, v, 'cm'], P_I = (n, v) => ['grubość ' + n, v, 'cm'], P_A = v => ['kąt nachylenia', v, '°'];
const SYS_GZ = [['TER4', 'Teriva 4,0/1 – h = 24 cm'], ['TER6', 'Teriva 6,0 – h = 30 cm'], ['TER8', 'Teriva 8,0 – h = 34 cm'], ['FERT', 'Fert-45 – h = 23 cm'], ['ACKE', 'Ackermana – h = 22 cm']];
const SYS_HC = [['PK24', 'płyta kanałowa PK – h = 24 cm'], ['HC20', 'HC 200 – h = 20 cm'], ['HC26', 'HC 265 – h = 26,5 cm'], ['HC32', 'HC 320 – h = 32 cm'], ['HC40', 'HC 400 – h = 40 cm'], ['HC50', 'HC 500 – h = 50 cm']];
/* ETICS rozpisany na warstwy (do obliczenia U): tynk, izolacja, klej */
const ETICS = (mat, nm) => [['TCIE', 0.5, 'tynk cienkowarstwowy na siatce z klejem'], [mat, '@ti', nm], ['KLEJ', 0.5, 'zaprawa klejowa']];
const PG = [
  /* ---------------- stropy ---------------- */
  { k: 'zbPanel', u: 'bw', g: 'strop', n: 'Strop żelbetowy – mieszkanie, panele', d: 'płyta monolityczna, podłoga pływająca z panelami, tynk gipsowy', P: { t: P_T('żelbetowej', 20), ti: P_I('styropianu akustycznego', 4) },
    L: [['PANL', 0.8, 'panele podłogowe'], ['PODK', 0.3, 'podkład pod panele'], ['JCEM', 5, 'jastrych cementowy'], ['FPE', 0.02, 'folia PE'], ['EPS', '@ti', 'styropian akustyczny'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'zbPlytki', u: 'bw', g: 'strop', n: 'Strop żelbetowy – łazienka / korytarz, płytki', d: 'płytki gresowe na kleju, hydroizolacja podpłytkowa, podłoga pływająca', P: { t: P_T('żelbetowej', 20), ti: P_I('styropianu akustycznego', 4) },
    L: [['GRES', 1, 'płytki gresowe'], ['KLEJ', 0.5, 'klej do płytek'], ['MPOL', 0.3, 'hydroizolacja podpłytkowa'], ['JCEM', 5, 'jastrych cementowy'], ['FPE', 0.02, 'folia PE'], ['EPS', '@ti', 'styropian akustyczny'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'teriva', u: 'bw', g: 'strop', n: 'Strop gęstożebrowy (Teriva, Fert, Ackermana)', d: 'strop prefabrykowany z nadbetonem – wysokość konstrukcyjna wg systemu, podłoga pływająca, tynk cementowo-wapienny', P: { sys: ['rodzaj stropu', 'TER4', 'sel', SYS_GZ], ti: P_I('styropianu', 5) },
    L: [['PANL', 0.8, 'panele podłogowe'], ['PODK', 0.3, 'podkład'], ['JCEM', 5, 'jastrych cementowy'], ['FPE', 0.02, 'folia PE'], ['EPS', '@ti', 'styropian'], ['@sys', 0, 'strop gęstożebrowy z nadbetonem'], ['TCW', 1.5, 'tynk cementowo-wapienny']] },
  { k: 'hc', u: 'bw', g: 'strop', n: 'Strop z płyt kanałowych (PK, HC) – biuro', d: 'płyty kanałowe z zalaniem styków – grubość wg typu, wylewka, sufit podwieszany z instalacjami', P: { sys: ['rodzaj płyt', 'HC26', 'sel', SYS_HC], ti: P_I('styropianu', 3) },
    L: [['PCV', 0.3, 'wykładzina'], ['WYL', 0.5, 'wylewka samopoziomująca'], ['JCEM', 5, 'jastrych cementowy'], ['FPE', 0.02, 'folia PE'], ['EPS', '@ti', 'styropian akustyczny'], ['@sys', 0, 'płyty kanałowe z zalaniem styków'], ['INSU', 0, 'instalacje + sufit podwieszany']] },
  { k: 'drewn', u: 'bw', g: 'strop', n: 'Strop drewniany belkowy', d: 'belki C24 co 60 cm wypełnione wełną, deski na OSB, sufit g-k', P: { h: ['wysokość belek', 22, 'cm'] },
    L: [['DESK', 2.8, 'deski podłogowe'], ['OSB', 2.2, 'płyta OSB'], ['@rib', 'C24', 8, '@h', 60, 'belki stropowe C24 z wełną między', 'WMM'], ['SGK', 0, 'sufit g-k na ruszcie']] },
  { k: 'garaz', u: 'snp', g: 'strop', n: 'Strop nad garażem / piwnicą nieogrzewaną', d: 'ocieplenie od spodu wełną, tynk cienkowarstwowy', P: { t: P_T('żelbetowej', 22), ti: P_I('wełny od spodu', 15) },
    L: [['GRES', 1, 'płytki'], ['KLEJ', 0.5, 'klej'], ['JCEM', 6, 'jastrych cementowy'], ['FPE', 0.02, 'folia PE'], ['EPS', 5, 'styropian'], ['ZB', '@t', 'płyta żelbetowa'], ['WMF', '@ti', 'wełna mineralna od spodu'], ['TCIE', 0.5, 'tynk cienkowarstwowy']] },
  { k: 'poddasze', u: 'pdd', g: 'strop', n: 'Strop pod nieużytkowym poddaszem', d: 'wełna ułożona na stropie, paroizolacja', P: { t: P_T('żelbetowej', 15), ti: P_I('wełny', 25) },
    L: [['WMM', '@ti', 'wełna mineralna'], ['FPE', 0.02, 'paroizolacja'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'stalBlacha', u: 'bw', g: 'strop', n: 'Strop zespolony na belkach stalowych', d: 'blacha trapezowa jako szalunek tracony, nadbeton (średnio), posadzka', P: { t: ['nadbeton – grubość średnia', 10, 'cm'] },
    L: [['ZYWI', 0.3, 'posadzka żywiczna'], ['JCEM', 5, 'jastrych'], ['ZB', '@t', 'nadbeton na blasze'], ['BLTR', 0, 'blacha trapezowa stropowa'], ['INST', 0, 'instalacje podwieszone']] },
  /* ---------------- dachy skośne ---------------- */
  { k: 'dachowka', u: 'dach', g: 'dach', n: 'Dach – dachówka ceramiczna, poddasze użytkowe', d: 'krokwie C24 8×18 co 90 cm, wełna między i pod krokwiami, sufit g-k', P: { a: P_A(35), h: ['wysokość krokwi', 18, 'cm'], ti: P_I('wełny pod krokwiami', 10) },
    L: [['DCER', 0, 'dachówka ceramiczna'], ['LATY', 0, 'łaty i kontrłaty (szczelina wentylowana)'], ['MEMB', 0, 'membrana wstępnego krycia'], ['@rib', 'C24', 8, '@h', 90, 'krokwie C24 z wełną między', 'WMM'], ['WMM', '@ti', 'wełna mineralna pod krokwiami'], ['FPE', 0.02, 'paroizolacja'], ['SGK', 0, 'płyty g-k na ruszcie']] },
  { k: 'blachodach', u: 'dach', g: 'dach', n: 'Dach – blachodachówka, poddasze użytkowe', d: 'pokrycie lekkie, krokwie C24 z wełną między, wełna pod krokwiami, sufit g-k', P: { a: P_A(35), h: ['wysokość krokwi', 18, 'cm'], ti: P_I('wełny pod krokwiami', 10) },
    L: [['BLDA', 0, 'blachodachówka'], ['LATY', 0, 'łaty i kontrłaty (szczelina wentylowana)'], ['MEMB', 0, 'membrana wstępnego krycia'], ['@rib', 'C24', 8, '@h', 90, 'krokwie C24 z wełną między', 'WMM'], ['WMM', '@ti', 'wełna mineralna pod krokwiami'], ['FPE', 0.02, 'paroizolacja'], ['SGK', 0, 'płyty g-k na ruszcie']] },
  { k: 'karpiowka', u: 'dach', g: 'dach', n: 'Dach – karpiówka w koronkę', d: 'pokrycie ciężkie, strome, krokwie 10×20 z wełną między i pod', P: { a: P_A(45), h: ['wysokość krokwi', 20, 'cm'], ti: P_I('wełny pod krokwiami', 10) },
    L: [['DKAR', 0, 'dachówka karpiówka (koronka)'], ['LATY', 0, 'łaty i kontrłaty (szczelina wentylowana)'], ['MEMB', 0, 'membrana'], ['@rib', 'C24', 10, '@h', 90, 'krokwie C24 z wełną między', 'WMM'], ['WMM', '@ti', 'wełna mineralna pod krokwiami'], ['FPE', 0.02, 'paroizolacja'], ['SGK', 0, 'płyty g-k na ruszcie']] },
  { k: 'gont', u: 'dach', g: 'dach', n: 'Dach – gont bitumiczny na deskowaniu OSB', d: 'pełne deskowanie OSB 22 mm na kontrłatach (szczelina wentylowana), krokwie C24 z wełną między', P: { a: P_A(30), h: ['wysokość krokwi', 18, 'cm'], ti: P_I('wełny pod krokwiami', 10) },
    L: [['GONT', 0, 'gont bitumiczny z podkładem'], ['OSB', 2.2, 'płyta OSB (nad szczeliną wentylowaną)', { vx: '1' }], ['LATY', 0, 'kontrłaty (szczelina wentylowana)'], ['MEMB', 0, 'membrana wstępnego krycia'], ['@rib', 'C24', 8, '@h', 90, 'krokwie C24 z wełną między', 'WMM'], ['WMM', '@ti', 'wełna mineralna pod krokwiami'], ['FPE', 0.02, 'paroizolacja'], ['SGK', 0, 'płyty g-k na ruszcie']] },
  { k: 'dachNieocieplony', u: 'bw', g: 'dach', n: 'Dach – dachówka cementowa, poddasze nieużytkowe', d: 'bez ocieplenia połaci (ocieplony strop poddasza)', P: { a: P_A(40), h: ['wysokość krokwi', 16, 'cm'] },
    L: [['DBET', 0, 'dachówka cementowa'], ['LATY', 0, 'łaty i kontrłaty'], ['MEMB', 0, 'membrana'], ['@rib', 'C24', 8, '@h', 90, 'krokwie C24']] },
  /* ---------------- stropodachy, dachy płaskie ---------------- */
  { k: 'stropodach', u: 'dach', g: 'plaski', n: 'Stropodach pełny – papa termozgrzewalna', d: 'układ tradycyjny: papa 2×, styropian dachowy, warstwa spadkowa, paroizolacja', P: { t: P_T('żelbetowej', 20), ti: P_I('styropianu dachowego', 25) },
    L: [['PAPA', 1, 'papa termozgrzewalna 2×'], ['EPS', '@ti', 'styropian dachowy EPS 100'], ['FPE', 0.02, 'paroizolacja'], ['BKER', 6, 'keramzytobeton spadkowy (średnio)'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'odwrocony', u: 'dach', g: 'plaski', n: 'Stropodach odwrócony z balastem żwirowym', d: 'XPS na hydroizolacji, geowłóknina, żwir 5 cm (poprawka ΔU<sub>r</sub> na opady – wpisz ΔU)', P: { t: P_T('żelbetowej', 20), ti: P_I('XPS', 25) },
    L: [['BALZ', 0, 'balast żwirowy 5 cm'], ['GEOW', 0, 'geowłóknina'], ['XPS', '@ti', 'polistyren ekstrudowany XPS'], ['PAPA', 1, 'hydroizolacja – papa 2×'], ['BKER', 6, 'warstwa spadkowa (średnio)'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'zielony', u: 'dach', g: 'plaski', n: 'Dach zielony ekstensywny', d: 'substrat 8–12 cm (nasycony), drenaż, papa antykorzenna', P: { t: P_T('żelbetowej', 22), ti: P_I('XPS', 25) },
    L: [['DZE', 0, 'dach zielony ekstensywny – substrat z roślinnością'], ['KUBE', 0, 'mata drenażowa'], ['GEOW', 0, 'geowłóknina'], ['XPS', '@ti', 'XPS'], ['PAPA', 1, 'papa antykorzenna 2×'], ['BKER', 6, 'warstwa spadkowa (średnio)'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'taras', u: 'dach', g: 'plaski', n: 'Taras nad pomieszczeniem – płytki', d: 'płytki mrozoodporne, jastrych spadkowy, XPS, hydroizolacja', P: { t: P_T('żelbetowej', 20), ti: P_I('XPS', 25) },
    L: [['GRES', 1, 'płytki mrozoodporne'], ['KLEJ', 0.5, 'klej elastyczny'], ['MPOL', 0.3, 'hydroizolacja podpłytkowa'], ['JCEM', 6, 'jastrych dociskowy (spadek)'], ['FPE', 0.02, 'folia poślizgowa'], ['XPS', '@ti', 'XPS'], ['PAPA', 1, 'papa 2×'], ['ZB', '@t', 'płyta żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'halaBlacha', u: 'dach', tin: 12, g: 'plaski', n: 'Dach hali – blacha trapezowa ocieplona', d: 'membrana PVC, wełna dachowa twarda, paroizolacja, blacha nośna', P: { a: P_A(3), ti: P_I('wełny dachowej', 20) },
    L: [['MPVC', 0.15, 'membrana PVC'], ['WMD', '@ti', 'wełna mineralna dachowa'], ['FPE', 0.02, 'paroizolacja'], ['T135', 0, 'blacha trapezowa nośna'], ['INST', 0, 'instalacje podwieszone']] },
  { k: 'halaPW', u: 'dach', tin: 12, g: 'plaski', n: 'Dach hali – płyta warstwowa PIR', d: 'płyta warstwowa 100 mm na płatwiach (ciężar płatwi osobno)', P: { a: P_A(6) },
    L: [['PWPI', 0, 'płyta warstwowa PIR 100 mm'], ['SWPC', 0, 'pasma świetlne – udział uśredniony']] },
  /* ---------------- ściany ---------------- */
  { k: 'scPustak', u: 'scz', g: 'sciana', n: 'Ściana zewnętrzna – pustak ceramiczny + ETICS', d: 'pustak szlifowany, ocieplenie styropianem w systemie ETICS, tynk gipsowy', P: { t: ['grubość muru', 25, 'cm'], ti: P_I('styropianu', 18) },
    L: [...ETICS('EPS', 'styropian fasadowy (ETICS)'), ['PCER', '@t', 'pustak ceramiczny'], ['TGIP', 1.5, 'tynk gipsowy']] },
  { k: 'scSilikat', u: 'scz', g: 'sciana', n: 'Ściana zewnętrzna – silikat + ETICS', d: 'bloczki silikatowe pełne, ocieplenie wełną w systemie ETICS', P: { t: ['grubość muru', 18, 'cm'], ti: P_I('wełny', 20) },
    L: [...ETICS('WMF', 'wełna fasadowa (ETICS)'), ['SPEL', '@t', 'bloczki silikatowe pełne'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'scBK', u: 'scz', g: 'sciana', n: 'Ściana zewnętrzna – beton komórkowy + ETICS', d: 'bloczki BK 600 na cienką spoinę, ocieplenie styropianem', P: { t: ['grubość muru', 24, 'cm'], ti: P_I('styropianu', 15) },
    L: [...ETICS('EPS', 'styropian fasadowy (ETICS)'), ['BK600', '@t', 'beton komórkowy 600'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'scTroj', u: 'scz', g: 'sciana', n: 'Ściana trójwarstwowa z licem klinkierowym', d: 'klinkier 12, wełna, silikat 18 (warstwa nośna)', P: { t: ['grubość warstwy nośnej', 18, 'cm'], ti: P_I('wełny', 18) },
    L: [['CKLI', 12, 'cegła klinkierowa (lico)'], ['WMF', '@ti', 'wełna mineralna'], ['SPEL', '@t', 'silikat (warstwa nośna)'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'scWent', u: 'scz', g: 'sciana', n: 'Ściana żelbetowa z elewacją wentylowaną', d: 'płyty elewacyjne na ruszcie, wełna fasadowa (poprawka ΔU<sub>f</sub> na łączniki/wsporniki – wpisz ΔU)', P: { t: ['grubość ściany', 20, 'cm'], ti: P_I('wełny', 20) },
    L: [['ELEW', 0, 'elewacja wentylowana (płyty na ruszcie)'], ['WMF', '@ti', 'wełna fasadowa'], ['ZB', '@t', 'ściana żelbetowa'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'scWew', u: 'bw', g: 'sciana', n: 'Ściana wewnętrzna nośna – silikat', d: 'tynk obustronny', P: { t: ['grubość muru', 18, 'cm'] },
    L: [['TGIP', 1, 'tynk gipsowy'], ['SPEL', '@t', 'bloczki silikatowe'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'scDzBK', u: 'bw', g: 'sciana', n: 'Ściana działowa – beton komórkowy', d: 'bloczki BK 600, tynk obustronny', P: { t: ['grubość ścianki', 12, 'cm'] },
    L: [['TGIP', 1, 'tynk gipsowy'], ['BK600', '@t', 'beton komórkowy 600'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'scDzGK', u: 'bw', g: 'sciana', n: 'Ścianka działowa g-k na profilach', d: 'jednowarstwowe opłytowanie, wełna', P: {},
    L: [['SGK1', 0, 'ścianka g-k 1×12,5 mm z wełną']] },
  { k: 'scPiwnica', u: 'scg', g: 'sciana', n: 'Ściana piwnicy żelbetowa z izolacją', d: 'folia kubełkowa, XPS, izolacja przeciwwodna', P: { t: ['grubość ściany', 25, 'cm'], ti: P_I('XPS', 18) },
    L: [['KUBE', 0, 'folia kubełkowa'], ['XPS', '@ti', 'XPS'], ['MPOL', 0.4, 'izolacja przeciwwodna (masa)'], ['ZB', '@t', 'ściana żelbetowa'], ['TCW', 1.5, 'tynk cementowo-wapienny']] },
  /* ---------------- inne ---------------- */
  { k: 'balkon', u: 'bw', g: 'inne', n: 'Płyta balkonowa żelbetowa – płytki', d: 'płytki mrozoodporne, jastrych spadkowy, tynk od spodu', P: { t: P_T('żelbetowej', 18) },
    L: [['GRES', 1, 'płytki mrozoodporne'], ['KLEJ', 0.5, 'klej elastyczny'], ['MPOL', 0.3, 'hydroizolacja podpłytkowa'], ['JCEM', 5, 'jastrych spadkowy (średnio)'], ['ZB', '@t', 'płyta żelbetowa'], ['TCIE', 0.5, 'tynk cienkowarstwowy']] },
  { k: 'schody', u: 'bw', g: 'inne', n: 'Bieg schodowy żelbetowy', d: 'płyta biegu + stopnie 17,5/28 cm (średnio h/2), okładzina gres; ciężar na m² biegu', P: { a: P_A(32), t: P_T('biegu', 15), s: ['wysokość stopnia', 17.5, 'cm'] },
    L: [['GRES', 2, 'okładzina stopni (średnio)'], ['KLEJ', 0.5, 'klej'], ['BET', '@s/2', 'stopnie betonowe (średnio h/2)'], ['ZB', '@t', 'płyta biegu'], ['TGIP', 1, 'tynk gipsowy']] },
  { k: 'podlGrunt', u: 'pg', g: 'inne', n: 'Podłoga na gruncie', d: 'na chudym betonie – ciężar na grunt / płytę fundamentową', P: { ti: P_I('styropianu podłogowego', 15) },
    L: [['GRES', 1, 'płytki'], ['KLEJ', 0.5, 'klej'], ['JCEM', 6, 'jastrych cementowy'], ['FPE', 0.02, 'folia PE'], ['EPS', '@ti', 'styropian podłogowy'], ['PAPA', 0.5, 'izolacja przeciwwilgociowa'], ['BET', 10, 'chudy beton']] }
];
function pval(v, par) {
  if (typeof v !== 'string' || v[0] !== '@') return v;
  const m = /^@(\w+)(?:\/(\d+))?$/.exec(v); if (!m) return 0;
  const x = par[m[1]]; return m[2] ? x / +m[2] : x;
}
/* przegroda (obiekt pozycji G) z szablonu i parametrów */
function build(t, par, mk) {
  par = Object.assign({}, ...Object.entries(t.P || {}).map(([k, d]) => ({ [k]: d[1] })), par || {});
  const layers = t.L.map(L => {
    if (L[0] === '@rib') return mk.rib(L[1], pval(L[2], par), pval(L[3], par), pval(L[4], par), L[5], L[6]);
    return mk.ly(pval(L[0], par), pval(L[1], par), L[2], L[3]);
  });
  const alpha = isFinite(+par.a) ? +par.a : 0;
  return { type: 'layers', name: t.n, alpha, basis: 'pow', layers, uk: t.u || '', uti: t.tin || 20, udU: null };
}
root.PRZEGRODY = { PG, PG_GROUPS, build };
})(typeof window !== 'undefined' ? window : globalThis);
