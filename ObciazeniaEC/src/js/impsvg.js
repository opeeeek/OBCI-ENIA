/* =====================================================================
   ObciążeniaEC – schematy obciążeń użytkowych (PN-EN 1991-1-1, PN-EN 1991-1-6)
   kategorie użytkowania (q_k, Q_k), ścianki działowe, bariery, wózki widłowe,
   obciążenia montażowe przy betonowaniu, inne oddziaływania zmienne.
   Rysunki poglądowe (bez skali) z wartościami z obliczeń.
   ===================================================================== */
(function (root) {
'use strict';
const SVG = root.SVG, EC = root.EC;
const { F, isNum } = EC;
const fx = v => (+v).toFixed(1);
const ar = SVG.arrow;
const fig = (svg, cap) => `<figure>${svg}<figcaption>${cap}</figcaption></figure>`;
/* rysunek przycięty do pasa y0–y1 (bez pustych marginesów) */
const pic = (y0, y1, body, lab) => `<svg viewBox="0 ${y0} 320 ${y1 - y0}" class="impsvg" role="img" aria-label="${lab}">${body}</svg>`;
/* tekst z indeksem dolnym: T('q', 'k', ' = 2,00 kN/m²') */
const T = (b, s, rest) => `${b}<tspan dy="2.5" font-size="7.5">${s}</tspan><tspan dy="-2.5">${rest || ''}</tspan>`;
const tx = (x, y, t, o) => { o = o || {}; return `<text x="${fx(x)}" y="${fx(y)}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.c ? ` class="${o.c}"` : ''}>${t}</text>`; };
const sup = (x, y) => `<path class="isup" d="M${fx(x)} ${fx(y)}L${fx(x - 6)} ${fx(y + 9)}H${fx(x + 6)}Z"/>`;
const slab = (x0, x1, y, t, o) => `<rect class="bld" x="${fx(x0)}" y="${fx(y)}" width="${fx(x1 - x0)}" height="${fx(t)}"/>` + (o && o.nosup ? '' : sup(x0 + 10, y + t) + sup(x1 - 10, y + t));
/* obciążenie równomierne na odcinku x0–x1 (spód yb, wysokość h, n strzałek) */
function udl(x0, x1, yb, h, n, lab) {
  let s = `<rect class="ld" x="${fx(x0)}" y="${fx(yb - h)}" width="${fx(x1 - x0)}" height="${fx(h)}"/>`;
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; s += ar(x, yb - h + 1, x, yb - 0.5); }
  if (lab) s += tx((x0 + x1) / 2, yb - h - 5, lab, { a: 'middle' });
  return s;
}
function dimH(x0, x1, y, t, up) { return `<g class="dim"><line x1="${fx(x0)}" y1="${fx(y)}" x2="${fx(x1)}" y2="${fx(y)}"/><line x1="${fx(x0)}" y1="${fx(y - 4)}" x2="${fx(x0)}" y2="${fx(y + 4)}"/><line x1="${fx(x1)}" y1="${fx(y - 4)}" x2="${fx(x1)}" y2="${fx(y + 4)}"/></g>` + tx((x0 + x1) / 2, up ? y - 5 : y + 12, t, { a: 'middle', c: 't2' }); }
function dimV(x, y0, y1, t, side) { const o = side === 'l' ? -1 : 1; return `<g class="dim"><line x1="${fx(x)}" y1="${fx(y0)}" x2="${fx(x)}" y2="${fx(y1)}"/><line x1="${fx(x - 4)}" y1="${fx(y0)}" x2="${fx(x + 4)}" y2="${fx(y0)}"/><line x1="${fx(x - 4)}" y1="${fx(y1)}" x2="${fx(x + 4)}" y2="${fx(y1)}"/></g>` + tx(x + o * 6, (y0 + y1) / 2 + 3.5, t, { a: o < 0 ? 'end' : 'start', c: 't2' }); }
const fmt = (v, d) => (isNum(v) ? F(v, d) : '—');

/* ---------- kategorie użytkowania ---------- */
function cat(it, r) {
  const c = EC.CAT[it.cat] || EC.CAT.A1, g = c.g, X0 = 24, X1 = 296, Y = 96;
  const red = isNum(r.alpha) && Math.abs(r.alpha - 1) > 1e-9;
  let h = '';
  const qlab = red ? T('q', 'k,red', ' = α·q') + T('', 'k', ' = ' + fmt(r.qk, 2) + ' kN/m²') : T('q', 'k', ' = ' + fmt(r.qk, 2) + ' kN/m²');
  const A = g === 'H' ? '<line class="gnd" x1="60" y1="70" x2="60" y2="96"/><line class="gnd" x1="190" y1="70" x2="190" y2="96"/>' + dimH(60, 190, 124, 'A ≤ 10 m² – w dowolnym miejscu dachu') : '';
  h += fig(pic(56, g === 'H' ? 142 : 120, slab(X0, X1, Y, 10) + (g === 'H' ? udl(60, 190, Y, 22, 7, qlab) : udl(X0, X1, Y, 22, 12, qlab)) + A, 'Obciążenie równomierne'),
    (g === 'H' ? 'Dach kat. H – q<sub>k</sub> na powierzchni A ≤ 10 m² w dowolnym miejscu' : 'Obciążenie równomierne q<sub>k</sub> – na całej powierzchni lub jej części (układ najniekorzystniejszy)') + (red ? '; α = ' + F(r.alpha, 3) : ''));
  if (isNum(it.Qk)) {
    if (g === 'F' || g === 'G') {
      const fp = g === 'F' ? '100×100 mm' : '200×200 mm', xa = 110, xb = 220;
      let s = slab(X0, X1, 92, 10) + ar(xa, 40, xa, 91) + ar(xb, 40, xb, 91) + tx(xa, 34, T('Q', 'k', '/2'), { a: 'middle' }) + tx(xb, 34, T('Q', 'k', '/2'), { a: 'middle' });
      s += `<rect class="ld" x="${xa - 6}" y="89" width="12" height="3"/><rect class="ld" x="${xb - 6}" y="89" width="12" height="3"/>` + dimH(xa, xb, 122, '1,80 m');
      h += fig(pic(22, 140, s, 'Oś pojazdu'), `Oś pojazdu Q<sub>k</sub> = ${fmt(it.Qk, 1)} kN – dwa koła po ${fmt(it.Qk / 2, 1)} kN, ślad koła ${fp}, rozstaw 1,80 m`);
    } else {
      const xq = 128;
      let s = slab(X0, X1, Y, 10) + ar(xq, 36, xq, Y - 3) + `<rect class="ld" x="${xq - 5}" y="${Y - 3}" width="10" height="3"/>` + tx(xq + 8, 44, T('Q', 'k', ' = ' + fmt(it.Qk, 1) + ' kN'));
      s += `<rect class="ld" x="236" y="26" width="30" height="30"/>` + tx(251, 70, '50 × 50 mm', { a: 'middle', c: 't2' }) + tx(251, 18, 'rzut', { a: 'middle', c: 't2' });
      h += fig(pic(6, 120, s, 'Obciążenie skupione'), 'Obciążenie skupione Q<sub>k</sub> – na kwadracie 50×50 mm w dowolnym miejscu; sprawdzane oddzielnie (bez łączenia z q<sub>k</sub>)');
    }
  }
  if (g === 'E' && isNum(it.storeH) && it.storeH > 0 && isNum(it.storeG)) {
    const qs = it.storeG * it.storeH;
    const s = slab(X0, X1, 100, 10) + `<rect class="istore" x="70" y="46" width="180" height="54"/>` + dimV(262, 46, 100, 'h = ' + F(it.storeH, 2) + ' m') + tx(160, 77, 'γ = ' + F(it.storeG, 1) + ' kN/m³', { a: 'middle' });
    h += fig(pic(38, 124, s, 'Składowanie'), `Składowany materiał: q = γ·h = ${F(qs, 2)} kN/m² ${qs > r.qk ? '> q<sub>k</sub>' : '≤ q<sub>k</sub>'}`);
  }
  return h;
}

/* ---------- ścianki działowe ---------- */
function part(it, r) {
  const X0 = 24, X1 = 296, Y = 104, w = r.wline, over = isNum(w) && w > 3;
  let s = slab(X0, X1, Y, 10) + `<rect class="iwall" x="152" y="${Y - 62}" width="14" height="62"/>` + ar(159, 18, 159, Y - 64) + tx(170, 28, T('G', 'k', ' = ' + fmt(w, 2) + ' kN/m'));
  if (it.wmode === 'calc') s += dimV(184, Y - 62, Y, 'h = ' + fmt(it.wh, 2) + ' m') + tx(144, Y - 30, 'g = ' + fmt(it.wg, 2) + ' kN/m²', { a: 'end', c: 't2' });
  let h = fig(pic(10, 128, s, 'Ścianka działowa'), 'Ścianka działowa – ciężar na metr długości G<sub>k</sub>');
  const s2 = over ? slab(X0, X1, Y, 10) + `<rect class="iwall" x="152" y="${Y - 62}" width="14" height="62"/>` + tx(160, 30, 'G > 3,0 kN/m – obciążenie liniowe stałe', { a: 'middle' })
    : slab(X0, X1, Y, 10) + udl(X0, X1, Y, 20, 12, T('q', 'k', ' = ' + fmt(r.qk, 2) + ' kN/m² (zastępczo)'));
  h += fig(pic(over ? 18 : 64, 128, s2, 'Obciążenie zastępcze'), over ? 'Ścianka cięższa niż 3,0 kN/m – nie zastępuje się jej obciążeniem równomiernym' : 'Obciążenie zastępcze q<sub>k</sub> – równomierne, dodawane do obciążenia użytkowego stropu');
  return h;
}

/* ---------- bariery ---------- */
function barrier(it, r) {
  const Y = 112, xe = 210;
  let s = slab(30, xe, Y, 12, { nosup: true }) + `<line class="iwall2" x1="${xe - 8}" y1="${Y}" x2="${xe - 8}" y2="38"/><rect class="iwall" x="${xe - 14}" y="34" width="14" height="6"/>`;
  s += ar(130, 42, xe - 15, 42) + tx(126, 38, T('q', 'k', ' = ' + fmt(r.qk, 2) + ' kN/m'), { a: 'end' }) + dimV(xe + 16, 40, Y, 'h ≤ 1,2 m');
  let h = fig(pic(26, 130, s, 'Bariera – przekrój'), 'Przekrój – obciążenie poziome na wysokości poręczy (nie wyżej niż 1,2 m)');
  let p = `<line class="iwall2" x1="30" y1="86" x2="290" y2="86"/>`;
  for (let x = 40; x <= 280; x += 24) p += ar(x, 56, x, 84);
  p += tx(160, 46, T('q', 'k', ' = ' + fmt(r.qk, 2) + ' kN/m – na całej długości poręczy'), { a: 'middle' }) + tx(160, 104, 'poręcz / krawędź balustrady', { a: 'middle', c: 't2' });
  h += fig(pic(30, 112, p, 'Bariera – rzut'), 'Rzut – obciążenie liniowe wzdłuż poręczy');
  return h;
}

/* ---------- wózki widłowe ---------- */
function fork(it, r) {
  const k = EC.FORK[it.fl] || EC.FORK.FL1, GY = 118;
  let s = `<line class="gnd" x1="20" y1="${GY}" x2="300" y2="${GY}"/>`;
  s += `<rect class="bld" x="64" y="70" width="140" height="36" rx="3"/><rect class="bld" x="96" y="44" width="54" height="26"/><rect class="iwall" x="204" y="22" width="7" height="86"/><rect class="iwall" x="211" y="102" width="56" height="4"/>`;
  s += `<circle class="iwh" cx="182" cy="${GY - 12}" r="12"/><circle class="iwh" cx="88" cy="${GY - 10}" r="10"/>`;
  s += ar(182, 20, 182, GY - 26) + tx(178, 16, T('Q', 'k,dyn', ' = φ·Q') + T('', 'k', ' = ' + fmt(r.Qdyn, 1) + ' kN'), { a: 'end' });
  s += ar(182, GY + 9, 136, GY + 9) + tx(188, GY + 13, T('H = 0,3·Q', 'k', ' = ' + fmt(0.3 * r.Qk, 1) + ' kN'));
  s += dimH(64, 267, GY + 30, 'l = ' + F(k.l, 2) + ' m');
  let h = fig(pic(4, GY + 48, s, 'Wózek widłowy – widok z boku'), `Wózek ${esc(it.fl || 'FL1')} – obciążenie osi z φ = ${it.tyre === 'solid' ? '2,00 (opony pełne)' : '1,40 (opony pneumatyczne)'}`);
  const cx = 160, aw = Math.min(k.a / k.b, 1) * 150, bw = 150;
  let p = `<rect class="bld" x="${cx - bw / 2}" y="34" width="${bw}" height="60" rx="3"/>`;
  [-1, 1].forEach(sg => { const x = cx + sg * aw / 2; p += `<rect class="iwh" x="${x - 7}" y="80" width="14" height="22" rx="2"/>` + tx(x, 118, T('Q', 'k,dyn', '/2'), { a: 'middle' }); });
  p += dimH(cx - aw / 2, cx + aw / 2, 132, 'a = ' + F(k.a, 2) + ' m (rozstaw kół)') + dimH(cx - bw / 2, cx + bw / 2, 24, 'b = ' + F(k.b, 2) + ' m', true);
  p += tx(cx, 66, 'oś przednia: ' + fmt(r.Qdyn / 2, 1) + ' kN na koło', { a: 'middle', c: 't2' });
  h += fig(pic(8, 150, p, 'Wózek widłowy – rzut osi'), 'Rzut – oś przednia: dwa koła po Q<sub>k,dyn</sub>/2');
  return h;
}

/* ---------- obciążenia montażowe (betonowanie) ---------- */
function constr(it, r) {
  const Y = 92, X0 = 16, X1 = 304, wa = 96, xa = 112, xb = xa + wa;
  const ho = 16, hw = 30;
  let s = `<rect class="bld" x="${X0}" y="${Y}" width="${X1 - X0}" height="9"/><line class="iwall2" x1="${X0}" y1="${Y + 11}" x2="${X1}" y2="${Y + 11}"/>`;
  for (let x = X0 + 16; x < X1; x += 36) s += `<line class="iprop" x1="${x}" y1="${Y + 11}" x2="${x}" y2="132"/>`;
  s += `<line class="gnd" x1="${X0}" y1="132" x2="${X1}" y2="132"/>`;
  s += udl(X0, xa, Y, ho, 4, '') + udl(xb, X1, Y, ho, 4, '') + udl(xa, xb, Y, hw, 4, '');
  s += tx((X0 + xa) / 2, Y - ho - 5, T('Q', 'cf', ' + 0,75'), { a: 'middle' }) + tx((xb + X1) / 2, Y - ho - 5, T('Q', 'cf', ' + 0,75'), { a: 'middle' }) + tx((xa + xb) / 2, Y - hw - 5, T('Q', 'cf', ' + q') + T('', '(2)'), { a: 'middle' });
  s += dimH(xa, xb, Y - hw - 20, 'obszar roboczy 3 × 3 m', true);
  s += tx(X0, 145, 'deskowanie i podpory (Q', { c: 't2' }).replace('(Q</text>', '(Q<tspan dy="2.5" font-size="7.5">cc</tspan><tspan dy="-2.5">)</tspan></text>');
  return fig(pic(22, 150, s, 'Betonowanie'), `Betonowanie stropu: Q<sub>cf</sub> = ${fmt(r.Qcf, 2)} kN/m²; w obszarze roboczym ${fmt(r.Qcf + r.q2, 2)} kN/m², poza nim ${fmt(r.Qcf + 0.75, 2)} kN/m²; deskowanie Q<sub>cc</sub> = ${fmt(r.Qcc, 2)} kN/m²`);
}

/* ---------- inne ---------- */
function other(it, r) {
  const u = r.unit || 'kN/m²', Y = 96;
  if (u === 'kN') return fig(pic(22, 120, slab(24, 296, Y, 10) + ar(160, 30, 160, Y - 1) + tx(168, 40, T('Q', 'k', ' = ' + fmt(r.qk, 2) + ' kN')), 'Siła skupiona'), 'Oddziaływanie zmienne – siła skupiona');
  return fig(pic(56, 120, slab(24, 296, Y, 10) + udl(24, 296, Y, 22, 12, T('q', 'k', ' = ' + fmt(r.qk, 3) + ' ' + u)), 'Obciążenie'), u === 'kN/m' ? 'Oddziaływanie zmienne – obciążenie liniowe' : 'Oddziaływanie zmienne – obciążenie równomierne');
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

SVG.imp = function (it, r) {
  if (!it || !r) return '';
  try {
    const f = { cat, part, barrier, fork, constr }[it.kind] || other;
    return f(it, r);
  } catch (e) { if (root.console) console.error(e); return ''; }
};
})(typeof window !== 'undefined' ? window : globalThis);
