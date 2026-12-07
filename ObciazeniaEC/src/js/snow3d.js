/* =====================================================================
   ObciążeniaEC – schematy śniegu 3D (aksonometria, obracane jak wiatr)
   dachy jedno-, dwu-, wielospadowe, walcowe, przy wyższej budowli, zaspa
   przy attyce, nawis, bariera przeciwśnieżna. Warstwa śniegu jako bryła na
   połaci – wysokość ∝ μ (wspólna skala wszystkich przypadków pozycji),
   barwa wg μ; opisy μ i s = μ·C_e·C_t·s_k. Wymiary budynku umowne, chyba
   że dane pozycji je określają (dach walcowy, wyższa budowla, attyka).
   ===================================================================== */
(function (root) {
'use strict';
const EC = root.EC, SVG = root.SVG, V3 = SVG.v3d;
const { F, isNum, rad, num } = EC;
const esc = SVG.esc, strip = SVG.strip;
const fx = v => v.toFixed(1);
const AZ0 = -58;                     // widok domyślny – od strony szczytu (przekrój dachu widoczny, Y w prawo jak na przekrojach 2D)
/* indeks dolny w napisie SVG: b_s + dalszy tekst */
const sub = (b, s, rest) => `${b}<tspan dy="3" font-size="9">${s}</tspan><tspan dy="-3">${rest || ''}</tspan>`;
/* barwa warstwy śniegu wg μ/μ_max (jasnoniebieska → niebieska) */
const C0 = [222, 238, 252], C1 = [70, 132, 204];
function snowFill(t) {
  t = Math.min(Math.max(t, 0), 1);
  const c = C0.map((v, i) => Math.round(v + (C1[i] - v) * t));
  return `fill="rgb(${c.join(',')})" fill-opacity="0.92"`;
}
function legend(y, mumax, caption) {
  let s = `<defs><linearGradient id="s3lg" x1="0" x2="1"><stop offset="0" stop-color="rgb(${C0.join(',')})"/><stop offset="1" stop-color="rgb(${C1.join(',')})"/></linearGradient></defs>`;
  s += `<text x="8" y="${fx(y + 11)}" class="t2" style="font-size:11.5px">μ = 0</text><rect x="52" y="${fx(y + 1)}" width="110" height="12" rx="2" fill="url(#s3lg)"/><text x="168" y="${fx(y + 11)}" class="t2" style="font-size:11.5px">${F(mumax, 2)}</text>`;
  if (caption) s += `<text x="214" y="${fx(y + 11)}" class="t2" style="font-size:11.5px">${caption}</text>`;
  return s;
}

/* ---------- budynek o przekroju dachu prof [[Y, z], …] (Y rosnąco), wyciągnięty wzdłuż X na długość L ---------- */
function building(sc, L, prof, o) {
  o = o || {};
  const Ya = prof[0][0], Yb = prof[prof.length - 1][0], inner = [L / 2, (Ya + Yb) / 2, 0.3 * Math.min(...prof.map(p => p[1]))];
  /* szczyty X = 0 i X = L */
  [0, L].forEach(X => sc.face([[X, Ya, 0], [X, Yb, 0]].concat(prof.slice().reverse().map(p => [X, p[0], p[1]])), [], { inner, grp: 0 }));
  /* ściany podłużne */
  if (!o.skipYa) sc.face([[0, Ya, 0], [L, Ya, 0], [L, Ya, prof[0][1]], [0, Ya, prof[0][1]]], [], { inner, grp: 0 });
  if (!o.skipYb) sc.face([[0, Yb, 0], [L, Yb, 0], [L, Yb, prof[prof.length - 1][1]], [0, Yb, prof[prof.length - 1][1]]], [], { inner, grp: 0 });
  /* połacie */
  for (let i = 0; i < prof.length - 1; i++) {
    const a = prof[i], b = prof[i + 1];
    sc.face([[0, a[0], a[1]], [L, a[0], a[1]], [L, b[0], b[1]], [0, b[0], b[1]]], [], { inner: [L / 2, (a[0] + b[0]) / 2, -1e3], grp: 0 });
  }
}
/* prostopadłościan */
function box(sc, X0, X1, Y0, Y1, Z0, Z1, skip, o) {
  skip = skip || {};
  const inner = [(X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2];
  const f = (P, k) => { if (!skip[k]) sc.face(P, [], Object.assign({ inner }, o)); };
  f([[X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]], 'y0');
  f([[X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]], 'y1');
  f([[X0, Y0, Z0], [X0, Y1, Z0], [X0, Y1, Z1], [X0, Y0, Z1]], 'x0');
  f([[X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X1, Y0, Z1]], 'x1');
  f([[X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]], 'z1');
}
/* rzędna dachu z przekroju (interpolacja liniowa) */
const zOf = (prof, Y) => {
  if (Y <= prof[0][0]) return prof[0][1];
  for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; if (Y <= b[0] + 1e-9) return a[1] + (b[1] - a[1]) * (Y - a[0]) / Math.max(b[0] - a[0], 1e-9); }
  return prof[prof.length - 1][1];
};

/* ---------- warstwa śniegu: segmenty [{Y0, Y1, m0, m1}] na dachu prof; T – wysokość dla μ_max ---------- */
function snowBody(sc, L, prof, segs, mumax, T, K, o) {
  o = o || {};
  const th = m => Math.max(m, 0) / mumax * T;
  const labs = [];
  segs.forEach((g, gi) => {
    if (g.Y1 - g.Y0 < 1e-6 || (g.m0 <= 1e-6 && g.m1 <= 1e-6)) return;
    const mAt = Y => g.m0 + (g.m1 - g.m0) * (Y - g.Y0) / (g.Y1 - g.Y0);
    const nodes = [g.Y0].concat(prof.map(p => p[0]).filter(Y => Y > g.Y0 + 1e-6 && Y < g.Y1 - 1e-6), [g.Y1]);
    for (let i = 0; i < nodes.length - 1; i++) {
      const ya = nodes[i], yb = nodes[i + 1], za = zOf(prof, ya), zb = zOf(prof, yb), ta = th(mAt(ya)), tb = th(mAt(yb));
      if (ta < 1e-6 && tb < 1e-6) continue;
      const fill = snowFill((mAt(ya) + mAt(yb)) / 2 / mumax), inner = [L / 2, (ya + yb) / 2, (za + zb) / 2 + (ta + tb) / 4];
      const so = { inner, fill, ecls: 'w3se' };
      sc.face([[0, ya, za + ta], [L, ya, za + ta], [L, yb, zb + tb], [0, yb, zb + tb]], [], { inner: [L / 2, (ya + yb) / 2, -1e3], fill, ecls: 'w3se', zk: gi });
      [0, L].forEach(X => sc.face([[X, ya, za], [X, yb, zb], [X, yb, zb + tb], [X, ya, za + ta]], [], so));
    }
    /* uskoki warstwy na końcach segmentu (względem sąsiada) */
    [[g.Y0, g.m0, -1], [g.Y1, g.m1, 1]].forEach(([Y, m, sd]) => {
      if (sd < 0 && o.noStep0 && gi === 0) return;      // przy ścianie wyższej budowli / attyce
      const nb = segs.find((h, hi) => hi !== gi && (sd < 0 ? Math.abs(h.Y1 - Y) < 1e-6 : Math.abs(h.Y0 - Y) < 1e-6));
      const tn = nb ? th(sd < 0 ? nb.m1 : nb.m0) : 0, ts = th(m), z = zOf(prof, Y);
      if (ts <= tn + 1e-6) return;
      sc.face([[0, Y, z + tn], [L, Y, z + tn], [L, Y, z + ts], [0, Y, z + ts]], [], { inner: [L / 2, Y - sd * 0.01, z + (tn + ts) / 2], fill: snowFill(m / mumax), ecls: 'w3se' });
    });
    /* opisy μ i s: wartość stała – w środku segmentu; zmienna – na końcach (napis do wnętrza segmentu) */
    const put = (Y, m, side) => {
      const ex = labs.find(l => Math.abs(l.Y - Y) < 1e-6);
      if (ex && Math.abs(ex.m - m) < 1e-6) { ex.side = 0; return; }
      labs.push({ Y, m, side, z: zOf(prof, Y) + th(m) });
    };
    if (Math.abs(g.m0 - g.m1) < 1e-6) put((g.Y0 + g.Y1) / 2, g.m0, 0);
    else { if (g.m0 > 1e-6) put(g.Y0, g.m0, 1); if (g.m1 > 1e-6) put(g.Y1, g.m1, -1); }
  });
  if (o.nolab) return;
  const Xl = o.Xl != null ? o.Xl : 0;
  /* każda wartość μ opisana raz (pierwsze wystąpienie) */
  const ord = labs.slice().sort((a, b) => (a.side ? 1 : 0) - (b.side ? 1 : 0));
  const sel = ord.filter((l, i) => ord.findIndex(q => Math.abs(q.m - l.m) < 0.005) === i);
  /* rozmieszczenie opisów na rysunku: kolejne nachodzące na wcześniejsze przesuwane w górę (z linią odniesienia) */
  sc.items.push({ g: 9, d: -1e12, pts: sel.map(l => [Xl, l.Y, l.z]), tx: true, draw: T => {
    const placed = [], ts = sc.ts || 1;
    let out = '';
    sel.forEach(l => {
      const p = [Xl, l.Y, l.z], s0 = T(p), s1 = T([Xl, l.Y + 1, l.z]), ddx = s1[0] - s0[0];
      const t1 = 'μ = ' + F(l.m, 2), t2 = F(l.m * K, 3) + ' kN/m²', w = (Math.max(t1.length * 8.2, t2.length * 7.4) + 6) * ts, hh = 32 * ts;
      let an = 'middle', dx = 0;
      if (l.side && Math.abs(ddx) > 0.5) { const right = (ddx > 0) === (l.side > 0); an = right ? 'start' : 'end'; dx = right ? 5 : -5; }
      const x = s0[0] + dx, xl = an === 'start' ? x : an === 'end' ? x - w : x - w / 2;
      let y = s0[1] - 8;                                   // dolna krawędź bloku opisu
      for (let it = 0; it < 12; it++) {
        const hit = placed.find(b => xl < b.x1 && xl + w > b.x0 && y - hh < b.y1 && y > b.y0);
        if (!hit) break;
        y = hit.y0 - 2;
      }
      placed.push({ x0: xl, x1: xl + w, y0: y - hh, y1: y });
      if (s0[1] - 8 - y > 4) out += `<line x1="${fx(s0[0])}" y1="${fx(s0[1] - 2)}" x2="${fx(x)}" y2="${fx(y + 2)}" class="s3ld"/><circle cx="${fx(s0[0])}" cy="${fx(s0[1] - 2)}" r="${fx(2.2 * ts)}" class="w3ldd"/>`;
      out += `<text x="${fx(x)}" y="${fx(y - 16 * ts)}" text-anchor="${an}" class="zl s3l">${t1}</text><text x="${fx(x)}" y="${fx(y - 1)}" text-anchor="${an}" class="zv s3v">${t2}</text>`;
    });
    return out;
  } });
}

/* ---------- geometria dachów: przekrój prof i odwzorowanie f (0…1 w poprzek dachu) → Y ---------- */
const tn = a => Math.tan(rad(Math.min(Math.max(a || 0, 0), 72)));
function geom(c, r) {
  const d = r.diag || {}, sh = d.shape || c.type;
  if (sh === 'mono') {
    const B = 8, he = 3, dz = B * tn(d.a1);
    return { L: 12, prof: [[0, he], [B, he + dz]], map: f => f * B, ang: [[B / 2, 'α = ' + F(d.a1 || 0, 1) + '°']] };
  }
  if (sh === 'duo') {
    const B = 10, he = 3, t1 = tn(d.a1), t2 = tn(d.a2);
    const Yr = t1 + t2 > 0 ? B * t2 / (t1 + t2) : B / 2, dz = t1 + t2 > 0 ? B * t1 * t2 / (t1 + t2) : 0;
    return { L: 14, prof: [[0, he], [Yr, he + dz], [B, he]], map: f => (f <= 0.5 ? Yr * f / 0.5 : Yr + (B - Yr) * (f - 0.5) / 0.5),
      ang: [[Yr / 2, sub('α', '1', ' = ' + F(d.a1 || 0, 1) + '°')], [(Yr + B) / 2, sub('α', '2', ' = ' + F(d.a2 || 0, 1) + '°')]] };
  }
  if (sh === 'multi') {
    const Bs = 8, he = 3.5, t1 = tn(d.a1), t2 = tn(d.a2);
    const Yr = t1 + t2 > 0 ? Bs * t2 / (t1 + t2) : Bs / 2, dz = t1 + t2 > 0 ? Bs * t1 * t2 / (t1 + t2) : 0;
    const P = [0, Yr, Bs, Bs + Yr, 2 * Bs];
    return { L: 14, prof: [[0, he], [Yr, he + dz], [Bs, he], [Bs + Yr, he + dz], [2 * Bs, he]], map: f => { const i = Math.min(Math.floor(f / 0.25), 3), t = (f - i * 0.25) / 0.25; return P[i] + (P[i + 1] - P[i]) * t; },
      ang: [[Yr / 2, sub('α', '1')], [(Yr + Bs) / 2, sub('α', '2')], [Bs + Yr / 2, sub('α', '1')], [(Bs + Yr + 2 * Bs) / 2, sub('α', '2')]], valley: Bs };
  }
  if (sh === 'cyl') {
    const b = Math.max(num(d.b, 10), 1), h = Math.min(Math.max(num(d.h, 2), 0), b / 2), he = Math.max(3, 0.28 * b);
    const prof = [];
    if (h <= 1e-6) prof.push([0, he], [b, he]);
    else {
      const R = (b * b / 4 + h * h) / (2 * h), zc = he + h - R;
      for (let i = 0; i <= 24; i++) { const Y = b * i / 24, u = Y - b / 2; prof.push([Y, zc + Math.sqrt(Math.max(R * R - u * u, 0))]); }
    }
    return { L: Math.max(1.2 * b, 8), prof, map: f => f * b, dims: { b, h, he } };
  }
  if (sh === 'tall') {
    const h = Math.max(num(c.h, 4), 0.3), b1 = Math.max(num(c.b1, 8), 1), b2 = Math.max(num(c.b2, 12), 1), Hl = 4;
    return { L: Math.max(0.7 * (b1 + b2), 10), prof: [[b1, Hl], [b1 + b2, Hl]], map: f => b1 + f * b2, tall: { h, b1, b2, Hl }, noStep0: true };
  }
  if (sh === 'obst') {
    const h = Math.max(num(c.h, 1), 0.1), Lr = Math.max(num(c.L, 20), 2), Hb = 5, tw = Math.max(0.025 * Lr, 0.3);
    return { L: Math.min(Math.max(0.7 * Lr, 10), 30), prof: [[0, Hb], [Lr, Hb]], map: f => f * Lr, obst: { h, Lr, Hb, tw }, noStep0: true };
  }
  return null;
}

/* ---------- dachy z przypadkami rozkładu μ ---------- */
function roofCase(c, r, V, ci, K) {
  const g = geom(c, r); if (!g) return null;
  const cases = r.cases || []; if (!cases.length) return null;
  const cs = cases[Math.min(Math.max(ci | 0, 0), cases.length - 1)];
  let mumax = 0; cases.forEach(q => q.segs.forEach(s => { mumax = Math.max(mumax, num(s.v0, 0), num(s.v1, 0)); }));
  if (mumax <= 0) mumax = 1;
  const Ya = g.tall ? 0 : g.obst ? -g.obst.tw : g.prof[0][0], Yb = g.prof[g.prof.length - 1][0];
  const Bw = Yb - Ya, span = Math.max(Bw, g.L, 6);
  let T = Math.max(0.17 * Math.max(Bw, 8), 0.9);
  if (g.tall) T = Math.min(T, g.tall.h);                                   // zaspa nie wyżej niż wyższa budowla
  if (g.obst) T = Math.max(g.obst.h, 0.05 * Bw);                           // μ₂ = γ·h/s_k → wysokość zaspy ≈ h
  const sc = V3.scene(c.id, {}, 1, '', V);
  sc.ground([[-0.1 * span, Ya - 0.12 * span, 0], [g.L + 0.1 * span, Ya - 0.12 * span, 0], [g.L + 0.1 * span, Yb + 0.12 * span, 0], [-0.1 * span, Yb + 0.12 * span, 0]]);
  if (g.tall) {
    const { h, b1, b2, Hl } = g.tall;
    box(sc, 0, g.L, 0, b1, 0, Hl + h, { y1: true });
    sc.face([[0, b1, Hl], [g.L, b1, Hl], [g.L, b1, Hl + h], [0, b1, Hl + h]], [], { inner: [g.L / 2, b1 / 2, Hl] });
    building(sc, g.L, g.prof, { skipYa: true });
    const eX = V.VIEW[0] > 0 ? 0 : g.L;
    sc.etext([eX, 0, Hl + h], [eX, b1, Hl + h], [0, 0, 1], sub('b', '1', ' = ' + F(b1, 2) + ' m'));
    sc.etext([eX, b1, 0], [eX, b1 + b2, 0], [0, 0, -1], sub('b', '2', ' = ' + F(b2, 2) + ' m'));
    sc.dimZ([eX, b1 - 0.02, 0], Hl, Hl + h, 'h = ' + F(h, 2) + ' m', 'l');
    sc.text([g.L / 2, b1 / 2, Hl + h], 'wyższa budowla', 'elab', 'middle', 0, -6);
  } else if (g.obst) {
    const { h, Lr, Hb, tw } = g.obst;
    building(sc, g.L, [[-tw, Hb], [Lr, Hb]]);
    box(sc, 0, g.L, -tw, 0, Hb, Hb + h);
    const eX = V.VIEW[0] > 0 ? 0 : g.L;
    sc.dimZ([eX, -tw, 0], Hb, Hb + h, 'h = ' + F(h, 2) + ' m', 'l');
    sc.etext([eX, 0, 0], [eX, Lr, 0], [0, 0, -1], 'L = ' + F(Lr, 2) + ' m');
    if (isNum(r.ls)) sc.etext([eX, 0, Hb], [eX, Math.min(r.ls, Lr), Hb], [0, 0, 1], sub('l', 's', ' = ' + F(r.ls, 2) + ' m'));
    sc.text([g.L / 2, -tw / 2, Hb + h], 'attyka', 'elab', 'middle', 0, -8);
  } else {
    building(sc, g.L, g.prof);
    const eX = V.VIEW[0] > 0 ? 0 : g.L;
    (g.ang || []).forEach(([Y, t]) => sc.text([eX, Y, zOf(g.prof, Y)], t, 'elab', 'middle', 0, 16));
    if (g.dims) {
      sc.etext([eX, 0, 0], [eX, g.dims.b, 0], [0, 0, -1], 'b = ' + F(g.dims.b, 2) + ' m');
      sc.dimZ([eX, g.dims.b / 2, 0], g.dims.he, g.dims.he + g.dims.h, 'h = ' + F(g.dims.h, 2) + ' m', 'r');
    }
    if (g.valley) sc.text([eX, g.valley, zOf(g.prof, g.valley)], 'kosz', 'elab', 'middle', 0, 16);
  }
  const segs = cs.segs.map(s => ({ Y0: g.map(num(s.x0, 0)), Y1: g.map(num(s.x1, 1)), m0: num(s.v0, 0), m1: num(s.v1, 0) })).sort((a, b) => a.Y0 - b.Y0);
  snowBody(sc, g.L, g.prof, segs, mumax, T, K, { noStep0: g.noStep0, Xl: V.VIEW[0] > 0 ? 0 : g.L });
  const ttl = 'Widok 3D – ' + esc(strip(cs.label));
  return V3.mk(sc, { title: ttl, mumax, legendFn: (y, m, cap) => legend(y, mumax, cap), caption: 'wysokość warstwy ∝ μ · s = μ·C<tspan dy="3" font-size="8">e</tspan><tspan dy="-3">·C</tspan><tspan dy="3" font-size="8">t</tspan><tspan dy="-3">·s</tspan><tspan dy="3" font-size="8">k</tspan><tspan dy="-3"> = μ·' + F(K, 3) + ' kN/m² (na m² rzutu)</tspan>',
    note: (g.tall || g.obst || g.dims) ? 'kształt poglądowy; długość budynku umowna' : 'kształt poglądowy; wymiary budynku umowne' });
}

/* ---------- nawis śnieżny na krawędzi dachu ---------- */
function overhang(c, r, V, K) {
  const B = 8, L = 12, he = 3, dz = B * tn(10), prof = [[0, he], [B, he + dz]];
  const se = (r.vals.find(v => v.key === 'se') || {}).v || 0;
  const Tv = 0.55, rr = 0.55, fillM = 0.45;
  const sc = V3.scene(c.id, {}, 1, '', V), span = 14;
  sc.ground([[-0.1 * span, -0.2 * span, 0], [L + 0.1 * span, -0.2 * span, 0], [L + 0.1 * span, B + 0.12 * span, 0], [-0.1 * span, B + 0.12 * span, 0]]);
  building(sc, L, prof);
  snowBody(sc, L, prof, [{ Y0: 0, Y1: B, m0: fillM, m1: fillM }], 1, Tv / fillM, 0, { nolab: true });
  /* nawis – walec wieloboczny wzdłuż okapu */
  const Yc = -rr * 0.55, zc = he + Tv - rr * 0.95, N = 10, ring = [];
  for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N; ring.push([Yc + rr * Math.cos(a), zc + rr * Math.sin(a) * 0.9]); }
  const inner = [L / 2, Yc, zc], fill = snowFill(0.75);
  for (let i = 0; i < N; i++) { const a = ring[i], b = ring[(i + 1) % N]; sc.face([[0, a[0], a[1]], [L, a[0], a[1]], [L, b[0], b[1]], [0, b[0], b[1]]], [], { inner, fill, ecls: 'w3se' }); }
  [0, L].forEach(X => sc.face(ring.map(p => [X, p[0], p[1]]), [], { inner, fill, ecls: 'w3se' }));
  [0.3, 0.7].forEach(f => sc.arrow([f * L, Yc, zc + rr + 2.4], [f * L, Yc, zc + rr + 0.15], 'w3f2', -2e9));
  sc.text([0.3 * L, Yc, zc + rr + 2.4], sub('s', 'e', ' = ' + F(se, 3) + ' kN/m'), 'wlab', 'middle', 0, -8);
  const eX = V.VIEW[0] > 0 ? 0 : L;
  sc.text([eX, B * 0.6, zOf(prof, B * 0.6) + Tv], 'warstwa śniegu d', 'elab', 'middle', 0, -8);
  return V3.mk(sc, { title: 'Widok 3D – nawis śnieżny na krawędzi dachu', legend: false, caption: sub('s', 'e', ' = k·s²/γ – obciążenie liniowe krawędzi dachu (okapu), dodatkowe do obciążenia połaci; kształt poglądowy') });
}

/* ---------- bariera przeciwśnieżna ---------- */
function guard(c, r, V, K) {
  const a = Math.min(Math.max(num(c.a1, 30), 5), 70), b = Math.max(num(c.b, 3), 0.5), yb = 1.0, B = yb + b, L = Math.max(8, 1.6 * B), he = 3, t = Math.tan(rad(a));
  const prof = [[0, he], [B, he + B * t]];
  const Fs = (r.vals.find(v => v.key === 'Fs') || {}).v || 0;
  const span = Math.max(B, L, he + B * t);
  const sc = V3.scene(c.id, {}, 1, '', V);
  sc.ground([[-0.1 * span, -0.12 * span, 0], [L + 0.1 * span, -0.12 * span, 0], [L + 0.1 * span, B + 0.12 * span, 0], [-0.1 * span, B + 0.12 * span, 0]]);
  building(sc, L, prof);
  const Tv = Math.max(0.12 * B, 0.4);
  snowBody(sc, L, prof, [{ Y0: yb, Y1: B, m0: 0.45, m1: 0.45 }], 1, Tv / 0.45, 0, { nolab: true });
  /* bariera – płyta prostopadła do połaci */
  const hb = Math.max(Tv * 1.1, 0.35), ny = -Math.sin(rad(a)), nz = Math.cos(rad(a)), z0 = zOf(prof, yb);
  sc.face([[0, yb, z0], [L, yb, z0], [L, yb + ny * hb, z0 + nz * hb], [0, yb + ny * hb, z0 + nz * hb]], [], { two: true, cls: 'w3f w3gd', bias: -0.01 });
  /* siła F_s wzdłuż połaci */
  const Ys = yb + 0.75 * b, Ye = yb + 0.12;
  [0.3, 0.7].forEach(f => sc.arrow([f * L, Ys, zOf(prof, Ys) + Tv + 0.25], [f * L, Ye, zOf(prof, Ye) + Tv + 0.25], 'w3f2', -2e9));
  sc.text([0.3 * L, Ys, zOf(prof, Ys) + Tv + 0.25], sub('F', 's', ' = ' + F(Fs, 3) + ' kN/m'), 'wlab', 'middle', 0, -10);
  const eX = V.VIEW[0] > 0 ? 0 : L;
  sc.etext([eX, yb, 0], [eX, B, 0], [0, 0, -1], 'b = ' + F(b, 2) + ' m (rzut)');
  sc.text([eX, yb / 2 + B / 2, zOf(prof, yb / 2 + B / 2)], 'α = ' + F(a, 1) + '°', 'elab', 'middle', 0, 18);
  sc.text([L / 2, yb, z0 + nz * hb], 'bariera', 'elab', 'middle', 0, -8);
  return V3.mk(sc, { title: 'Widok 3D – bariera przeciwśnieżna, ' + sub('F', 's', ' = s·b·sin α'), legend: false, caption: 'siła na barierę ' + sub('F', 's', ' [kN/m] – wzdłuż połaci; kształt poglądowy') });
}

/* wejście: c – pozycja, r – wyniki, view – {da, el, z, px, py}, o – {k: C_e·C_t·s_k, ci: nr przypadku} */
function snow3d(c, r, view, o) {
  if (!c || !r) return '';
  view = view || {}; o = o || {};
  try {
    const K = isNum(o.k) ? o.k : 1, sh = (r.diag && r.diag.shape) || c.type;
    const build = V => (sh === 'over' ? overhang(c, r, V, K) : sh === 'guard' ? guard(c, r, V, K) : roofCase(c, r, V, o.ci, K));
    let da = isNum(view.da) ? view.da : 0, el = isNum(view.el) ? view.el : V3.EL0;
    if (view.auto) ({ da, el } = V3.bestView(build, AZ0, V3.EL0));
    const part = build(V3.mkView(AZ0 + da, Math.min(Math.max(el, V3.EL_MIN), V3.EL_MAX)));
    return part ? V3.render(part, part.o, view) : '';
  } catch (e) { if (root.console) console.error(e); }
  return '';
}
SVG.snow3d = snow3d;
SVG.snow3d.AZ0 = AZ0;
})(typeof window !== 'undefined' ? window : globalThis);
