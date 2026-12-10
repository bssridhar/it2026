/*
 * Outputs: the attachment PDFs (pages copied as they are from the signed scans – pdf-lib) and the Excel data sheet (ExcelJS).
 * window.AocOut = { ATT, attachments(files, pages, company), zip(atts), workbook(state, F, checks, atts) }
 */
(function (root) {
  'use strict';
  /* attachment for each kind of page – file name and the form it goes with */
  const ATT = {
    fs: { file: 'Financial_Statements', form: 'AOC-4', label: 'Copy of financial statements duly authenticated (section 134) – balance sheet, profit and loss, cash flow, notes' },
    auditor: { file: 'Auditors_Report', form: 'AOC-4', label: 'Auditor’s report (section 143), with its annexures' },
    board: { file: 'Boards_Report', form: 'AOC-4', label: 'Board’s report (section 134(3)), with its annexures' },
    notice: { file: 'Notice_of_AGM', form: 'AOC-4 / MGT-7 (optional)', label: 'Notice of the AGM (optional attachment)' },
    members: { file: 'List_of_Shareholders', form: 'MGT-7', label: 'List of shareholders / debenture holders' },
    mgt9: { file: 'MGT-9', form: '—', label: 'MGT-9 (extract of annual return) – no longer required to be attached to the Board’s report after the Companies (Management and Administration) Amendment Rules, 2021; keep it only if asked' },
    other: { file: 'Other_Document', form: 'optional', label: 'Other document (optional attachment)' }
  };
  const short = s => String(s || 'Company').replace(/\b(private|pvt\.?|limited|ltd\.?)\b/gi, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'Company';

  async function attachments(files, pages, company) {
    const PDFLib = root.PDFLib; if (!PDFLib) throw new Error('shared/pdf-lib.min.js is missing.');
    const src = [];
    for (let i = 0; i < files.length; i++) src[i] = files[i] ? await PDFLib.PDFDocument.load(files[i].bytes, { ignoreEncryption: true }) : null;
    const out = [];
    for (const type of Object.keys(ATT)) {
      const list = pages.filter(p => p.type === type && src[p.f]);
      if (!list.length) continue;
      const doc = await PDFLib.PDFDocument.create();
      doc.setTitle(ATT[type].label); doc.setProducer('Practice tool kit'); doc.setCreator('Practice tool kit');
      for (const p of list) { const [cp] = await doc.copyPages(src[p.f], [p.n - 1]); doc.addPage(cp); }
      const bytes = await doc.save({ useObjectStreams: true });
      out.push({ type, form: ATT[type].form, label: ATT[type].label, name: `${short(company)}_${ATT[type].file}.pdf`, bytes, pages: list.length, size: bytes.length,
        from: list.map(p => `${files[p.f].name} p.${p.n}`) });
    }
    return out;
  }
  function zip(atts) {
    const z = new root.PizZip(); atts.forEach(a => z.file(a.name, a.bytes, { binary: true }));
    return z.generate({ type: 'blob', mimeType: 'application/zip', compression: 'DEFLATE' });
  }

  /* ---------- Excel data sheet ---------- */
  const NAVY = 'FF1F3A5F', LINE = 'FFB9C4D4';
  function fmtVal(f, v) {
    if (!v) return '';
    if (f.t === 'list') return (v.v || []).map((r, i) => `${i + 1}. ` + f.cols.map(([k, h]) => r[k] ? `${h}: ${r[k]}` : '').filter(Boolean).join('; ')).join('\n');
    if (f.t === 'date' && v.v) return v.v.split('-').reverse().join('-');
    return v.v == null ? '' : String(v.v);
  }
  const srcText = v => !v || !v.src ? '' : v.src.kind === 'master' ? 'MCA master data' : v.src.kind === 'scan' ? `Scan p.${v.src.n}${v.src.fname ? ' (' + v.src.fname + ')' : ''}${v.src.checked ? ' – checked' : ' – to be checked'}` : v.src.kind === 'calc' ? 'Worked out' : 'Entered';
  function status(f, v) {
    if (v && v.na) return 'Not applicable';
    const filled = f.t === 'amt' ? v && (v.cy !== '' && v.cy != null) : f.t === 'list' ? v && v.v && v.v.length : v && v.v !== '' && v.v != null;
    if (filled) return v.src && v.src.kind === 'scan' && !v.src.checked ? 'To be checked' : 'Filled';
    return f.req ? 'Pending' : 'Optional – blank';
  }
  function sheetFor(wb, title, fields, vals) {
    const ws = wb.addWorksheet(title, { views: [{ state: 'frozen', ySplit: 3 }] });
    ws.columns = [{ width: 34 }, { width: 58 }, { width: 22 }, { width: 22 }, { width: 30 }, { width: 16 }];
    ws.mergeCells('A1:F1'); ws.getCell('A1').value = `${title} – data sheet`; ws.getCell('A1').font = { bold: true, size: 14, color: { argb: NAVY } };
    ws.mergeCells('A2:F2'); ws.getCell('A2').value = 'Field names follow the structure of the form (MCA V3) – check them against the form on the MCA portal. "To be checked": read from the scan – compare with the signed document.';
    ws.getCell('A2').font = { italic: true, size: 9, color: { argb: 'FF5B6475' } };
    if (title === 'MGT-7A') { ws.getCell('A2').value += ' MGT-7A is the abridged annual return of small companies and OPCs – fill only the fields that it has.'; }
    const h = ws.getRow(3); ['Section', 'Field', 'Value / this year', 'Previous year', 'Source', 'Status'].forEach((t, i) => { const c = h.getCell(i + 1); c.value = t; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = { bottom: { style: 'thin', color: { argb: LINE } } }; });
    let lastSec = '';
    fields.forEach(f => {
      const v = vals[f.id], st = status(f, v);
      const secName = /^MGT/.test(title) && f.form === 'both' ? 'I. Registration and other details (as in AOC-4)' : f.sec;
      const row = ws.addRow([secName !== lastSec ? secName : '', f.label, f.t === 'amt' ? (v && v.cy !== '' && v.cy != null ? +v.cy : '') : fmtVal(f, v), f.t === 'amt' ? (v && v.py !== '' && v.py != null ? +v.py : '') : '', srcText(v), st]);
      lastSec = secName;
      row.alignment = { vertical: 'top', wrapText: true };
      if (f.t === 'amt') { row.getCell(3).numFmt = '#,##0.00;[Red]-#,##0.00'; row.getCell(4).numFmt = '#,##0.00;[Red]-#,##0.00'; }
      row.getCell(1).font = { bold: true, color: { argb: NAVY } };
      const col = st === 'Pending' ? 'FFFDECEC' : st === 'To be checked' ? 'FFFFF6E0' : st === 'Not applicable' ? 'FFF1F3F6' : null;
      if (col) row.getCell(6).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col } };
      row.eachCell({ includeEmpty: true }, c => { c.border = { bottom: { style: 'hair', color: { argb: LINE } } }; });
    });
    return ws;
  }
  async function workbook(state, F, checks, atts) {
    const wb = new root.ExcelJS.Workbook(); wb.creator = 'Practice tool kit';
    const vals = state.vals, m = state.master || {};
    const sum = wb.addWorksheet('Summary');
    sum.columns = [{ width: 42 }, { width: 70 }];
    const r = (k, v, bold) => { const x = sum.addRow([k, v]); x.getCell(1).font = { bold: true }; if (bold) x.getCell(2).font = { bold: true }; x.alignment = { vertical: 'top', wrapText: true }; };
    sum.addRow(['AOC-4 and MGT-7 – data sheet']).font = { bold: true, size: 14, color: { argb: NAVY } };
    sum.addRow([]);
    r('Company', `${(vals.name || {}).v || m.name || ''} (${(vals.cin || {}).v || m.cin || ''})`, true);
    r('Financial year', `${fmtVal({ t: 'date' }, vals.fy_from)} to ${fmtVal({ t: 'date' }, vals.fy_to)}`);
    r('AGM held on', fmtVal({ t: 'date' }, vals.agm_date));
    (state.due || []).forEach(d => r(d[0], d[1]));
    r('Amounts in the statements', { 1: 'Rupees', 1000: 'Rs. in thousands', 100000: 'Rs. in lakhs', 1000000: 'Rs. in millions', 10000000: 'Rs. in crores' }[state.unit || 1] || 'Rupees');
    r('Annual return form', (vals.small || {}).v === 'Yes' ? 'MGT-7A (small company / OPC)' : 'MGT-7');
    const counts = {}; F.forEach(f => { const s = status(f, vals[f.id]); counts[s] = (counts[s] || 0) + 1; });
    r('Status of the fields', Object.entries(counts).map(([k, n]) => `${k}: ${n}`).join(' · '));
    r('Prepared on', new Date().toLocaleDateString('en-IN').replace(/\//g, '-'));
    sheetFor(wb, 'AOC-4', F.filter(f => f.form === 'aoc' || f.form === 'both'), vals);
    sheetFor(wb, (vals.small || {}).v === 'Yes' ? 'MGT-7A' : 'MGT-7', F.filter(f => f.form === 'mgt' || f.form === 'both'), vals);
    // pending items
    const pw = wb.addWorksheet('Pending items'); pw.columns = [{ width: 10 }, { width: 34 }, { width: 70 }, { width: 30 }];
    pw.addRow(['Form', 'Section', 'Information / document required', 'Remarks']).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; });
    F.forEach(f => { const st = status(f, vals[f.id]); if (st === 'Pending' || st === 'To be checked') pw.addRow([f.form === 'mgt' ? 'MGT-7' : f.form === 'both' ? 'Both' : 'AOC-4', f.sec, f.label + (f.hint ? ` (${f.hint})` : ''), st]).alignment = { vertical: 'top', wrapText: true }; });
    // checks
    if (checks && checks.length) {
      const cw = wb.addWorksheet('Checks'); cw.columns = [{ width: 60 }, { width: 18 }, { width: 18 }, { width: 14 }, { width: 10 }];
      cw.addRow(['Check', 'Worked out', 'As in the statement', 'Difference', 'OK?']).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; });
      checks.forEach(c => { const x = cw.addRow([c.what, c.a, c.b, c.diff, c.ok ? 'OK' : 'CHECK']); [2, 3, 4].forEach(i => { x.getCell(i).numFmt = '#,##0.00'; }); if (!c.ok) x.getCell(5).font = { bold: true, color: { argb: 'FFA32020' } }; });
    }
    // attachments
    if (atts && atts.length) {
      const aw = wb.addWorksheet('Attachments'); aw.columns = [{ width: 16 }, { width: 70 }, { width: 44 }, { width: 10 }, { width: 12 }];
      aw.addRow(['Form', 'Attachment', 'File', 'Pages', 'Size (KB)']).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; });
      atts.forEach(a => aw.addRow([a.form, a.label, a.name, a.pages, Math.round(a.size / 1024)]));
    }
    return wb.xlsx.writeBuffer();
  }
  root.AocOut = { ATT, attachments, zip, workbook, status, fmtVal };
})(typeof window !== 'undefined' ? window : globalThis);
