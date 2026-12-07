/* =====================================================================
   ObciążeniaEC – IZOLACYJNOŚĆ CIEPLNA PRZEGRÓD (współczynnik U)
   • U wg PN-EN ISO 6946:2017 – opory przejmowania R_si, R_se (tabl. 7), warstwy
     jednorodne R = d/λ, warstwy niejednorodne (krokwie, belki z wypełnieniem) –
     metoda łączona: R_T = (R'_T + R''_T)/2 (p. 6.7.2), warstwy poza szczeliną
     wentylowaną pomijane, R_se = R_si (p. 6.9.4)
   • wymagania U_C(max) – rozporządzenie w sprawie warunków technicznych, jakim
     powinny odpowiadać budynki i ich usytuowanie (WT 2021), zał. 2, tabl. 1
   λ – wartości obliczeniowe orientacyjne (PN-EN ISO 10456, literatura, karty
   producentów); w projekcie przyjmij λ obliczeniowe wybranego wyrobu.
   ===================================================================== */
(function (root) {
'use strict';
const EC = root.EC;
const { F, isNum, num } = EC;

/* λ [W/(m·K)] – materiały liczone jako warstwa ciągła (γ·t) */
const LAM = {
  LC10: 0.35, LC12: 0.44, LC14: 0.53, LC16: 0.65, LC18: 0.80, LC20: 0.95, BET: 1.70, ZB: 2.30, ZBG: 2.50, BSP: 2.30, BCI: 2.50, BETS: 1.70, ZBS: 2.30, FIB: 2.00,
  ZCEM: 1.00, ZCW: 0.82, ZWAP: 0.70, ZGIP: 0.50, JCEM: 1.00, JANH: 1.20, WYL: 1.00, BKER: 0.40, STYB: 0.20, BPIA: 0.20, BKOM: 0.20,
  CPEL: 0.77, CKLI: 1.05, CDZI: 0.62, CKRA: 0.56, PCER: 0.30, PCEP: 0.08, SPEL: 0.90, SDRA: 0.56, BBET: 1.30, PSZA: 1.50, PKER: 0.36,
  BK400: 0.11, BK500: 0.13, BK600: 0.16, BK700: 0.19, BGIP: 0.35, LUKS: 0.80, MKAM: 2.00, MCIO: 2.80,
  STAL: 50, STNR: 17, ZEL: 50, ZELK: 50, ALU: 160, CU: 380, MOS: 120, BRA: 65, PB: 35, ZN: 110,
  C14: 0.13, C16: 0.13, C18: 0.13, C22: 0.13, C24: 0.13, C27: 0.13, C30: 0.13, C35: 0.13, C40: 0.13, D30: 0.18, D35: 0.18, D40: 0.18, D50: 0.18, D60: 0.18, D70: 0.18,
  GL24h: 0.13, GL28h: 0.13, GL32h: 0.13, GL36h: 0.13, GL24c: 0.13, GL28c: 0.13, GL32c: 0.13, GL36c: 0.13, CLT: 0.13, LVL: 0.13, SKLI: 0.13, SKLB: 0.17, PSTO: 0.14,
  OSB: 0.13, WIOR: 0.14, WIOC: 0.23, HDF: 0.20, MDF: 0.14, PPOR: 0.05, SOSW: 0.16,
  GRAN: 2.80, BAZ: 3.50, TACH: 3.50, LAWA: 1.60, PIAS: 2.30, WAPZ: 2.30, WAPI: 1.40, MARM: 3.50, TRAW: 1.70, DOLO: 2.30, LUPK: 2.20, GNEJ: 3.50, TUF: 1.10,
  TCEM: 1.00, TCW: 0.82, TWAP: 0.70, TGIP: 0.40, TCIE: 0.70, TLEK: 0.13, TGLI: 0.70, KLEJ: 0.80,
  GRES: 1.30, TERA: 1.30, KLIN: 1.05, KAMP: 2.80, LAST: 1.30, PARK: 0.18, DESK: 0.13, PANL: 0.17, PANW: 0.25, WPC: 0.30, PCV: 0.25, LINO: 0.17, GUMA: 0.17, DYWA: 0.06, ZYWI: 0.20, PODK: 0.04, KORK: 0.065,
  EPS: 0.038, EPSG: 0.045, XPS: 0.035, PIR: 0.023, PURN: 0.035, WMD: 0.040, WMF: 0.036, WML: 0.041, WMM: 0.037, WSZ: 0.035, SZPI: 0.045, KERA: 0.10, PERL: 0.055, VERM: 0.07, CELU: 0.040, WLDR: 0.045, KORI: 0.045,
  PAPA: 0.20, LEPI: 0.17, BITU: 0.17, EPDM: 0.25, MPVC: 0.16, FPE: 0.35, MPOL: 0.20,
  GK: 0.25, GKF: 0.25, GW: 0.32, CW: 0.35, MGO: 0.40, HPL: 0.30, SZK: 1.00, PMMA: 0.20, PC: 0.20,
  PSU: 2.0, PWI: 2.0, PNA: 2.0, ZWIR: 2.0, ZWNA: 2.0, TLUC: 2.0, MKLS: 2.0, ZUZ: 0.70, RUM: 2.0, GLIN: 1.5, GLWI: 1.5, TORF: 0.80, SUBS: 1.0, ZIEM: 1.5, PCP: 1.0,
  ASF: 0.70, ASFL: 0.70, ASFW: 0.70, KOST: 1.70, KGRA: 2.80, WODA: 0.60, LOD: 2.20
};
/* elementy „na m²”: [R [m²K/W] (null – brak danych), typowa grubość h [cm], pominięcie w U:
   1 – warstwa poza szczeliną wentylowaną (pomijana, R_se = R_si), 2 – pomijana (instalacje, świetliki, balast) */
const AR = {
  KUBE: [0, 0], GEOW: [0, 0], PCKO: [0.33, 1.6],
  BLDA: [0, 0, 1], BRAB: [0, 0, 1], T35: [0, 0, 1], T135: [0, 0], DCER: [0, 0, 1], DBET: [0, 0, 1], DKAR: [0, 0, 1], DKAL: [0, 0, 1], GONT: [0, 0, 1], GOND: [0, 0, 1],
  LUPP: [0, 0, 1], FALI: [0, 0, 1], STRZ: [null, 30], LATY: [0, 0, 1], MEMB: [0, 0], PWPI: [4.35, 10], PWMW: [2.38, 10],
  SWPC: [0, 0, 2], SWSZ: [0, 0, 2], PV: [0, 0, 2], PVB: [0, 0, 2], DZE: [0, 0, 2], DZI: [0, 0, 2], BALZ: [0, 0, 2],
  TER4: [0.23, 24], TER6: [0.26, 30], TER8: [0.29, 34], FERT: [0.21, 23], ACKE: [0.22, 22], PK24: [0.18, 24],
  HC20: [0.17, 20], HC26: [0.20, 26.5], HC32: [0.22, 32], HC40: [0.25, 40], HC50: [0.28, 50], BKST: [1.20, 24], BLTR: [0, 0],
  SGK1: [1.30, 10], SGK2: [1.45, 12.5], SGIP: [0.23, 8], SSZK: [null, 0], OKN3: [null, 0], OKN2: [null, 0], FSLR: [null, 0], DRZW: [null, 0],
  SGK: [0.05, 0], SGKE: [0.10, 0], SKAS: [0.20, 0], INST: [0, 0, 2], INSU: [0, 0, 2], SPRK: [0, 0, 2], ETIC: [null, 0], ELEW: [0, 0, 1], ELKA: [0, 0, 1], USRA: [null, 0]
};
const thOf = k => { const a = AR[k]; return { lam: LAM[k], R: a ? (a[0] === null ? undefined : a[0]) : undefined, h: a ? a[1] : 0, vent: a ? (a[2] || 0) : 0 }; };

/* rodzaje przegród: opory przejmowania (PN-EN ISO 6946, tabl. 7) i U_C(max) [W/(m²K)] dla t_i ≥ 16 / 8–16 / < 8 °C */
const UK = {
  scz: { n: 'Ściana zewnętrzna', dir: 'poziomy', rsi: 0.13, rse: 0.04, u: [0.20, 0.45, 0.90], poz: '1' },
  scg: { n: 'Ściana przy gruncie (ogrzewana kondygnacja podziemna)', dir: 'poziomy', rsi: 0.13, rse: 0, u: [0.20, 0.45, 0.90], poz: '1', note: 'U przegrody bez gruntu (R<sub>se</sub> = 0) – po stronie bezpiecznej; dokładnie wg PN-EN ISO 13370.' },
  scw: { n: 'Ściana wewnętrzna – Δt<sub>i</sub> ≥ 8 °C lub oddzielająca pomieszczenie ogrzewane od nieogrzewanego, klatki schodowej, korytarza', dir: 'poziomy', rsi: 0.13, rse: 0.13, u: [1.00, 1.00, 1.00], poz: '2' },
  dach: { n: 'Dach, stropodach', dir: 'w górę', rsi: 0.10, rse: 0.04, u: [0.15, 0.30, 0.70], poz: '5' },
  pdd: { n: 'Strop pod nieogrzewanym poddaszem', dir: 'w górę', rsi: 0.10, rse: 0.10, u: [0.15, 0.30, 0.70], poz: '5' },
  prz: { n: 'Strop nad przejazdem (nad powietrzem zewnętrznym)', dir: 'w dół', rsi: 0.17, rse: 0.04, u: [0.15, 0.30, 0.70], poz: '5' },
  pg: { n: 'Podłoga na gruncie', dir: 'w dół', rsi: 0.17, rse: 0, u: [0.30, 1.20, 1.50], poz: '6', note: 'U warstw podłogi bez gruntu (R<sub>se</sub> = 0) – po stronie bezpiecznej; dokładnie wg PN-EN ISO 13370.' },
  snp: { n: 'Strop nad pomieszczeniem nieogrzewanym lub zamkniętą przestrzenią podpodłogową', dir: 'w dół', rsi: 0.17, rse: 0.17, u: [0.25, 0.30, 1.00], poz: '7' },
  smk: { n: 'Strop międzykondygnacyjny lub nad ogrzewaną kondygnacją podziemną – Δt<sub>i</sub> ≥ 8 °C', dir: 'w górę', rsi: 0.10, rse: 0.10, u: [1.00, 1.00, 1.00], poz: '8' },
  bw: { n: 'Bez wymagań (przegroda wewnętrzna przy Δt<sub>i</sub> < 8 °C, nieogrzewana kondygnacja podziemna, element nieoddzielający stref)', dir: 'poziomy', rsi: 0.13, rse: 0.13, u: null, poz: '' }
};
const UK_LIST = [['', '— wybierz rodzaj przegrody —']].concat(Object.entries(UK).map(([k, v]) => [k, v.n.replace(/<[^>]+>/g, '')]));
const tiCls = ti => (ti >= 16 ? 0 : ti >= 8 ? 1 : 2);
const TI_TXT = ['t<sub>i</sub> ≥ 16 °C', '8 °C ≤ t<sub>i</sub> < 16 °C', 't<sub>i</sub> < 8 °C'];
/* U zaokrąglone do 2 cyfr znaczących (PN-EN ISO 6946, p. 6.7.1 / 9) */
const sig2 = v => Number(v.toPrecision(2));

/* obliczenie U przegrody warstwowej p (uk – rodzaj, uti – t_i, udU – poprawka ΔU) */
function uCalc(p, user) {
  const K = UK[p.uk] || null, ti = isNum(p.uti) ? p.uti : 20;
  const r = { kind: p.uk || '', K, ti, rows: [], steps: [], warn: [], miss: [], ok: null, U: NaN, Umax: null };
  const rsi = K ? K.rsi : 0.13;
  let rse = K ? K.rse : 0.13, vented = false;
  (p.layers || []).forEach((L, i) => {
    const m = EC.matOf(L.m, user), th = thOf(L.m), mode = EC.layerMode(L, user);
    const vx = L.vx === '1' ? 2 : L.vx === '0' ? 0 : th.vent;
    const row = { i, L, n: L.nm || m.n, mode };
    if (vx) {
      if (vx === 1) vented = true;
      row.skip = vx === 1 ? 'poza szczeliną wentylowaną – pomijana' : 'pomijana w obliczeniu U';
      r.rows.push(row); return;
    }
    if (mode === 'v') {
      const lam = isNum(L.lam) && L.lam > 0 ? L.lam : th.lam, d = num(L.t, 0) / 100;
      Object.assign(row, { d, lam });
      if (!isNum(lam)) r.miss.push(i + 1); else row.R = d / lam;
    } else if (mode === 'a') {
      const R = isNum(L.Ru) && L.Ru >= 0 ? L.Ru : th.R;
      Object.assign(row, { d: num(L.t, 0) / 100, R });
      if (!isNum(R)) r.miss.push(i + 1);
    } else {
      const d = num(L.h, 0) / 100, f = Math.min(Math.max(num(L.b, 0) / Math.max(num(L.a, 0), 1e-9), 0), 1);
      const la = isNum(L.lam) && L.lam > 0 ? L.lam : th.lam;
      let lb, fill;
      if (L.fm) { const tf = thOf(L.fm); lb = isNum(L.lamf) && L.lamf > 0 ? L.lamf : tf.lam; fill = EC.matOf(L.fm, user).n; }
      else { lb = d > 0 ? d / 0.16 : NaN; fill = 'pustka powietrzna niewentylowana (R ≈ 0,16)'; }
      Object.assign(row, { d, f, lam: la, lamb: lb, fill, inh: true });
      if (!isNum(la) || !isNum(lb) || lb <= 0) r.miss.push(i + 1);
      else { row.Ra = d / la; row.Rb = d / lb; row.lamEq = f * la + (1 - f) * lb; row.R = d / row.lamEq; }
    }
    r.rows.push(row);
  });
  if (vented) rse = rsi;
  r.rsi = rsi; r.rse = rse;
  if (r.miss.length) { r.warn.push('Brak współczynnika λ (lub oporu R) dla warstw nr ' + r.miss.join(', ') + ' – uzupełnij w edytorze warstwy, aby obliczyć U.'); return r; }
  const use = r.rows.filter(x => !x.skip);
  const Rlow = rsi + rse + use.reduce((s, x) => s + x.R, 0);
  const inh = use.filter(x => x.inh);
  let Rup = Rlow;
  if (inh.length) {
    const hom = use.filter(x => !x.inh).reduce((s, x) => s + x.R, 0);
    let paths = [{ f: 1, R: rsi + rse + hom }];
    inh.forEach(x => { paths = paths.flatMap(q => [{ f: q.f * x.f, R: q.R + x.Ra }, { f: q.f * (1 - x.f), R: q.R + x.Rb }]).filter(q => q.f > 1e-12); });
    Rup = 1 / paths.reduce((s, q) => s + q.f / q.R, 0);
  }
  const RT = inh.length ? (Rup + Rlow) / 2 : Rlow;
  const dU = num(p.udU, 0), U0 = 1 / RT, U = U0 + dU;
  Object.assign(r, { Rup, Rlow, RT, U0, dU, U, Ur: sig2(U) });
  /* tok obliczeń */
  r.steps.push(['R<sub>si</sub> = ' + F(rsi, 2) + ' m²K/W, R<sub>se</sub> = ' + F(rse, 2) + ' m²K/W' + (K ? ' – strumień ciepła ' + K.dir : '') + (vented ? ' (szczelina wentylowana: warstwy zewnętrzne pominięte, R<sub>se</sub> = R<sub>si</sub>)' : ''), 'PN-EN ISO 6946, tabl. 7, p. 6.9.4', 'ISO6946']);
  use.forEach(x => {
    if (x.inh) r.steps.push([`${x.i + 1}. ${x.n}: warstwa niejednorodna d = ${F(x.d, 3)} m – elementy f = b/a = ${F(x.f, 3)}, λ<sub>a</sub> = ${F(x.lam, 3)}; wypełnienie (${x.fill}) λ<sub>b</sub> = ${F(x.lamb, 3)}; λ'' = f·λ<sub>a</sub> + (1 − f)·λ<sub>b</sub> = ${F(x.lamEq, 4)} → R'' = ${F(x.R, 3)} m²K/W`, 'PN-EN ISO 6946, 6.7.2.3', 'ISO6946']);
    else if (x.mode === 'v') r.steps.push([`${x.i + 1}. ${x.n}: R = d/λ = ${F(x.d, 3)}/${F(x.lam, 3)} = ${F(x.R, 3)} m²K/W`, '', '']);
    else r.steps.push([`${x.i + 1}. ${x.n}: R = ${F(x.R, 3)} m²K/W (opór elementu)`, '', '']);
  });
  if (inh.length) {
    r.steps.push(["R'<sub>T</sub> (górna granica – równoległe ścieżki przepływu) = " + F(Rup, 3) + " m²K/W; R''<sub>T</sub> (dolna granica – płaszczyzny izotermiczne) = " + F(Rlow, 3) + ' m²K/W', 'PN-EN ISO 6946, 6.7.2.2–6.7.2.3', 'ISO6946']);
    r.steps.push(["R<sub>T</sub> = (R'<sub>T</sub> + R''<sub>T</sub>)/2 = " + F(RT, 3) + ' m²K/W; maks. błąd względny e = ' + F((Rup - Rlow) / (2 * RT) * 100, 1) + ' %', 'PN-EN ISO 6946, 6.7.2.1, 6.7.2.5', 'ISO6946']);
  } else r.steps.push(['R<sub>T</sub> = R<sub>si</sub> + ΣR<sub>i</sub> + R<sub>se</sub> = ' + F(RT, 3) + ' m²K/W', 'PN-EN ISO 6946, 6.7.1', 'ISO6946']);
  r.steps.push(['U = 1/R<sub>T</sub>' + (dU ? ' + ΔU' : '') + ' = 1/' + F(RT, 3) + (dU ? ' + ' + F(dU, 3) : '') + ' = ' + F(U, 3) + ' ≈ ' + F(r.Ur, 2) + ' W/(m²K)', 'PN-EN ISO 6946, 6.7, zał. F', 'ISO6946']);
  if (K && K.u) {
    r.Umax = K.u[tiCls(ti)];
    r.ok = r.Ur <= r.Umax + 1e-9;
    r.steps.push(['U<sub>c</sub> = ' + F(r.Ur, 2) + (r.ok ? ' ≤ ' : ' > ') + 'U<sub>c(max)</sub> = ' + F(r.Umax, 2) + ' W/(m²K) – ' + K.n + ', ' + TI_TXT[tiCls(ti)] + (r.ok ? ' – warunek spełniony' : ' – warunek NIESPEŁNIONY'), 'WT 2021, zał. 2, tabl. 1, poz. ' + K.poz, 'WT:U']);
  }
  if (K && K.note) r.warn.push(K.note.replace(/<[^>]+>/g, ''));
  if (inh.length && (Rup - Rlow) / (2 * RT) > 0.2) r.warn.push('Maksymalny błąd względny metody łączonej przekracza 20 % – zalecane obliczenie numeryczne (PN-EN ISO 10211).');
  return r;
}
Object.assign(EC, { uCalc, UK, UK_LIST, thOf, U_LAM: LAM });
})(typeof window !== 'undefined' ? window : globalThis);
