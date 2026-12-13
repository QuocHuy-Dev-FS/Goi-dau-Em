'use strict';
/* Xuất Excel .xlsx thuần, không thư viện */
/* ================= XUẤT EXCEL (.xlsx thuần, không thư viện) ================= */
const XLS = (function () {
  const TBL = (function () {
    const t = []; for (let n = 0; n < 256; n++) {
      let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0;
    } return t;
  })();
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = TBL[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const enc = new TextEncoder();
  const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheetXml(rows, widths) {
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
    if (widths && widths.length) x += '<cols>' + widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>';
    x += '<sheetData>';
    rows.forEach((r, ri) => {
      x += '<row r="' + (ri + 1) + '">';
      r.forEach((v, ci) => {
        if (v === '' || v === null || v === undefined) return;
        const ref = colName(ci) + (ri + 1);
        if (typeof v === 'number' && isFinite(v)) x += '<c r="' + ref + '"><v>' + v + '</v></c>';
        else x += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>';
      });
      x += '</row>';
    });
    return x + '</sheetData></worksheet>';
  }
  function zip(files) {
    const chunks = [], cd = []; let off = 0;
    files.forEach(f => {
      const data = enc.encode(f.s), name = enc.encode(f.n), crc = crc32(data);
      const lfh = new Uint8Array(30 + name.length), d1 = new DataView(lfh.buffer);
      d1.setUint32(0, 0x04034b50, true); d1.setUint16(4, 20, true);
      d1.setUint32(14, crc, true); d1.setUint32(18, data.length, true); d1.setUint32(22, data.length, true);
      d1.setUint16(26, name.length, true); lfh.set(name, 30);
      chunks.push(lfh, data);
      const cdh = new Uint8Array(46 + name.length), d2 = new DataView(cdh.buffer);
      d2.setUint32(0, 0x02014b50, true); d2.setUint16(4, 20, true); d2.setUint16(6, 20, true);
      d2.setUint32(16, crc, true); d2.setUint32(20, data.length, true); d2.setUint32(24, data.length, true);
      d2.setUint16(28, name.length, true); d2.setUint32(42, off, true); cdh.set(name, 46);
      cd.push(cdh); off += lfh.length + data.length;
    });
    let cdLen = 0; cd.forEach(c => cdLen += c.length);
    const eo = new Uint8Array(22), d3 = new DataView(eo.buffer);
    d3.setUint32(0, 0x06054b50, true); d3.setUint16(8, files.length, true); d3.setUint16(10, files.length, true);
    d3.setUint32(12, cdLen, true); d3.setUint32(16, off, true);
    return new Blob(chunks.concat(cd, [eo]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const safe = s => String(s).replace(/[\\\/\*\?\[\]:]/g, '-').slice(0, 31) || 'Sheet';
  return function (fileName, sheets) {
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const files = [
      { n: '[Content_Types].xml', s: H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' },
      { n: '_rels/.rels', s: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { n: 'xl/workbook.xml', s: H + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
        + sheets.map((s, i) => '<sheet name="' + xe(safe(s.name)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>' },
      { n: 'xl/_rels/workbook.xml.rels', s: H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '</Relationships>' }
    ];
    sheets.forEach((s, i) => files.push({ n: 'xl/worksheets/sheet' + (i + 1) + '.xml', s: sheetXml(s.rows, s.widths) }));
    taiVe(zip(files), fileName);
    toast('Đã xuất file ' + fileName, 'ok');
  };
})();
const stamp = () => { const d = new Date(); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
const xlsName = s => 'Em - ' + s + ' ' + stamp() + '.xlsx';

