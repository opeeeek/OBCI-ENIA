/* =====================================================================
   ObciążeniaEC – mapy klimatyczne (warstwy mapy Polski)
   • strefy przemarzania gruntu h_z = 0,8 / 1,0 / 1,2 / 1,4 m (PN-81/B-03020, rys. 1)
   • izotermy T_max i T_min powietrza w cieniu (ZK do PN-EN 1991-1-5)
   UWAGA: obie mapy są REKONSTRUKCJĄ ORIENTACYJNĄ (granice stref przemarzania
   wyznaczone z opisów i przypisań miast; izotermy – wygładzone pole z punktów
   kontrolnych). Nie zastępują rysunków normowych – wartości dla działki należy
   sprawdzić na mapie z normy i w razie potrzeby wpisać ręcznie.
   ===================================================================== */
(function (root) {
'use strict';
const SVG = root.SVG, GEO = SVG.GEO, EC = root.EC;
const { mx, my, ilon, ilat, MAP_W, MAP_H } = SVG;
const K = GEO.K;
const f1 = v => v.toFixed(1);
const rp = r => r.map((p, i) => (i ? 'L' : 'M') + f1(mx(p[0])) + ' ' + f1(my(p[1]))).join('') + 'Z';
const pl = r => r.map((p, i) => (i ? 'L' : 'M') + f1(mx(p[0])) + ' ' + f1(my(p[1]))).join('');
function inRing(x, y, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const inPL = (lon, lat) => GEO.snow().some(f => inRing(lon, lat, f.rings[0]));
/* obrys kraju jako maska (suma stref śniegowych; obrys maski usuwa jasne szwy na styku kształtów) */
let CLIP = null;
const clipPaths = () => CLIP || (CLIP = GEO.snow().map(f => `<path fill="#fff" stroke="#fff" stroke-width="1.2" fill-rule="evenodd" d="${f.rings.map(rp).join('')}"/>`).join(''));
const masked = inner => `<mask id="@ID@" maskUnits="userSpaceOnUse" x="-60" y="-60" width="${MAP_W + 120}" height="${MAP_H + 120}">${clipPaths()}</mask><g mask="url(#@ID@)">${inner}</g>`;

/* ---------------- strefy przemarzania gruntu ----------------
   granice (lon, lat) z północy na południe; strefa IV (1,4 m) – na wschód od Kętrzyna przez Ełk do granicy państwa */
const B1 = [[17.3, 55.6], [17.2, 54.6], [16.95, 54.0], [16.7, 53.45], [16.55, 53.0], [16.6, 52.55], [16.75, 52.15], [16.95, 51.8], [17.35, 51.45], [17.65, 51.05], [18.05, 50.6], [18.15, 50.2], [18.3, 49.6], [18.4, 48.4]];
const B2 = [[19.5, 55.6], [19.6, 54.45], [19.75, 54.0], [20.05, 53.6], [20.5, 53.15], [21.1, 52.75], [21.6, 52.35], [22.0, 51.95], [22.25, 51.5], [22.3, 51.1], [22.25, 50.6], [22.15, 50.1], [21.95, 49.6], [21.8, 48.4]];
const Z14 = [[21.37, 55.6], [21.37, 54.08], [22.36, 53.83], [23.0, 53.72], [25.2, 53.6], [25.2, 55.6]];
const FZ = [
  { c: 'F08', hz: 0.8, n: 'I', P: [[12.5, 55.6]].concat(B1, [[12.5, 48.4]]) },
  { c: 'F10', hz: 1.0, n: 'II', P: B1.concat(B2.slice().reverse()) },
  { c: 'F12', hz: 1.2, n: 'III', P: B2.concat([[25.2, 48.4], [25.2, 55.6]]) },
  { c: 'F14', hz: 1.4, n: 'IV', P: Z14 }
];
function lonAt(B, lat) {
  for (let i = 0; i < B.length - 1; i++) { const a = B[i], b = B[i + 1]; if (lat <= a[1] && lat >= b[1]) return a[0] + (b[0] - a[0]) * (a[1] - lat) / (a[1] - b[1]); }
  return lat > B[0][1] ? B[0][0] : B[B.length - 1][0];
}
/* strefa przemarzania w punkcie: { hz [m], zone 'I'…'IV', code } lub null poza Polską */
function frostAt(lon, lat) {
  if (!isFinite(lon) || !isFinite(lat) || !inPL(lon, lat)) return null;
  const z = inRing(lon, lat, Z14) ? FZ[3] : lon < lonAt(B1, lat) ? FZ[0] : lon < lonAt(B2, lat) ? FZ[1] : FZ[2];
  return { hz: z.hz, zone: z.n, code: z.c };
}
const frostLayer = {
  name: 'Strefy przemarzania gruntu (orientacyjnie)',
  svg: () => masked(`${FZ.map(z => `<path class="zf z${z.c}" d="${rp(z.P)}"/>`).join('')}<path class="fzb" d="${pl(B1)}${pl(B2)}${pl(Z14.slice(0, 5))}"/>`),
  leg: () => FZ.map(z => `<span class="lg"><i class="z${z.c}"></i>${z.n}: h<sub>z</sub> = ${EC.F(z.hz, 1)} m</span>`).join('')
};

/* ---------------- izotermy T_max, T_min ----------------
   punkty kontrolne [lon, lat, T_max, T_min] – wartości dla terenów nizinnych (bez poprawki wysokościowej) */
const TP = [
  [14.25, 53.91, 34, -24], [15.58, 54.18, 33, -25], [17.55, 54.75, 32, -25], [18.8, 54.6, 32, -22], [18.65, 54.35, 34, -26], [19.4, 54.16, 35, -28],
  [14.55, 53.43, 37, -26], [16.18, 54.19, 34, -27], [17.03, 54.46, 34, -27], [20.49, 53.78, 35, -32], [22.93, 54.1, 34, -36], [23.17, 53.13, 35, -34], [22.36, 53.83, 34, -34],
  [15.23, 52.73, 37, -28], [16.93, 52.41, 37, -29], [18.0, 53.12, 36, -30], [18.6, 53.01, 36, -30], [21.01, 52.23, 36, -31], [19.46, 51.76, 36, -30], [22.27, 52.17, 35, -33], [23.13, 52.03, 35, -34],
  [15.51, 51.94, 38, -27], [17.04, 51.11, 38, -28], [16.16, 51.21, 38, -27], [17.93, 50.67, 37, -28], [18.09, 51.76, 37, -29], [16.57, 51.84, 38, -28],
  [19.02, 50.26, 36, -29], [19.94, 50.06, 36, -31], [20.63, 50.87, 35, -31], [22.57, 51.25, 35, -33], [22.0, 50.04, 36, -31], [22.77, 49.78, 35, -32], [20.99, 50.01, 36, -31], [21.75, 50.68, 36, -31], [23.25, 50.72, 35, -34], [23.47, 51.14, 35, -34],
  [15.74, 50.9, 37, -29], [16.65, 50.43, 37, -30], [19.04, 49.82, 36, -29], [20.69, 49.62, 36, -31], [19.95, 49.3, 35, -33], [21.77, 49.69, 36, -31], [22.6, 49.43, 35, -33],
  [20.0, 52.9, 36, -30], [21.6, 53.5, 35, -32], [18.5, 52.0, 37, -29], [21.9, 51.7, 35, -32], [14.7, 52.2, 37, -27], [15.5, 51.3, 38, -27]
];
const SIG2 = 2 * 0.55 * 0.55;
function field(lon, lat, k) {
  let s = 0, w = 0;
  for (const p of TP) { const dx = (lon - p[0]) * K, dy = lat - p[1]; const ww = Math.exp(-(dx * dx + dy * dy) / SIG2) + 1e-12; s += ww * p[k]; w += ww; }
  return s / w;
}
/* T_max, T_min w punkcie (zaokrąglone do 0,5 °C) lub null poza Polską */
function tAt(lon, lat) {
  if (!isFinite(lon) || !isFinite(lat) || !inPL(lon, lat)) return null;
  const r = v => Math.round(v * 2) / 2;
  return { Tmax: r(field(lon, lat, 2)), Tmin: r(field(lon, lat, 3)) };
}
/* kontury metodą marching squares na siatce z obramowaniem (wszystkie izolinie zamknięte) */
function grid(k, sg) {
  const h = 6, x0 = -36, y0 = -36, nx = Math.ceil((MAP_W + 72) / h) + 1, ny = Math.ceil((MAP_H + 72) / h) + 1;
  const V = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) ? -1e9 : sg * field(ilon(x0 + i * h), ilat(y0 + j * h), k);
  return { V, nx, ny, x0, y0, h };
}
function loops(G, L) {
  const { V, nx, ny, x0, y0, h } = G;
  const P = new Map(), adj = new Map();
  const at = (i, j) => V[j * nx + i];
  const pH = (i, j) => { const k = 'h' + i + '_' + j; if (!P.has(k)) { const a = at(i, j), b = at(i + 1, j); P.set(k, [x0 + (i + (L - a) / (b - a)) * h, y0 + j * h]); } return k; };
  const pV = (i, j) => { const k = 'v' + i + '_' + j; if (!P.has(k)) { const a = at(i, j), b = at(i, j + 1); P.set(k, [x0 + i * h, y0 + (j + (L - a) / (b - a)) * h]); } return k; };
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); adj.get(b).push(a); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    const cs = (a >= L ? 8 : 0) | (b >= L ? 4 : 0) | (c >= L ? 2 : 0) | (d >= L ? 1 : 0);
    if (cs === 0 || cs === 15) continue;
    const T = () => pH(i, j), B = () => pH(i, j + 1), Lf = () => pV(i, j), Rt = () => pV(i + 1, j);
    switch (cs) {
      case 1: case 14: link(Lf(), B()); break;
      case 2: case 13: link(B(), Rt()); break;
      case 3: case 12: link(Lf(), Rt()); break;
      case 4: case 11: link(T(), Rt()); break;
      case 6: case 9: link(T(), B()); break;
      case 7: case 8: link(Lf(), T()); break;
      default: {
        const ctr = (a + b + c + d) / 4 >= L;
        if ((cs === 5) === ctr) { link(Lf(), T()); link(Rt(), B()); } else { link(T(), Rt()); link(B(), Lf()); }
      }
    }
  }
  const out = [], seen = new Set();
  adj.forEach((_, s) => {
    if (seen.has(s)) return;
    const loop = []; let prev = null, cur = s;
    while (cur && !seen.has(cur)) { seen.add(cur); loop.push(P.get(cur)); const nb = adj.get(cur); const nx2 = nb[0] !== prev && !seen.has(nb[0]) ? nb[0] : nb[1] !== prev && !seen.has(nb[1]) ? nb[1] : null; prev = cur; cur = nx2; }
    if (loop.length > 2) out.push(loop);
  });
  return out;
}
const lp = Q => Q.map((p, i) => (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1])).join('') + 'Z';
const ISO = {
  tmax: { k: 2, sg: 1, levels: [33, 34, 35, 36, 37, 38], cls: 'tx', name: 'Izotermy T<sub>max</sub>', lab: v => v + '°' },
  tmin: { k: 3, sg: -1, levels: [24, 26, 28, 30, 32, 34, 36], cls: 'tn', name: 'Izotermy T<sub>min</sub>', lab: v => '−' + v + '°' }
};
const OP0 = 0.05, OPS = 0.12;
function isoLayer(key) {
  const D = ISO[key];
  return {
    name: D.name.replace(/<[^>]+>/g, '') + ' (orientacyjnie)',
    svg: () => {
      const G = grid(D.k, D.sg);
      let fill = `<rect x="-60" y="-60" width="${MAP_W + 120}" height="${MAP_H + 120}" class="isf ${D.cls}" style="fill-opacity:${OP0}"/>`, lines = '', labs = '';
      D.levels.forEach(L => {
        const ls = loops(G, L); if (!ls.length) return;
        const d = ls.map(lp).join('');
        fill += `<path class="isf ${D.cls}" fill-rule="evenodd" d="${d}" style="fill-opacity:${OPS}"/>`;
        lines += `<path class="isl" d="${d}"/>`;
        ls.forEach(Q => {
          if (Q.length < 24) return;
          const ins = [];
          for (let i = 0; i < Q.length; i += 6) { const p = Q[i]; if (inPL(ilon(p[0]), ilat(p[1]))) ins.push(p); }
          if (ins.length < 4) return;
          const p = ins[Math.floor(ins.length / 2)];
          labs += `<text x="${f1(p[0])}" y="${f1(p[1] + 3.5)}" text-anchor="middle">${D.lab(L)}</text>`;
        });
      });
      return masked(fill + lines) + `<g class="isv">${labs}</g>`;
    },
    leg: () => {
      const op = n => (1 - (1 - OP0) * Math.pow(1 - OPS, n)).toFixed(3);
      const col = D.cls === 'tx' ? 'var(--press)' : 'var(--suct)';
      const t = D.cls === 'tx' ? ['< 33'].concat(D.levels.map((v, i) => (i < D.levels.length - 1 ? v + '–' + D.levels[i + 1] : '≥ ' + v))) : ['> −24'].concat(D.levels.map((v, i) => (i < D.levels.length - 1 ? '−' + v + '…−' + D.levels[i + 1] : '≤ −' + v)));
      return t.map((s, i) => `<span class="lg"><i style="background:${col};opacity:${op(i)}"></i>${s}</span>`).join('') + '<span class="lg">°C</span>';
    }
  };
}
SVG.MAP_EXT.frost = frostLayer;
SVG.MAP_EXT.tmax = isoLayer('tmax');
SVG.MAP_EXT.tmin = isoLayer('tmin');
root.CLIM = { frostAt, tAt, field, FZ };
})(typeof window !== 'undefined' ? window : globalThis);
