/* =====================================================================
   ObciążeniaEC – zdarzenia, pliki, kreator, start
   ===================================================================== */
'use strict';

/* ---------- kreator: automatyczne zestawienie typowego budynku ---------- */
function genProject(w, base) {
  const s = base || blank();
  s.wiz = Object.assign({}, w);
  const type = w.type || 'A', roof = w.roof || 'duo';
  const L = num(w.L, 20), B = num(w.B, 12), H = num(w.H, 9.5), a = num(w.alpha, 30), n = Math.max(1, Math.round(num(w.n, 2)));
  const Hk = num(w.Hk, Math.max(H - B / 2 * Math.tan(rad(a)), 3));
  const hall = type === 'hala';
  s.perm = []; s.imp = []; s.snow = []; s.wind = []; s.therm = []; s.groups = [];
  /* G */
  let floor = null;
  if (!hall) {
    floor = { id: uid(), type: 'layers', name: 'Strop międzykondygnacyjny', alpha: 0, basis: 'pow', layers: [] };
    if (type === 'A') floor.layers = [Ly('PANL', 0.8), Ly('PODK', 0.3), Ly('JCEM', 5), Ly('FPE', 0.02), Ly('EPS', 3, 'izolacja akustyczna'), Ly('ZB', 20), Ly('TGIP', 1.0)];
    else if (type === 'B' || type === 'C1') floor.layers = [Ly('GRES', 1.0), Ly('KLEJ', 0.5), Ly('JCEM', 6), Ly('FPE', 0.02), Ly('EPS', 4), Ly('ZB', 22), Ly('SGK'), Ly('INST')];
    else floor.layers = [Ly('ZYWI', 0.4), Ly('JCEM', 6), Ly('FPE', 0.02), Ly('XPS', 5), Ly('ZB', 25), Ly('INST')];
    s.perm.push(floor);
  }
  let rf;
  if (hall) rf = { id: uid(), type: 'layers', name: 'Dach hali – płyta warstwowa na płatwiach', alpha: roof === 'flat' ? 0 : a, basis: 'pow', layers: [Ly('PWPI', 0, 'płyta warstwowa PIR 100 mm'), Ly('INST', 0, 'instalacje, oświetlenie'), Ly('USRA', 0, 'płatwie stalowe – przyjąć z projektu')] };
  else if (roof === 'flat') rf = { id: uid(), type: 'layers', name: 'Stropodach pełny', alpha: 0, basis: 'pow', layers: [Ly('PAPA', 0.9, '2 × papa termozgrzewalna'), Ly('WMD', 20), Ly('FPE', 0.02, 'paroizolacja'), Ly('BKER', 6, 'warstwa spadkowa – średnio'), Ly('ZB', 20), Ly('TGIP', 1.0)] };
  else rf = { id: uid(), type: 'layers', name: 'Dach ' + (roof === 'duo' ? 'dwuspadowy' : 'jednospadowy') + ' – połać', alpha: a, basis: 'pow', layers: [Ly('DCER'), Ly('LATY'), Ly('MEMB'), RIB('C24', 8, 18, Math.round(num(w.rafter, 0.9) * 100), 'krokwie 8×18 cm'), Ly('WMM', 18, 'wełna między krokwiami (pomniejszyć o krokwie – zapas)'), Ly('FPE', 0.02), Ly('GK', 1.25, 'zabudowa poddasza')] };
  if (hall) { const u = rf.layers.find(x => x.m === 'USRA'); if (u) u.g = 0.15; }
  s.perm.push(rf);
  const wall = { id: uid(), type: 'layers', name: 'Ściana zewnętrzna', alpha: 0, basis: 'pow', layers: hall ? [Ly('PWMW', 0, 'płyta warstwowa ścienna')] : [Ly('TCIE', 0.5), Ly('ETIC', 0, 'ETICS – EPS 15 cm'), Ly('SPEL', 18), Ly('TGIP', 1.5)] };
  s.perm.push(wall);
  /* Q */
  let qFloor = null, qPart = null;
  if (!hall) {
    const cat = type === 'A' ? 'A1' : type === 'B' ? 'B' : type === 'C1' ? 'C1' : type === 'D1' ? 'D1' : 'E1';
    qFloor = Object.assign(newImp('cat'), { name: 'Stropy – ' + EC.CAT[cat].n, cat, qk: EC.CAT[cat].qk, Qk: EC.CAT[cat].Qk });
    s.imp.push(qFloor);
    if (['A', 'B', 'C1'].includes(type)) { qPart = Object.assign(newImp('part'), { name: 'Ścianki działowe – zastępcze', cat, wmode: 'calc', wg: type === 'A' ? 1.0 : 0.5, wh: 2.7 }); s.imp.push(qPart); }
    if (type === 'A') s.imp.push(Object.assign(newImp('cat'), { name: 'Klatka schodowa', cat: 'A2', qk: 3.0, Qk: 2.0 }));
    if (type === 'A') s.imp.push(Object.assign(newImp('barrier'), { name: 'Balustrada balkonu / schodów' }));
  }
  const qRoof = Object.assign(newImp('cat'), { name: 'Dach bez dostępu (kat. H)', cat: 'H', qk: 0.4, Qk: 1.0 });
  s.imp.push(qRoof);
  /* S */
  let sMain, sDrift = null;
  if (roof === 'flat') { sMain = Object.assign(newSnow('mono'), { name: 'Dach płaski – bez zawiewania', a1: 0 }); if (num(w.hp, 0) > 0) sDrift = Object.assign(newSnow('obst'), { name: 'Zaspa przy attyce', h: num(w.hp, 0.6), L: B }); }
  else if (roof === 'duo') sMain = Object.assign(newSnow('duo'), { name: 'Dach dwuspadowy ' + F(a, 0) + '°', a1: a, a2: a });
  else sMain = Object.assign(newSnow('mono'), { name: 'Dach jednospadowy ' + F(a, 0) + '°', a1: a });
  s.snow.push(sMain); if (sDrift) s.snow.push(sDrift);
  if (roof !== 'flat' && a >= 15) s.snow.push(Object.assign(newSnow('guard'), { name: 'Śniegołap na połaci', a1: a, b: B / (roof === 'duo' ? 2 : 1) }));
  /* W */
  const wWalls = Object.assign(newWind('walls'), { name: 'Ściany budynku', h: H, b: L, d: B });
  let wRoof;
  if (roof === 'flat') wRoof = Object.assign(newWind('flat'), { name: 'Dach płaski', h: H, b: L, d: B, eaves: num(w.hp, 0) > 0 ? 'par' : 'sharp', hp: num(w.hp, 0) });
  else wRoof = Object.assign(newWind(roof), { name: roof === 'duo' ? 'Dach dwuspadowy' : 'Dach jednospadowy', h: H, b: L, d: B, a });
  s.wind.push(wWalls, wRoof);
  let wPar = null;
  if (roof === 'flat' && num(w.hp, 0) > 0) { wPar = Object.assign(newWind('fwall'), { name: 'Attyka', mode: 'par', h: num(w.hp, 0.6), hb: H, l: L }); s.wind.push(wPar); }
  /* T */
  s.therm.push(Object.assign(newTherm('bld'), { name: hall ? 'Ściana / płatew – element zewnętrzny stalowy' : 'Wieniec / strop przy ścianie zewnętrznej', pos: hall ? 'out' : 'wall', mat: hall ? 'stal' : 'bet', E: hall ? 210 : 32, L: L, hs: hall ? 0.3 : 0.25 }));
  /* Σ */
  const sym = (col, it) => it ? col + ':' + it.id : null;
  if (floor) s.groups.push({ id: uid(), name: 'Strop międzykondygnacyjny', mode: 'direct', alpha: 0, unit: 'area', b: 1, perm: [floor.id], vars: [qFloor && { ref: 'imp:' + qFloor.id, key: 'q' }, qPart && { ref: 'imp:' + qPart.id, key: 'q' }].filter(Boolean) });
  if (roof === 'flat') {
    s.groups.push({ id: uid(), name: hall ? 'Dach hali' : 'Stropodach', mode: 'direct', alpha: 0, unit: 'area', b: 1, perm: [rf.id], vars: [{ ref: 'imp:' + qRoof.id, key: 'q' }, { ref: 'snow:' + sMain.id, key: 's' }, sDrift && { ref: 'snow:' + sDrift.id, key: 's2' }, { ref: 'wind:' + wRoof.id, key: 'H' }].filter(Boolean) });
  } else {
    const wk = 'H₀';
    s.groups.push({ id: uid(), name: hall ? 'Dach – płatew (pasmo)' : 'Krokiew – składowe względem połaci', mode: 'perp', alpha: a, unit: 'line', b: num(w.rafter, 0.9), perm: [rf.id], vars: [{ ref: 'imp:' + qRoof.id, key: 'q' }, { ref: 'snow:' + sMain.id, key: roof === 'duo' ? 's1' : 's' }, { ref: 'wind:' + wRoof.id, key: wk }] });
    s.groups.push({ id: uid(), name: 'Dach – na m² rzutu poziomego', mode: 'proj', alpha: a, unit: 'area', b: 1, perm: [rf.id], vars: [{ ref: 'imp:' + qRoof.id, key: 'q' }, { ref: 'snow:' + sMain.id, key: roof === 'duo' ? 'max' : 's' }, { ref: 'wind:' + wRoof.id, key: wk }] });
  }
  s.groups.push({ id: uid(), name: 'Ściana zewnętrzna – parcie/ssanie wiatru', mode: 'direct', alpha: 0, unit: 'area', b: 1, perm: [], vars: [{ ref: 'wind:' + wWalls.id, key: 'D' }] });
  s.ui.act = {}; s.ui.sub = {};
  return s;
}
function example() {
  const s = blank();
  s.meta = Object.assign(s.meta, { name: 'Budynek mieszkalny – przykład', object: 'Zestawienie obciążeń – budynek mieszkalny wielorodzinny', address: 'Łódź' });
  const lodz = GEO.towns().find(t => t.n === 'Łódź');
  if (lodz) { Object.assign(s.loc, { name: 'Łódź', desc: (String(lodz.pow).includes('prawach') ? lodz.pow : 'miasto, pow. ' + lodz.pow) + ', woj. ' + lodz.woj, kind: 'miasto', lat: lodz.lat, lon: lodz.lon, A: lodz.A, src: 'baza miast' }); locApply(s); }
  genProject(s.wiz, s);
  return s;
}
function autoGroups() {
  const lays = S.perm.filter(p => p.type !== 'line');
  let n = 0;
  lays.forEach(p => {
    if (S.groups.some(g => g.perm.includes(p.id))) return;
    const roofish = /dach|połać|stropodach/i.test(p.name) || num(p.alpha, 0) > 0;
    const vars = [];
    if (roofish) {
      S.imp.filter(c => c.kind === 'cat' && c.cat === 'H').forEach(c => vars.push({ ref: 'imp:' + c.id, key: 'q' }));
      S.snow.filter(c => !['over', 'guard'].includes(c.type)).forEach(c => vars.push({ ref: 'snow:' + c.id, key: R.snow[c.id].def }));
      S.wind.filter(c => ['flat', 'mono', 'duo', 'hip'].includes(c.type)).forEach(c => vars.push({ ref: 'wind:' + c.id, key: R.wind[c.id].def }));
    } else if (!/ścian/i.test(p.name)) S.imp.filter(c => (c.kind === 'cat' && c.cat !== 'H') || c.kind === 'part').slice(0, 2).forEach(c => vars.push({ ref: 'imp:' + c.id, key: 'q' }));
    S.groups.push({ id: uid(), name: p.name, mode: num(p.alpha, 0) > 0 ? 'proj' : 'direct', alpha: num(p.alpha, 0), unit: 'area', b: 1, perm: [p.id], vars });
    n++;
  });
  return n;
}

/* ---------- pliki ----------
   Trzy środowiska jak w BelkaŻB: program .exe (okna dialogowe Windows przez hostRequest), przeglądarka (File System Access
   albo pobieranie) i artefakt claude.ai (mechanizm pobierania plików + „Moje projekty” na koncie). */
const fileBase = () => (S.meta.name || 'zestawienie-obciazen').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 60);
const FILTERS = { project: ['application/json', 'Projekt ObciążeniaEC', ['.obc', '.json']], html: ['text/html', 'Raport HTML', ['.html']], odt: ['application/vnd.oasis.opendocument.text', 'Dokument OpenDocument', ['.odt']], csv: ['text/csv', 'Arkusz CSV', ['.csv']] };
const projectJSON = () => JSON.stringify(Object.assign({ app: 'ObciazeniaEC', version: 1, saved: new Date().toISOString() }, S), null, 1);
/* wywołania programu-gospodarza (.exe): odpowiedź przychodzi przez window.__hostReply */
const hostPending = {}; let hostReq = 0;
window.__hostReply = (id, res) => { const p = hostPending[id]; if (p) { delete hostPending[id]; p(res); } };
function hostCall(op, args) {
  return new Promise(res => {
    const id = ++hostReq; hostPending[id] = res;
    try { window.hostRequest(JSON.stringify(Object.assign({ id, op }, args))); } catch (e) { delete hostPending[id]; res({ ok: false, err: String(e) }); }
  });
}
const u8b64 = u => { let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); };
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
/* artefakt: plik przekazany przeglądającemu (potwierdza zapis w oknie platformy) */
async function offerFile(name, data) {
  let dl = Cap.dl;
  if (!dl) { try { dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { dl = null; } Cap.dl = dl || null; }
  if (!dl) { toast('Pobieranie plików nie jest dostępne w tym widoku – otwórz artefakt w przeglądarce na komputerze.'); return false; }
  try { await dl.save({ filename: name, data }); return true; }
  catch (e) {
    const c = e && e.code;
    if (c === 'declined') return false;
    if (c === 'rate_limited') toast('Poczekaj chwilę – poprzednie pobieranie jeszcze trwa.');
    else if (c === 'host_unavailable') toast('Ta aplikacja nie zapisuje plików – otwórz artefakt w przeglądarce lub na komputerze.');
    else toast('Nie udało się pobrać pliku' + (c ? ' (' + esc(c) + ')' : '') + '.');
    return false;
  }
}
/* zapis pliku: zwraca { name, path?, handle? } albo null (anulowano / błąd) */
async function saveFile(name, data, filter, path) {
  if (inHost()) {
    const bin = data instanceof Uint8Array;
    const r = await hostCall('save', { path: path || '', name, content: bin ? u8b64(data) : data, b64: bin, filter });
    if (r && r.ok) return { name: baseName(r.path), path: r.path };
    if (r && r.err) toast('Błąd zapisu: ' + esc(r.err));
    return null;
  }
  if (ART) return (await offerFile(name, data)) ? { name } : null;
  const [mime, desc, exts] = FILTERS[filter] || FILTERS.project;
  const blob = new Blob([data], { type: mime + (typeof data === 'string' ? ';charset=utf-8' : '') });
  if (window.showSaveFilePicker) {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: desc, accept: { [mime]: exts } }] });
      const wr = await h.createWritable(); await wr.write(blob); await wr.close();
      return { name: h.name, handle: h };
    } catch (e) { if (e && e.name === 'AbortError') return null; }
  }
  download(name, blob);
  return { name };
}
async function saveProject(as) {
  const data = projectJSON();
  if (ART) {
    if (Cap.col && !as) { await cloudSave(false); return; }
    const r = await saveFile(fileBase() + '.json', data, 'project');
    if (r) { FILE = { name: r.name, path: '', handle: null }; CLOUD.id = null; CLOUD.name = ''; setClean(); toast('Plik projektu pobrany.'); }
    else if (!Cap.dl && !Cap.col) toast('Zapis niedostępny w tym widoku – zmiany są pamiętane tylko w tej przeglądarce.');
    return;
  }
  if (!inHost() && !as && FILE.handle && FILE.handle.createWritable) {
    try { const wr = await FILE.handle.createWritable(); await wr.write(data); await wr.close(); setClean(); toast('Zapisano: ' + esc(FILE.name)); return; } catch (e) { }
  }
  const r = await saveFile(fileBase() + '.obc', data, 'project', as ? '' : FILE.path);
  if (!r) return;
  FILE = { name: r.name, path: r.path || '', handle: r.handle || null };
  setClean();
  toast('Zapisano: ' + esc(FILE.name));
}
function askDirty(title, okLabel, go) {
  if (!DIRTY) { go(); return; }
  confirmDlg(title, 'Projekt ma niezapisane zmiany – zostaną zastąpione (możesz cofnąć zaraz po zmianie). Kontynuować?', okLabel, go);
}
function openProject() {
  askDirty('Otwórz projekt', 'Otwórz', async () => {
    if (inHost()) {
      const r = await hostCall('open', { filter: 'project' });
      if (r && r.ok) loadText(r.content, baseName(r.path), r.path); else if (r && r.err) toast('Błąd odczytu: ' + esc(r.err));
      return;
    }
    if (!ART && window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({ types: [{ description: 'Projekt ObciążeniaEC', accept: { 'application/json': ['.obc', '.json'] } }] });
        const f = await h.getFile(); loadText(await f.text(), f.name); FILE.handle = h; return;
      } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    $('#fileIn').click();
  });
}
function applyProject(st, file) {
  snap();
  S = migrate(st);
  FILE = { name: (file && file.name) || '', path: (file && file.path) || '', handle: null };
  if (!(file && file.cloud)) { CLOUD.id = null; CLOUD.name = ''; }
  R = compute(); renderStatus();
  $('#projName').value = S.meta.name || '';
  showTab(S.ui.tab || 'proj');
  setClean();
}
function loadText(txt, name, path) {
  let o;
  try { o = JSON.parse(String(txt).replace(/^﻿/, '')); } catch (e) { toast('Nie można odczytać pliku – to nie jest projekt ObciążeniaEC (.obc / .json).'); return; }
  if (!o || typeof o !== 'object' || !(o.app === 'ObciazeniaEC' || o.perm || o.groups || o.meta)) { toast('To nie jest plik projektu ObciążeniaEC.'); return; }
  applyProject(o.state && o.state.meta ? o.state : o, { name: name || '', path: path || '' });
  toast('Wczytano: ' + esc(name || 'projekt'), true);
}
function newProject() {
  askDirty('Nowy projekt', 'Nowy projekt', () => { applyProject(blank(), null); showTab('proj'); toast('Utworzono nowy projekt.', true); });
}

/* ---------- Moje projekty – zapis na koncie claude.ai (wersja online; capability db + user) ---------- */
async function initCapabilities() {
  if (!ART || !window.claude || typeof window.claude.use !== 'function') return;
  window.claude.use('downloads').then(dl => {
    Cap.dl = dl || null;
    $$('[data-act="exporthtml"], [data-act="csv"]').forEach(b => { if (b.closest('#top')) b.hidden = !Cap.dl; });
    if (S.ui.tab === 'rep') renderTab('rep');
  }, () => { });
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    Cap.db = db; Cap.uid = id; Cap.col = db.collection('data/users/' + id);
    $('#bCloud').hidden = false;
    const tmo = setTimeout(() => { if (!Cap.ready) { Cap.slow = true; renderCloud(); } }, 10000);
    Cap.col.orderBy('saved', 'desc').onSnapshot(snap => {
      Cap.list = snap.docs.filter(d => d.exists).map(d => Object.assign({ id: d.id }, d.data()));
      if (!snap.metadata || !snap.metadata.fromCache) { Cap.ready = true; Cap.slow = false; clearTimeout(tmo); }
      renderCloud();
    }, e => { Cap.err = (e && e.code) || 'błąd'; Cap.ready = true; clearTimeout(tmo); renderCloud(); });
  } catch (e) { /* bez zapisu na koncie */ }
}
const fmtDate = iso => { try { const d = new Date(iso); return d.toLocaleDateString('pl-PL') + ' ' + d.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
let cloudOpen = false, cloudBusy = false;
function openCloud() { cloudOpen = true; renderCloud(); }
function renderCloud() {
  if (!cloudOpen) return;
  let list;
  if (Cap.err) list = `<p class="pempty">Nie udało się odczytać zapisanych projektów (${esc(Cap.err)}). Zapis do pliku nadal działa.</p>`;
  else if (!Cap.ready && !Cap.list.length) list = `<p class="pempty">${Cap.slow ? 'Nie można teraz połączyć się z zapisanymi projektami. Spróbuj za chwilę.' : 'Wczytywanie zapisanych projektów…'}</p>`;
  else if (!Cap.list.length) list = `<p class="pempty">Nie masz jeszcze zapisanych projektów. Kliknij „Zapisz bieżący”, aby zapisać zestawienie na swoim koncie – będzie dostępne na każdym urządzeniu, na którym otworzysz tę stronę.</p>`;
  else list = `<ul class="plist">${Cap.list.map(p => `<li class="${p.id === CLOUD.id ? 'cur' : ''}"><div class="pn"><b>${esc(p.name || 'bez nazwy')}</b><small>zapisano ${esc(fmtDate(p.saved))}${p.summary ? ' · ' + esc(p.summary) : ''}</small></div><button type="button" class="btn sm" data-po="${esc(p.id)}">Otwórz</button><button type="button" class="btn sm dng" data-pd="${esc(p.id)}" aria-label="Usuń">Usuń</button></li>`).join('')}</ul>`;
  modal(`<h3>Moje projekty</h3><p>Projekty zapisane na Twoim koncie claude.ai – widoczne tylko dla Ciebie.</p>
    <div class="dact" style="justify-content:flex-start;margin-top:8px"><button type="button" class="btn pri" id="pcSave">${CLOUD.id ? 'Zapisz zmiany' : 'Zapisz bieżący'}</button>${CLOUD.id ? '<button type="button" class="btn" id="pcNew">Zapisz jako nowy</button>' : ''}${Cap.dl ? '<button type="button" class="btn" id="pcFile">Pobierz plik .json</button>' : ''}</div>
    ${list}<div class="dact"><button type="button" class="btn" id="pcClose">Zamknij</button></div>`);
  const m = $('#modal');
  $('#pcClose', m).onclick = () => { cloudOpen = false; closeModal(); };
  $('#pcSave', m).onclick = () => cloudSave(false);
  if ($('#pcNew', m)) $('#pcNew', m).onclick = () => cloudSave(true);
  if ($('#pcFile', m)) $('#pcFile', m).onclick = () => saveProject(true);
  $$('[data-po]', m).forEach(b => { b.onclick = () => cloudLoad(b.dataset.po); });
  $$('[data-pd]', m).forEach(b => { b.onclick = () => cloudDelete(b.dataset.pd); });
}
function summaryLine() {
  const n = k => S[k].length;
  return [n('perm') && n('perm') + ' G', n('imp') && n('imp') + ' Q', n('snow') && n('snow') + ' S', n('wind') && n('wind') + ' W', n('therm') && n('therm') + ' T', n('groups') && n('groups') + ' Σ'].filter(Boolean).join(' · ') + ` · śnieg ${S.ss.zone}, wiatr ${S.ws.zone}` + (R && R.errs && R.errs.length ? ' · błędy danych' : '');
}
async function cloudSave(asNew) {
  if (!Cap.col || cloudBusy) return;
  cloudBusy = true;
  const ref = (!asNew && CLOUD.id) ? Cap.col.doc(CLOUD.id) : Cap.col.doc();
  let st = JSON.parse(JSON.stringify(S)), trimmed = false;
  const body = () => ({ app: 'ObciazeniaEC', version: 1, name: S.meta.name || 'bez nazwy', saved: new Date().toISOString(), summary: summaryLine(), state: st });
  if (JSON.stringify(body()).length > 240000 && st.rep && st.rep.own) { st.rep.own = ''; st.rep.ownOn = false; trimmed = true; }
  const b = body();
  const attempt = () => ref.set(b);
  try {
    try { await attempt(); }
    catch (e) { if (e && e.code === 'unavailable') { await new Promise(r => setTimeout(r, 400 + Math.random() * 600)); await attempt(); } else throw e; }
    CLOUD.id = ref.id; CLOUD.name = b.name; setClean();
    toast(trimmed ? 'Zapisano na koncie bez raportu własnego (za duży) – aby go zachować, pobierz plik .json.' : 'Zapisano na koncie: ' + esc(b.name));
    renderCloud();
  } catch (e) {
    const c = e && e.code;
    toast(c === 'quota_exceeded' ? 'Brak miejsca na kolejne projekty – usuń niepotrzebne.' : c === 'invalid_argument' ? 'Projektu nie można zapisać na koncie (za duży) – pobierz plik .json.' : 'Nie udało się zapisać' + (c ? ' (' + esc(c) + ')' : '') + '.');
  } finally { cloudBusy = false; }
}
function cloudLoad(id) {
  const p = Cap.list.find(x => x.id === id); if (!p) return;
  const go = () => { cloudOpen = false; closeModal(); CLOUD.id = p.id; CLOUD.name = p.name || ''; applyProject(p.state || {}, { cloud: true }); toast('Otwarto: ' + esc(p.name || 'projekt'), true); };
  if (DIRTY && id !== CLOUD.id) { cloudOpen = false; confirmDlg('Otwórz projekt', 'Projekt ma niezapisane zmiany – zostaną zastąpione (możesz cofnąć). Otworzyć projekt „' + esc(p.name || '') + '”?', 'Otwórz', go); }
  else go();
}
function cloudDelete(id) {
  const p = Cap.list.find(x => x.id === id); if (!p) return;
  cloudOpen = false;
  confirmDlg('Usuń projekt', `Usunąć projekt „${esc(p.name || 'bez nazwy')}” z konta? Tej operacji nie można cofnąć.`, 'Usuń', async () => {
    try { await Cap.col.doc(id).delete(); if (id === CLOUD.id) { CLOUD.id = null; CLOUD.name = ''; updateTitle(); save(); } toast('Usunięto projekt.'); }
    catch (e) { toast('Nie udało się usunąć projektu' + (e && e.code ? ' (' + esc(e.code) + ')' : '') + '.'); }
    openCloud();
  });
}

/* ---------- lokalizacja: wyszukiwarka i mapa ---------- */
function locSearchRender() {
  const ac = $('#locac'); if (!ac) return;
  if (!LOC_Q || LOC_Q.length < 2) { ac.hidden = true; return; }
  if (!LOC_RES.length) { ac.innerHTML = '<div class="ac-e">Brak wyników w bazie wbudowanej – kliknij miejsce na mapie i wpisz wysokość A.</div>'; ac.hidden = false; return; }
  ac.innerHTML = LOC_RES.map((e, i) => {
    const nb = S.loc.bands === false;
    if (e.kind !== 'miasto' && nb) e = Object.assign({}, e, { s: GEO.unband(e.s), w: GEO.unband(e.w) });
    const z = e.kind === 'miasto' ? GEO.at(e.lon, e.lat, nb) : { snow: e.s[0], wind: e.w[0] };
    const zs = e.kind === 'miasto' ? 'śnieg ' + GEO.label(z.snow).replace(' (pas przejściowy)', '*') + ' · wiatr ' + GEO.label(z.wind).replace(' (pas przejściowy)', '*') + ' · A ≈ ' + e.A + ' m' : 'śnieg ' + e.s.map(c => GEO.label(c).replace(' (pas przejściowy)', '*')).join('/') + ' · wiatr ' + e.w.map(c => GEO.label(c).replace(' (pas przejściowy)', '*')).join('/');
    return `<button type="button" class="ac-i" data-locpick="${i}"><b>${esc(e.n)}</b><span>${e.kind}, ${String(e.pow).startsWith('m.') || String(e.pow).includes('prawach') ? '' : 'pow. '}${esc(e.pow)}, woj. ${esc(e.woj)}</span><small>${zs}</small></button>`;
  }).join('');
  ac.hidden = false;
}
function locSet(o) {
  snap();
  const L = S.loc;
  Object.assign(L, { name: o.name || '', desc: o.desc || '', kind: o.kind || '', lat: o.lat, lon: o.lon, src: o.src || '', gs: o.gs || [], gw: o.gw || [], aNote: o.aNote || '' });
  if (isNum(o.A)) L.A = o.A; else if (!o.keepA) L.A = null;
  if (!isNum(L.A)) L.aNote = L.aNote || 'Wysokość terenu A nie została ustalona – wpisz ją dla miejsca budowy.';
  if (o.zoom !== false) MAPV = SVG.zoomView(SVG.mx(o.lon), SVG.my(o.lat), 3);
  locApply();
  changed(true);
  toast('Przypisano: ' + esc(L.name || 'punkt na mapie') + ' – strefa śniegowa ' + GEO.label(L.snow).replace(' (pas przejściowy)', ' (pas)') + ', wiatrowa ' + GEO.label(L.wind).replace(' (pas przejściowy)', ' (pas)') + (isNum(L.A) ? ', A = ' + F(L.A, 0) + ' m' : ''), true);
}
function locPick(e) {
  LOC_Q = ''; LOC_RES = [];
  if (e.kind === 'miasto') locSet({ name: e.n, desc: (String(e.pow).includes('prawach') ? e.pow : 'miasto, pow. ' + e.pow) + ', woj. ' + e.woj, kind: 'miasto', lat: e.lat, lon: e.lon, A: e.A, src: 'baza miast', aNote: e.A >= 300 ? 'Wysokość A = ' + e.A + ' m dotyczy centrum miejscowości – dla działki w terenie górzystym sprawdź rzędną terenu.' : '' });
  else locSet({ name: 'gm. ' + e.n, desc: e.kind + ', pow. ' + e.pow + ', woj. ' + e.woj, kind: 'gmina', lat: e.lat, lon: e.lon, A: null, keepA: true, src: 'punkt środkowy gminy (PRG)', gs: e.s, gw: e.w, aNote: 'Dla gminy nie ustala się wysokości – wpisz A dla miejsca budowy' + (ART ? '.' : ' lub pobierz ją z internetu.') });
}
async function fetchElev(lat, lon) {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch('https://api.open-meteo.com/v1/elevation?latitude=' + lat.toFixed(5) + '&longitude=' + lon.toFixed(5), { signal: ctl.signal });
    clearTimeout(t);
    const d = await r.json(); const e = d && d.elevation && d.elevation[0];
    return isNum(e) ? Math.round(e) : null;
  } catch (e) { return null; }
}
(function mapEvents() {
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const svg = e.target.closest('svg[data-map]'); if (!svg) return;
    const vb = svg.viewBox.baseVal;
    drag = { svg, x: e.clientX, y: e.clientY, vb: { x: vb.x, y: vb.y, w: vb.width, h: vb.height }, moved: false, k: vb.width / svg.getBoundingClientRect().width };
    try { svg.setPointerCapture(e.pointerId); } catch (er) { }
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    const v = drag.vb;
    MAPV = { x: v.x - dx * drag.k, y: v.y - dy * drag.k, w: v.w, h: v.h };
    drag.svg.setAttribute('viewBox', `${MAPV.x.toFixed(1)} ${MAPV.y.toFixed(1)} ${MAPV.w.toFixed(1)} ${MAPV.h.toFixed(1)}`);
  });
  document.addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) return;
    const pt = d.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const m = d.svg.getScreenCTM(); if (!m) return;
    const p = pt.matrixTransform(m.inverse());
    const lon = SVG.ilon(p.x), lat = SVG.ilat(p.y);
    if (lon < 13.8 || lon > 24.5 || lat < 48.8 || lat > 55.2) return;
    const la = +lat.toFixed(5), lo = +lon.toFixed(5);
    locSet({ name: '', desc: 'punkt wskazany na mapie', kind: 'punkt', lat: la, lon: lo, A: null, keepA: true, zoom: false, src: 'mapa', aNote: 'Wysokość A pozostawiono bez zmian (' + (isNum(S.loc.A) ? F(S.loc.A, 0) + ' m' : 'brak') + ') – sprawdź rzędną terenu dla wskazanego miejsca (pobieram z internetu…).' });
    if (ART) { S.loc.aNote = 'Wpisz rzędną terenu A dla wskazanego miejsca (pole „wysokość terenu n.p.m.”).'; changed(S.ui.tab === 'proj'); return; }
    fetchElev(la, lo).then(A => {
      if (S.loc.lat !== la || S.loc.lon !== lo) return;
      if (!isNum(A)) { S.loc.aNote = 'Nie udało się pobrać wysokości (brak internetu) – wpisz rzędną terenu A dla wskazanego miejsca.'; changed(S.ui.tab === 'proj'); return; }
      S.loc.A = A; S.loc.aNote = ''; S.loc.src = 'mapa; A: Copernicus DEM (Open-Meteo)'; locApply(); changed(true); toast('A = ' + A + ' m n.p.m. (Copernicus DEM, Open-Meteo)');
    });
  });
  document.addEventListener('pointercancel', () => { drag = null; });
  document.addEventListener('wheel', e => {
    const svg = e.target.closest('svg[data-map]'); if (!svg || !e.ctrlKey && !e.altKey) return;
    e.preventDefault();
    const v = MAPV || { x: 0, y: 0, w: SVG.MAP_W, h: SVG.MAP_H };
    const z = SVG.MAP_W / v.w * (e.deltaY < 0 ? 1.4 : 1 / 1.4);
    MAPV = z <= 1 ? null : SVG.zoomView(v.x + v.w / 2, v.y + v.h / 2, Math.min(16, z));
    refreshLight();
  }, { passive: false });
})();

/* ---------- schemat wiatru: odświeżenie panelu i okna powiększenia ---------- */
function windRefresh(id) {
  if (S.ui.tab === 'wind') { if (S.ui.act.wind !== id) setActive('wind', id); const side = $('#p-wind .dside'); if (side) side.innerHTML = windSide(); }
  const m = $('#modal .wmodal');
  if (m && m.dataset.wmodal === id) { const c = itemOf('wind', id); if (c) m.outerHTML = windModalHTML(c); }
}

/* ---------- schemat śniegu: odświeżenie panelu ---------- */
function snowRefresh() { if (S.ui.tab !== 'snow') return; const side = $('#p-snow .dside'); if (side) side.innerHTML = snowSide(); }

/* ---------- widoki 3D (wiatr, śnieg): lewy przycisk – obrót, Ctrl + kółko – powiększenie, prawy / środkowy – przesunięcie ---------- */
const w3Norm = a => { a = ((a + 180) % 360 + 360) % 360 - 180; return Math.abs(a) < 1e-9 ? 0 : a; };
const w3Clamp = e => Math.min(Math.max(e, SVG.v3d.EL_MIN), SVG.v3d.EL_MAX);
function w3Set(col, p) {
  const k = W3K(col), v = Object.assign(w3View(col), p);
  v.da = w3Norm(v.da); v.el = w3Clamp(v.el); v.z = Math.min(Math.max(v.z, SVG.v3d.ZMIN), SVG.v3d.ZMAX);
  const lim = 360 * v.z; v.px = Math.min(Math.max(v.px, -lim), lim); v.py = Math.min(Math.max(v.py, -lim), lim);
  S.ui[k] = v;
}
const w3Az0 = col => (col === 'snow' ? SVG.snow3d.AZ0 : SVG.wind3d.AZ0);
/* powiększenie f względem punktu (sx, sy) pola rysunku (jedn. viewBox, względem środka pola) */
function w3Zoom(col, f, sx, sy) {
  const v = w3View(col), z1 = Math.min(Math.max(v.z * f, SVG.v3d.ZMIN), SVG.v3d.ZMAX), ff = z1 / v.z;
  if (Math.abs(ff - 1) < 1e-6) return false;
  w3Set(col, { z: z1, px: sx - (sx - v.px) * ff, py: sy - (sy - v.py) * ff });
  return true;
}
function w3Act(col, id, k) {
  const v = w3View(col);
  if (k === 'l') w3Set(col, { da: v.da + 30 });
  else if (k === 'r') w3Set(col, { da: v.da - 30 });
  else if (k === 'up') w3Set(col, { el: v.el + 10 });
  else if (k === 'dn') w3Set(col, { el: v.el - 10 });
  else if (k === 'zin') w3Zoom(col, 1.25, 0, 0);
  else if (k === 'zout') w3Zoom(col, 1 / 1.25, 0, 0);
  else if (k === 'top') w3Set(col, { el: SVG.v3d.EL_MAX, da: -w3Az0(col) });     // z góry, osie budynku poziomo/pionowo
  else if (k === 'rst') w3Set(col, { da: 0, el: SVG.v3d.EL0, z: 1, px: 0, py: 0 });
  save(); w3Redraw(col, id);
}
/* przerysowanie samego widoku 3D (panel i okno powiększenia) */
function w3Svg(col, id, ts) {
  const v = w3V(col, ts);
  if (col === 'snow') { const c = itemOf('snow', id), r = R.snow[id]; return r ? SVG.snow3d(c, r, v, s3Opt(c, r)) : ''; }
  const c = itemOf('wind', id), r = c && R.wind[id]; if (!r) return '';
  const D = windDir(c, r); return SVG.wind3d(c, r, D, windSelKey(c, r, D), v);
}
/* każdy rysunek (panel, okno powiększenia) ze skalą napisów wg własnej szerokości */
function w3Redraw(col, id) {
  $$(`.wdiag.w3[data-w3c="${col}"][data-w3id="${id}"]`).forEach(el => { const ts = w3TsOf(el); if (ts) W3TS[col] = ts; el.innerHTML = w3Svg(col, id, ts); });
}
/* skala napisów 3D dopasowywana do szerokości rysunku: przy pierwszym wyświetleniu, zmianie szerokości okna lub podziału paneli */
(function w3Fit() {
  if (typeof ResizeObserver !== 'function') return;
  const seen = new WeakSet();
  const ro = new ResizeObserver(ents => ents.forEach(en => {
    const el = en.target; if (!el.isConnected) { ro.unobserve(el); return; }
    const ts = w3TsOf(el); if (!ts) return;
    const col = el.dataset.w3c || 'wind', svg = el.querySelector('svg.w3d');
    W3TS[col] = ts;
    if (svg && Math.abs((+svg.dataset.ts || 1) - ts) > 0.04 && !el.classList.contains('drag')) el.innerHTML = w3Svg(col, el.dataset.w3id, ts);
  }));
  const scan = () => $$('.wdiag.w3[data-w3id]').forEach(el => { if (!seen.has(el)) { seen.add(el); ro.observe(el); } });
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();
/* punkt ekranu → współrzędne viewBox rysunku, względem środka pola (data-cx, data-cy) */
function w3Pt(svg, x, y) {
  const m = svg.getScreenCTM(); if (!m) return [0, 0];
  const p = new DOMPoint(x, y).matrixTransform(m.inverse());
  return [p.x - num(+svg.dataset.cx, 0), p.y - num(+svg.dataset.cy, 0)];
}
(function () {
  let dr = null, raf = 0, eat = false, svT = 0;
  const redraw = (col, id) => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; w3Redraw(col, id); }); };
  const box = t => t.closest && t.closest('.wdiag.w3[data-w3id]');
  document.addEventListener('pointerdown', e => {
    const g = box(e.target); if (!g) return;
    const pan = e.pointerType === 'mouse' && (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey));
    if (e.pointerType === 'mouse' && e.button !== 0 && !pan) return;
    const col = g.dataset.w3c || 'wind', v = w3View(col), svg = g.querySelector('svg');
    const sc = svg ? svg.viewBox.baseVal.width / Math.max(svg.getBoundingClientRect().width, 1) : 1;
    dr = { col, id: g.dataset.w3id, g, x: e.clientX, y: e.clientY, v, pid: e.pointerId, moved: false, pan, sc };
    if (pan) e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!dr || e.pointerId !== dr.pid) return;
    const dx = e.clientX - dr.x, dy = e.clientY - dr.y;
    if (!dr.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      dr.moved = true; dr.g.classList.add(dr.pan ? 'pan' : 'drag');
      try { dr.g.setPointerCapture(dr.pid); } catch (er) { }
    }
    e.preventDefault();
    if (dr.pan) w3Set(dr.col, { px: dr.v.px + dx * dr.sc, py: dr.v.py + dy * dr.sc });
    else w3Set(dr.col, { da: dr.v.da + dx * 0.5, el: e.pointerType === 'touch' ? dr.v.el : dr.v.el + dy * 0.35 });
    redraw(dr.col, dr.id);
  });
  const end = e => {
    if (!dr || (e && e.pointerId !== dr.pid)) return;
    if (dr.moved) { dr.g.classList.remove('drag'); dr.g.classList.remove('pan'); save(); eat = true; setTimeout(() => { eat = false; }, 60); w3Redraw(dr.col, dr.id); }
    dr = null;
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  /* kliknięcie kończące przeciąganie nie wybiera strefy; prawy przycisk nad rysunkiem – bez menu kontekstowego */
  document.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e => { if (box(e.target)) e.preventDefault(); });
  /* Ctrl + kółko (gest „szczypania” na gładziku) – powiększenie względem kursora; samo kółko przewija stronę */
  document.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return;
    const g = box(e.target); if (!g) return;
    const svg = g.querySelector('svg.w3d'); if (!svg) return;
    e.preventDefault();
    const col = g.dataset.w3c || 'wind', dyw = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    const p = w3Pt(svg, e.clientX, e.clientY);
    if (w3Zoom(col, Math.exp(-dyw * 0.0015), p[0], p[1])) { redraw(col, g.dataset.w3id); clearTimeout(svT); svT = setTimeout(save, 400); }
  }, { passive: false });
})();

/* ---------- warstwy: wybór na schemacie lub w tabeli ---------- */
function selectLayer(pid, lid, fromDiagram) {
  S.ui.lay = S.ui.lay || {};
  const was = S.ui.lay[pid];
  S.ui.lay[pid] = lid; save();
  if (S.ui.act.perm !== pid) setActive('perm', pid);
  $$('#p-perm tr[data-lrow]').forEach(tr => tr.classList.toggle('lsel', tr.dataset.lrow === pid + '|' + lid));
  if (was !== lid || fromDiagram) { const side = $('#p-perm .dside'); if (side) side.innerHTML = permSide(); }
  if (fromDiagram) {
    const tr = $(`#p-perm tr[data-lrow="${pid}|${lid}"]`);
    if (tr) { const d = tr.closest('details'); if (d && !d.open) d.open = true; tr.scrollIntoView({ block: 'nearest' }); tr.classList.remove('flash'); void tr.offsetWidth; tr.classList.add('flash'); }
  }
}

/* ---------- operacje na listach ---------- */
function colOfEl(el) { const d = el.closest('details.item'); return d ? { col: d.dataset.col, id: d.dataset.id } : null; }
function cloneItem(o) { const c = JSON.parse(JSON.stringify(o)); c.id = uid(); if (c.layers) c.layers.forEach(L => L.id = uid()); c.name = (c.name || '') + ' (kopia)'; return c; }
function itemAction(act, col, id) {
  const arr = S[col]; const i = arr.findIndex(x => x.id === id); if (i < 0) return;
  if (act === 'up' && i > 0) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; }
  else if (act === 'down' && i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; }
  else if (act === 'dup') { snap(); const c = cloneItem(arr[i]); arr.splice(i + 1, 0, c); S.ui.act[TAB_OF[col]] = c.id; }
  else if (act === 'del') {
    snap();
    const nm = arr[i].name;
    arr.splice(i, 1);
    S.groups.forEach(g => { g.perm = g.perm.filter(x => x !== id); g.vars = g.vars.filter(v => v.ref !== col + ':' + id); });
    S.perm.forEach(p => { if (p.wallRef === id) p.wallRef = ''; });
    changed(true); toast('Usunięto: ' + esc(nm), true); return;
  }
  changed(true);
}
function addItem(col, type) {
  let it;
  if (col === 'perm') it = newPerm(type === 'line' ? 'line' : 'layers');
  else if (col === 'imp') it = newImp(type);
  else if (col === 'snow') it = newSnow(type);
  else if (col === 'wind') it = newWindSeeded(type);
  else if (col === 'therm') it = newTherm(type);
  else if (col === 'groups') it = newGroup();
  if (!it) return;
  S[col].push(it);
  S.ui.act[TAB_OF[col]] = it.id;
  if (col === 'snow' || col === 'wind') S.ui.sub[col] = type;
  delete S.ui.closed[it.id];
  changed(true);
  const el = $(`#p-${TAB_OF[col]} details[data-id="${it.id}"]`); if (el) el.scrollIntoView({ block: 'nearest' });
}

/* ---------- motyw ---------- */
function applyTheme(t) { if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }
function setScrollMode(m, say) {
  SCROLL = m === 'page' ? 'page' : 'split';
  try { localStorage.setItem(LS_SCROLL, SCROLL); } catch (e) { }
  const b = $('#bScroll'); if (b) { b.classList.toggle('on', SCROLL === 'split'); b.setAttribute('aria-pressed', String(SCROLL === 'split')); b.title = SCROLL === 'split' ? 'Przewijanie: kolumny danych i wyników osobno – kliknij, aby przewijać całą stronę razem' : 'Przewijanie: cała strona razem – kliknij, aby przewijać kolumny danych i wyników osobno'; }
  if (S) renderTab(S.ui.tab, true);
  if (say) toast(SCROLL === 'split' ? 'Kolumny danych i wyników przewijają się osobno.' : 'Cała strona przewija się razem.');
}
function cycleTheme() { let t = ''; try { t = localStorage.getItem(LS_THEME) || ''; } catch (e) { } t = t === '' ? 'light' : t === 'light' ? 'dark' : ''; try { localStorage.setItem(LS_THEME, t); } catch (e) { } applyTheme(t); toast('Motyw: ' + (t === 'light' ? 'jasny' : t === 'dark' ? 'ciemny' : 'automatyczny (systemowy)')); }

function about() {
  modal(`<h3>ObciążeniaEC ${APP_VER} – zestawienie obciążeń wg Eurokodów</h3>
  <p>Program do kompletnego zestawiania obciążeń konstrukcji budowlanych w Polsce: ciężar własny z bazą ${MATDB.MATS.length - 2} materiałów, obciążenia użytkowe, śnieg, wiatr, oddziaływania termiczne, obciążenia montażowe oraz kombinacje SGN/SGU wg PN-EN 1990 – z Załącznikami krajowymi PL. Każdy wynik ma tok obliczeń z podstawieniem liczb i odwołaniem do punktu normy (kliknij odwołanie, aby zobaczyć objaśnienie).</p>
  <p><b>Automatyzacja:</b> lokalizacja → strefy i wysokość (pasy przejściowe ±10 km można wyłączyć przełącznikiem na mapie – wtedy strefa wg granicy); kreator tworzy pełne zestawienie budynku; każdą wartość (γ, grubości, współczynniki, ψ, γ, strefy, q<sub>p</sub>) można zmienić ręcznie.</p>
  <p><b>Śnieg i wiatr:</b> rodzaje dachów, zasp i elementów są podzakładkami. Rodzaj bez przypadku pokazuje wartości domyślne i podgląd wyników – pierwsza zmiana danych (albo „Uwzględnij w projekcie”) dodaje go do zestawienia; „Kolejny przypadek tego rodzaju” lub ⧉ – kilka przypadków jednego rodzaju.</p>
  <p><b>Wiatr – schematy 3D:</b> każdy przypadek (ściany, dachy, wiaty, ściany wolnostojące i attyki, tablice, siły c<sub>f</sub>, tarcie) ma aksonometryczny schemat ze strefami, kierunkiem wiatru i wymiarami; przełącznik „3D / rzut / oba”, kliknięcie strefy na schemacie 3D działa jak na rzucie. Sterowanie widokiem 3D: <b>lewy przycisk</b> (przeciąganie) – obrót, <b>Ctrl + kółko</b> – powiększenie względem kursora (samo kółko przewija stronę), <b>prawy</b> lub środkowy przycisk (albo Shift + lewy) – przesunięcie; przyciski ⟲ ⟳ ▲ ▼ + − „Z góry” i „Domyślny” nad rysunkiem. Skala nie zmienia się przy obracaniu. Wielkość opisów dopasowuje się do szerokości panelu, tak by wartości zawsze były czytelne; strefa zbyt mała na opis dostaje <b>odnośnik</b> (linia z opisem poza rysunkiem), przeliczany na bieżąco przy obracaniu i powiększaniu – kliknięcie odnośnika zaznacza strefę.</p>
  <p><b>Śnieg – schematy 3D:</b> każdy rodzaj dachu ma widok 3D z warstwą śniegu (wysokość i barwa ∝ μ, opisy μ i s) dla wybranego przypadku rozkładu – przełącznik przypadków (i), (ii), (iii) nad rysunkiem; „Widok 3D / Przekroje / Oba”. Sterowanie jak w schematach wiatru. W raporcie – widok 3D wybranego przypadku i przekroje wszystkich przypadków.</p>
  <p><b>Notka obliczeniowa</b> (przycisk w panelu wyników każdej podzakładki śniegu i wiatru, także parametrów lokalizacji): pełne obliczenie jednego przypadku – podstawa, dane wejściowe, parametry lokalizacji, schematy (3D pod kątem pokazującym wszystkie strefy), tok obliczeń z odwołaniami do norm i wyniki; druk / PDF, zapis HTML i .odt.</p>
  <p><b>Obciążenia użytkowe – schematy:</b> każda pozycja ma rysunek poglądowy z wartościami: q<sub>k</sub> i Q<sub>k</sub> (50×50 mm, osobno), oś pojazdu kat. F/G, dach kat. H, składowanie (kat. E), ścianki działowe i obciążenie zastępcze, bariery (przekrój i rzut), wózki widłowe (widok i rzut osi, φ, H), betonowanie (obszar roboczy 3×3 m), inne.</p>
  <p><b>Katalog materiałów</b> (zakładka G – stałe, „Katalog materiałów…”): okno z pełną bazą – ciężary γ / g, jednostki, zakresy, źródła (PN-EN 1991-1-1 zał. A lub orientacyjne), uwagi i kąty zsypu – z wyszukiwaniem i filtrem grup; materiały własne projektu na końcu listy.</p>
  <p><b>Generator przegród</b> (zakładka G – stałe, „⚙ Generator przegród…”): typowe stropy, dachy, stropodachy, ściany, podłogi na gruncie i ścianki z przykładowymi warstwami – dodaj jako nową przegrodę albo zastąp warstwy wybranej; grubości i ciężary zmienisz potem ręcznie. Stropy gęstożebrowe (Teriva 4,0/1, 6,0, 8,0, Fert-45, Ackermana) i płyty kanałowe (PK 24, HC 200–500) – wybór typu z wysokością konstrukcyjną; elementy „na m²” mają grubość (typową z bazy), widoczną na przekroju.</p>
  <p><b>Izolacyjność cieplna U</b> (zakładka G, każda przegroda warstwowa): współczynnik przenikania ciepła wg PN-EN ISO 6946 – opory przejmowania R<sub>si</sub>/R<sub>se</sub> wg kierunku strumienia, R = d/λ, krokwie i belki z wypełnieniem metodą łączoną (R'<sub>T</sub> + R''<sub>T</sub>)/2, warstwy za szczeliną wentylowaną pomijane, poprawka ΔU. Po wyborze rodzaju przegrody i t<sub>i</sub> – sprawdzenie U<sub>c</sub> ≤ U<sub>c(max)</sub> wg WT 2021 (zał. 2). λ z bazy są orientacyjne – w edytorze warstwy wpiszesz λ (lub R) wybranego wyrobu. Podłogi na gruncie i ściany przy gruncie – bez oporu gruntu (po stronie bezpiecznej; dokładnie wg PN-EN ISO 13370).</p>
  <p><b>Mapy klimatyczne:</b> w zakładce Projekt – mapa stref przemarzania gruntu (h<sub>z</sub> = 0,8 / 1,0 / 1,2 / 1,4 m wg PN-81/B-03020; poza Eurokodem, informacyjnie dla posadowienia), w zakładce Termiczne – mapy izoterm T<sub>max</sub> i T<sub>min</sub> (odczyt dla lokalizacji lub wartości ręczne). Granice stref przemarzania – wg mapy normowej w opracowaniu StruSoft; mapy izoterm są orientacyjną rekonstrukcją – sprawdź wartości z mapami ZK.</p>
  <p><b>Układ:</b> na szerokim ekranie dane (lewa kolumna) i wyniki (prawa) przewijają się osobno – przycisk „Tryb przewijania” (dwie kolumny ze strzałkami) na pasku narzędzi przełącza na przewijanie całej strony razem; podział kolumn zmienisz, przeciągając pionową linię między nimi.</p>
  <p><b>Raport</b> (zakładka Raport obliczeń): <b>pełny</b> (wartości, schematy i tok obliczeń), <b>zestawienie</b> (bez toku obliczeń) albo <b>własny</b> – edytowalny tekst zapisywany w projekcie (formatowanie, wstawianie aktualnych obliczeń i daty). Pozycje do raportu wybierasz w Podsumowaniu; odwołania do punktów i tablic norm są domyślnie pomijane (opcja „odwołania do norm”). Raport ma stonowany, czarno-biały układ (bez kolorowych wyróżnień); schematy 3D ustawiają się pod kątem, z którego widać wszystkie strefy – strefy po niewidocznej stronie oznaczone linią przerywaną. Zapis: HTML, .odt (LibreOffice Writer, Word), CSV; druk / PDF bez nagłówków i stopek przeglądarki.</p>
  <p><b>Skróty:</b> ${ART ? 'F2 – raport, Ctrl+S – zapisz, Ctrl+Shift+S – pobierz plik .json, Ctrl+O – otwórz plik, Ctrl+P – pobierz raport HTML' : 'F2 – raport, Ctrl+S – zapisz, Ctrl+Shift+S – zapisz jako, Ctrl+O – otwórz, Ctrl+N – nowy, Ctrl+P – drukuj raport'}; Ctrl+kółko na mapie – powiększenie; Esc – zamknij okno.</p>
  <p><b>Dane:</b> mapy stref i baza miejscowości – z programu ObciążeniaEC1 (granice wg map ZK do PN-EN 1991-1-3 i 1991-1-4 z pasami przejściowymi, gminy PRG 2025, wysokości Copernicus DEM). Ciężary: PN-EN 1991-1-1 zał. A oraz dane orientacyjne (literatura, producenci).</p>
  ${ART ? '<p><b>Wersja przeglądarkowa:</b> projekty zapisujesz na swoim koncie („Moje projekty”, widoczne tylko dla Ciebie) albo jako plik .json; ten sam plik otworzy program ObciazeniaEC.exe. Ostatni stan jest pamiętany w tej przeglądarce. Raport pobierz jako HTML i wydrukuj z przeglądarki do PDF albo jako .odt do edycji.</p>' : inHost() ? '<p><b>Program:</b> projekty zapisujesz do plików .obc (okna Windows); bieżący stan zapisuje się samoczynnie w folderze %LOCALAPPDATA%\\ObciazeniaEC.</p>' : ''}
  <p class="hint">Program wspomaga projektanta – nie zastępuje jego oceny ani tekstu norm. Objaśnienia punktów norm są streszczeniami własnymi.</p>
  <div class="dact"><button class="btn pri" data-act="mclose">Zamknij</button></div>`);
}

/* ---------- delegacja zdarzeń ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  if (popFor && !t.closest('#pop') && t !== popFor && !t.closest('[data-lst]') && !t.closest('.nref')) closePop();
  if (!t.closest('.srch')) { const ac = $('#locac'); if (ac) ac.hidden = true; }
  const tab = t.closest('nav.tabs button'); if (tab) { showTab(tab.dataset.tab); return; }
  if (t.closest('#status')) { showTab('over'); return; }
  const tg = t.closest('[data-tabgo]'); if (tg) { showTab(tg.dataset.tabgo); return; }
  const sb = t.closest('[data-sub]'); if (sb) { const [col, v] = sb.dataset.sub.split('|'); S.ui.sub[col] = v; save(); renderTab(TAB_OF[col], true); const b = $(`#p-${TAB_OF[col]} .subtabs button.on`); if (b) b.focus({ preventScroll: true }); return; }
  const ref = t.closest('[data-ref]'); if (ref) { e.preventDefault(); normPopup(ref.dataset.ref, ref); return; }
  const lst = t.closest('[data-lst]');
  if (lst) {
    e.preventDefault();
    const inp = lst.parentElement.querySelector('input'); if (!inp || inp.disabled) return;
    let list = []; try { list = JSON.parse(lst.dataset.list || '[]'); } catch (er) { }
    if (!list.length) { inp.focus(); inp.select(); return; }
    showPop(`<div class="pl">${list.map(([v, l]) => `<button type="button" data-pv="${esc(v)}"><b style="font-family:var(--mono)">${esc(fin(+v))}</b>${l ? ' – ' + esc(l) : ''}</button>`).join('')}</div>`, lst);
    $('#pop').onclick = ev => { const b = ev.target.closest('[data-pv]'); if (!b) return; inp.value = fin(+b.dataset.pv); closePop(); onFieldInput(inp, true); };
    return;
  }
  const lp = t.closest('[data-locpick]'); if (lp) { const e2 = LOC_RES[+lp.dataset.locpick]; if (e2) locPick(e2); return; }
  const gt = t.closest('[data-goto]'); if (gt) { const [col, id] = gt.dataset.goto.split('|'); gotoItem(col, id); return; }
  const lay = t.closest('[data-lay]');
  if (lay) { const [pid, lid] = lay.dataset.lay.split('|'); selectLayer(pid, lid, true); return; }
  const wz = t.closest('[data-wz]');
  if (wz) { const [id, key] = wz.dataset.wz.split('|'); S.ui.wz = S.ui.wz || {}; S.ui.wz[id] = key; save(); windRefresh(id); return; }
  const wd = t.closest('[data-wdir]');
  if (wd) { const [id, th] = wd.dataset.wdir.split('|'); const c = itemOf('wind', id); if (c) { c.theta = th; changed(false); windRefresh(id); } return; }
  const w3b = t.closest('[data-w3]');
  if (w3b) { w3Act(w3b.dataset.w3c || 'wind', w3b.dataset.wid, w3b.dataset.w3); return; }
  const svw = t.closest('[data-sview]');
  if (svw) { S.ui.sv = svw.dataset.sview; save(); snowRefresh(); return; }
  const s3c = t.closest('[data-s3case]');
  if (s3c) { const [id, i] = s3c.dataset.s3case.split('|'); S.ui.s3c = Object.assign({}, S.ui.s3c, { [id]: +i }); save(); snowRefresh(); return; }
  const wvw = t.closest('[data-wview]');
  if (wvw) { S.ui.wv = wvw.dataset.wview; save(); windRefresh(wvw.dataset.wid); return; }
  const nb = t.closest('[data-note]');
  if (nb) { const [col, id] = nb.dataset.note.split('|'); openNote(col, id); return; }
  const wzm = t.closest('[data-wzoom]');
  if (wzm) { const c = itemOf('wind', wzm.dataset.wzoom); if (c) modal(windModalHTML(c), 'wide'); return; }
  const a = t.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  const inSummary = a.closest('summary');
  if (inSummary) e.preventDefault();
  const ci = colOfEl(a);
  switch (act) {
    case 'up': case 'down': case 'dup': case 'del': if (ci) itemAction(act, ci.col, ci.id); return;
    case 'add': addItem(a.dataset.col, a.dataset.type); return;
    case 'permGen': openPermGen(); return;
    case 'matCat': matCatalog(); return;
    case 'draftUse': { const d = draftById(a.dataset.col, a.dataset.id); if (d) { draftAdopt(a.dataset.col, d); changed(true); } return; }
    case 'ladd': case 'laddrib': { const p = itemOf('perm', a.dataset.p); if (!p) return; const nl = act === 'laddrib' ? RIB('C24', 8, 18, 90) : Ly('USRV', 1); p.layers.push(nl); S.ui.lay = S.ui.lay || {}; S.ui.lay[p.id] = nl.id; changed(true); return; }
    case 'lins': case 'ldup': {
      const p = itemOf('perm', a.dataset.p); if (!p) return; const i = p.layers.findIndex(L => L.id === a.dataset.l); if (i < 0) return;
      const nl = act === 'ldup' ? Object.assign(JSON.parse(JSON.stringify(p.layers[i])), { id: uid() }) : Ly('USRV', 1);
      p.layers.splice(i + 1, 0, nl); S.ui.lay = S.ui.lay || {}; S.ui.lay[p.id] = nl.id; changed(true); return;
    }
    case 'lreset': { const p = itemOf('perm', a.dataset.p); if (!p) return; const L = p.layers.find(x => x.id === a.dataset.l); if (!L) return; L.g = EC.matOf(L.m, umatMap()).g; changed(true); return; }
    case 'lup': case 'ldown': case 'ldel': {
      const p = itemOf('perm', a.dataset.p); if (!p) return; const i = p.layers.findIndex(L => L.id === a.dataset.l); if (i < 0) return;
      if (act === 'ldel') { snap(); p.layers.splice(i, 1); if (S.ui.lay && S.ui.lay[p.id] === a.dataset.l) S.ui.lay[p.id] = ''; }
      else if (act === 'lup' && i > 0) [p.layers[i - 1], p.layers[i]] = [p.layers[i], p.layers[i - 1]];
      else if (act === 'ldown' && i < p.layers.length - 1) [p.layers[i + 1], p.layers[i]] = [p.layers[i], p.layers[i + 1]];
      changed(true); return;
    }
    case 'new': newProject(); return;
    case 'open': openProject(); return;
    case 'save': saveProject(false); return;
    case 'saveas': saveProject(true); return;
    case 'print': doPrint(); return;
    case 'exporthtml': exportReport('html'); return;
    case 'exportodt': exportReport('odt'); return;
    case 'csv': saveFile(fileBase() + '_zestawienie.csv', buildCSV(), 'csv').then(r => { if (r) toast(ART ? 'Zestawienie CSV pobrane.' : 'Zapisano zestawienie CSV' + (r.name ? ': ' + esc(r.name) : '') + '.'); }); return;
    case 'cloud': openCloud(); return;
    case 'ownIns': case 'ownDate': case 'ownReset': case 'ownClr': ownAction(act, a); return;
    case 'theme': cycleTheme(); return;
    case 'scrollMode': setScrollMode(SCROLL === 'split' ? 'page' : 'split', true); return;
    case 'about': about(); return;
    case 'mclose': closeModal(); return;
    case 'noteprint': case 'notehtml': case 'noteodt': noteAction(act); return;
    case 'locApply': if (!isNum(S.loc.lat)) { toast('Najpierw wskaż lokalizację.'); return; } locApply(); changed(true); toast('Przypisano strefy z mapy.'); return;
    case 'locElev': {
      const L = S.loc; if (!isNum(L.lat)) { toast('Najpierw wskaż lokalizację.'); return; }
      toast('Pobieram wysokość terenu…');
      fetchElev(L.lat, L.lon).then(A => { if (!isNum(A)) { toast('Nie udało się pobrać wysokości – sprawdź połączenie z internetem lub wpisz A.'); return; } L.A = A; L.aNote = ''; locApply(); changed(true); toast('A = ' + A + ' m n.p.m. (Copernicus DEM, Open-Meteo)'); });
      return;
    }
    case 'mapL': MAPL = a.dataset.v; refreshLight(); return;
    case 'thmL': THM = a.dataset.v === 'tmin' ? 'tmin' : 'tmax'; refreshLight(); return;
    case 'mapZ': { const v = MAPV || { x: 0, y: 0, w: SVG.MAP_W, h: SVG.MAP_H }; const z = SVG.MAP_W / v.w; MAPV = a.dataset.v === 'all' ? null : SVG.zoomView(v.x + v.w / 2, v.y + v.h / 2, Math.max(1, Math.min(16, a.dataset.v === 'in' ? z * 1.8 : z / 1.8))); if (MAPV && MAPV.w >= SVG.MAP_W - 1) MAPV = null; refreshLight(); return; }
    case 'wizard': confirmDlg('Kreator – automatyczne zestawienie', 'Zastąpić obecne pozycje G, Q, S, W, T i zestawienia nowymi, utworzonymi dla budynku: <b>' + esc({ A: 'mieszkalny', B: 'biurowy', C1: 'szkoła / restauracja', D1: 'handel', E1: 'magazyn', hala: 'hala stalowa' }[S.wiz.type] || '') + '</b>, ' + F(S.wiz.L, 1) + ' × ' + F(S.wiz.B, 1) + ' m, h = ' + F(S.wiz.H, 1) + ' m? Lokalizacja i współczynniki pozostaną bez zmian.', 'Utwórz', () => { snap(); genProject(S.wiz, S); changed(true); showTab('sum'); toast('Utworzono zestawienie – sprawdź pozycje w zakładkach G, Q, S, W, T.', true); }); return;
    case 'example': confirmDlg('Przykład', 'Wczytać projekt przykładowy (budynek mieszkalny w Łodzi)? Bieżący projekt zostanie zastąpiony (możesz cofnąć).', 'Wczytaj', () => { snap(); S = example(); changed(true); showTab('proj'); toast('Wczytano przykład.', true); }); return;
    case 'autogroups': { const n = autoGroups(); changed(true); toast(n ? 'Utworzono zestawień: ' + n + ' – sprawdź dobór oddziaływań.' : 'Każdy układ warstw ma już zestawienie.'); return; }
    case 'psiReset': S.psi = null; changed(true); toast('Przywrócono współczynniki ψ z PN-EN 1990.'); return;
    case 'umatAdd': { const k = 'U' + uid(); S.umat.push({ k, n: 'Materiał własny', g: 10, u: 'v', note: '' }); changed(true); return; }
    case 'umatDel': { const k = a.dataset.k; if (S.perm.some(p => (p.layers || []).some(L => L.m === k))) { toast('Materiał jest użyty w układzie warstw – zmień najpierw warstwę.'); return; } S.umat = S.umat.filter(u => u.k !== k); changed(true); return; }
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'projName') { S.meta.name = t.value; markDirty(); updateTitle(); save(); return; }
  if (t.id === 'locq') { LOC_Q = t.value; LOC_RES = GEO.search(LOC_Q, 10); locSearchRender(); return; }
  if (t.id === 'matq') { MAT_Q = t.value; $('#matlist').innerHTML = matList(); return; }
  if (t.id === 'mcq') { MC_Q = t.value; $('#mclist').innerHTML = matList(MC_Q, MC_G, true); return; }
  if (t.dataset.psi) { const [k, i] = t.dataset.psi.split('.'); const v = pnum(t.value); if (!isNum(v)) { t.classList.add('bad'); return; } t.classList.remove('bad'); if (!S.psi) S.psi = JSON.parse(JSON.stringify(PSI_DEF)); S.psi[k][+i] = v; clearTimeout(rcT); rcT = setTimeout(() => changed(false), 200); return; }
  if (t.dataset.o && t.dataset.k) { if (t.dataset.txt) { setField(t); syncFields(t); markDirty(); save(); if (t.dataset.k === 'name') { const h = t.closest('details.item'); if (h) { const h3 = h.querySelector('summary h3'); if (h3) h3.textContent = t.value; } } if (t.dataset.o === 'meta' && t.dataset.k === 'name') $('#projName').value = t.value; return; } onFieldInput(t, false); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'matg') { MAT_G = t.value; $('#matlist').innerHTML = matList(); return; }
  if (t.id === 'mcg') { MC_G = t.value; $('#mclist').innerHTML = matList(MC_Q, MC_G, true); return; }
  if (t.dataset.repopt) { S.ui.rep = Object.assign(repOpts(), { [t.dataset.repopt]: t.checked }); markDirty(); save(); renderTab('rep'); return; }
  if (t.dataset.repinc) { const id = t.dataset.repinc; if (t.checked) delete S.rep.skip[id]; else S.rep.skip[id] = 1; markDirty(); save(); const lab = t.closest('label'); if (lab) lab.classList.toggle('off', !t.checked); return; }
  if (t.dataset.gperm) { const [gid, pid] = t.dataset.gperm.split('|'); const g = itemOf('groups', gid); if (!g) return; g.perm = g.perm.filter(x => x !== pid); if (t.checked) g.perm.push(pid); g.perm.sort((a, b) => S.perm.findIndex(p => p.id === a) - S.perm.findIndex(p => p.id === b)); changed(false); return; }
  if (t.dataset.gvar) { const [gid, ref] = t.dataset.gvar.split('|'); const g = itemOf('groups', gid); if (!g) return; const sel = t.closest('.vrow').querySelector('select'); g.vars = g.vars.filter(v => v.ref !== ref); if (t.checked) g.vars.push({ ref, key: sel ? sel.value : '' }); if (sel) sel.disabled = !t.checked; changed(false); return; }
  if (t.dataset.gkey) { const [gid, ref] = t.dataset.gkey.split('|'); const g = itemOf('groups', gid); if (!g) return; const v = g.vars.find(x => x.ref === ref); if (v) v.key = t.value; changed(false); return; }
  if (t.dataset.psi) { changed(false); return; }
  if (t.dataset.o && t.dataset.k && !t.dataset.txt) onFieldInput(t, true);
  else if (t.dataset.txt) { setField(t); changed(t.dataset.o === 'meta' ? false : false); }
});
document.addEventListener('focusin', e => {
  const lr = e.target.closest && e.target.closest('[data-lrow]');
  if (lr) { const [pid, lid] = lr.dataset.lrow.split('|'); if ((S.ui.lay || {})[pid] !== lid) selectLayer(pid, lid, false); }
  const d = e.target.closest && e.target.closest('details.item'); if (!d) return;
  const t = TAB_OF[d.dataset.col] || d.dataset.col;
  if (S.ui.act[t] !== d.dataset.id) setActive(d.dataset.col, d.dataset.id);
});
document.addEventListener('click', e => {
  const s = e.target.closest('details.item > summary'); if (!s || e.target.closest('[data-act]')) return;
  const d = s.parentElement; setActive(d.dataset.col, d.dataset.id);
}, true);
document.addEventListener('toggle', e => {
  const d = e.target; if (!d.matches || !d.matches('details.grp')) return;
  const key = d.dataset.id ? (d.classList.contains('site') ? d.dataset.col + d.dataset.id : d.dataset.id) : null;
  if (key) { if (d.open) delete S.ui.closed[key]; else S.ui.closed[key] = 1; save(); }
}, true);
document.addEventListener('keydown', e => {
  const k = (e.key || '').toLowerCase();
  if (inHost() && (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && k === 'r'))) { e.preventDefault(); return; }   // w programie odświeżenie strony nic nie daje
  if (e.key === 'Escape') { closePop(); cloudOpen = false; closeModal(); }
  if (e.target.id === 'locq' && e.key === 'Enter') { e.preventDefault(); if (LOC_RES[0]) locPick(LOC_RES[0]); }
  if ($('#modal').classList.contains('on') && e.key !== 'Escape') return;
  if (e.key === 'F2') { e.preventDefault(); showTab('rep'); return; }
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  if (k === 's') { e.preventDefault(); saveProject(e.shiftKey); }
  else if (k === 'o') { e.preventDefault(); openProject(); }
  else if (k === 'p') { e.preventDefault(); doPrint(); }
  else if (k === 'n' && !e.shiftKey && !ART) { e.preventDefault(); newProject(); }
});
/* rozdzielacz paneli */
(function splitter() {
  let sp = null;
  document.addEventListener('pointerdown', e => { const d = e.target.closest('.dsplit'); if (!d) return; const w = d.parentElement; sp = { w, r: w.getBoundingClientRect() }; e.preventDefault(); });
  document.addEventListener('pointermove', e => { if (!sp) return; const p = clamp((e.clientX - sp.r.left) / sp.r.width * 100, 30, 75); sp.w.style.setProperty('--lw', p.toFixed(1) + '%'); S.ui.lw = p; });
  document.addEventListener('pointerup', () => { if (sp) { sp = null; save(); } });
  document.addEventListener('dblclick', e => { const d = e.target.closest('.dsplit'); if (!d) return; S.ui.lw = 50; d.parentElement.style.setProperty('--lw', '50%'); save(); });
})();
$('#fileIn').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => loadText(String(rd.result), f.name); rd.readAsText(f); e.target.value = ''; });
document.addEventListener('dragover', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return; e.preventDefault(); askDirty('Otwórz projekt', 'Otwórz', () => { const rd = new FileReader(); rd.onload = () => loadText(String(rd.result), f.name); rd.readAsText(f); }); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') { cloudOpen = false; closeModal(); } });

/* ---------- start ---------- */
(function boot() {
  let th = ''; try { th = localStorage.getItem(LS_THEME) || ''; } catch (e) { }
  if (ART) document.documentElement.classList.add('oec-art'); else applyTheme(th);
  if (ART) { $$('#top [data-act="saveas"], #top [data-act="print"], #top [data-act="exporthtml"], #top [data-act="csv"]').forEach(b => { b.hidden = true; }); $('#top [data-act="open"]').title = 'Otwórz plik projektu (.json / .obc)'; }
  if (inHost()) document.documentElement.classList.add('oec-host');
  S = loadState() || example();
  R = compute();
  $('#projName').value = S.meta.name || '';
  $('#projName').addEventListener('change', () => { S.meta.name = $('#projName').value; refreshLight(); markDirty(); });
  renderStatus();
  showTab(S.ui.tab || 'proj');
  if (!DIRTY) CLEAN = stateKey();          // stan z autozapisu bez niezapisanych zmian – punkt odniesienia dla znacznika ●
  updateTitle();
  setScrollMode(SCROLL);
  initCapabilities();
  window.__OEC = { get S() { return S; }, get R() { return R; }, EC, genProject, example, compute: () => (R = compute()) };
})();
