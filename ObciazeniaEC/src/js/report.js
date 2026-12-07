/* =====================================================================
   ObciążeniaEC – raport obliczeń (pełny, zestawienie, własny; druk / PDF, HTML, .odt, CSV)
   ===================================================================== */
'use strict';
const REP_EXTRA = `.rep .kvs{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.rep .kv{border:1px solid #d9dde3;border-radius:3px;padding:3px 8px;background:#f7f8fa}.rep .kv.hl{border-color:#1d5bb8;background:#e8f0fc}.rep .kv .k{display:block;font-size:8pt;color:#5b6576}.rep .kv .v{font-weight:600;font-family:Consolas,"DejaVu Sans Mono",monospace}.rep .kv .v small{font-weight:400;color:#5b6576;margin-left:3px}.rep .msg{padding:3px 7px;margin:4px 0;font-size:9.5pt;border-left:3px solid #a35d00;background:#fdf1dc}.rep .msg.info{border-color:#5b6576;background:#eef0f3}.rep .msg.ok{border-color:#1d7f3c;background:#e6f4ea}.rep .msg.err{border-color:#c0262d;background:#fde8e8}.rep .note{color:#4a5466;font-size:9pt;margin:4px 0}.rep .lsub{font-weight:650;margin:8px 0 3px;color:#0f3f86}.rep ol.steps{margin:4px 0 8px;padding-left:20px;font-size:9.5pt}.rep ol.steps li{margin-bottom:2px;break-inside:avoid}.rep ol.steps .f{display:block}.rep ol.steps .rf{display:block;color:#5b6576;font-size:8.5pt}.rep .chip{display:inline-block;min-width:22px;padding:0 4px;border-radius:2px;color:#fff;font:600 8.5pt Consolas,monospace;text-align:center}.rep .chip.G{background:#5b6576}.rep .chip.Q{background:#1d5bb8}.rep .chip.S{background:#0f7c8c}.rep .chip.W{background:#6a46b5}.rep .chip.T{background:#b4561b}.rep .chip.X{background:#1b2230}.rep table.t td.p{color:#c0262d}.rep table.t td.s{color:#1d5bb8}.rep .diag{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.rep .diag figure{margin:0;flex:1 1 230px;max-width:360px;border:1px solid #d9dde3;padding:4px}.rep .diag figcaption{font-size:8pt;color:#5b6576}.rep .map svg{max-height:380px}.rep svg .zf{stroke:rgba(23,33,43,.35);stroke-width:var(--sw);fill-opacity:.9}.rep svg .wj{fill:none;stroke:#1b2230;stroke-opacity:.35;stroke-width:calc(var(--sw)*.9)}.rep svg .ct circle{fill:#1b2230}.rep svg .ct text{fill:#1b2230;paint-order:stroke;stroke:#fff;stroke-width:calc(var(--sw)*2.6)}.rep svg .mk-c{fill:#c0262d;stroke:#fff;stroke-width:calc(var(--sw)*1.8)}.rep svg .mk-h{fill:#c0262d;fill-opacity:.16;stroke:#c0262d;stroke-width:var(--sw)}.rep .zS1{fill:#F2EDC9}.rep .zS1_2{fill:#DCE5C9}.rep .zS2{fill:#BFDCCF}.rep .zS2_3{fill:#9CCCC8}.rep .zS3{fill:#72B5C0}.rep .zS3_4{fill:#5F9FB1}.rep .zS4{fill:#4E86A2}.rep .zS3_5{fill:#71909B}.rep .zS5{fill:#4B5F70}.rep .lywrap{max-width:600px;margin:4px 0 8px}.rep svg.lysvg text{font:12px Arial,sans-serif;fill:#1b2230}.rep svg .lyb{stroke:#8a94a6;stroke-width:1}.rep svg .lyl{fill:none;stroke:#7a8494;stroke-width:.9}.rep svg.lysvg .lyn{font-weight:600}.rep svg.lysvg .lyv{font-size:11px;fill:#4a5466}.rep svg.lysvg .lygv{font-weight:700;fill:#1b2230}.rep svg.lysvg .lyt{font:11px Consolas,monospace;fill:#7a8494}.rep svg.lysvg .lytot{font-weight:700}.rep svg .lyhit{fill:transparent}.rep .lyfig{margin:0}.rep .lyfig figcaption{font-size:8pt;color:#5b6576}.rep .wdiag{margin:4px 0 8px;max-width:640px}.rep svg.wsvg text{font:12px Arial,sans-serif;fill:#1b2230}.rep svg.wsvg .t2{fill:#5b6576}.rep svg.wsvg .sec{font-weight:700;fill:#0f3f86}.rep svg.wsvg .zl{font-weight:700;font-size:14px;paint-order:stroke;stroke:#fff;stroke-width:3px}.rep svg.wsvg .zv{font:600 11.5px Consolas,monospace;paint-order:stroke;stroke:#fff;stroke-width:3px}.rep svg .dim line,.rep svg .dim path{stroke:#7a8494;stroke-width:.9;fill:none}.rep svg.wsvg .dim text{font-size:11px;fill:#4a5466}.rep svg .bldp{fill:#eef0f3;stroke:#8a94a6}.rep svg .ridge{stroke:#4a5466;stroke-dasharray:7 4;fill:none}.rep svg .wzs{fill:#1d5bb8}.rep svg .wzp{fill:#c0262d}.rep svg .wz0{fill:#eef0f3}.rep svg .wzg rect,.rep svg .wzg path{stroke:#8a94a6;stroke-width:1}.rep svg .wzb{fill:none}.rep svg.wsvg .elab{font-size:10.5px;font-style:italic;fill:#4a5466;paint-order:stroke;stroke:#fff;stroke-width:3px}.rep .wdiag.w3{max-width:560px}.rep svg .w3f{fill:#eef0f3;stroke:none}.rep svg .w3e{fill:none;stroke:#8a94a6;stroke-width:1.1}.rep svg .w3g{fill:#7a8494;fill-opacity:.07;stroke:#7a8494;stroke-opacity:.4;stroke-dasharray:4 3}.rep svg .w3a{stroke:#1d5bb8;stroke-width:2.2}.rep svg .w3ah{fill:#1d5bb8}.rep svg .w3f2{stroke:#c0262d;stroke-width:2.6}.rep svg .w3f2h{fill:#c0262d}.rep svg .w3t{stroke:#0f3f86;stroke-width:1.6}.rep svg .w3th{fill:#0f3f86}.rep svg .w3post{stroke:#4a5466;stroke-width:3}.rep svg .w3ax{stroke:#4a5466;stroke-dasharray:6 4}.rep svg .w3fr{fill:#1d5bb8;fill-opacity:.28;stroke:#1d5bb8}.rep svg.wsvg .wlab{font-size:11px;fill:#4a5466}.rep svg.wsvg .dim text{font-size:11px;fill:#4a5466}.rep .zF08{fill:#E3EFD3}.rep .zF10{fill:#B9DBE3}.rep .zF12{fill:#86B7D9}.rep .zF14{fill:#5C8CC7}.rep svg .fzb{fill:none;stroke:#4a5466;stroke-dasharray:6 3}.rep svg .isf.tx{fill:#c0262d}.rep svg .isf.tn{fill:#1d5bb8}.rep svg .isl{fill:none;stroke:#4a5466;stroke-opacity:.55}.rep svg .isv text{font:600 10px Consolas,monospace;fill:#1b2230;paint-order:stroke;stroke:#fff;stroke-width:3px}.rep .zW1{fill:#EFEEDA}.rep .zW1_2{fill:#D5DCBF}.rep .zW2{fill:#A8CEE0}.rep .zW3{fill:#C9AB7B}.rep .kvs{display:block;margin:2px 0 6px}.rep .kv,.rep .kv.hl,.rep .kv.d{display:inline-block;border:0;border-radius:0;background:none;padding:0;margin:0 22px 2px 0}.rep .kv .k{display:inline;font-size:inherit;color:#000}.rep .kv .k::after{content:" = "}.rep .kv .v{font-weight:400;font-family:inherit}.rep .kv.hl .v{font-weight:700}.rep .kv .v small{color:#000;font-size:inherit;margin-left:3px}.rep .msg,.rep .msg.info,.rep .msg.ok,.rep .msg.err{border:0;background:none;padding:0;margin:3px 0;font-style:italic;color:#000}.rep .note{color:#000}.rep .lsub{color:#000}.rep ol.steps .rf{color:#000;font-style:italic}.rep .chip,.rep .chip.G,.rep .chip.Q,.rep .chip.S,.rep .chip.W,.rep .chip.T,.rep .chip.X{background:none;color:#000;font:inherit;font-weight:700;padding:0;min-width:0;border-radius:0}.rep table.t td.p,.rep table.t td.s{color:#000}.rep .diag figure{border:0}.rep .diag figcaption{color:#000;font-style:italic}.rep .wdiag,.rep .wdiag.rep{border:0;background:none;padding:0;border-radius:0}.rep svg.wsvg .sec{fill:#000;font-weight:700}.rep svg.wsvg .t2{fill:#333}.rep svg.wsvg text{fill:#000}.rep svg .w3a{stroke:#000;stroke-width:1.8}.rep svg .w3ah{fill:#000}.rep svg .w3t{stroke:#000}.rep svg .w3th{fill:#000}.rep svg .w3e{stroke:#555}.rep svg .w3g{fill:none;stroke:#777}.rep svg.wsvg .zl.zl2{font-size:12.5px}.rep svg.wsvg .zl.zl3{font-size:10px}.rep svg.wsvg .zl.zlc{font-size:12.5px}.rep svg.wsvg .zv.zvc{font-size:11px}.rep svg .w3ldr{stroke:#000;stroke-width:.9}.rep svg .w3co.hid .w3ldr{stroke-dasharray:4 3}.rep svg .w3ldd{fill:#000}.rep svg .w3cob{fill:#fff;stroke:#000;stroke-width:.6}.rep svg .w3hz{fill:none;stroke:#000;stroke-width:.9;stroke-dasharray:5 4}.rep svg .s3ld{stroke:#000}.rep svg .w3se{stroke:#333}.rep .lyfig figcaption{color:#000;font-style:italic}.rep .msg.warn{border:0;background:none}.rep .kv,.rep .kv .v,.rep .kv .k{font-size:10pt;line-height:1.42}.rep .lywrap,.rep .lyfig{border:0;background:none;padding:0;border-radius:0}.rep .kv .v,.rep .kv.d .v,.rep .kv.hl .v{color:#000}.rep .diag figure{background:none;border:0;border-radius:0;padding:0}.rep .diag figcaption{font-size:8.5pt}.rep svg .isup{fill:none;stroke:#000;stroke-width:.9}.rep svg .iwall{fill:#ccc;stroke:#000;stroke-width:.9}.rep svg .iwall2{stroke:#000;stroke-width:2;fill:none}.rep svg .istore{fill:none;stroke:#000;stroke-width:.9;stroke-dasharray:4 2}.rep svg .iwh{fill:#bbb;stroke:#000;stroke-width:.9}.rep svg .iprop{stroke:#555;stroke-width:1.2}.rep .diag.imp figure{max-width:330px}`;
(function () { const s = document.createElement('style'); s.textContent = REP_EXTRA; document.head.appendChild(s); })();
/* ---------- ustawienia raportu ----------
   S.rep.mode: 'full' – raport pełny (wartości, schematy i tok obliczeń), 'short' – zestawienie (bez toku obliczeń),
               'own' – raport własny (edytowalny, zapisywany w projekcie: S.rep.own, S.rep.ownOn)
   S.rep.skip: { id: 1 } – pozycje pominięte w raporcie (odznaczone w Podsumowaniu)
   S.ui.rep:   zakres raportu (odwołania do norm, mapy, grupy G/Q/S/W/T/Σ, uwagi) */
const REP_DEF = { map: false, refs: false, perm: true, imp: true, snow: true, wind: true, therm: true, groups: true, notes: true };
function repOpts() { return Object.assign({}, REP_DEF, S.ui.rep || {}); }
const repMode = () => (S.rep && /^(full|short|own)$/.test(S.rep.mode) ? S.rep.mode : 'full');
const repKind = () => (repMode() === 'short' ? 'short' : 'full');           // rodzaj raportu obliczeń (dla raportu własnego – pełny)
const repInc = id => !(S.rep && S.rep.skip && S.rep.skip[id]);
const deRef = h => h.replace(/<button type="button" class="nref" data-ref="[^"]*">([\s\S]*?)<\/button>/g, '$1');
function repItem(col, c, i, body) { return `<div class="itm"><h3><span class="chip ${CHIP[col]}">${SYM[col]}${i + 1}</span> ${esc(c.name)}</h3>${body}</div>`; }
/* tabela/strona do druku: odstępy powtarzane na każdej stronie (nagłówek i stopka tabeli), margines strony 0 – przeglądarka nie dodaje
   wtedy własnych nagłówków i stopek (data, adres, numer strony) */
const wrapPrint = html => `<table class="pwrap"><thead><tr><td><div class="psp"></div></td></tr></thead><tfoot><tr><td><div class="psp"></div></td></tr></tfoot><tbody><tr><td class="pbody">${html}</td></tr></tbody></table>`;
const repTitle = () => 'Zestawienie obciążeń' + (S.meta.name ? ' – ' + S.meta.name : '');

function buildReport(kind) {
  kind = kind || repKind();
  const o = repOpts();
  const steps = kind === 'full';
  const noSteps = h => steps ? h : h.replace(/<ol class="steps">[\s\S]*?<\/ol>/g, '');
  let h = `<h1>Zestawienie obciążeń</h1>`;
  let n = 0;
  const H2 = t => `<h2>${++n}. ${t}</h2>`;
  const inc = col => S[col].filter(c => repInc(c.id));
  const idx = (col, c) => S[col].indexOf(c);
  /* 1. współczynniki */
  h += H2('Współczynniki częściowe i kombinacyjne');
  h += `<table><tbody><tr><th style="width:28%">Kombinacje SGN</th><td>${S.f.rule === '610' ? 'wzór (6.10)' : 'wzory (6.10a) i (6.10b), ξ = ' + F(S.f.xi, 2)}; γ<sub>G,sup</sub> = ${F(S.f.gGsup, 2)}, γ<sub>G,inf</sub> = ${F(S.f.gGinf, 2)}, γ<sub>Q</sub> = ${F(S.f.gQ, 2)}${S.f.useKFI ? '; K<sub>FI</sub> = ' + F(EC.KFI[S.f.rc] || 1, 2) + ' (' + S.f.rc + ')' : ''}</td></tr><tr><th>Równowaga EQU</th><td>γ<sub>G,sup</sub> = ${F(S.f.eqGsup, 2)}, γ<sub>G,inf</sub> = ${F(S.f.eqGinf, 2)}, γ<sub>Q</sub> = ${F(S.f.eqQ, 2)}</td></tr></tbody></table>`;
  const PN = [['A', 'Kat. A'], ['B', 'Kat. B'], ['C', 'Kat. C'], ['D', 'Kat. D'], ['E', 'Kat. E'], ['F', 'Kat. F'], ['G', 'Kat. G'], ['H', 'Kat. H'], ['snow', 'Śnieg ≤ 1000 m'], ['snowHi', 'Śnieg > 1000 m'], ['wind', 'Wiatr'], ['temp', 'Temperatura']];
  h += `<table><thead><tr><th>ψ</th>${PN.map(p => `<th class="r">${p[1]}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2].map(i => `<tr><td>ψ<sub>${i}</sub></td>${PN.map(p => `<td class="num">${F(EC.PSI[p[0]][i], 1)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  /* 2. parametry klimatyczne (bez danych lokalizacyjnych) */
  h += H2('Parametry klimatyczne');
  const ROM = ['', 'I', 'II', 'III', 'IV', 'V'];
  h += `<p>Strefa obciążenia śniegiem ${ROM[+S.ss.zone] || S.ss.zone}${+S.ss.zoneB ? '–' + (ROM[+S.ss.zoneB] || S.ss.zoneB) + ' (pas przejściowy)' : ''}, A = ${F(S.ss.A, 0)} m n.p.m.; strefa obciążenia wiatrem ${ROM[+S.ws.zone] || S.ws.zone}${+S.ws.zoneB ? '–' + (ROM[+S.ws.zoneB] || S.ws.zoneB) + ' (pas przejściowy)' : ''}, kategoria terenu ${esc(S.ws.terrain)}.</p>`;
  const L = S.loc;
  if (isNum(hzOf(L))) h += `<p>Głębokość przemarzania gruntu h<sub>z</sub> = ${F(hzOf(L), 2)} m${isNum(L.hzMan) ? ' (przyjęto)' : ' – strefa ' + esc(L.hzZone) + ' wg PN-81/B-03020, rys. 1 (odczyt z mapy w programie)'}.</p>`;
  if (o.map && isNum(L.lat)) {
    const nb = { nb: L.bands === false }, m1 = SVG.map('snow', null, L, nb), m2 = SVG.map('wind', null, L, nb), m3 = SVG.map('frost', null, L, {});
    h += `<div class="fig"><figure class="map">${m1.svg}<figcaption>Strefy obciążenia śniegiem (PN-EN 1991-1-3/NA)</figcaption></figure><figure class="map">${m2.svg}<figcaption>Strefy obciążenia wiatrem (PN-EN 1991-1-4/NA)</figcaption></figure><figure class="map">${m3.svg}<figcaption>Strefy przemarzania gruntu (PN-81/B-03020, rys. 1; granice wg opracowania StruSoft)</figcaption></figure></div>`;
  }
  h += `<h3>Obciążenie śniegiem gruntu</h3><div class="kvs">${kv('s<sub>k</sub>', R.snowSite.sk, 'kN/m²', 'hl', 3)}${kv('C<sub>e</sub>·C<sub>t</sub>·s<sub>k</sub>', R.snowSite.k, 'kN/m²', '', 3)}</div>${stepsHTML(R.snowSite.steps)}`;
  h += `<h3>Wiatr – bazowe i szczytowe ciśnienie prędkości</h3><div class="kvs">${kv('v<sub>b,0</sub>', R.windBase.vb0, 'm/s', '', 2)}${kv('v<sub>b</sub>', R.windBase.vb, 'm/s', '', 2)}${kv('q<sub>b</sub>', R.windBase.qb, 'kN/m²', 'hl', 3)}</div>${stepsHTML(R.windBase.steps)}`;
  const zs = [2, 5, 10, 15, 20, 30, 50];
  const wb = R.windBase;
  h += `<table><thead><tr><th>z [m]</th>${zs.map(z => `<th class="r">${z}</th>`).join('')}</tr></thead><tbody><tr><td>q<sub>p</sub>(z) [kN/m²] – ${S.ws.method === 'NA' ? 'ZK, tabl. NA.3' : S.ws.method === 'EN' ? 'wzory ogólne CEN' : 'ręcznie'}, kat. ${esc(S.ws.terrain)}</td>${zs.map(z => `<td class="num">${F(EC.qpAt(z, S.ws, wb).qp, 3)}</td>`).join('')}</tr></tbody></table>`;
  if (S.therm.length) {
    h += `<h3>Temperatury charakterystyczne</h3>${stepsHTML(R.thermSite.steps)}`;
    if (o.map && isNum(L.lat)) { const t1 = SVG.map('tmax', null, L, {}), t2 = SVG.map('tmin', null, L, {}); h += `<div class="fig"><figure class="map">${t1.svg}<figcaption>Izotermy T<sub>max</sub> [°C] – mapa orientacyjna (porównaj z ZK do PN-EN 1991-1-5)</figcaption></figure><figure class="map">${t2.svg}<figcaption>Izotermy T<sub>min</sub> [°C] – mapa orientacyjna (porównaj z ZK do PN-EN 1991-1-5)</figcaption></figure></div>`; }
  }
  /* pozycje (tylko zaznaczone w Podsumowaniu) */
  const P = inc('perm'), Q = inc('imp'), SN = inc('snow'), W = inc('wind'), T = inc('therm'), Gs = inc('groups');
  if (o.perm && P.length) { h += H2('Obciążenia stałe G (PN-EN 1991-1-1)'); P.forEach(p => { h += repItem('perm', p, idx('perm', p), resPerm(p, true)); }); }
  if (o.imp && Q.length) { h += H2('Obciążenia użytkowe Q (PN-EN 1991-1-1, PN-EN 1991-1-6)'); Q.forEach(c => { h += repItem('imp', c, idx('imp', c), resImp(c)); }); }
  if (o.snow && SN.length) { h += H2('Obciążenie śniegiem S (PN-EN 1991-1-3)'); SN.forEach(c => { h += repItem('snow', c, idx('snow', c), resSnow(c, true)); }); }
  if (o.wind && W.length) { h += H2('Oddziaływanie wiatru W (PN-EN 1991-1-4)'); W.forEach(c => { h += repItem('wind', c, idx('wind', c), resWind(c, true)); }); }
  if (o.therm && T.length) { h += H2('Oddziaływania termiczne T (PN-EN 1991-1-5)'); T.forEach(c => { h += repItem('therm', c, idx('therm', c), resTherm(c)); }); }
  if (o.groups && Gs.length) {
    h += H2('Zestawienia obciążeń i kombinacje (PN-EN 1990)');
    h += `<table><thead><tr><th>Σ</th><th>Element</th><th>Jedn.</th><th class="r">G<sub>k</sub></th><th class="r">q<sub>Ed</sub></th><th class="r">charakt.</th><th class="r">częsta</th><th class="r">quasi-st.</th><th class="r">odrywanie</th></tr></thead><tbody>${Gs.map(g => { const r = R.groups[g.id], c = r.comb; return `<tr><td>Σ${idx('groups', g) + 1}</td><td>${esc(g.name)}</td><td>${r.unit}</td><td class="num">${F(r.Gk, 3)}</td><td class="num"><b>${c.uls ? F(c.uls.v, 3) : '—'}</b></td><td class="num">${c.sls.ch ? F(c.sls.ch.v, 3) : '—'}</td><td class="num">${c.sls.fr ? F(c.sls.fr.v, 3) : '—'}</td><td class="num">${c.sls.qp ? F(c.sls.qp.v, 3) : '—'}</td><td class="num">${c.uplift ? F(Math.min(c.uplift.v, c.upliftEQU.v), 3) : '—'}</td></tr>`; }).join('')}</tbody></table>`;
    Gs.forEach(g => { h += repItem('groups', g, idx('groups', g), `<p class="nt">Sposób: ${g.mode === 'direct' ? 'bez przeliczeń' : g.mode === 'proj' ? 'pionowo, na m² rzutu poziomego' : 'składowe prostopadłe i równoległe do połaci'}${g.mode !== 'direct' ? ', α = ' + F(g.alpha, 1) + '°' : ''}${g.unit === 'line' ? '; pasmo zbierania b = ' + F(g.b, 2) + ' m' : ''}.</p>` + resGroup(g, true)); });
  }
  if (o.notes) {
    h += H2('Uwagi');
    h += (R.warns.filter(w => w.col !== 'loc').map(w => `<div class="w">${w.t}</div>`).join('') || '<p>Brak uwag.</p>');
    h += `<p class="nt">Ciężary materiałów oznaczone jako „orientacyjnie” pochodzą z literatury i danych producentów – w projekcie wykonawczym należy je potwierdzić dokumentacją przyjętych wyrobów. Wartości T<sub>max</sub>, T<sub>min</sub> wprowadzono z map ZK do PN-EN 1991-1-5.</p>`;
  }
  h = noSteps(deRef(h));
  return o.refs ? h : noRefs(h);
}

/* raport bez odwołań do punktów, tablic, rysunków i załączników normy oraz numerów wzorów (jak w BelkaŻB) – zostają nazwy norm
   w tytułach rozdziałów i numery wzorów kombinacji PN-EN 1990 (6.10, 6.10a/b, 6.14b–6.16b) */
function noRefs(html) {
  const COMBO = /^\(?6\.1[0-6][ab]?(?:\s*(?:\/|i)\s*\(?6\.1[0-6][ab]?\)?(?:,b)?)*\)?:?$/;
  const KW = '(?:tab\\.|tabl\\.|tablica|tablicy|rys\\.|zał\\.|załącznik|wz[óo]r|pkt)';
  const KREF = `(?:${KW}\\s*(?:[A-Z]{1,2}\\.?\\s?)?\\d+(?:\\.\\d+)*[A-Za-z]?(?:\\(\\d+\\))*|zał(?:\\.|ącznik)\\s*[A-Z]{1,2}\\b)`;   // słowo kluczowe zawsze z numerem (albo literą załącznika) – „wzory”, „tablica” bez numeru zostają
  const ATOM = `(?:${KREF}|(?:[A-Z]{1,2}\\.)?[1-9]\\d?\\.\\d{1,2}(?:\\.\\d{1,2})*[a-zN]?(?:\\(\\d+\\))*)`;
  const PART = new RegExp(`^(?:wg\\s+|por\\.\\s+|patrz\\s+)?(?:(?:PN-)?EN\\s[\\d-]+(?:/NA)?,?\\s*(?:ZK,?\\s*)?)?${ATOM}(?:\\s*(?:,|i|oraz|–)\\s*${ATOM})*$`);
  const isRef = t => { t = t.trim(); if (!t || COMBO.test(t)) return false; return PART.test(t); };
  const clean = s => {
    if (!/\d\.\d|tab\.|tabl|rys\.|zał\.|wz[óo]r|pkt/.test(s)) return s;
    let o = s;
    o = o.replace(/\s?\(((?:[^()]|\([^()]*\))*)\)/g, (m, inner) => {
      const parts = inner.split(/\s*(?:,|;| \/ | – )\s*/); const keep = parts.filter(q => !isRef(q));
      if (keep.length === parts.length) return m;
      if (!keep.length || keep.every(q => !q.trim())) return '';
      return `${m[0] === ' ' ? ' ' : ''}(${keep.join(', ')})`;
    });
    o = o.replace(new RegExp(`(,\\s*)?(?:wg\\s+)?\\b${KREF}(?=[\\s,.;:)]|$)`, 'g'), '');
    o = o.replace(/(^|[^=\d.,\s]\s|[(\[,;]\s?)((?:wg\s+)?(?:[1-9]\d?\.\d{1,2}(?:\.\d{1,2})+|[1-9]\d?\.\d{1,2})(?:\(\d+\))+|[1-9]\d?\.\d{1,2}(?:\.\d{1,2}){2,})(?=[\s,.;:)\]]|$)/g, (m, pre, ref) => COMBO.test(ref) ? m : pre.replace(/[,;]\s?$/, ''));
    o = o.replace(/=\s*,\s*/g, '= ').replace(/\(\s*,\s*/g, '(').replace(/,\s*\)/g, ')').replace(/\(\s*\)/g, '').replace(/ {2,}/g, ' ').replace(/ ([,.;:])/g, '$1').replace(/\s+–\s*$/, '');
    return o;
  };
  const t = document.createElement('template'); t.innerHTML = html;
  t.content.querySelectorAll('.rf').forEach(sp => { const tx = sp.textContent.trim(); if (!/^\(?6\.1[0-6]/.test(tx)) sp.remove(); });
  const w = document.createTreeWalker(t.content, NodeFilter.SHOW_TEXT, { acceptNode: nd => (nd.parentNode && /^(style|script)$/i.test(nd.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(nd => { if (nd.parentNode && nd.parentNode.closest && nd.parentNode.closest('h1, h2, svg')) return; const v = clean(nd.nodeValue); if (v !== nd.nodeValue) nd.nodeValue = v; });
  return t.innerHTML;
}

/* ---------- raport własny (edytowalny) ---------- */
function cleanHTML(html) {
  const t = document.createElement('template'); t.innerHTML = html || '';
  t.content.querySelectorAll('script, iframe, object, embed, link, meta, base, form, input, button, select, textarea').forEach(nd => nd.remove());
  t.content.querySelectorAll('*').forEach(nd => [...nd.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) || a.name === 'contenteditable') nd.removeAttribute(a.name); }));
  return t.innerHTML;
}
function ownHTML() { const ed = $('#ownrep'); return ed ? ed.innerHTML : (S.rep.ownOn ? cleanHTML(S.rep.own || '') : buildReport('full')); }
const OWN_ON = 'Raport własny – zapisywany w projekcie przy każdej zmianie; nie zmienia się po zmianie danych (aktualne obliczenia: „Wstaw raport pełny” / „Wstaw zestawienie”).';
const OWN_OFF = 'Podgląd bieżącego raportu – kliknij w tekst i pisz albo usuwaj; po pierwszej zmianie raport staje się Twoją kopią zapisywaną w projekcie.';

/* ---------- zakładka Raport ---------- */
function repTools() {
  const mode = repMode(), own = mode === 'own';
  if (ART) {
    if (!Cap.dl) return `<span class="hint keep">Pobieranie plików nie jest dostępne w tym widoku – raport możesz przeczytać poniżej.</span>`;
    return `<span class="hint">Aby wydrukować lub zapisać PDF: pobierz raport HTML, otwórz go w przeglądarce i wybierz Drukuj (Ctrl+P).</span><button type="button" class="btn pri" data-act="exporthtml">Pobierz raport (HTML)</button><button type="button" class="btn" data-act="exportodt" title="Raport do edycji: OpenDocument Text (.odt) – LibreOffice Writer, MS Word">Pobierz .odt (edytowalny)</button>${own ? '' : '<button type="button" class="btn" data-act="csv">Zestawienie CSV</button>'}`;
  }
  return `<button type="button" class="btn" data-act="exporthtml">Zapisz raport HTML…</button><button type="button" class="btn" data-act="exportodt" title="Raport do edycji: OpenDocument Text (.odt) – LibreOffice Writer, MS Word">Zapisz .odt (edytowalny)…</button>${own ? '' : '<button type="button" class="btn" data-act="csv">Zestawienie CSV…</button>'}<button type="button" class="btn pri" data-act="print">Drukuj / zapisz PDF</button>`;
}
function repTab() {
  const o = repOpts(), mode = repMode();
  const ch = (k, t, tit) => `<label${tit ? ` title="${tit}"` : ''}><input type="checkbox" data-repopt="${k}"${o[k] ? ' checked' : ''}>${t}</label>`;
  const seg = `<div class="segsw" role="tablist" aria-label="Rodzaj raportu"><button type="button" data-rm="full" class="${mode === 'full' ? 'on' : ''}" title="Pełny tok obliczeń: dane, wartości, schematy, wzory z podstawieniem liczb i wyniki">Raport pełny</button><button type="button" data-rm="short" class="${mode === 'short' ? 'on' : ''}" title="Zestawienie: wartości, tabele i schematy bez toku obliczeń">Zestawienie</button><button type="button" data-rm="own" class="${mode === 'own' ? 'on' : ''}" title="Raport do własnej edycji: pisz, usuwaj i formatuj tekst, wstawiaj obliczenia; zapisywany w projekcie">Raport własny</button></div>`;
  const nSkip = COLS.reduce((a, k) => a + S[k].filter(c => !repInc(c.id)).length, 0);
  const opts = `<div class="repopts">${ch('refs', 'odwołania do norm', 'Numery punktów, tablic, rysunków i wzorów norm w toku obliczeń (domyślnie pomijane – jak w BelkaŻB)')}${ch('map', 'mapy stref')}${ch('perm', 'G')}${ch('imp', 'Q')}${ch('snow', 'S')}${ch('wind', 'W')}${ch('therm', 'T')}${ch('groups', 'Σ')}${ch('notes', 'uwagi')}<span class="hint">${nSkip ? `pominięte pozycje: ${nSkip} – ` : ''}wybór pozycji: <button type="button" class="lnk" data-tabgo="over">Podsumowanie</button></span></div>`;
  if (mode !== 'own') return `<div class="rtools">${seg}<span class="sp"></span>${repTools()}</div>${opts}<div class="paper"><div class="rep" id="report">${wrapPrint(buildReport())}</div></div>`;
  const own = S.rep.ownOn === true;
  const B = (cmd, lab, tit, val) => `<button type="button" data-oc="${cmd}"${val ? ` data-ov="${val}"` : ''} title="${tit}">${lab}</button>`;
  return `<div class="rtools">${seg}<span class="sp"></span>${repTools()}</div>
    <div class="owntools">
      <span class="grp">${B('bold', '<b>B</b>', 'Pogrubienie (Ctrl+B)')}${B('italic', '<i>I</i>', 'Kursywa (Ctrl+I)')}${B('underline', '<u>U</u>', 'Podkreślenie (Ctrl+U)')}${B('removeFormat', 'T̸', 'Usuń formatowanie zaznaczenia')}</span>
      <span class="grp">${B('formatBlock', 'H1', 'Tytuł', 'h1')}${B('formatBlock', 'H2', 'Nagłówek rozdziału', 'h2')}${B('formatBlock', 'H3', 'Podtytuł', 'h3')}${B('formatBlock', '¶', 'Zwykły akapit', 'p')}${B('insertUnorderedList', '•', 'Lista punktowana')}${B('insertOrderedList', '1.', 'Lista numerowana')}</span>
      <span class="grp">${B('undo', '↶', 'Cofnij (Ctrl+Z)')}${B('redo', '↷', 'Ponów (Ctrl+Y)')}</span>
      <button type="button" class="btn sm" data-act="ownIns" data-k="full" title="Wstawia pełny raport obliczeń (aktualne dane) za akapitem z kursorem, a gdy kursora nie ma w raporcie – na końcu">Wstaw raport pełny</button>
      <button type="button" class="btn sm" data-act="ownIns" data-k="short" title="Wstawia zestawienie bez toku obliczeń (aktualne dane) za akapitem z kursorem, a gdy kursora nie ma w raporcie – na końcu">Wstaw zestawienie</button>
      <button type="button" class="btn sm" data-act="ownDate" title="Wstawia datę i nazwę projektu w miejscu kursora">Wstaw datę</button>
      <button type="button" class="btn sm" data-act="ownReset" title="${own ? 'Usuwa własne zmiany – raport własny znowu pokazuje bieżący raport obliczeń' : 'Raport własny pokazuje teraz bieżący raport obliczeń'}"${own ? '' : ' disabled'}>Przywróć raport obliczeń</button>
      <button type="button" class="btn sm" data-act="ownClr" title="Usuwa całą treść raportu własnego">Wyczyść</button>
    </div>
    <p class="ownstate" id="oState">${own ? OWN_ON : OWN_OFF}</p>
    <div class="paper"><div class="rep">${wrapPrint(`<div id="ownrep" contenteditable="true" spellcheck="true" lang="pl">${own ? cleanHTML(S.rep.own || '') : buildReport('full')}</div>`)}</div></div>`;
}
let ownT = 0;
function ownSave() {
  const ed = $('#ownrep'); if (!ed) return;
  clearTimeout(ownT);
  ownT = setTimeout(() => {
    S.rep.own = ed.innerHTML; S.rep.ownOn = true; markDirty(); save();
    const st = $('#oState'); if (st) st.textContent = OWN_ON;
    const rb = $('[data-act="ownReset"]'); if (rb) rb.disabled = false;
  }, 350);
}
function ownInsert(html) {
  const ed = $('#ownrep'); if (!ed) return;
  const sel = window.getSelection(), inEd = sel && sel.rangeCount && ed.contains(sel.getRangeAt(0).commonAncestorContainer);
  const t = document.createElement('template'); t.innerHTML = html; const frag = t.content;
  const isBlock = [...frag.childNodes].some(nd => nd.nodeType === 1 && /^(h[1-6]|div|table|p|ul|ol)$/i.test(nd.tagName) && !(frag.childNodes.length === 1 && /^p$/i.test(nd.tagName)));
  if (inEd && isBlock) {
    let top = sel.getRangeAt(0).startContainer; while (top && top.parentNode !== ed) top = top.parentNode;
    if (top && top !== ed) { const empty = top.nodeType === 1 ? !top.textContent.trim() && !top.querySelector('svg, img, table') : !top.nodeValue.trim(); ed.insertBefore(frag, top.nextSibling); if (empty) top.remove(); } else ed.appendChild(frag);
  } else if (inEd) { const r = sel.getRangeAt(0); r.deleteContents(); r.insertNode(frag); r.collapse(false); } else ed.appendChild(frag);
  ownSave();
}
function repAfter(el) {
  $$('[data-rm]', el).forEach(b => b.addEventListener('click', () => { S.rep.mode = b.dataset.rm; markDirty(); save(); renderTab('rep'); }));
  const ed = $('#ownrep', el); if (!ed) return;
  ed.addEventListener('input', ownSave);
  ed.addEventListener('focus', () => { try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { } });
  $$('[data-oc]', el).forEach(b => {
    b.addEventListener('mousedown', ev => ev.preventDefault());
    b.addEventListener('click', () => { ed.focus(); try { document.execCommand(b.dataset.oc, false, b.dataset.ov ? `<${b.dataset.ov}>` : null); } catch (e) { } ownSave(); });
  });
}
function ownAction(act, a) {
  if (act === 'ownIns') { ownInsert(buildReport(a.dataset.k)); toast(a.dataset.k === 'short' ? 'Wstawiono zestawienie.' : 'Wstawiono raport obliczeń.'); return; }
  if (act === 'ownDate') { ownInsert(`<p>${esc(S.meta.name || 'Zestawienie obciążeń')} – ${new Date().toLocaleDateString('pl-PL')}</p>`); return; }
  if (act === 'ownReset') { confirmDlg('Przywróć raport obliczeń', 'Usunąć własne zmiany? Raport własny znowu pokaże bieżący raport obliczeń.', 'Przywróć', () => { S.rep.own = ''; S.rep.ownOn = false; markDirty(); save(); renderTab('rep'); }); return; }
  if (act === 'ownClr') { confirmDlg('Wyczyść raport własny', 'Usunąć całą treść raportu własnego?', 'Wyczyść', () => { S.rep.own = ''; S.rep.ownOn = true; markDirty(); save(); renderTab('rep'); }); }
}

/* ---------- eksport ---------- */
const repBody = () => (repMode() === 'own' ? ownHTML() : buildReport());
function repHTMLDoc(body) {
  const css = $('#repcss').textContent + REP_EXTRA;
  return `<!${"doctype"} html><${"html"} lang="pl"><${"head"}><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(repTitle())}</title><style>${css}\n${PRINT_CSS}\nbody{margin:0;background:#fff}.wrap{max-width:960px;margin:0 auto;padding:20px 24px}.rtools{margin-bottom:14px;font:13px "Segoe UI",Arial,sans-serif}.rtools button{font:inherit;padding:6px 14px;border:1px solid #1d5bb8;background:#1d5bb8;color:#fff;border-radius:4px;cursor:pointer}.rtools span{color:#5b6576;margin-left:10px}@media print{.wrap{padding:0;max-width:none}.rtools{display:none}}</style></${"head"}><${"body"}><div class="wrap"><div class="rtools"><button onclick="window.print()">Drukuj / zapisz PDF</button><span>Nagłówki i stopki przeglądarki są wyłączone przez ustawienia strony raportu.</span></div><div class="rep">${wrapPrint(body !== undefined ? body : repBody())}</div></div></${"body"}></${"html"}>`;
}
/* ustawienia strony do druku: margines 0 (bez nagłówków i stopek przeglądarki), odstępy z tabeli .pwrap powtarzane na każdej stronie */
const PRINT_CSS = `.pwrap,.pwrap>thead,.pwrap>tbody,.pwrap>tfoot,.pwrap>*>tr,.pwrap>tbody>tr>td.pbody{display:block;border:0;width:auto}.pwrap{margin:0}.pwrap>thead,.pwrap>tfoot{display:none}.pwrap>tbody>tr>td.pbody{padding:0}
@media print{@page{size:A4;margin:0}.pwrap{display:table;width:100%;border-collapse:collapse;margin:0}.pwrap>thead{display:table-header-group}.pwrap>tfoot{display:table-footer-group}.pwrap>tbody{display:table-row-group}.pwrap>*>tr{display:table-row}.pwrap>*>tr>td{display:table-cell;padding:0;border:0}.pwrap>tbody>tr>td.pbody{padding:0 12mm 0 14mm}.pwrap .psp{height:13mm}}`;
async function exportReport(kind) {
  const own = repMode() === 'own', suf = own ? '_raport_wlasny' : repMode() === 'short' ? '_zestawienie' : '_raport';
  if (kind === 'html') {
    const r = await saveFile(fileBase() + suf + '.html', repHTMLDoc(), 'html');
    if (r) toast(ART ? 'Raport pobrany – otwórz go i wydrukuj (Ctrl+P).' : 'Zapisano raport HTML' + (r.name ? ': ' + esc(r.name) : '') + '.');
    return;
  }
  toast('Tworzenie pliku .odt…');
  let u;
  try { u = await ODT.build(repBody(), repTitle()); } catch (e) { console.error(e); toast('Błąd tworzenia .odt: ' + esc(e.message)); return; }
  const r = await saveFile(fileBase() + suf + '.odt', u, 'odt');
  if (r) toast(ART ? 'Raport .odt pobrany – otwórz go w edytorze tekstu (LibreOffice Writer, Word).' : 'Zapisano raport .odt' + (r.name ? ': ' + esc(r.name) : '') + '.');
}
function doPrint() {
  if (ART) { showTab('rep'); if (Cap.dl) exportReport('html'); else toast('Drukowanie nie działa w podglądzie online – raport możesz przeczytać w zakładce Raport obliczeń.'); return; }
  showTab('rep'); setTimeout(() => window.print(), 250);
}
function buildCSV() {
  const q = s => '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"';
  const n = x => isNum(x) ? String(+x.toFixed(4)).replace('.', ',') : '';
  const rows = [['Zestawienie obciążeń'], []];
  rows.push(['A [m]', n(S.ss.A), 'sk [kN/m2]', n(R.snowSite.sk), 'qb [kN/m2]', n(R.windBase.qb)]);
  rows.push([]);
  rows.push(['Symbol', 'Zestawienie', 'Jednostka', 'Gk', 'qEd (SGN)', 'kombinacja', 'charakterystyczna', 'częsta', 'quasi-stała', 'odrywanie STR', 'odrywanie EQU']);
  S.groups.forEach((g, i) => { if (!repInc(g.id)) return; const r = R.groups[g.id], c = r.comb; rows.push(['Σ' + (i + 1), g.name, r.unit, n(r.Gk), n(c.uls && c.uls.v), c.uls ? strip(c.uls.n) : '', n(c.sls.ch && c.sls.ch.v), n(c.sls.fr && c.sls.fr.v), n(c.sls.qp && c.sls.qp.v), n(c.uplift && c.uplift.v), n(c.upliftEQU && c.upliftEQU.v)]); });
  rows.push([]);
  rows.push(['Symbol', 'Pozycja', 'Wartość', 'Jednostka', 'Opis']);
  S.perm.forEach((p, i) => { if (!repInc(p.id)) return; const r = R.perm[p.id]; rows.push(['G' + (i + 1), p.name, n(r.gk), p.type === 'line' ? 'kN/m' : 'kN/m2', p.type === 'line' ? '' : 'na m2 przegrody; rzut: ' + n(r.gkH)]); });
  S.imp.forEach((c, i) => { if (!repInc(c.id)) return; const r = R.imp[c.id]; r.vals.forEach(v => rows.push(['Q' + (i + 1), c.name, n(v.v), v.unit, strip(v.label)])); });
  S.snow.forEach((c, i) => { if (!repInc(c.id)) return; const r = R.snow[c.id]; r.vals.forEach(v => rows.push(['S' + (i + 1), c.name, n(v.v), v.unit, strip(v.label)])); });
  S.wind.forEach((c, i) => { if (!repInc(c.id)) return; const r = R.wind[c.id]; r.vals.forEach(v => rows.push(['W' + (i + 1), c.name, n(v.v) + (isNum(v.vmin) ? ' / ' + n(v.vmin) : ''), v.unit, strip(v.label)])); });
  S.therm.forEach((c, i) => { if (!repInc(c.id)) return; const r = R.therm[c.id]; r.rows.forEach(x => rows.push(['T' + (i + 1), c.name, n(x.dTu), 'K', 'ΔTu – ' + x.n])); });
  return '﻿' + rows.map(r => r.map(q).join(';')).join('\r\n');
}
(function () { const s = document.createElement('style'); s.id = 'printcss'; s.textContent = PRINT_CSS; document.head.appendChild(s); })();
