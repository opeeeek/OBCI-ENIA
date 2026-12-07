/* =====================================================================
   ObciążeniaEC – schematy wiatru 3D (aksonometria)
   budynki (ściany, dachy płaskie, jedno-, dwu-, czterospadowe), wiaty,
   ściany wolnostojące / attyki, tablice, siły na element, tarcie.
   Strefy barwione wg w_net (parcie / ssanie) i klikane jak na rzucie
   (data-wz="idPozycji|klucz strefy"); strzałki – kierunek wiatru θ.
   Rysunek poglądowy: wymiary stref wg PN-EN 1991-1-4 (jak na rzucie).
   ===================================================================== */
(function (root) {
'use strict';
const EC = root.EC, SVG = root.SVG;
const { F, Fs, isNum, rad, num } = EC;
const esc = SVG.esc, strip = SVG.strip, HW = SVG.wind._h;
const W = 720;
const fx = v => v.toFixed(1);

/* ---------- rzutowanie: widok obracany – azymut az (od osi Y ku X) i wysokość el [°] ----------
   domyślnie z lewego przedniego narożnika, z góry (az = 32°, el = 26°) */
const AZ0 = 32, EL0 = 26, EL_MIN = 3, EL_MAX = 90;
const LIGHT = (() => { const l = [-0.35, -0.6, 1]; const n = Math.hypot(...l); return l.map(v => v / n); })();
function mkView(az, el) {
  const A = rad(az), E = rad(el), ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(E), se = Math.sin(E);
  const VIEW = [sa * ce, ca * ce, -se];                       // kierunek patrzenia (świat)
  return { az, el, VIEW, pr: p => [p[0] * ca - p[1] * sa, -((p[0] * sa + p[1] * ca) * se + p[2] * ce)], depth: p => p[0] * VIEW[0] + p[1] * VIEW[1] + p[2] * VIEW[2] };
}
const mk = (sc, o) => ({ sc, o });

/* ---------- wektory i wielokąty ---------- */
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cen = P => { const s = [0, 0, 0]; P.forEach(p => { s[0] += p[0]; s[1] += p[1]; s[2] += (p[2] || 0); }); return s.map(v => v / P.length); };
function newell(P) {
  const n = [0, 0, 0];
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  return n;
}
function dedupe(P) {
  const o = [];
  P.forEach(p => { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)) > 1e-7) o.push(p); });
  while (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1], (o[0][2] || 0) - (o[o.length - 1][2] || 0)) <= 1e-7) o.pop();
  return o;
}
function area2(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
/* środek ciężkości wielokąta 2D (dla zdegenerowanego – średnia wierzchołków) */
function cen2(Q) {
  let A = 0, x = 0, y = 0;
  for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length], cr = p[0] * q[1] - q[0] * p[1]; A += cr; x += (p[0] + q[0]) * cr; y += (p[1] + q[1]) * cr; }
  if (Math.abs(A) < 1e-9) return [Q.reduce((s, p) => s + p[0], 0) / Q.length, Q.reduce((s, p) => s + p[1], 0) / Q.length];
  return [x / (3 * A), y / (3 * A)];
}
/* otoczka wypukła punktów 2D (łańcuch monotoniczny) */
function hull2(pts) {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (P.length < 3) return P;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  P.forEach(p => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/* Sutherland–Hodgman: wielokąt S przycięty do wielokąta wypukłego C (2D) */
function clip(S, C) {
  const sg = area2(C) >= 0 ? 1 : -1;
  let out = S.slice();
  for (let i = 0; i < C.length && out.length; i++) {
    const a = C[i], b = C[(i + 1) % C.length];
    const side = p => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const inp = out; out = [];
    for (let j = 0; j < inp.length; j++) {
      const p = inp[j], q = inp[(j + 1) % inp.length], sp = side(p), sq = side(q), ip = sp >= -1e-9, iq = sq >= -1e-9;
      if (ip) out.push(p);
      if (ip !== iq) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  out = dedupe(out);
  return out.length >= 3 && Math.abs(area2(out)) > 1e-6 ? out : null;
}
function inPoly(p, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
  return c;
}

/* ---------- scena: elementy sortowane od najdalszych (malarz) ---------- */
function scene(id, rows, maxAbs, sel, V) {
  const items = [], VIEW = V.VIEW, depth = V.depth;
  const zoneTitle = (key, row) => `<title>${esc(key)}${row ? ': ' + Fs(row.max.w, 3) + ' / ' + Fs(row.min.w, 3) + ' kN/m²' : ''}</title>`;
  /* wartości strefy: t1 – miarodajna, t2 – obie (parcie / ssanie), gdy występują */
  const vfmt = row => { const v = HW.govVal(row), both = row.max.w > 0.0005 && row.min.w < -0.0005; return { t1: Fs(v, 2), t2: both ? Fs(row.max.w, 2) + ' / ' + Fs(row.min.w, 2) : Fs(v, 2) }; };
  const nlen = name => String(name).replace(/[₀₉₁₈]/g, '').length + (/[₀₉₁₈]/.test(name) ? 1.2 : 0);
  /* opis strefy: nazwa i wartość w polu strefy; gdy wartość się nie mieści – odnośnik (rozmieszczany po narysowaniu sceny) */
  function label(Q, row, name, key) {
    const ts = api.ts || 1, a = Math.abs(area2(Q));
    if (a < 3) return '';
    const [cx, cy] = cen2(Q);
    /* napis mieści się w strefie, gdy cały jego prostokąt leży w wielokącie */
    const fits = (y, w, up, dn) => [[cx - w / 2, y - up], [cx + w / 2, y - up], [cx - w / 2, y + dn], [cx + w / 2, y + dn]].every(pt => inPoly(pt, Q));
    const nm = HW.sub(name), nl = nlen(name), nw = nl * 11 + 4;
    const tx = (y, cl, t) => `<text x="${fx(cx)}" y="${fx(y)}" text-anchor="middle" class="${cl}" pointer-events="none">${t}</text>`;
    if (row) {
      const v = vfmt(row), cid = name + '|' + v.t1;
      if (a >= 120 * ts * ts && fits(cy - 2 * ts, nw * ts, 13 * ts, 3 * ts)) {
        const yv = cy + 14 * ts;
        const vt = fits(yv, (v.t2.length * 7.9 + 4) * ts, 11 * ts, 3 * ts) ? v.t2 : fits(yv, (v.t1.length * 7.9 + 4) * ts, 11 * ts, 3 * ts) ? v.t1 : '';
        if (vt) { api.inl.add(cid); return tx(cy - 2 * ts, 'zl', nm) + tx(yv, 'zv', vt); }
      }
      api.co.push({ id: cid, key, A: [cx, cy], area: a, nm, nl, vt: v.t2, hid: false });
    }
    if (fits(cy + 5 * ts, (nl * 9.5 + 2) * ts, 11 * ts, 3 * ts)) return tx(cy + 5 * ts, 'zl zl2', nm);
    if (fits(cy + 4 * ts, (nl * 7 + 1) * ts, 8 * ts, 2 * ts)) return tx(cy + 4 * ts, 'zl zl3', nm);
    return '';
  }
  /* strefy na niewidocznych ścianach (widok raportu): obrys linią przerywaną i odnośnik, o ile tej wartości nie opisano na widocznej części */
  function hidden(zs, T) {
    let s = '';
    zs.forEach(z => {
      if (z.lbl === false) return;
      const row = z.row || rows[z.key]; if (!row) return;
      const name = z.name || row.base || z.key, v = vfmt(row), cid = name + '|' + v.t1;
      if (api.inl.has(cid) || api.co.some(q => q.id === cid)) return;
      const Q = z.P.map(T), a = Math.abs(area2(Q)); if (a < 3) return;
      s += `<path d="M${Q.map(p => fx(p[0]) + ' ' + fx(p[1])).join('L')}Z" class="w3hz" pointer-events="none"/>`;
      api.co.push({ id: cid, key: z.key, A: cen2(Q), area: a, nm: HW.sub(name), nl: nlen(name), vt: v.t2, hid: true });
    });
    return s;
  }
  function badge(p, key) {
    const row = rows[key], on = sel === key ? ' wzsel' : '';
    return `<g data-wz="${esc(id)}|${esc(key)}" class="wzg${on}"><rect x="${fx(p[0] - 15)}" y="${fx(p[1] - 11)}" width="30" height="22" rx="5" ${HW.zoneFill(row, maxAbs)}/><text x="${fx(p[0])}" y="${fx(p[1] + 5)}" text-anchor="middle" class="zl" style="font-size:12.5px">${HW.sub(row ? row.base : key)}</text>${zoneTitle(key, row)}</g>`;
  }
  /* prostokąt napisu (wymiary, opisy) – odnośniki go omijają */
  const tbox = (x, y, an, txt) => { const ts = api.ts || 1, w = strip(txt).length * 6.6 * ts; api.tb.push({ x0: an === 'end' ? x - w : an === 'middle' ? x - w / 2 : x, x1: an === 'end' ? x : an === 'middle' ? x + w / 2 : x + w, y0: y - 11 * ts, y1: y + 3 * ts }); };
  const api = {
    items, V, id, tb: [],
    co: [], inl: new Set(), ts: 1, hid: false,   // odnośniki, opisy w polach stref, skala napisów, strefy niewidoczne (raport)
    zl: [],                                       // widoczne strefy {k, P} – dobór kierunku widoku raportu
    /* ściana / połać: P – wielokąt 3D; zs – strefy [{key, P, row?, name?}]; o: {inner, two, cls, badges, plain, zk} */
    face(P, zs, o) {
      o = o || {};
      P = dedupe(P); if (P.length < 3) return;
      let n = newell(P); const nl = Math.hypot(n[0], n[1], n[2]); if (nl < 1e-9) return; n = n.map(v => v / nl);
      if (o.inner && dot(n, sub3(cen(P), o.inner)) < 0) n = n.map(v => -v);
      const vis = dot(n, VIEW) < -1e-6;
      if (!vis && !o.two) {
        if (zs && zs.length) items.push({ g: 7, d: depth(cen(P)), pts: [], hz: true, draw: T => (api.hid ? hidden(zs, T) : '') });
        return;
      }
      (zs || []).forEach(z => { if (z.lbl !== false) api.zl.push({ k: z.key + '|' + (z.name || ''), P: z.P }); });
      if (o.zk != null) api.zl.push({ k: 'zk' + o.zk, P });
      if (!vis) n = n.map(v => -v);
      const shade = o.plain ? 0 : (1 - Math.max(0, dot(n, LIGHT))) * 0.26;
      items.push({ g: isNum(o.grp) ? o.grp : 1, d: depth(cen(P)) + (o.bias || 0), pts: P, draw: T => {
        const pth = Q => 'M' + Q.map(p => { const s = T(p); return fx(s[0]) + ' ' + fx(s[1]); }).join('L') + 'Z';
        let s = o.fill ? `<path d="${pth(P)}" ${o.fill}/>` : `<path d="${pth(P)}" class="${o.cls || 'w3f'}"/>`, lab = '';
        (zs || []).forEach(z => {
          const row = z.row || rows[z.key], on = sel === z.key ? ' wzsel' : '';
          s += z.nosel ? `<path d="${pth(z.P)}" ${z.fill || HW.zoneFill(row, maxAbs)}/>` : `<g data-wz="${esc(id)}|${esc(z.key)}" class="wzg${on}"><path d="${pth(z.P)}" ${z.fill || HW.zoneFill(row, maxAbs)}/>${zoneTitle(z.key, z.row ? null : row)}</g>`;
          if (z.lbl !== false) lab += label(z.P.map(T), row, z.name || (rows[z.key] ? rows[z.key].base : z.key), z.key);
        });
        if (shade > 0.004) s += `<path d="${pth(P)}" fill="#0b1220" fill-opacity="${shade.toFixed(3)}" pointer-events="none"/>`;
        s += `<path d="${pth(P)}" class="${o.ecls || 'w3e'}" pointer-events="none"/>` + lab;
        if (o.badges) s += o.badges.map(bg => badge(T(bg.p), bg.key)).join('');
        if (o.text) s += o.text(T);
        return s;
      } });
    },
    line(a, b, cls, dd) { items.push({ d: isNum(dd) ? dd : depth(cen([a, b])), pts: [a, b], draw: T => { const p = T(a), q = T(b); return `<line x1="${fx(p[0])}" y1="${fx(p[1])}" x2="${fx(q[0])}" y2="${fx(q[1])}" class="${cls}"/>`; } }); },
    arrow(a, b, cls, dd) {
      items.push({ d: isNum(dd) ? dd : depth(cen([a, b])), pts: [a, b], arw: true, draw: T => {
        const p = T(a), q = T(b), an = Math.atan2(q[1] - p[1], q[0] - p[0]), s = 10;
        const h1 = [q[0] - s * Math.cos(an - 0.42), q[1] - s * Math.sin(an - 0.42)], h2 = [q[0] - s * Math.cos(an + 0.42), q[1] - s * Math.sin(an + 0.42)];
        const k = cls || 'w3a';
        return `<line x1="${fx(p[0])}" y1="${fx(p[1])}" x2="${fx(q[0] - 6 * Math.cos(an))}" y2="${fx(q[1] - 6 * Math.sin(an))}" class="${k}"/><path d="M${fx(q[0])} ${fx(q[1])}L${fx(h1[0])} ${fx(h1[1])}L${fx(h2[0])} ${fx(h2[1])}Z" class="${k}h"/>`;
      } });
    },
    text(p, txt, cls, anchor, dx, dy, dd) { items.push({ g: isNum(dd) ? 1 : 9, d: isNum(dd) ? dd : -1e12, pts: [p], tx: true, draw: T => { const s = T(p), x = s[0] + (dx || 0), y = s[1] + (dy || 0); tbox(x, y, anchor || 'middle', txt); return `<text x="${fx(x)}" y="${fx(y)}" text-anchor="${anchor || 'middle'}" class="${cls || 'elab'}">${txt}</text>`; } }); },
    /* opis krawędzi a–b (wymiar): po stronie zewnętrznej out, prostopadle do krawędzi na rysunku */
    etext(a, b, out, txt) {
      items.push({ g: 9, d: -1e12, pts: [a, b], tx: true, draw: T => {
        const A = T(a), Bq = T(b), m3 = cen([a, b]), Mq = [(A[0] + Bq[0]) / 2, (A[1] + Bq[1]) / 2], O = T([m3[0] + out[0], m3[1] + out[1], m3[2] + out[2]]);
        let ex = Bq[0] - A[0], ey = Bq[1] - A[1], el = Math.hypot(ex, ey);
        let pp = el > 1e-6 ? [-ey / el, ex / el] : [0, 1];
        if (pp[0] * (O[0] - Mq[0]) + pp[1] * (O[1] - Mq[1]) < 0) pp = [-pp[0], -pp[1]];
        const an = pp[0] > 0.5 ? 'start' : pp[0] < -0.5 ? 'end' : 'middle';
        const x = Mq[0] + pp[0] * 14, y = Mq[1] + pp[1] * 14 + 4 + (an === 'middle' && pp[1] > 0 ? 4 : 0);
        tbox(x, y, an, txt);
        return `<text x="${fx(x)}" y="${fx(y)}" text-anchor="${an}" class="elab">${txt}</text>`;
      } });
    },
    /* wymiar pionowy przy narożniku najbardziej po prawej stronie rysunku */
    dimC(corners, off, z0, z1, txt) {
      const c0 = cen(corners.map(q => [q[0], q[1], 0]));
      let best = corners[0], bx = -Infinity;
      corners.forEach(q => { const x = V.pr([q[0], q[1], 0])[0]; if (x > bx + 1e-9) { bx = x; best = q; } });
      const dx = best[0] - c0[0], dy = best[1] - c0[1], dl = Math.hypot(dx, dy) || 1;
      api.dimZ([best[0] + dx / dl * off, best[1] + dy / dl * off, 0], z0, z1, txt, 'r');
    },
    ground(P) { items.push({ g: -1, d: 1e12, pts: P, gnd: true, draw: T => `<path d="M${P.map(p => { const s = T(p); return fx(s[0]) + ' ' + fx(s[1]); }).join('L')}Z" class="w3g"/>` }); },
    /* pionowy wymiar 3D (np. wysokość h) */
    dimZ(p, z0, z1, txt, side) {
      const a = [p[0], p[1], z0], b = [p[0], p[1], z1];
      items.push({ g: 8, d: -1e9, pts: [a, b], draw: T => {
        const s = T(a), q = T(b), o = side === 'l' ? -1 : 1;
        tbox(s[0] + o * 8, (s[1] + q[1]) / 2 + 4, o < 0 ? 'end' : 'start', txt);
        return `<g class="dim"><line x1="${fx(s[0])}" y1="${fx(s[1])}" x2="${fx(q[0])}" y2="${fx(q[1])}"/><line x1="${fx(s[0] - 5)}" y1="${fx(s[1])}" x2="${fx(s[0] + 5)}" y2="${fx(s[1])}"/><line x1="${fx(q[0] - 5)}" y1="${fx(q[1])}" x2="${fx(q[0] + 5)}" y2="${fx(q[1])}"/><text x="${fx(s[0] + o * 8)}" y="${fx((s[1] + q[1]) / 2 + 4)}" text-anchor="${o < 0 ? 'end' : 'start'}">${txt}</text></g>`;
      } });
    }
  };
  return api;
}
/* złożenie sceny w SVG – skala stała przy obrocie: kula opisana na modelu (bez gruntu, strzałek
   i napisów) mieści się w polu rysunku dla każdego kierunku patrzenia; vw.z – powiększenie,
   vw.px, vw.py – przesunięcie [jedn. viewBox]. Środek pola: data-cx / data-cy (zoom do kursora). */
let CID = 0;
const ZMIN = 0.5, ZMAX = 8, TSMAX = 1.9;
/* odnośniki: opis (nazwa strefy i wartość) poza obrysem rysunku, połączony linią z polem strefy.
   co – [{id, key, A: punkt w polu strefy, nm, nl, vt, hid}], hull – otoczka rysunku, bx – pole rysunku */
function callouts(co, hull, bx, ts, pid, tb) {
  if (!co.length || hull.length < 3) return '';
  const C = cen2(hull), h = 19 * ts, pad = 5 * ts;
  co.forEach(q => {
    q.w = (q.nl * 9.4 + 6 + q.vt.length * 7.6) * ts + 2 * pad;
    let dx = q.A[0] - C[0], dy = q.A[1] - C[1]; const L = Math.hypot(dx, dy);
    if (L < 1e-3) { dx = 0.8; dy = -0.6; } else { dx /= L; dy /= L; }
    q.dir = [dx, dy]; q.ang = Math.atan2(dy, dx);
  });
  co.sort((a, b) => a.ang - b.ang);
  /* odległość od środka do krawędzi otoczki wzdłuż kierunku d */
  const exitT = d => {
    let t = 0;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i], b = hull[(i + 1) % hull.length], ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex;
      if (Math.abs(den) < 1e-12) continue;
      const tt = ((a[0] - C[0]) * ey - (a[1] - C[1]) * ex) / den, u = ((a[0] - C[0]) * d[1] - (a[1] - C[1]) * d[0]) / den;
      if (u >= -1e-9 && u <= 1 + 1e-9 && tt > t) t = tt;
    }
    return t;
  };
  const rectAt = (px, py, q) => {
    const x0 = q.dir[0] > 0.35 ? px : q.dir[0] < -0.35 ? px - q.w : px - q.w / 2;
    const y0 = q.dir[1] < -0.35 ? py - h : q.dir[1] > 0.35 ? py : py - h / 2;
    return { x0, y0, x1: x0 + q.w, y1: y0 + h };
  };
  const placed = (tb || []).slice();
  const over = r => placed.some(p => r.x0 < p.x1 + 3 && r.x1 > p.x0 - 3 && r.y0 < p.y1 + 2 && r.y1 > p.y0 - 2);
  const inB = r => r.x0 >= bx.x0 && r.x1 <= bx.x1 && r.y0 >= bx.y0 && r.y1 <= bx.y1;
  const onDrawing = r => [[r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1], [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]].some(p => inPoly(p, hull)) || hull.some(p => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1);
  let s = '';
  co.forEach(q => {
    const t0 = exitT(q.dir);
    let best = null, alt = null;
    for (let k = 0; k < 16 && !best; k++) {
      const dist = t0 + (12 + k * 11) * ts;
      for (const sh of [0, 1, -1, 2, -2, 3, -3]) {
        const r = rectAt(C[0] + q.dir[0] * dist, C[1] + q.dir[1] * dist + sh * (h + 3), q);
        if (!inB(r) || over(r)) continue;
        if (onDrawing(r)) { if (!alt) alt = r; continue; }
        best = r; break;
      }
    }
    if (!best) best = alt;
    if (!best) {                                       // brak miejsca – opis dosunięty do pola rysunku
      const r = rectAt(C[0] + q.dir[0] * (t0 + 12 * ts), C[1] + q.dir[1] * (t0 + 12 * ts), q), w = r.x1 - r.x0;
      r.x0 = Math.min(Math.max(r.x0, bx.x0), bx.x1 - w); r.x1 = r.x0 + w; r.y0 = Math.min(Math.max(r.y0, bx.y0), bx.y1 - h); r.y1 = r.y0 + h;
      best = r;
    }
    placed.push(best);
    const lx = Math.min(Math.max(q.A[0], best.x0), best.x1), ly = Math.min(Math.max(q.A[1], best.y0), best.y1);
    const sel = pid && q.key ? ` data-wz="${esc(pid)}|${esc(q.key)}"` : '';
    s += `<g class="w3co${q.hid ? ' hid' : ''}"${sel}>`;
    if (Math.hypot(lx - q.A[0], ly - q.A[1]) > 2) s += `<line x1="${fx(q.A[0])}" y1="${fx(q.A[1])}" x2="${fx(lx)}" y2="${fx(ly)}" class="w3ldr"/><circle cx="${fx(q.A[0])}" cy="${fx(q.A[1])}" r="${fx(2.4 * ts)}" class="w3ldd"/>`;
    s += `<rect x="${fx(best.x0)}" y="${fx(best.y0)}" width="${fx(best.x1 - best.x0)}" height="${fx(h)}" rx="${fx(3 * ts)}" class="w3cob"/><text x="${fx(best.x0 + pad)}" y="${fx(best.y0 + h * 0.72)}"><tspan class="zl zlc">${q.nm}</tspan><tspan class="zv zvc" dx="${fx(6 * ts)}">${esc(q.vt)}</tspan></text>`;
    if (q.title) s += `<title>${q.title}</title>`;
    s += '</g>';
  });
  return s;
}
function render(pt, o, vw) {
  vw = vw || {};
  const sc = pt.sc, V = sc.V, P3 = [];
  const ts = Math.min(Math.max(isNum(vw.ts) ? vw.ts : 1, 1), TSMAX);
  sc.ts = ts; sc.hid = !!vw.hid; sc.co = []; sc.inl = new Set(); sc.tb = [];
  sc.items.forEach(it => { if (!it.gnd && !it.tx && !it.arw) it.pts.forEach(p => P3.push(p)); });
  if (!P3.length) sc.items.forEach(it => it.pts.forEach(p => P3.push(p)));
  if (!P3.length) return '';
  const lo = [0, 1, 2].map(i => Math.min(...P3.map(p => p[i] || 0))), hi = [0, 1, 2].map(i => Math.max(...P3.map(p => p[i] || 0)));
  const c3 = lo.map((v, i) => (v + hi[i]) / 2);
  /* poziomo rysunek nie wychodzi poza walec o promieniu Rxy (oś pionowa przez środek), pionowo – poza kulę R3 */
  const R3 = Math.max(1e-6, ...P3.map(p => Math.hypot(p[0] - c3[0], p[1] - c3[1], (p[2] || 0) - c3[2])));
  const Rxy = Math.max(1e-6, ...P3.map(p => Math.hypot(p[0] - c3[0], p[1] - c3[1])));
  let k0 = Math.min((W - 2 * (o.mx || 36)) / (2 * Rxy), 400 / (2 * R3)) / 1.04;
  const z = Math.min(Math.max(isNum(vw.z) ? vw.z : 1, ZMIN), ZMAX);
  let top = 28, Hd = 2.08 * R3 * k0 + 16, X0 = W / 2, Y0 = top + Hd / 2, qc = V.pr(c3);
  if (vw.fit) {
    /* rysunek do raportu: skala dopasowana do zarysu w tym widoku (z gruntem), z marginesami na odnośniki i opisy */
    const Q = []; sc.items.forEach(it => { if (!it.tx) it.pts.forEach(p => Q.push(V.pr(p))); });
    const x0 = Math.min(...Q.map(q => q[0])), x1 = Math.max(...Q.map(q => q[0])), y0 = Math.min(...Q.map(q => q[1])), y1 = Math.max(...Q.map(q => q[1]));
    const mxF = 100, padT = 40, padB = 30;
    k0 = Math.min((W - 2 * mxF) / Math.max(x1 - x0, 1e-6), 330 / Math.max(y1 - y0, 1e-6));
    Hd = (y1 - y0) * k0 + padT + padB; qc = [(x0 + x1) / 2, (y0 + y1) / 2]; Y0 = top + padT + (y1 - y0) * k0 / 2;
  }
  const k = k0 * z;
  const cx = X0 + (isNum(vw.px) ? vw.px : 0), cy = Y0 + (isNum(vw.py) ? vw.py : 0);
  const T = p => { const q = V.pr(p); return [cx + (q[0] - qc[0]) * k, cy + (q[1] - qc[1]) * k]; };
  const id = 'w3c' + (++CID);
  let s = `<defs><clipPath id="${id}"><rect x="0" y="${top}" width="${W}" height="${Hd}"/></clipPath></defs><text x="8" y="18" class="sec">${o.title}</text><g clip-path="url(#${id})">`;
  /* grupy: −1 grunt, 0 bryła pod obciążeniem (śnieg), 1 elementy (malarz – od najdalszych), 8 wymiary, 9 opisy */
  const gi = it => (isNum(it.g) ? it.g : 1);
  sc.items.slice().sort((a, c) => (gi(a) - gi(c)) || (c.d - a.d)).forEach(it => { s += it.draw(T); });
  /* odnośniki – wartości stref zbyt małych na opis w polu (i stref niewidocznych w widoku raportu); każda wartość raz */
  const bx = { x0: 4, x1: W - 4, y0: top + 3, y1: top + Hd - 3 }, co = [];
  sc.co.forEach(q => {
    if (sc.inl.has(q.id) || q.A[0] < bx.x0 || q.A[0] > bx.x1 || q.A[1] < bx.y0 || q.A[1] > bx.y1) return;
    const i = co.findIndex(x => x.id === q.id);
    if (i < 0) co.push(q); else if (!q.hid && (co[i].hid || q.area > co[i].area)) co[i] = q;
  });
  if (co.length) s += callouts(co, hull2(P3.map(T)), bx, ts, sc.id, sc.tb);
  s += '</g>';
  let H = top + Hd + (o.gap || 24);
  if (o.legend !== false) { s += (o.legendFn || HW.legend)(H, o.maxAbs, o.caption || ''); H += 22; }
  else if (o.caption) { s += `<text x="8" y="${fx(H + 10)}" class="t2" style="font-size:11.5px">${o.caption}</text>`; H += 22; }
  const notes = [o.note, co.some(q => q.hid) ? 'linią przerywaną – strefy po niewidocznej stronie' : ''].filter(Boolean);
  notes.forEach(t => { s += `<text x="8" y="${fx(H + 8)}" class="t2" style="font-size:11px">${t}</text>`; H += 18; });
  return `<svg class="wsvg w3d" viewBox="0 0 ${W} ${Math.ceil(H)}" data-cx="${X0}" data-cy="${fx(Y0)}" data-ts="${ts.toFixed(2)}" style="--ts:${ts.toFixed(2)}" role="img" aria-label="${esc(strip(o.title))}">${s}</svg>`;
}

/* strzałki wiatru: 3 strzałki o kierunku w (rzut) przed powierzchnią nawietrzną */
function windArrows(sc, starts, w, len, lbl) {
  starts.forEach((p, i) => {
    const a = [p[0] - w[0] * len, p[1] - w[1] * len, p[2]];
    sc.arrow(a, p);
    /* opis tylko, gdy patrzący stoi po stronie nawietrznej (strzałki przed budynkiem) */
    if (i === 1 && lbl && sc.V.VIEW[0] * w[0] + sc.V.VIEW[1] * w[1] > -0.15) sc.text(a, lbl, 'wlab', 'middle', 0, 18, sc.V.depth(a));
  });
}

/* =====================================================================
   BUDYNKI
   ===================================================================== */
function bld(c, r, D, sel, V) {
  const sh = c.type, th = D.th;
  const L = Math.max(r.L || 0, 0.01), B = Math.max(r.B || 0, 0.01), h = Math.max(r.h || 0, 0.01);
  const rows = HW.rowsMap(D.rows), maxAbs = HW.maxAbsOf(D.rows);
  const b = D.b, d = D.d, e = D.e;
  const e10 = Math.min(e / 10, d), e4 = Math.min(e / 4, b / 2), e2 = Math.min(e / 2, d);
  const sfx = (sh === 'walls' || sh === 'flat') ? (th === '0' ? '' : '₉₀') : (th === '0' ? '₀' : th === '90' ? '₉₀' : '₁₈₀');
  const K = z => z + sfx;
  /* (u – wzdłuż wiatru od krawędzi nawietrznej, v – w poprzek) → (X wzdłuż L, Y wzdłuż B) */
  const M = th === '0' ? (u, v) => [v, u] : th === '180' ? (u, v) => [L - v, B - u] : sh === 'mono' ? (u, v) => [u, B - v] : (u, v) => [u, v];
  const wv = th === '0' ? [0, 1] : th === '180' ? [0, -1] : [1, 0];
  const R = (key, u0, u1, v0, v1, only) => (u1 - u0 > 1e-6 && v1 - v0 > 1e-6 ? { key: K(key), P: [M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)], only } : null);
  const span = Math.max(L, B, h);
  const t = Math.tan(rad(Math.abs(r.alpha || 0)));
  const rect = [[0, 0], [L, 0], [L, B], [0, B]];
  let roofs, hp = 0, zTop = h;
  if (sh === 'walls' || sh === 'flat') { hp = sh === 'flat' ? Math.max(r.hp || 0, 0) : 0; roofs = [{ n: 'r', P: rect, z: () => h }]; }
  else if (sh === 'mono') { const hl = Math.max(h - B * t, 0.3 * h); roofs = [{ n: 'r', P: rect, z: (X, Y) => hl + (h - hl) * Y / B }]; }
  else if (sh === 'duo') {
    const dz = Math.min((B / 2) * t, 0.7 * h), up = (r.alpha || 0) >= 0;
    const zf = up ? (X, Y) => h - dz + dz * Y / (B / 2) : (X, Y) => h - dz * Y / (B / 2);
    const zk = up ? (X, Y) => h - dz + dz * (B - Y) / (B / 2) : (X, Y) => h - dz * (B - Y) / (B / 2);
    roofs = [{ n: 'f', P: [[0, 0], [L, 0], [L, B / 2], [0, B / 2]], z: zf }, { n: 'k', P: [[0, B / 2], [L, B / 2], [L, B], [0, B]], z: zk }];
  } else {
    const a0 = r.alpha || 30, a90 = r.alpha90 || a0;
    const dz = Math.min((B / 2) * Math.tan(rad(a0)), 0.7 * h), he = h - dz;
    const ext = Math.max(Math.min(dz / Math.max(Math.tan(rad(a90)), 1e-6), L / 2), 1e-6);
    roofs = [
      { n: 'f', P: [[0, 0], [L, 0], [L - ext, B / 2], [ext, B / 2]], z: (X, Y) => he + dz * Y / (B / 2) },
      { n: 'k', P: [[0, B], [ext, B / 2], [L - ext, B / 2], [L, B]], z: (X, Y) => he + dz * (B - Y) / (B / 2) },
      { n: 'l', P: [[0, 0], [ext, B / 2], [0, B]], z: X => he + dz * X / ext },
      { n: 'r', P: [[L, 0], [L, B], [L - ext, B / 2]], z: X => he + dz * (L - X) / ext }
    ];
    roofs.ext = ext;
  }
  roofs.forEach(f => f.P = dedupe(f.P));
  /* strefy dachu (w rzucie) – jak na rzucie 2D */
  let zr = [];
  const badges = [];
  if (sh === 'flat' || (sh === 'duo' && th === '90')) {
    zr = [R('F', 0, e10, 0, e4), R('F', 0, e10, b - e4, b), R('G', 0, e10, e4, b - e4), R('H', e10, e2, 0, b), d > e / 2 ? R('I', e2, d, 0, b) : null];
  } else if (sh === 'mono' && th !== '90') {
    zr = [R('F', 0, e10, 0, e4), R('F', 0, e10, b - e4, b), R('G', 0, e10, e4, b - e4), R('H', e10, d, 0, b)];
  } else if (sh === 'mono') {
    zr = [R('Fup', 0, e10, 0, e4), R('Flow', 0, e10, b - e4, b), R('G', 0, e10, e4, b - e4), R('H', e10, e2, 0, b), d > e / 2 ? R('I', e2, d, 0, b) : null];
  } else if (sh === 'duo') {
    const ur = d / 2, er = Math.min(e / 10, d / 2);
    zr = [R('F', 0, er, 0, e4), R('F', 0, er, b - e4, b), R('G', 0, er, e4, b - e4), R('H', er, ur, 0, b), R('J', ur, ur + er, 0, b), R('I', ur + er, d, 0, b)];
  } else if (sh === 'hip') {
    const ext = roofs.ext;
    const ww = th === '0' ? ['f'] : ['l'], lw = th === '0' ? ['k'] : ['r'], sd = th === '0' ? ['l', 'r'] : ['f', 'k'];
    const ur1 = th === '0' ? d / 2 : d - ext;
    zr = [R('F', 0, e10, 0, e4, ww), R('F', 0, e10, b - e4, b, ww), R('G', 0, e10, e4, b - e4, ww), R('H', e10, d, 0, b, ww),
      R('J', ur1, ur1 + e10, 0, b, lw), R('I', ur1 + e10, d, 0, b, lw), R('N', 0, d, 0, b, sd)];
    const depthS = th === '0' ? Math.min(ext, b / 2) : b / 2, uLine = th === '0' ? d / 4 : ext / 2;
    [['M', Math.max(0.22 * d, e10 + 0.06 * d), 0.3], ['L', uLine + 0.05 * d, 0.6], ['K', 0.86 * d, 0.3]].forEach(([z, uu, fv]) => {
      [depthS * fv, b - depthS * fv].forEach(vv => badges.push({ key: K(z), q: M(uu, vv), only: sd }));
    });
  }
  zr = zr.filter(Boolean);
  /* oznaczenia K, L, M – na najbliższej połaci bocznej */
  badges.forEach(bq => { let bd = Infinity; roofs.forEach(f => { if (!bq.only.includes(f.n)) return; const cf = cen(f.P); const dd = Math.hypot(bq.q[0] - cf[0], bq.q[1] - cf[1]); if (dd < bd) { bd = dd; bq.f = f.n; } }); });
  const inner = [L / 2, B / 2, 0.15 * h];
  const sc = scene(c.id, rows, maxAbs, sel, V);
  sc.ground([[-0.12 * span, -0.12 * span, 0], [L + 0.12 * span, -0.12 * span, 0], [L + 0.12 * span, B + 0.12 * span, 0], [-0.12 * span, B + 0.12 * span, 0]]);
  /* połacie dachu */
  roofs.forEach(f => {
    const zs = [];
    zr.forEach(z => { if (z.only && !z.only.includes(f.n)) return; const q = clip(z.P, f.P); if (q) zs.push({ key: z.key, P: q.map(p => [p[0], p[1], f.z(p[0], p[1])]) }); });
    const mine = badges.filter(bq => bq.f === f.n).map(bq => ({ key: bq.key, p: [bq.q[0], bq.q[1], f.z(bq.q[0], bq.q[1])] }));
    sc.face(f.P.map(p => [p[0], p[1], f.z(p[0], p[1])]), zs, { inner, badges: mine });
  });
  /* ściany: górna krawędź wg połaci (szczyty, okapy) + attyka */
  const corners = [[0, 0], [L, 0], [L, B], [0, B]];
  const zAt = (X, Y) => { for (const f of roofs) if (f.P.some(p => Math.abs(p[0] - X) < 1e-7 && Math.abs(p[1] - Y) < 1e-7)) return f.z(X, Y); return roofs[0].z(X, Y); };
  for (let i = 0; i < 4; i++) {
    const A = corners[i], Bp = corners[(i + 1) % 4], ex = Bp[0] - A[0], ey = Bp[1] - A[1], len = Math.hypot(ex, ey);
    const tops = [];
    roofs.forEach(f => f.P.forEach(p => {
      const tt = ((p[0] - A[0]) * ex + (p[1] - A[1]) * ey) / (len * len), off = Math.abs((p[0] - A[0]) * ey - (p[1] - A[1]) * ex) / len;
      if (off < 1e-7 && tt > -1e-7 && tt < 1 + 1e-7 && !tops.some(q => Math.abs(q.t - tt) < 1e-7)) tops.push({ t: tt, p: [p[0], p[1], f.z(p[0], p[1]) + hp] });
    }));
    if (!tops.some(q => q.t < 1e-7)) tops.push({ t: 0, p: [A[0], A[1], zAt(A[0], A[1]) + hp] });
    if (!tops.some(q => q.t > 1 - 1e-7)) tops.push({ t: 1, p: [Bp[0], Bp[1], zAt(Bp[0], Bp[1]) + hp] });
    tops.sort((x, y) => y.t - x.t);
    const P = [[A[0], A[1], 0], [Bp[0], Bp[1], 0]].concat(tops.map(q => q.p));
    /* strefy ścian (rodzaj „ściany budynku”) */
    const zs = [];
    if (sh === 'walls') {
      const n2 = [ey / len, -ex / len];          // normalna zewnętrzna (obieg przeciwny do ruchu wskazówek – wnętrze po lewej)
      const dn = n2[0] * wv[0] + n2[1] * wv[1];
      if (dn < -0.5) {
        const prof = D.profile || [];
        if (prof.length > 1) prof.forEach(p => zs.push({ key: K('D'), P: [[A[0], A[1], p.z0], [Bp[0], Bp[1], p.z0], [Bp[0], Bp[1], p.z1], [A[0], A[1], p.z1]], row: { base: 'D', min: { w: p.wD }, max: { w: p.wD } }, name: 'D' }));
        else zs.push({ key: K('D'), P: P.slice() });
      } else if (dn > 0.5) zs.push({ key: K('E'), P: P.slice() });
      else {
        const p0 = th === '180' ? [0, B] : [0, 0];
        const uOf = p => (p[0] - p0[0]) * wv[0] + (p[1] - p0[1]) * wv[1];
        const uA = uOf(A), uB = uOf(Bp);
        const at = u => { const tt = (u - uA) / (uB - uA); return [A[0] + ex * tt, A[1] + ey * tt]; };
        let ua = 0;
        D.zl.forEach(([z, l]) => { const p = at(ua), q = at(Math.min(ua + l, d)); zs.push({ key: K(z), P: [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], h], [p[0], p[1], h]] }); ua += l; });
      }
    }
    sc.face(P, zs, { inner });
    /* wewnętrzna strona attyki (widoczna za dachem) */
    if (hp > 0) { const out = [(A[0] + Bp[0]) / 2 + ey / len * span, (A[1] + Bp[1]) / 2 - ex / len * span, h]; sc.face([[A[0], A[1], h], [Bp[0], Bp[1], h], [Bp[0], Bp[1], h + hp], [A[0], A[1], h + hp]], [], { inner: out }); }
  }
  /* wymiary i strzałki */
  /* opisy wymiarów na krawędziach zwróconych do patrzącego */
  const eY = V.VIEW[1] > 0 ? 0 : B, eX = V.VIEW[0] > 0 ? 0 : L;
  sc.etext([0, eY, 0], [L, eY, 0], [0, eY ? 1 : -1, 0], 'L = ' + F(L, 2) + ' m');
  sc.etext([eX, 0, 0], [eX, B, 0], [eX ? 1 : -1, 0, 0], 'B = ' + F(B, 2) + ' m');
  sc.dimC(corners, 0.05 * span, 0, h + hp, 'h = ' + F(h, 2) + ' m' + (hp > 0 ? ' + h<tspan dy="3" font-size="8">p</tspan><tspan dy="-3"> ' + F(hp, 2) + '</tspan>' : ''));
  const hz = 0.4 * Math.min(h, th === '180' ? zAt(0, B) : zAt(0, 0));
  const gap = 0.06 * span, aL = 0.4 * span;
  let st;
  if (th === '0') st = [0.2, 0.5, 0.8].map(f => [f * L, -gap, hz]);
  else if (th === '180') st = [0.2, 0.5, 0.8].map(f => [f * L, B + gap, hz]);
  else st = [0.2, 0.5, 0.8].map(f => [-gap, f * B, hz]);
  windArrows(sc, st, wv, aL, 'wiatr θ = ' + th + '°');
  const capt = `b = ${F(b, 2)} m · d = ${F(d, 2)} m · e = ${F(e, 2)} m`;
  return mk(sc, { title: 'Widok 3D – ' + esc(strip(D.head)), maxAbs, caption: capt, note: sh === 'hip' ? 'strefy K, L, M na połaciach bocznych – oznaczenia poglądowe (rys. 7.9)' : '' });
}

/* =====================================================================
   WIATY – połać (połacie) na słupach, strefy A–C (D)
   ===================================================================== */
function canopy(c, r, sel, V) {
  const duo = c.type === 'canopy2';
  const rows0 = r.zones || [], rows = HW.rowsMap(rows0), maxAbs = HW.maxAbsOf(rows0);
  const b = Math.max(r.b || 0, 0.01), d = Math.max(r.d || 0, 0.01), h = Math.max(r.h || 0, 0.01), a = r.alpha || 0;
  const span = Math.max(b, d, h), t = Math.tan(rad(Math.abs(a)));
  const M = (u, v) => [v, u];
  const R = (key, u0, u1, v0, v1) => ({ key, P: [M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)] });
  let roofs;
  if (duo) {
    const dz = Math.min((d / 2) * t, 0.6 * h) * (a >= 0 ? 1 : -1), ze = h - dz / 2;
    roofs = [{ P: [[0, 0], [b, 0], [b, d / 2], [0, d / 2]], z: (X, Y) => ze + dz * Y / (d / 2) }, { P: [[0, d / 2], [b, d / 2], [b, d], [0, d]], z: (X, Y) => ze + dz * (d - Y) / (d / 2) }];
  } else {
    const dz = Math.min(d * t, 0.8 * h);
    roofs = [{ P: [[0, 0], [b, 0], [b, d], [0, d]], z: (X, Y) => h - dz / 2 + dz * Y / d }];
  }
  const d10 = d / 10, b10 = b / 10;
  const zr = duo ? [R('A', d10, d / 2 - d10 / 2, b10, b - b10), R('A', d / 2 + d10 / 2, d - d10, b10, b - b10), R('D', d / 2 - d10 / 2, d / 2 + d10 / 2, b10, b - b10)] : [R('A', d10, d - d10, b10, b - b10)];
  zr.push(R('B', 0, d10, 0, b), R('B', d - d10, d, 0, b), R('C', d10, d - d10, 0, b10), R('C', d10, d - d10, b - b10, b));
  const sc = scene(c.id, rows, maxAbs, sel, V);
  sc.ground([[-0.1 * span, -0.1 * span, 0], [b + 0.1 * span, -0.1 * span, 0], [b + 0.1 * span, d + 0.1 * span, 0], [-0.1 * span, d + 0.1 * span, 0]]);
  roofs.forEach(f => {
    const zs = [];
    zr.forEach(z => { const q = clip(z.P, f.P); if (q) zs.push({ key: z.key, P: q.map(p => [p[0], p[1], f.z(p[0], p[1])]) }); });
    sc.face(f.P.map(p => [p[0], p[1], f.z(p[0], p[1])]), zs, { two: true });
  });
  const zAt = (X, Y) => (roofs.length > 1 && Y > d / 2 ? roofs[1] : roofs[0]).z(X, Y);
  [[0.05, 0.08], [0.95, 0.08], [0.05, 0.92], [0.95, 0.92]].forEach(([fxp, fyp]) => { const X = fxp * b, Y = fyp * d; sc.line([X, Y, 0], [X, Y, zAt(X, Y)], 'w3post'); });
  const eY = V.VIEW[1] > 0 ? 0 : d, eX = V.VIEW[0] > 0 ? 0 : b;
  sc.etext([0, eY, 0], [b, eY, 0], [0, eY ? 1 : -1, 0], 'b = ' + F(b, 2) + ' m');
  sc.etext([eX, 0, 0], [eX, d, 0], [eX ? 1 : -1, 0, 0], 'd = ' + F(d, 2) + ' m');
  sc.dimC([[0, 0], [b, 0], [b, d], [0, d]], 0.05 * span, 0, h, 'h = ' + F(h, 2) + ' m');
  windArrows(sc, [0.2, 0.5, 0.8].map(f => [f * b, -0.07 * span, 0.55 * h]), [0, 1], 0.3 * span, 'wiatr');
  return mk(sc, { title: 'Widok 3D – ' + (duo ? 'wiata dwuspadowa' : 'wiata jednospadowa') + ', α = ' + F(a, 1) + '°', maxAbs, caption: 'c<tspan dy="3" font-size="8">p,net</tspan><tspan dy="-3"> – wartości dodatnie w dół (na połać)</tspan>' });
}

/* =====================================================================
   ŚCIANA WOLNOSTOJĄCA / ATTYKA – strefy A–D od swobodnego końca
   ===================================================================== */
function fwall(c, r, sel, V) {
  const rows0 = r.zones || [], rows = HW.rowsMap(rows0), maxAbs = HW.maxAbsOf(rows0);
  const par = c.mode === 'par';
  const h = Math.max(num(c.h, 1), 0.01), l = Math.max(num(c.l, 10), 0.01);
  const Lv = Math.min(l, 8 * h), cut = l > Lv + 1e-6;
  const tw = Math.max(0.08 * h, 0.12);
  const hbR = par ? Math.max(num(c.hb, 0), 0) : 0, hb = par ? Math.min(hbR, 1.1 * Lv) : 0, Bb = par ? Math.max(0.55 * Lv, 3 * h) : 0;
  const span = Math.max(Lv, h + hb);
  const sc = scene(c.id, rows, maxAbs, sel, V);
  sc.ground([[-0.1 * span, -0.25 * span, 0], [Lv + 0.1 * span, -0.25 * span, 0], [Lv + 0.1 * span, Math.max(Bb, tw) + 0.15 * span, 0], [-0.1 * span, Math.max(Bb, tw) + 0.15 * span, 0]]);
  if (par) {
    const box = [[0, 0], [Lv, 0], [Lv, Bb], [0, Bb]], inner = [Lv / 2, Bb / 2, hb / 2];
    for (let i = 0; i < 4; i++) { const A = box[i], Bp = box[(i + 1) % 4]; sc.face([[A[0], A[1], 0], [Bp[0], Bp[1], 0], [Bp[0], Bp[1], hb], [A[0], A[1], hb]], [], { inner, cls: 'w3f w3n' }); }
    sc.face(box.map(p => [p[0], p[1], hb]), [], { inner, cls: 'w3f w3n' });
  }
  const z0 = hb, z1 = hb + h;
  const zs = [];
  (r.zones || []).forEach(z => {
    const m = /([\d,]+)–([\d,]+)/.exec(z.dim || '');
    const a0 = m ? +m[1].replace(',', '.') : 0, a1 = m ? +m[2].replace(',', '.') : Lv;
    const u0 = Math.min(a0, Lv), u1 = Math.min(a1, Lv);
    if (u1 - u0 > 1e-6) zs.push({ key: z.z, P: [[u0, 0, z0], [u1, 0, z0], [u1, 0, z1], [u0, 0, z1]] });
  });
  const inner = [Lv / 2, tw / 2, (z0 + z1) / 2];
  sc.face([[0, 0, z0], [Lv, 0, z0], [Lv, 0, z1], [0, 0, z1]], zs, { inner });
  sc.face([[0, tw, z0], [Lv, tw, z0], [Lv, tw, z1], [0, tw, z1]], zs.map(z => ({ key: z.key, P: z.P.map(p => [p[0], tw, p[2]]) })), { inner });
  sc.face([[0, 0, z1], [Lv, 0, z1], [Lv, tw, z1], [0, tw, z1]], [], { inner });
  sc.face([[0, 0, z0], [0, tw, z0], [0, tw, z1], [0, 0, z1]], [], { inner });
  sc.face([[Lv, 0, z0], [Lv, tw, z0], [Lv, tw, z1], [Lv, 0, z1]], [], { inner });
  sc.text([0, 0, z1], 'swobodny koniec', 'elab', 'end', -6, -6);
  if (cut) sc.text([Lv, 0, z0 + h / 2], '… l = ' + F(l, 2) + ' m', 'elab', 'start', 10, 4);
  sc.dimZ([-0.04 * span, 0, 0], z0, z1, (par ? 'h<tspan dy="3" font-size="8">p</tspan><tspan dy="-3"> = </tspan>' : 'h = ') + F(h, 2) + ' m', 'l');
  if (par) sc.dimZ([Lv + 0.04 * span, 0, 0], 0, hb, 'h<tspan dy="3" font-size="8">bud</tspan><tspan dy="-3"> = ' + F(hbR, 2) + ' m</tspan>' + (hbR > hb + 1e-6 ? ' (skrót)' : ''), 'r');
  windArrows(sc, [0.25, 0.5, 0.75].map(f => [f * Lv, -0.05 * span, z0 + 0.5 * h]), [0, 1], 0.2 * span, 'wiatr');
  return mk(sc, { title: 'Widok 3D – ' + (par ? 'attyka' : 'ściana wolnostojąca') + ', strefy A–D od swobodnego końca', maxAbs, caption: 'w<tspan dy="3" font-size="8">net</tspan><tspan dy="-3"> działa w obu kierunkach (±)</tspan>' });
}

/* =====================================================================
   TABLICA, SIŁA NA ELEMENT, TARCIE
   ===================================================================== */
function solidBox(sc, X0, X1, Y0, Y1, Z0, Z1, front, o) {
  const inner = [(X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2];
  const F4 = (a, b, c2, d2) => [a, b, c2, d2];
  sc.face(F4([X0, Y0, Z0], [X1, Y0, Z0], [X1, Y0, Z1], [X0, Y0, Z1]), front || [], Object.assign({ inner }, o));
  sc.face(F4([X0, Y1, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X0, Y1, Z1]), [], { inner });
  sc.face(F4([X0, Y0, Z0], [X0, Y1, Z0], [X0, Y1, Z1], [X0, Y0, Z1]), [], { inner });
  sc.face(F4([X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [X1, Y0, Z1]), [], { inner });
  sc.face(F4([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1]), [], { inner });
}
function sign(c, r, V) {
  const b = Math.max(num(c.b, 1), 0.01), h = Math.max(num(c.h, 1), 0.01), zg = Math.max(num(c.zg, 0), 0);
  const sg = r.sign || { w: 0, Fw: 0, ecc: 0.25 * b };
  const row = { base: 'w', max: { w: sg.w }, min: { w: sg.w } };
  const span = Math.max(b, h + zg), tb = Math.max(0.04 * b, 0.06);
  const sc = scene(c.id, {}, Math.abs(sg.w) || 1, '', V);
  sc.ground([[-0.15 * span, -0.3 * span, 0], [b + 0.15 * span, -0.3 * span, 0], [b + 0.15 * span, 0.25 * span, 0], [-0.15 * span, 0.25 * span, 0]]);
  if (zg > 0) [0.22, 0.78].forEach(f => sc.line([f * b, tb * 2, 0], [f * b, tb * 2, zg + 0.1 * h], 'w3post'));
  solidBox(sc, 0, b, 0, tb, zg, zg + h, [{ key: 'w', P: [[0, 0, zg], [b, 0, zg], [b, 0, zg + h], [0, 0, zg + h]], row, name: 'w', lbl: false, nosel: true }]);
  const xe = b / 2 + sg.ecc, zc = zg + h / 2;
  sc.arrow([xe, -0.55 * span, zc], [xe, -0.01, zc], 'w3f2', -2e9);
  sc.text([xe, -0.55 * span, zc], 'F<tspan dy="3" font-size="8">w</tspan><tspan dy="-3"> = ' + F(sg.Fw, 2) + ' kN</tspan>', 'wlab', 'start', 6, 16);
  sc.line([b / 2, 0, zg], [b / 2, 0, zg + h], 'w3ax', -2e9);
  sc.text([b / 2 + sg.ecc / 2, 0, zg], 'e = ±0,25·b = ±' + F(sg.ecc, 2) + ' m', 'elab', 'middle', 0, 22);
  sc.dimZ([b + 0.05 * span, 0, 0], 0, zg, 'z<tspan dy="3" font-size="8">g</tspan><tspan dy="-3"> = ' + F(zg, 2) + ' m</tspan>', 'r');
  sc.dimZ([b + 0.05 * span, 0, 0], zg, zg + h, 'h = ' + F(h, 2) + ' m', 'r');
  sc.text([b / 2, 0, zg + h], 'b = ' + F(b, 2) + ' m', 'elab', 'middle', 0, -8);
  windArrows(sc, [[-0.14 * b, 0, zg + 0.8 * h], [-0.14 * b, 0, zg + 0.25 * h]], [0, 1], 0.45 * span, '');
  sc.text([-0.14 * b, -0.45 * span, zg + 0.8 * h], 'wiatr', 'wlab', 'end', -6, 4);
  return mk(sc, { title: 'Widok 3D – tablica, c<tspan dy="3" font-size="9">f</tspan><tspan dy="-3"> = 1,80, siła F</tspan><tspan dy="3" font-size="9">w</tspan><tspan dy="-3"> z mimośrodem e</tspan>', maxAbs: 1, caption: 'w = ' + F(sg.w, 3) + ' kN/m² (±) · z<tspan dy="3" font-size="8">e</tspan><tspan dy="-3"> = z</tspan><tspan dy="3" font-size="8">g</tspan><tspan dy="-3"> + h/2 = ' + F(r.ze, 2) + ' m · q</tspan><tspan dy="3" font-size="8">p</tspan><tspan dy="-3"> = ' + F(r.qp, 3) + ' kN/m²</tspan>' });
}
function force(c, r, V) {
  const ze = Math.max(num(c.zeF, 10), 0), Aref = Math.max(num(c.Aref, 1), 1e-4);
  const vW = r.vals.find(v => v.key === 'w'), vF = r.vals.find(v => v.key === 'F');
  const w = vW ? vW.v : 0, Fw = vF ? vF.v : 0;
  const a = Math.max(Math.sqrt(Aref), 0.3 * ze), span = Math.max(a, ze + a / 2);
  const sc = scene(c.id, {}, Math.abs(w) || 1, '', V);
  const za = Math.max(ze - a / 2, 0);
  sc.ground([[-0.3 * span, -0.4 * span, 0], [a + 0.3 * span, -0.4 * span, 0], [a + 0.3 * span, a + 0.3 * span, 0], [-0.3 * span, a + 0.3 * span, 0]]);
  if (za > 0) sc.line([a / 2, a / 2, 0], [a / 2, a / 2, za], 'w3post');
  solidBox(sc, 0, a, 0, a, za, za + a, [{ key: 'w', P: [[0, 0, za], [a, 0, za], [a, 0, za + a], [0, 0, za + a]], row: { base: 'w', max: { w }, min: { w } }, name: 'A<tspan dy="3" font-size="9">ref</tspan>', lbl: false, nosel: true }], {
    text: T => { const p = T([0, 0, za + a * 0.75]); return `<text x="${fx(p[0] - 8)}" y="${fx(p[1] + 4)}" text-anchor="end" class="zl" style="font-size:13px" pointer-events="none">A<tspan dy="3" font-size="9">ref</tspan><tspan dy="-3"> = ${F(Aref, 2)} m²</tspan></text>`; }
  });
  sc.arrow([a / 2, -0.6 * span, za + a / 2], [a / 2, -0.01, za + a / 2], 'w3f2', -2e9);
  sc.text([a / 2, -0.6 * span, za + a / 2], 'F<tspan dy="3" font-size="8">w</tspan><tspan dy="-3"> = c</tspan><tspan dy="3" font-size="8">s</tspan><tspan dy="-3">c</tspan><tspan dy="3" font-size="8">d</tspan><tspan dy="-3">·c</tspan><tspan dy="3" font-size="8">f</tspan><tspan dy="-3">·q</tspan><tspan dy="3" font-size="8">p</tspan><tspan dy="-3">·A</tspan><tspan dy="3" font-size="8">ref</tspan><tspan dy="-3"> = ' + F(Fw, 2) + ' kN</tspan>', 'wlab', 'start', 6, 16);
  sc.dimZ([a + 0.08 * span, 0, 0], 0, ze, 'z<tspan dy="3" font-size="8">e</tspan><tspan dy="-3"> = ' + F(ze, 2) + ' m</tspan>', 'r');
  return mk(sc, { title: 'Widok 3D – siła na element (c<tspan dy="3" font-size="9">f</tspan><tspan dy="-3"> = ' + F(num(c.cf, 2), 2) + ', kształt i skala poglądowe)</tspan>', maxAbs: 1, caption: 'c<tspan dy="3" font-size="8">f</tspan><tspan dy="-3">·q</tspan><tspan dy="3" font-size="8">p</tspan><tspan dy="-3"> = ' + F(w, 3) + ' kN/m² · q</tspan><tspan dy="3" font-size="8">p</tspan><tspan dy="-3">(z</tspan><tspan dy="3" font-size="8">e</tspan><tspan dy="-3">) = ' + F(r.qp, 3) + ' kN/m²</tspan>' });
}
function fric(c, r, V) {
  const h = Math.max(num(c.h, 10), 0.01), b = Math.max(num(c.b, 20), 0.01), d = Math.max(num(c.d, 60), 0.01);
  const lf = Math.min(2 * b, 4 * h), y0 = Math.min(lf, d);
  const vF = r.vals.find(v => v.key === 'F'), Ffr = vF ? vF.v : 0;
  const span = Math.max(b, d, h);
  const sc = scene(c.id, {}, 1, '', V);
  sc.ground([[-0.1 * span, -0.12 * span, 0], [b + 0.1 * span, -0.12 * span, 0], [b + 0.1 * span, d + 0.1 * span, 0], [-0.1 * span, d + 0.1 * span, 0]]);
  const fr = d > y0 + 1e-6;
  const zRoof = fr ? [{ key: 'fr', P: [[0, y0, h], [b, y0, h], [b, d, h], [0, d, h]], fill: 'class="w3fr"', lbl: false, nosel: true }] : [];
  const zSide = X => (fr ? [{ key: 'fr', P: [[X, y0, 0], [X, d, 0], [X, d, h], [X, y0, h]], fill: 'class="w3fr"', lbl: false, nosel: true }] : []);
  const inner = [b / 2, d / 2, h / 2];
  sc.face([[0, 0, 0], [b, 0, 0], [b, 0, h], [0, 0, h]], [], { inner });
  sc.face([[0, 0, 0], [0, d, 0], [0, d, h], [0, 0, h]], zSide(0), { inner });
  sc.face([[0, 0, h], [b, 0, h], [b, d, h], [0, d, h]], zRoof, { inner });
  sc.face([[b, 0, 0], [b, d, 0], [b, d, h], [b, 0, h]], zSide(b), { inner });
  sc.face([[0, d, 0], [b, d, 0], [b, d, h], [0, d, h]], [], { inner });
  if (fr) {
    const yy = [y0 + (d - y0) * 0.3, y0 + (d - y0) * 0.75];
    [0.3, 0.7].forEach(f => sc.arrow([f * b, yy[0], h], [f * b, yy[1], h], 'w3t', -1e9));
    sc.arrow([0, yy[0], h * 0.5], [0, yy[1], h * 0.5], 'w3t', -1e9);
    sc.text([b / 2, (y0 + d) / 2, h], 'A<tspan dy="3" font-size="8">fr</tspan>', 'zl', 'middle', 0, 18);
  }
  sc.line([0, y0, h], [b, y0, h], 'w3ax', -1e9);
  sc.text([b, y0 / 2, h], 'min(2b; 4h) = ' + F(lf, 2) + ' m', 'elab', 'start', 8, 0);
  const eY = V.VIEW[1] > 0 ? 0 : d, eX = V.VIEW[0] > 0 ? 0 : b;
  sc.etext([0, eY, 0], [b, eY, 0], [0, eY ? 1 : -1, 0], 'b = ' + F(b, 2) + ' m');
  sc.etext([eX, 0, 0], [eX, d, 0], [eX ? 1 : -1, 0, 0], 'd = ' + F(d, 2) + ' m');
  sc.dimC([[0, 0], [b, 0], [b, d], [0, d]], 0.04 * span, 0, h, 'h = ' + F(h, 2) + ' m');
  windArrows(sc, [0.2, 0.5, 0.8].map(f => [f * b, -0.06 * span, 0.55 * h]), [0, 1], 0.25 * span, 'wiatr');
  return mk(sc, { title: 'Widok 3D – tarcie na powierzchniach równoległych do wiatru', legend: false, caption: fr ? 'A<tspan dy="3" font-size="8">fr</tspan><tspan dy="-3"> – dach i ściany boczne za odcinkiem min(2b; 4h) od krawędzi nawietrznej · F</tspan><tspan dy="3" font-size="8">fr</tspan><tspan dy="-3"> = ' + F(Ffr, 2) + ' kN</tspan>' : 'd ≤ min(2b; 4h) – brak powierzchni tarcia (A<tspan dy="3" font-size="8">fr</tspan><tspan dy="-3"> = 0)</tspan>' });
}

/* widok raportu: kierunek patrzenia, z którego widać najwięcej różnych stref, a najmniejsza z nich jest możliwie duża
   (przy równych – bliżej widoku domyślnego). build(V) – scena dla widoku V; az0, el0 – widok domyślny */
function bestView(build, az0, el0) {
  let best = null;
  [22, 30, 38, 46, 55].forEach(el => {
    for (let da = -90; da <= 90; da += 15) {
      let part; try { part = build(mkView(az0 + da, el)); } catch (e) { part = null; }
      if (!part) continue;
      const V = part.sc.V, A = {};
      part.sc.zl.forEach(z => { A[z.k] = (A[z.k] || 0) + Math.abs(area2(z.P.map(V.pr))); });
      const ks = Object.keys(A), tot = ks.reduce((t, k) => t + A[k], 0);
      if (!ks.length || tot <= 0) continue;
      const vis = ks.filter(k => A[k] > 0.004 * tot), mn = vis.length ? Math.min(...vis.map(k => A[k])) / tot : 0;
      const sc = vis.length * 10 + Math.min(mn / 0.04, 1) * 4 - Math.abs(da) * 0.012 - Math.abs(el - el0) * 0.03;
      if (!best || sc > best.s + 1e-9) best = { s: sc, da, el };
    }
  });
  return best || { da: 0, el: el0 };
}

const BLD = ['walls', 'flat', 'mono', 'duo', 'hip'];
/* wspólne wejście: c – pozycja, r – wyniki, D – kierunek (budynki), sel – wybrana strefa,
   view – {da: obrót względem widoku domyślnego [°], el: wysokość [°], z: powiększenie, px, py: przesunięcie,
           ts: skala napisów (≥ 1), auto: kierunek dobrany tak, by widać było wszystkie strefy, hid: strefy niewidoczne linią przerywaną} */
function wind3d(c, r, D, sel, view) {
  if (!c || !r) return '';
  const isB = BLD.includes(c.type);
  if (isB && !D) return '';
  view = view || {};
  try {
    const az0 = isB && D.th === '180' ? AZ0 + 180 : AZ0;
    const build = V => (isB ? bld(c, r, D, sel, V) : c.type === 'canopy1' || c.type === 'canopy2' ? canopy(c, r, sel, V) : c.type === 'fwall' ? fwall(c, r, sel, V)
      : c.type === 'sign' ? sign(c, r, V) : c.type === 'force' ? force(c, r, V) : c.type === 'fric' ? fric(c, r, V) : null);
    let da = isNum(view.da) ? view.da : 0, el = isNum(view.el) ? view.el : EL0;
    if (view.auto) ({ da, el } = bestView(build, az0, EL0));
    const part = build(mkView(az0 + da, Math.min(Math.max(el, EL_MIN), EL_MAX)));
    return part ? render(part, part.o, view) : '';
  } catch (e) { if (root.console) console.error(e); }
  return '';
}
SVG.wind3d = wind3d;
SVG.wind3d.clip = clip;
SVG.wind3d.EL0 = EL0;
SVG.wind3d.AZ0 = AZ0;
SVG.wind3d.EL_MIN = EL_MIN;
SVG.wind3d.EL_MAX = EL_MAX;
/* silnik widoków 3D (także śnieg) */
SVG.v3d = { mkView, scene, render, clip, dedupe, cen, newell, mk, bestView, AZ0, EL0, EL_MIN, EL_MAX, ZMIN, ZMAX, TSMAX, LIGHT };
})(typeof window !== 'undefined' ? window : globalThis);
