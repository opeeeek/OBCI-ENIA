/* =====================================================================
   ObciążeniaEC – notka obliczeniowa pojedynczego przypadku (podzakładki śniegu i wiatru)
   dane wejściowe (z formularza), parametry lokalizacji, schematy (3D – widok ze wszystkimi strefami),
   pełny tok obliczeń z odwołaniami do norm, wyniki, uwagi; druk / PDF, HTML, .odt
   ===================================================================== */
'use strict';
let NOTE = null;                     // { col, id, title, body } – notka otwarta w oknie

/* dane wejściowe odczytane z formularza pozycji: [{k, v, u} | {sub}] */
function formRows(html) {
  const t = document.createElement('template'); t.innerHTML = html;
  const rows = [];
  t.content.querySelectorAll('.row, label.chk, .lsub').forEach(el => {
    if (el.classList.contains('lsub')) { rows.push({ sub: el.innerHTML }); return; }
    if (el.matches('label.chk')) { const inp = el.querySelector('input'), sp = el.querySelector('span'); if (inp && sp) rows.push({ k: sp.innerHTML, v: inp.checked ? 'tak' : 'nie', u: '' }); return; }
    const lab = el.querySelector('label'), inp = el.querySelector('input, select, textarea');
    if (!lab || !inp || inp.dataset.k === 'name') return;
    let v;
    if (inp.tagName === 'SELECT') { const o = inp.options[inp.selectedIndex]; v = o ? esc(o.textContent) : '—'; }
    else v = inp.value ? esc(inp.value) : inp.placeholder ? esc(inp.placeholder) + ' (domyślnie)' : '—';
    const u = el.querySelector('.unit');
    rows.push({ k: lab.innerHTML, v, u: u ? u.innerHTML : '' });
  });
  return rows;
}
function dataTable(rows) {
  if (!rows.length) return '<p>Brak danych.</p>';
  return `<table><tbody>${rows.map(r => r.sub ? `<tr class="hd"><td colspan="2">${r.sub}</td></tr>` : `<tr><td style="width:58%">${r.k}</td><td>${r.v}${r.u ? ' ' + r.u : ''}</td></tr>`).join('')}</tbody></table>`;
}
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/* treść notki: col – 'snow' | 'wind', id – pozycja albo 'site' (parametry lokalizacji) */
function calcNote(col, id) {
  const site = id === 'site';
  const c = site ? null : itemOf(col, id);
  if (!site && !c) return null;
  const sym = site ? (col === 'snow' ? 's_k' : 'q_b') : (isDraft(col, c) ? SYM[col] : symOf(col, id));
  const ttl = site ? (col === 'snow' ? 'Obciążenie śniegiem gruntu' : 'Bazowe i szczytowe ciśnienie prędkości wiatru') : (col === 'snow' ? SNOW_T : WIND_T)[c.type] + (c.name && c.name !== (col === 'snow' ? SNOW_T : WIND_T)[c.type] ? ' – ' + esc(c.name) : '');
  let n = 0;
  const H2 = t => `<h2>${++n}. ${t}</h2>`;
  let h = `<h1>Notka obliczeniowa</h1><p><b>${site ? '' : esc(sym) + ' '}${ttl}</b><br>Obiekt: ${esc(S.meta.name || '—')}; data: ${today()}; ObciążeniaEC ${APP_VER}</p>`;
  if (col === 'snow') {
    const z = R.snowSite;
    h += H2('Podstawa') + '<p>PN-EN 1990 (współczynniki ψ, γ), PN-EN 1991-1-3 Oddziaływania śniegu z Załącznikiem krajowym (ZK PL). Obciążenie dachu s = μ<sub>i</sub>·C<sub>e</sub>·C<sub>t</sub>·s<sub>k</sub> na m² rzutu poziomego; sytuacje trwałe i przejściowe (w Polsce bez sytuacji wyjątkowych).</p>';
    h += H2('Obciążenie śniegiem gruntu') + dataTable(formRows(snowSiteForm())) + `<div class="kvs">${kv('s<sub>k</sub>', z.sk, 'kN/m²', 'hl', 3)}${kv('C<sub>e</sub>·C<sub>t</sub>·s<sub>k</sub>', z.k, 'kN/m²', '', 3)}${kv('ψ<sub>0</sub> / ψ<sub>1</sub> / ψ<sub>2</sub>', z.psi.map(x => F(x, 1)).join(' / '), '')}</div>` + warnHTML(z.warn) + stepsHTML(z.steps);
    if (site) h += `<p>Strefa ${ROMAN[+S.ss.zone] || S.ss.zone}${+S.ss.zoneB ? '–' + (ROMAN[+S.ss.zoneB] || S.ss.zoneB) + ' (pas przejściowy)' : ''}, A = ${F(S.ss.A, 0)} m n.p.m.</p>`;
    else {
      const r = R.snow[id];
      if (!r) return null;
      h += H2('Dane przypadku') + dataTable(formRows(snowForm(c)));
      h += H2('Współczynniki kształtu, schematy i obliczenia') + resSnow(c, 'all');
      h += H2('Wyniki') + `<table><thead><tr><th>Wielkość</th><th class="r">charakterystyczna</th><th class="r">obliczeniowa γ<sub>Q</sub>·s</th><th>jedn.</th></tr></thead><tbody>${r.vals.map(v => `<tr${v.key === r.def ? ' class="gov"' : ''}><td>${v.label}</td><td class="num">${F(v.v, 3)}</td><td class="num">${isNum(v.vd) ? F(v.vd, 3) : '—'}</td><td>${v.unit}</td></tr>`).join('')}</tbody></table>`;
      h += `<p>Współczynniki kombinacyjne ψ<sub>0</sub> / ψ<sub>1</sub> / ψ<sub>2</sub> = ${z.psi.map(x => F(x, 1)).join(' / ')}; γ<sub>Q</sub> = ${F(S.f.gQ, 2)}.</p>`;
    }
  } else {
    const wb = R.windBase;
    h += H2('Podstawa') + '<p>PN-EN 1990, PN-EN 1991-1-4 Oddziaływania wiatru z Załącznikiem krajowym (ZK PL). w<sub>e</sub> = q<sub>p</sub>(z<sub>e</sub>)·c<sub>pe</sub>, w<sub>i</sub> = q<sub>p</sub>(z<sub>i</sub>)·c<sub>pi</sub>, w<sub>net</sub> = w<sub>e</sub> − w<sub>i</sub> (dodatnie – parcie na powierzchnię, ujemne – ssanie).</p>';
    h += H2('Bazowe ciśnienie prędkości') + dataTable(formRows(windSiteForm())) + `<div class="kvs">${kv('v<sub>b,0</sub>', wb.vb0, 'm/s', '', 2)}${kv('v<sub>b</sub>', wb.vb, 'm/s', '', 2)}${kv('q<sub>b</sub>', wb.qb, 'kN/m²', 'hl', 3)}</div>` + stepsHTML(wb.steps);
    if (site) {
      const zs = [2, 5, 8, 10, 12, 15, 20, 25, 30, 40, 50];
      h += H2('Szczytowe ciśnienie prędkości q<sub>p</sub>(z)') + `<table><thead><tr><th>z [m]</th>${zs.map(z => `<th class="r">${z}</th>`).join('')}</tr></thead><tbody><tr><td>q<sub>p</sub>(z) [kN/m²]</td>${zs.map(z => `<td class="num">${F(EC.qpAt(z, S.ws, wb).qp, 3)}</td>`).join('')}</tr></tbody></table><p>Kategoria terenu ${esc(S.ws.terrain)}; ${S.ws.method === 'NA' ? 'q<sub>p</sub> = c<sub>e</sub>(z)·q<sub>b</sub> wg ZK PL (tabl. NA.3)' : S.ws.method === 'EN' ? 'wzory ogólne (4.3)–(4.8), wartości zalecane CEN' : 'q<sub>p</sub> przyjęte ręcznie'}.</p>`;
    } else {
      const r = R.wind[id];
      if (!r) return null;
      h += H2('Dane przypadku') + dataTable(formRows(windForm(c)));
      h += H2('Współczynniki ciśnienia, schematy i obliczenia') + resWind(c, 'all');
    }
  }
  h += `<p class="nt">Schematy 3D – widok z kierunku, z którego widać strefy; strefy po niewidocznej stronie oznaczono linią przerywaną. Wymiary na schematach poglądowych – wg danych przypadku.</p>`;
  return { col, id, title: 'Notka obliczeniowa – ' + (site ? '' : sym + ' ') + strip(ttl), body: h };
}
function noteBtn(col, id) { return `<button type="button" class="btn sm" data-note="${col}|${id}" title="Pełna notka obliczeniowa tego przypadku – dane, schematy, tok obliczeń z odwołaniami do norm, wyniki; druk i zapis">Notka obliczeniowa</button>`; }
function openNote(col, id) {
  const nt = calcNote(col, id);
  if (!nt) { toast('Brak wyników do notki.'); return; }
  NOTE = nt;
  const btns = ART ? (Cap.dl ? `<button type="button" class="btn" data-act="notehtml">Pobierz HTML</button><button type="button" class="btn" data-act="noteodt">Pobierz .odt</button>` : '')
    : `<button type="button" class="btn pri" data-act="noteprint">Drukuj / PDF</button><button type="button" class="btn" data-act="notehtml">Zapisz HTML…</button><button type="button" class="btn" data-act="noteodt">Zapisz .odt…</button>`;
  modal(`<div class="nmodal"><div class="mhead"><h3>${esc(nt.title)}</h3><div class="mbtns">${btns}<button type="button" class="btn" data-act="mclose">Zamknij</button></div></div><div class="nbody"><div class="rep">${nt.body}</div></div></div>`, 'wide note');
}
const noteFile = () => fileBase() + '_notka_' + (NOTE ? NOTE.title.replace(/^Notka obliczeniowa – /, '').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 40) : '');
async function noteAction(act) {
  if (!NOTE) return;
  const body = deRef(NOTE.body);
  if (act === 'noteprint') {
    document.documentElement.classList.add('pnote');
    const off = () => { document.documentElement.classList.remove('pnote'); window.removeEventListener('afterprint', off); };
    window.addEventListener('afterprint', off);
    setTimeout(() => { window.print(); setTimeout(off, 1500); }, 60);
    return;
  }
  if (act === 'notehtml') {
    const doc = repHTMLDoc(body).replace(/<title>[^<]*<\/title>/, `<title>${esc(NOTE.title)}</title>`);
    const r = await saveFile(noteFile() + '.html', doc, 'html');
    if (r) toast(ART ? 'Notka pobrana – otwórz ją i wydrukuj (Ctrl+P).' : 'Zapisano notkę HTML' + (r.name ? ': ' + esc(r.name) : '') + '.');
    return;
  }
  if (act === 'noteodt') {
    toast('Tworzenie pliku .odt…');
    let u;
    try { u = await ODT.build(body, NOTE.title); } catch (e) { console.error(e); toast('Błąd tworzenia .odt: ' + esc(e.message)); return; }
    const r = await saveFile(noteFile() + '.odt', u, 'odt');
    if (r) toast('Zapisano notkę .odt' + (r.name ? ': ' + esc(r.name) : '') + '.');
  }
}
