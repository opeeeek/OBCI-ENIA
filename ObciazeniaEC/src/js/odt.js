/* =====================================================================
   ObciążeniaEC – raport do edycji w formacie OpenDocument Text (.odt)
   (LibreOffice / OpenOffice Writer, MS Word). HTML raportu → content.xml: nagłówki, akapity, tabele, indeksy dolne i górne,
   pogrubienia, tok obliczeń (numerowane wzory), wartości (k = v), rysunki SVG zamienione na PNG; archiwum ZIP bez kompresji.
   Sposób jak w BelkaŻB (BZR.odt), dostosowany do układu raportu zestawienia obciążeń.
   ===================================================================== */
'use strict';
const ODT = (function () {
  const X = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const SVG_PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-family', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'paint-order', 'visibility', 'display'];

  /* rysunek SVG → PNG (style z arkusza przepisane do atrybutów, bo obraz SVG nie widzi arkusza strony) */
  async function svgPng(svg, pics) {
    const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width ? svg.viewBox.baseVal : null;
    const bb = svg.getBoundingClientRect();
    const w = vb ? vb.width : (+svg.getAttribute('width') || bb.width || 800), h = vb ? vb.height : (+svg.getAttribute('height') || bb.height || 400);
    const cl = svg.cloneNode(true);
    const src = [svg, ...svg.querySelectorAll('*')], dst = [cl, ...cl.querySelectorAll('*')];
    src.forEach((el, i) => {
      const d = dst[i]; if (!d || !d.style) return;
      let cs; try { cs = getComputedStyle(el); } catch (e) { return; }
      SVG_PROPS.forEach(p => { const v = cs.getPropertyValue(p); if (v !== '' && v != null) d.style.setProperty(p, v); });
    });
    cl.querySelectorAll('.lyhit, [data-wz] .hit').forEach(el => el.remove());
    cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', w); cl.setAttribute('height', h);
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
    const img = new Image(); await new Promise(res => { img.onload = res; img.onerror = res; img.src = url; });
    const k = 2, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    const cx = cv.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, cv.width, cv.height);
    try { cx.drawImage(img, 0, 0, cv.width, cv.height); } catch (e) { /* rysunek pominięty */ }
    let b64; try { b64 = cv.toDataURL('image/png').split(',')[1]; } catch (e) { return ''; }
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const name = `Pictures/r${pics.length + 1}.png`; pics.push({ name, data: u });
    const wcm = Math.min(16.5, Math.max(4, w / 96 * 2.54 * 0.8)), hcm = wcm * h / w;
    return `<draw:frame draw:name="r${pics.length}" text:anchor-type="as-char" svg:width="${wcm.toFixed(2)}cm" svg:height="${hcm.toFixed(2)}cm"><draw:image xlink:href="${name}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`;
  }

  async function build(html, title) {
    const host = document.createElement('div');
    host.className = 'paper';
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:960px;';
    host.innerHTML = `<div class="rep">${html}</div>`;
    document.body.appendChild(host);
    const root = host.firstElementChild;
    const pics = [];
    let body = '', colStyles = '', tabN = 0;
    const P = (st, tx) => { if (tx.replace(/<text:tab\/>/g, '').trim()) body += `<text:p text:style-name="${st}">${tx}</text:p>`; };
    const inline = async el => {
      let o = '';
      for (const n of el.childNodes) {
        if (n.nodeType === 3) { o += X(n.nodeValue.replace(/\s+/g, ' ')); continue; }
        if (n.nodeType !== 1) continue;
        const t = n.tagName.toLowerCase(), cl = n.classList;
        if (t === 'svg') { o += await svgPng(n, pics); continue; }
        if (t === 'br') { o += '<text:line-break/>'; continue; }
        if (t === 'style' || t === 'script' || (t === 'button' && cl.contains('lnk'))) continue;
        if (t === 'sub') { o += `<text:span text:style-name="Tsub">${await inline(n)}</text:span>`; continue; }
        if (t === 'sup') { o += `<text:span text:style-name="Tsup">${await inline(n)}</text:span>`; continue; }
        if (t === 'small') { o += ' ' + await inline(n); continue; }
        if (t === 'b' || t === 'strong' || cl.contains('chip') || cl.contains('lygv')) { o += `<text:span text:style-name="Tb">${await inline(n)}</text:span>`; continue; }
        if (t === 'i' || t === 'em') { o += `<text:span text:style-name="Ti">${await inline(n)}</text:span>`; continue; }
        if (t === 'u') { o += `<text:span text:style-name="Tu">${await inline(n)}</text:span>`; continue; }
        if (cl.contains('ok') || cl.contains('fail') || cl.contains('warn')) { o += `<text:span text:style-name="${cl.contains('ok') ? 'Tok' : cl.contains('fail') ? 'Tfail' : 'Twarn'}">${await inline(n)}</text:span>`; continue; }
        if (cl.contains('rf')) { o += `<text:tab/><text:span text:style-name="Tref">${await inline(n)}</text:span>`; continue; }
        if (t === 'td' || t === 'th' || t === 'li' || t === 'div' || t === 'p') { const s = await inline(n); o += (o && !/\s$/.test(o) ? ' ' : '') + s; continue; }
        o += await inline(n);
      }
      return o;
    };
    const table = async n => {
      const rows = [...n.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr, :scope > tr')];
      if (!rows.length) return;
      const nc = Math.max(...rows.map(r => [...r.children].reduce((a, c) => a + (+c.getAttribute('colspan') || 1), 0)));
      /* szerokości kolumn proporcjonalne do najdłuższego słowa / tekstu w kolumnie (nagłówki nie łamią się w połowie słowa) */
      const wt = Array(nc).fill(3);
      rows.forEach(r => { let j = 0; for (const c of r.children) { const cs = +c.getAttribute('colspan') || 1; if (cs === 1 && j < nc) { const tx = (c.textContent || '').replace(/\s+/g, ' ').trim(); const word = Math.max(0, ...tx.split(' ').map(w => w.length)); wt[j] = Math.max(wt[j], Math.min(30, Math.max(word + 1, Math.sqrt(tx.length) * 2.2))); } j += cs; } });
      const tn = ++tabN;
      colStyles += wt.map((w, j) => `<style:style style:name="T${tn}c${j}" style:family="table-column"><style:table-column-properties style:rel-column-width="${Math.round(w * 100)}*"/></style:style>`).join('');
      body += `<table:table table:name="Tabela${tn}" table:style-name="Tab">${wt.map((w, j) => `<table:table-column table:style-name="T${tn}c${j}"/>`).join('')}`;
      for (const r of rows) {
        body += '<table:table-row>';
        let k = 0;
        for (const c of r.children) {
          const cs = +c.getAttribute('colspan') || 1; k += cs;
          const st = c.tagName === 'TH' || r.parentElement.tagName === 'THEAD' ? 'Th' : c.classList.contains('num') ? 'TdR' : 'Td';
          body += `<table:table-cell table:style-name="${c.tagName === 'TH' || r.parentElement.tagName === 'THEAD' ? 'CellH' : 'Cell'}" office:value-type="string"${cs > 1 ? ` table:number-columns-spanned="${cs}"` : ''}><text:p text:style-name="${st}">${await inline(c)}</text:p></table:table-cell>`;
          for (let j = 1; j < cs; j++) body += '<table:covered-table-cell/>';
        }
        for (; k < nc; k++) body += '<table:table-cell table:style-name="Cell" office:value-type="string"><text:p text:style-name="Td"/></table:table-cell>';
        body += '</table:table-row>';
      }
      body += '</table:table>';
    };
    const figure = async n => {
      const svgs = [...n.querySelectorAll('svg')];
      for (const s of svgs) { const fr = await svgPng(s, pics); if (fr) body += `<text:p text:style-name="Fig">${fr}</text:p>`; }
      const cap = n.querySelector('figcaption, .cap'); if (cap) P('Cap', await inline(cap));
    };
    const BLOCK = /^(h[1-6]|table|div|p|ul|ol|figure|section|details|blockquote)$/i;
    const block = async el => {
      for (const n of el.childNodes) {
        if (n.nodeType === 3) { if (n.nodeValue.trim()) P('Body', X(n.nodeValue.trim())); continue; }
        if (n.nodeType !== 1) continue;
        const t = n.tagName.toLowerCase(), cl = n.classList;
        if (t === 'br' || t === 'style' || t === 'script' || t === 'button' || t === 'input') continue;
        if (t === 'h1') { body += `<text:p text:style-name="Title">${await inline(n)}</text:p>`; continue; }
        if (/^h[2-6]$/.test(t)) { const lv = Math.min(4, +t[1] - 1); body += `<text:h text:style-name="H${lv}" text:outline-level="${lv}">${await inline(n)}</text:h>`; continue; }
        if (t === 'table') { if (cl.contains('pwrap')) { const tb = n.querySelector('td.pbody'); if (tb) await block(tb); continue; } await table(n); continue; }
        if (t === 'svg') { const fr = await svgPng(n, pics); if (fr) body += `<text:p text:style-name="Fig">${fr}</text:p>`; continue; }
        if (t === 'figure') { await figure(n); continue; }
        if (cl.contains('kvs')) {
          const parts = [];
          for (const kv of n.querySelectorAll('.kv')) { const k = kv.querySelector('.k'), v = kv.querySelector('.v'); parts.push(`${k ? await inline(k) : ''} = <text:span text:style-name="Tb">${v ? await inline(v) : ''}</text:span>`); }
          P('Kv', parts.join('<text:s/>;<text:s/> ')); continue;
        }
        if (t === 'ol' && cl.contains('steps')) {
          let i = 0;
          for (const li of n.children) { i++; const f = li.querySelector('.f'), rf = li.querySelector('.rf'); P('Eq', `${i}.<text:tab/>${f ? await inline(f) : await inline(li)}${rf ? `<text:line-break/><text:span text:style-name="Tref">${await inline(rf)}</text:span>` : ''}`); }
          continue;
        }
        if (t === 'ul' || t === 'ol') { let i = 0; for (const li of n.children) { i++; P('Li', `${t === 'ol' ? i + '.' : '•'}<text:tab/>${await inline(li)}`); } continue; }
        if (cl.contains('msg') || cl.contains('w')) { P(cl.contains('err') ? 'Err' : cl.contains('ok') ? 'Okp' : 'Warn', await inline(n)); continue; }
        if (cl.contains('note') || cl.contains('nt') || cl.contains('hint')) { P('Note', await inline(n)); continue; }
        if (cl.contains('lsub')) { P('Sub', await inline(n)); continue; }
        if (n.querySelector('svg') && !n.querySelector('table, .kvs, ol.steps, h3, h4') ) { await figure(n); continue; }
        if (t === 'div' || t === 'section' || t === 'details' || t === 'blockquote') {
          if ([...n.children].some(c => BLOCK.test(c.tagName) || c.classList.contains('kvs'))) { await block(n); continue; }
          P('Body', await inline(n)); continue;
        }
        if (t === 'p') { P('Body', await inline(n)); continue; }
        P('Body', await inline(n));
      }
    };
    try { await block(root); } finally { host.remove(); }
    if (!/^<text:p text:style-name="Title">/.test(body) && title) body = `<text:p text:style-name="Title">${X(title)}</text:p>` + body;

    const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.2"';
    const ps = (n, o) => `<style:style style:name="${n}" style:family="paragraph"><style:paragraph-properties fo:margin-top="${o.mt || '0cm'}" fo:margin-bottom="${o.mb || '0.1cm'}"${o.ml ? ` fo:margin-left="${o.ml}" fo:text-indent="${o.ti || '0cm'}"` : ''}${o.al ? ` fo:text-align="${o.al}"` : ''}${o.bg ? ` fo:background-color="${o.bg}" fo:padding="0.08cm" fo:border-left="1.5pt solid ${o.bd || o.c || '#a35d00'}"` : ''}${o.keep ? ' fo:keep-with-next="always"' : ''}${o.tabs ? `><style:tab-stops>${o.tabs.map(p => `<style:tab-stop style:position="${p}"/>`).join('')}</style:tab-stops></style:paragraph-properties>` : '/>'}<style:text-properties fo:font-size="${o.fs || '10pt'}"${o.b ? ' fo:font-weight="bold"' : ''}${o.c ? ` fo:color="${o.c}"` : ''}${o.it ? ' fo:font-style="italic"' : ''}${o.mono ? ' style:font-name="Consolas" fo:font-family="Consolas, monospace"' : ''}/></style:style>`;
    const styles = `<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${NS}><office:styles><style:default-style style:family="paragraph"><style:text-properties style:font-name="Calibri" fo:font-family="Calibri, Arial, sans-serif" fo:font-size="10pt" fo:language="pl" fo:country="PL"/></style:default-style></office:styles><office:automatic-styles><style:page-layout style:name="PL"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="1.8cm" fo:margin-bottom="1.8cm" fo:margin-left="2cm" fo:margin-right="1.8cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="PL"/></office:master-styles></office:document-styles>`;
    const content = `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${NS}><office:automatic-styles>` +
      ps('Title', { fs: '16pt', b: true, mb: '0.3cm' }) + ps('H1', { fs: '13pt', b: true, mt: '0.45cm', mb: '0.15cm', c: '#0f3f86', keep: true }) + ps('H2', { fs: '11pt', b: true, mt: '0.3cm', mb: '0.1cm', keep: true }) + ps('H3', { fs: '10pt', b: true, mt: '0.2cm', keep: true }) + ps('H4', { fs: '10pt', b: true, it: true, mt: '0.15cm', keep: true }) +
      ps('Body', {}) + ps('Kv', { mt: '0.05cm', mb: '0.12cm' }) + ps('Eq', { ml: '0.9cm', ti: '-0.5cm', tabs: ['0cm'], fs: '9.5pt', mb: '0.06cm' }) + ps('Li', { ml: '0.9cm', ti: '-0.5cm', tabs: ['0cm'] }) +
      ps('Note', { fs: '9pt', it: true, c: '#4a5466' }) + ps('Sub', { b: true, c: '#0f3f86', mt: '0.15cm', keep: true }) + ps('Cap', { fs: '9pt', c: '#4a5466', al: 'center', mb: '0.2cm' }) + ps('Fig', { mt: '0.15cm', mb: '0.05cm', al: 'center', keep: true }) +
      ps('Warn', { fs: '9.5pt', bg: '#fdf1dc', bd: '#a35d00' }) + ps('Err', { fs: '9.5pt', bg: '#fde8e8', bd: '#c0262d' }) + ps('Okp', { fs: '9.5pt', bg: '#e6f4ea', bd: '#1d7f3c' }) +
      ps('Td', { fs: '9pt', mb: '0cm' }) + ps('TdR', { fs: '9pt', mb: '0cm', al: 'end' }) + ps('Th', { fs: '9pt', b: true, mb: '0cm' }) +
      `<style:style style:name="Tsub" style:family="text"><style:text-properties style:text-position="sub 58%"/></style:style><style:style style:name="Tsup" style:family="text"><style:text-properties style:text-position="super 58%"/></style:style><style:style style:name="Tb" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style><style:style style:name="Ti" style:family="text"><style:text-properties fo:font-style="italic"/></style:style><style:style style:name="Tu" style:family="text"><style:text-properties style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"/></style:style><style:style style:name="Tref" style:family="text"><style:text-properties fo:font-size="8.5pt" fo:color="#5b6576"/></style:style>` +
      `<style:style style:name="Tok" style:family="text"><style:text-properties fo:color="#1d7f3c" fo:font-weight="bold"/></style:style><style:style style:name="Tfail" style:family="text"><style:text-properties fo:color="#c0262d" fo:font-weight="bold"/></style:style><style:style style:name="Twarn" style:family="text"><style:text-properties fo:color="#a35d00" fo:font-weight="bold"/></style:style>` +
      `<style:style style:name="Tab" style:family="table"><style:table-properties style:width="17cm" style:rel-width="100%" table:align="margins" fo:margin-top="0.12cm" fo:margin-bottom="0.15cm"/></style:style><style:style style:name="Cell" style:family="table-cell"><style:table-cell-properties fo:padding="0.05cm" fo:border="0.5pt solid #9aa3b0"/></style:style><style:style style:name="CellH" style:family="table-cell"><style:table-cell-properties fo:padding="0.05cm" fo:border="0.5pt solid #9aa3b0" fo:background-color="#eef2f7"/></style:style>` +
      colStyles + `</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`;
    const manifest = `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text" manifest:version="1.2"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>${pics.map(p => `<manifest:file-entry manifest:full-path="${p.name}" manifest:media-type="image/png"/>`).join('')}</manifest:manifest>`;
    const enc = new TextEncoder();
    return zip([{ name: 'mimetype', data: enc.encode('application/vnd.oasis.opendocument.text') }, { name: 'META-INF/manifest.xml', data: enc.encode(manifest) }, { name: 'styles.xml', data: enc.encode(styles) }, { name: 'content.xml', data: enc.encode(content) }, ...pics]);
  }

  /* ZIP (metoda „stored”, CRC-32) – wystarcza dla OpenDocument; plik mimetype pierwszy i bez kompresji */
  let crcT = null;
  function zip(files) {
    const T = crcT || (crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })());
    const crc = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    const d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    files.forEach(f => {
      const nm = enc.encode(f.name), c = crc(f.data), sz = f.data.length;
      const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, tm, true); lh.setUint16(12, dt, true); lh.setUint32(14, c, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), nm, f.data);
      const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true); ch.setUint32(16, c, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      cen.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + sz;
    });
    const cs = cen.reduce((a, u) => a + u.length, 0), ed = new DataView(new ArrayBuffer(22)); ed.setUint32(0, 0x06054b50, true); ed.setUint16(8, files.length, true); ed.setUint16(10, files.length, true); ed.setUint32(12, cs, true); ed.setUint32(16, off, true);
    const all = [...parts, ...cen, new Uint8Array(ed.buffer)], n = all.reduce((a, u) => a + u.length, 0), out = new Uint8Array(n); let p = 0; all.forEach(u => { out.set(u, p); p += u.length; });
    return out;
  }
  return { build, zip };
})();
