/*
 * Signed documents for the ROC review – the scanned (or other) PDFs of the financial statements, auditor's report,
 * Board's report and AGM notice. Pages are read by OCR (Tesseract.js, offline – the kit's shared/ocr files, through
 * AocScan in ../aocmgt/lib/scan.js) or, for a PDF that has text, straight from its text. The figures and details read are
 * compared with the forms read by RocForm.
 * window.RocScan = { textLines(pdfDoc), analyse(pages), compare(forms, res), suggest(forms, res), details(res), MAP }
 * A figure read by OCR can be misread – every difference is a point to check on the signed document, not a finding.
 */
(function (root) {
  'use strict';
  const fmt = n => n === null || n === undefined || n === '' || isNaN(n) ? '–' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const dmy = s => s ? String(s).split('-').reverse().join('/') : '–';
  const has = v => v !== null && v !== undefined && v !== '';

  /* lines of a PDF page that has text (not a scan), in the same shape as the OCR lines: { t, b: [x0,y0,x1,y1] } in pixels at OCR width */
  async function textLines(doc, n) {
    const page = await doc.getPage(n), vp = page.getViewport({ scale: 1 }), k = ((root.AocScan && root.AocScan.OCR_W) || 2400) / vp.width;
    const tc = await page.getTextContent(), its = [];
    tc.items.forEach(it => { const s = String(it.str || '').replace(/\s+/g, ' ').trim(); if (!s) return; const t = it.transform;
      its.push({ x: t[4], y: vp.height - t[5], w: it.width || s.length * 4, h: Math.abs(t[3]) || 8, s }); });
    its.sort((a, b) => a.y - b.y || a.x - b.x);
    const L = [];
    its.forEach(it => { const l = L.find(z => Math.abs(z.y - it.y) <= 3); if (l) l.items.push(it); else L.push({ y: it.y, items: [it] }); });
    return L.map(l => { l.items.sort((a, b) => a.x - b.x);
      const x0 = l.items[0].x, x1 = Math.max(...l.items.map(i => i.x + i.w)), h = Math.max(...l.items.map(i => i.h));
      return { t: l.items.map(i => i.s).join('  '), b: [x0 * k, (l.y - h) * k, x1 * k, (l.y + 2) * k] }; });
  }
  async function hasText(doc) {
    let chars = 0;
    for (let n = 1; n <= Math.min(doc.numPages, 3); n++) { const tc = await (await doc.getPage(n)).getTextContent(); chars += tc.items.reduce((s, i) => s + String(i.str || '').trim().length, 0); }
    return chars > 200;
  }

  const FACE = /BALANCE\s+SHEET|PROFIT\s*(&|AND)\s*LOSS|STATEMENT\s+OF\s+PROFIT/i;
  const isFace = p => p.lines && p.type === 'fs' && FACE.test(p.lines.slice(0, 14).map(l => l.t).join(' '));
  function unitIn(p) {
    const t = (p.lines || []).slice(0, 22).map(l => l.t).join(' ');
    if (/in\s*['‘’`]?\s*[0O8D]{3}\s*['‘’`]?\s*s?\b|\bthousands?\b/i.test(t)) return 1000;
    if (/in\s*(lakhs?|lacs?)\b/i.test(t)) return 1e5;
    if (/in\s*millions?\b/i.test(t)) return 1e6;
    if (/in\s*crores?\b/i.test(t)) return 1e7;
    return 0;
  }
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  function headDate(t) {
    const m = /(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/.exec(t); if (m && +m[2] <= 12) return `${m[3]}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
    const n = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})[a-z]*,?\s+(\d{4})/.exec(t); if (n && MON[n[2].toLowerCase()]) return `${n[3]}-${String(MON[n[2].toLowerCase()]).padStart(2, '0')}-${n[1].padStart(2, '0')}`;
    return '';
  }

  /* classify the pages and read the figures / details (AocScan) */
  function analyse(pages0) {
    const S = root.AocScan, pages = pages0, read = pages.filter(p => p.lines && p.lines.length);
    S.classify(read); 
    const fig = S.readFigures(read); delete fig._unit;
    const faces = read.filter(isFace), unit = faces.map(unitIn).find(Boolean) || 1;
    const det = S.readDetails(read, null), chk = S.checks(fig);
    const heads = [];
    faces.slice(0, 4).forEach(p => p.lines.slice(0, 12).forEach(l => { const m = /(BALANCE\s+SHEET\s+AS\s+(AT|ON)|PROFIT\s*(&|AND)\s*LOSS.*?(YEAR|PERIOD)\s+ENDED|STATEMENT\s+OF\s+PROFIT.*?(YEAR|PERIOD)\s+ENDED)/i.exec(l.t);
      if (m) { const d = headDate(l.t.slice(m.index)); if (d && !heads.some(h => h.n === p.n)) heads.push({ n: p.n, what: /BALANCE/i.test(m[1]) ? 'balance sheet' : 'statement of profit and loss', line: l.t.replace(/\s+/g, ' ').trim(), date: d }); } }));
    const types = {}; read.forEach(p => { types[p.type] = (types[p.type] || 0) + 1; });
    return { fig, unit, unitFound: unit > 1, det, heads, checks: chk.map(c => ({ what: c.what, a: c.a, b: c.b, ok: c.ok })), types, pagesRead: read.length };
  }
  /* unit of the statement: as printed, else worked out from AOC-4 (when most figures are 1,000 / 1,00,000 … times smaller) */
  function unitFor(forms, res) {
    if (res.unitFound) return { u: res.unit, how: 'printed' };
    const A = forms.aoc4 && forms.aoc4.f; if (!A) return { u: 1, how: '' };
    const r = [];
    MAP.forEach(([, id, grp, key]) => { const v = res.fig[id], fa = A[grp] && A[grp][key]; if (!v || !fa) return; [['cy', 0], ['py', 1]].forEach(([k, i]) => { if (v[k] && fa[i]) r.push(Math.abs(fa[i] / v[k])); }); });
    if (r.length < 4) return { u: 1, how: '' };
    r.sort((a, b) => a - b); const med = r[Math.floor(r.length / 2)];
    for (const u of [1e3, 1e5, 1e6, 1e7]) if (Math.abs(med / u - 1) < 0.03) return { u, how: 'worked out from AOC-4' };
    return { u: 1, how: '' };
  }

  /* figures in the signed statements vs AOC-4 (AOC-4 key, [cur, prev]) */
  const MAP = [
    ['Share capital', 'bs_cap', 'bs', 'shareCap'], ['Reserves and surplus', 'bs_res', 'bs', 'reserves'], ['Long-term borrowings', 'bs_ltb', 'bs', 'ltb'],
    ['Short-term borrowings', 'bs_stb', 'bs', 'stb'], ['Short-term provisions', 'bs_stp', 'bs', 'stProv'], ['Total – equity and liabilities', 'bs_tot_l', 'bs', 'total1'],
    ['Property, plant and equipment', 'bs_ppe', 'bs', 'ppe'], ['Trade receivables', 'bs_tr', 'bs', 'tradeRec'], ['Cash and cash equivalents', 'bs_cash', 'bs', 'cash'],
    ['Total – assets', 'bs_tot_a', 'bs', 'total2'], ['Revenue from operations', 'pl_rev', 'pl', 'revenue'], ['Total income', 'pl_ti', 'pl', 'totalIncome'],
    ['Employee benefit expense', 'pl_emp', 'pl', 'employee'], ['Total expenses', 'pl_te', 'pl', 'totalExp'], ['Profit before tax', 'pl_pbt', 'pl', 'pbt'],
    ['Profit for the year', 'pl_pat', 'pl', 'profit']
  ];
  function compare(forms, res) {
    const A = forms.aoc4 && forms.aoc4.f, u = unitFor(forms, res).u, tol = u === 1 ? 1 : u * 1.5, rows = [];   // a rounded statement can be a unit off in a total
    MAP.forEach(([label, id, grp, key]) => {
      const v = res.fig[id], s = [0, 1].map(k => v && has(v[k ? 'py' : 'cy']) ? v[k ? 'py' : 'cy'] * u : null);
      const fa = A && A[grp] && A[grp][key] ? A[grp][key] : [null, null];
      if (s[0] === null && s[1] === null) return;
      const differ = [0, 1].map(k => s[k] !== null && has(fa[k]) && Math.abs(s[k] - fa[k]) > tol);
      rows.push({ label, s, f: [fa[0], fa[1]], differ, line: v && v.src ? String(v.src.line).replace(/\s+/g, ' ') : '', page: v && v.src ? v.src.n : null });
    });
    return rows;
  }

  /* other details read: [label, value] */
  function details(res) {
    const d = res.det || {}, v = k => d[k] ? d[k].v : '';
    const out = [];
    if (v('bm_fs_date')) out.push(['Date at the signatures on the balance sheet', dmy(v('bm_fs_date'))]);
    if (d.signers) out.push(['DINs of the directors who signed the balance sheet', d.signers.v.map(s => s.din).join(', ')]);
    if (v('aud_udin')) out.push(['UDIN on the balance sheet (as read)', v('aud_udin')]);
    if (v('aud_mno')) out.push(['Auditor\'s membership No.', v('aud_mno')]);
    if (v('aud_frn')) out.push(['Firm registration No.', v('aud_frn')]);
    if (v('aud_name')) out.push(['Audit firm', v('aud_name') + (v('aud_signer') ? ' – ' + v('aud_signer') : '')]);
    if (v('agm_date')) out.push(['AGM date in the notice', dmy(v('agm_date'))]);
    if (v('bm_count')) out.push(['Board meetings in the Board\'s report', v('bm_count')]);
    if (v('aud_qual')) out.push(['Qualified / adverse opinion or disclaimer in the auditor\'s report', v('aud_qual')]);
    if (v('caro')) out.push(['CARO 2020 report included', v('caro')]);
    if (v('div_prop')) out.push(['Dividend', v('div_prop')]);
    if (v('deposits')) out.push(['Public deposits accepted', v('deposits')]);
    return out;
  }

  /* suggestions from the signed documents: { id: { status: FAIL | QUERY | INFO, note } }; INFO only adds to the note */
  function suggest(forms, res) {
    const A = forms.aoc4 && forms.aoc4.f, M = forms.mgt && forms.mgt.f, Mt = (forms.mgt && forms.mgt.type) || 'MGT-7', d = res.det || {}, v = k => d[k] ? d[k].v : '';
    const S = {}, put = (id, status, note) => { S[id] = { status, note: 'Signed documents (read by OCR – check the scan): ' + note }; };
    const rows = compare(forms, res), bad = [], U = unitFor(forms, res);
    rows.forEach(r => r.differ.forEach((x, k) => { if (x) bad.push(`${r.label} (${k ? 'previous year' : 'current year'}): statement Rs ${fmt(r.s[k])}, AOC-4 Rs ${fmt(r.f[k])} (page ${r.page})`); }));
    const okN = rows.reduce((n, r) => n + [0, 1].filter(k => r.s[k] !== null && has(r.f[k]) && !r.differ[k]).length, 0);
    const offChecks = (res.checks || []).filter(c => !c.ok).map(c => c.what);
    if (A && rows.length) {
      put('B5', bad.length ? 'FAIL' : 'INFO', (bad.length ? `figures that differ – ${bad.join('; ')}. ` : '') + `${okN} figure(s) read agree with AOC-4${U.u > 1 ? ` (statement in units of Rs ${fmt(U.u)}${U.how === 'printed' ? '' : ', ' + U.how} – rounding allowed)` : ''}.` +
        (offChecks.length ? ` Totals that do not add up as read (some figures may be misread – look at the scan): ${offChecks.join('; ')}.` : ''));
      const cap = res.fig.bs_cap, rsv = res.fig.bs_res;
      if (cap && rsv && has(cap.cy) && has(rsv.cy) && has(A.netWorth)) { const nw = (cap.cy + rsv.cy) * U.u;
        put('B6', 'INFO', `share capital + reserves in the signed balance sheet Rs ${fmt(nw)}; net worth in AOC-4 Rs ${fmt(A.netWorth)}${Math.abs(nw - A.netWorth) > (U.u === 1 ? 1 : U.u * 1.5) ? ' – differ; check the working under s.2(57)' : ''}.`); }
    }
    const fyTo = (A && A.fyTo) || (M && M.fyTo);
    if (fyTo && (res.heads || []).length) { const off = res.heads.filter(h => h.date !== fyTo);
      if (off.length) { const o = S.B5; const t = ` Heading of the ${off.map(h => `${h.what} (page ${h.n}) reads "${h.line}"`).join('; ')} – the year ends ${dmy(fyTo)}; check the heading on the signed statements (an OCR misread of a digit is possible).`;
        S.B5 = { status: o && o.status === 'FAIL' ? 'FAIL' : 'QUERY', note: (o ? o.note : 'Signed documents (read by OCR – check the scan):') + t }; }
    }
    if (!A && rows.length) put('B5', 'INFO', `${rows.length} figure(s) read from the signed statements; load AOC-4 to compare.`);
    if (A && v('bm_fs_date')) {
      const sd = v('bm_fs_date'), formSign = (A.signFS || []).map(s => s.date).filter(Boolean), n = [];
      if (formSign.length && !formSign.includes(sd)) n.push(`AOC-4 shows the statements signed on ${[...new Set(formSign)].map(dmy).join(', ')}`);
      if (A.boardFS && sd < A.boardFS) n.push(`it is before the Board approval of ${dmy(A.boardFS)} shown in AOC-4`);
      const dins = d.signers ? d.signers.v.map(s => s.din) : [], fdins = (A.signFS || []).map(s => s.id).filter(x => /^\d{8}$/.test(x)), miss = fdins.filter(x => dins.length && !dins.includes(x));
      if (miss.length) n.push(`DIN ${miss.join(', ')} signed in AOC-4 was not read on the signed balance sheet`);
      put('B1', n.length ? 'FAIL' : 'INFO', `the signed balance sheet is dated ${dmy(sd)}${dins.length ? `, signed by DIN ${dins.join(', ')}` : ''}${n.length ? ' – ' + n.join('; ') : ' – agrees with AOC-4'}.`);
    }
    if (A && (v('bm_fs_date') || v('aud_udin') || v('aud_mno'))) {
      const n = [], ad = v('aud_date');
      if (ad && A.audDate && ad !== A.audDate) n.push(`AOC-4 gives the auditor's report date as ${dmy(A.audDate)}`);
      if (ad && A.boardFS && ad < A.boardFS) n.push(`it is before the Board approval of ${dmy(A.boardFS)}`);
      const fm = String(A.audMno || '').replace(/\D/g, ''), sm = String(v('aud_mno') || ''), sf = String(v('aud_frn') || '');
      if (fm && (sm || sf) && !String(A.audMno).toUpperCase().includes(sm) && !String(A.audMno).toUpperCase().includes(sf.replace(/\D/g, ''))) n.push(`membership / firm No. in AOC-4 (${A.audMno}) differs from the one read (${[sm, sf].filter(Boolean).join(' / ')})`);
      put('B2', n.length ? 'FAIL' : 'INFO', `auditor's signature on the balance sheet dated ${dmy(ad)}; UDIN ${v('aud_udin') ? v('aud_udin') + ' (as read – check it on the report and on the ICAI UDIN portal)' : 'not read – check that it is on the signed report'}; membership No. ${sm || '?'}${sf ? ', FRN ' + sf : ''}${n.length ? ' – ' + n.join('; ') : ''}.`);
    }
    const agm = (A && A.agmDate) || (M && M.agmDate);
    if (v('agm_date')) put('B3', agm && v('agm_date') !== agm ? 'FAIL' : 'INFO', `AGM date in the notice ${dmy(v('agm_date'))}${agm ? (v('agm_date') !== agm ? ` – the forms show ${dmy(agm)}` : ' – agrees with the forms') : ''}.`);
    if (v('bm_count') && M && has(M.boardMeetings)) put('D5', +v('bm_count') !== +M.boardMeetings ? 'FAIL' : 'INFO', `the signed Board's report gives ${v('bm_count')} Board meetings; ${Mt} ${M.boardMeetings}.`);
    if (v('aud_qual')) put('B9', 'QUERY', v('aud_qual') === 'Yes' ? 'the auditor\'s report contains the words "qualified opinion", "adverse opinion" or "disclaimer of opinion" – enter each item in the form with the Board\'s explanation.' : 'no qualified / adverse opinion or disclaimer wording found in the pages read as the auditor\'s report – confirm, and note any emphasis of matter.');
    if (v('caro')) put('B10', 'QUERY', `the auditor's report pages read ${v('caro') === 'Yes' ? 'include a CARO 2020 report' : 'say the Order is not applicable'} – check against para 1(2) of CARO 2020.`);
    const b7 = []; if (v('div_prop')) b7.push(`dividend: ${v('div_prop')}`); if (v('deposits')) b7.push(`public deposits accepted: ${v('deposits')}`);
    if (b7.length) put('B7', 'INFO', b7.join('; ') + ' (Board\'s report).');
    return S;
  }

  root.RocScan = { textLines, hasText, analyse, compare, details, suggest, unitFor, MAP };
})(typeof window !== 'undefined' ? window : globalThis);
