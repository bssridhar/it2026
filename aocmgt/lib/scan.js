/*
 * Scanned (signed) documents: pages of the PDFs, OCR (Tesseract.js, offline, in shared/ocr/), what each page is,
 * and the figures / details read from them. Every value read is only a suggestion with the page and the line it came from;
 * the totals are cross-checked so that a misread digit shows up.
 * window.AocScan = { TYPES, open(file), render(doc, n, width), ocrPages(files, onProgress), classify(pages),
 *                    readFigures(pages), readDetails(pages, master), checks(values), crop(doc, n, box, scaleW) }
 */
(function (root) {
  'use strict';
  const TYPES = {
    fs: 'Financial statements (balance sheet, profit and loss, cash flow, notes)',
    auditor: 'Auditor’s report (with its annexures – CARO / internal financial controls)',
    board: 'Board’s report (with its annexures)',
    notice: 'Notice of the AGM',
    mgt9: 'MGT-9 – extract of annual return',
    members: 'List of shareholders',
    other: 'Other',
    skip: 'Leave out'
  };
  const OCR_W = 2400;   // pages are rendered about 2400 px wide for OCR (≈ 300 dpi for A4)

  /* ---------- PDF pages (pdf.js) ---------- */
  async function open(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const doc = await root.pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
    return { name: file.name, size: file.size, bytes, doc, n: doc.numPages };
  }
  async function render(doc, n, width) {
    const page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 }), scale = width / v1.width, vp = page.getViewport({ scale });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    return c;
  }
  /* a strip of a page – the line a value was read from */
  async function crop(doc, n, box, pad) {
    const c = await render(doc, n, OCR_W); pad = pad || 8;
    const x = Math.max(0, box[0] - pad), y = Math.max(0, box[1] - pad), w = Math.min(c.width - x, box[2] - box[0] + 2 * pad), h = Math.min(c.height - y, box[3] - box[1] + 2 * pad);
    const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
    return o.toDataURL('image/png');
  }

  /* pixel width of the scanned image on a page (0 if there is none) – a low-resolution scan (for example 100 dpi, 1-bit)
     is enlarged a lot for OCR; its blocky edges are then smoothed, which reads digits much better */
  async function scanWidth(doc, n) {
    try {
      const page = await doc.getPage(n), ops = await page.getOperatorList(), O = root.pdfjsLib.OPS; let w = 0;
      for (let i = 0; i < ops.fnArray.length; i++) {
        const f = ops.fnArray[i], a = ops.argsArray[i];
        if (f === O.paintImageXObject) { const img = await new Promise(r => { try { page.objs.get(a[0], r); } catch (e) { r(null); } setTimeout(() => r(null), 3000); }); if (img && img.width) w = Math.max(w, img.width); }
        else if ((f === O.paintInlineImageXObject || f === O.paintImageMaskXObject) && a[0] && a[0].width) w = Math.max(w, a[0].width);
      }
      return w;
    } catch (e) { return 0; }
  }
  function smooth(c, px) {
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
    const g = o.getContext('2d'); g.filter = `blur(${px}px)`; g.drawImage(c, 0, 0);
    const g2 = c.getContext('2d'); g2.drawImage(o, 0, 0);
  }

  /* ---------- OCR ---------- */
  let worker = null;
  async function getWorker() {
    if (worker) return worker;
    if (!root.Tesseract) throw new Error('The OCR files (shared/ocr) are missing.');
    const base = new URL('../shared/ocr/', root.location.href).href;
    worker = await root.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true });
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    return worker;
  }
  async function stopOcr() { if (worker) { try { await worker.terminate(); } catch (e) { /* gone */ } worker = null; } }
  /* pages: [{ f: file index, n: page number }] → adds { text, lines: [{ t, b: [x0,y0,x1,y1] }] } */
  async function ocrPages(files, pages, onProgress, stop) {
    const w = await getWorker();
    for (let i = 0; i < pages.length; i++) {
      if (stop && stop()) break;
      const p = pages[i]; if (p.lines) continue;
      onProgress && onProgress(i, pages.length, p);
      const c = await render(files[p.f].doc, p.n, OCR_W), sw = await scanWidth(files[p.f].doc, p.n);
      if (sw && sw < OCR_W * 0.8) smooth(c, Math.min(2.5, OCR_W / sw - 1));
      const { data } = await w.recognize(c, {}, { text: true, blocks: true });
      const lines = [];
      (data.blocks || []).forEach(bl => (bl.paragraphs || []).forEach(pa => (pa.lines || []).forEach(l => lines.push({ t: l.text.replace(/\s+$/, ''), b: [l.bbox.x0, l.bbox.y0, l.bbox.x1, l.bbox.y1] }))));
      p.lines = lines; p.text = data.text || lines.map(l => l.t).join('\n');
    }
    onProgress && onProgress(pages.length, pages.length, null);
  }

  /* ---------- what each page is ---------- */
  const RULES = [
    ['mgt9', /\bMGT[\s-]*9\b|EXTRACT\s+OF\s+ANNUAL\s+RETURN/],
    ['notice', /NOTICE\s+OF\s+(THE\s+)?(\w+\s+)?(ANNUAL\s+)?GENERAL\s+MEETING|NOTICE\s+IS\s+HEREBY\s+GIVEN/],
    ['auditor', /INDEPENDENT\s+AUDITOR|AUDITOR.{0,3}S.{0,3}\s+REPORT|ANNEXURE\s*.{0,3}[AB].{0,3}\s+TO\s+THE\s+(INDEPENDENT\s+)?AUDITOR|AUDITOR.{0,3}S.{0,3}\s+REPORT\)\s*ORDER|REPORT\s+ON\s+THE\s+INTERNAL\s+FINANCIAL\s+CONTROLS/],
    ['board', /DIRECTOR.{0,3}S.{0,3}\s+REPORT|BOARD.{0,3}S.{0,3}\s+REPORT|ANNEXURE\s+TO\s+THE\s+(DIRECTOR|BOARD)/],
    ['members', /LIST\s+OF\s+(SHARE\s*HOLDERS|MEMBERS)\s+(AS\s+(AT|ON)|OF\s+THE\s+COMPANY)/],
    ['fs', /BALANCE\s+SHEET\s+AS\s+(AT|ON)|PROFIT\s*(&|AND)\s*LOSS|STATEMENT\s+OF\s+PROFIT|CASH\s+FLOW\s+STATEMENT|STATEMENT\s+OF\s+CASH\s+FLOW|NOTES?\s+(ANNEXED|FORMING|TO\s+(THE\s+)?(FINANCIAL|ACCOUNTS))|^\s*NOTE\s*[-:]?\s*\d|SIGNIFICANT\s+ACCOUNTING\s+POLICIES|FIXED\s+ASSETS|PROPERTY,?\s+PLANT\s+AND\s+EQUIPMENT\s*$/m]
  ];
  function classify(pages) {
    let prev = 'other';
    pages.forEach(p => {
      if (p.userType) { prev = p.userType === 'skip' ? prev : p.userType; return; }
      const top = (p.lines || []).slice(0, 14).map(l => l.t).join('\n').toUpperCase();
      let t = null;
      for (const [k, re] of RULES) if (re.test(top)) { t = k; break; }
      if (!t && /BALANCE\s+SHEET|PROFIT\s*(&|AND)\s*LOSS/.test(top) && prev !== 'auditor') t = 'fs';
      p.type = t || prev; prev = p.type;
    });
    return pages;
  }

  /* ---------- figures (balance sheet and statement of profit and loss) ---------- */
  const NUM = /\(?-?\d[\d,]*(?:\.\d+)?\)?|(?<=\s)[-–—](?=\s|$)/g;
  function numbersOf(t) {
    const out = [];
    (t.match(NUM) || []).forEach(s => {
      if (/^[-–—]$/.test(s)) { out.push(0); return; }
      const neg = /^\(.*\)$/.test(s) || /^-/.test(s), v = Number(s.replace(/[(),\s-]/g, ''));
      if (!isNaN(v)) out.push(neg ? -v : v);
    });
    return out;
  }
  /* the last two figures on a line are this year and last year (a small note number before them is skipped) */
  function amounts(t) {
    let u = t.replace(/\b\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}\b/g, ' ');
    u = u.replace(/(\d)\.(?=\d{2,3},\d)/g, '$1,');   // OCR reads a grouping comma as a dot: 4.10,000 -> 4,10,000
    if (/as\s+at|year\s+ended|\b(19|20)\d\d\s*-\s*\d\d\b/i.test(u)) u = u.replace(/\b(19|20)\d\d\b(?!\d)/g, ' ');   // years only in date headings
    const n = numbersOf(u);
    if (!n.length) return null;
    if (n.length === 1) return { cy: n[0], py: null };
    return { cy: n[n.length - 2], py: n[n.length - 1] };
  }
  const BS = [
    ['bs_app', /share\s*applica/i], ['bs_warr', /share\s*warrant/i], ['bs_cap', /share\s*capital/i], ['bs_res', /reserves?\s*(and|&)/i],
    ['bs_olt', /other\s*long.{0,3}term\s*liab/i], ['bs_ltb', /long.{0,3}term\s*borrow/i], ['bs_dtl', /deferred\s*tax\s*liab/i], ['bs_ltp', /long.{0,3}term\s*provis/i],
    ['bs_stb', /short.{0,3}term\s*borrow/i], ['bs_tp_msme', /micro\s*(enterprises)?\s*(and|&)\s*small/i], ['bs_tp_oth', /trade\s*payables|creditors\s*other\s*than/i],
    ['bs_ocl', /other\s*current\s*liab/i], ['bs_stp', /short.{0,3}term\s*provis/i],
    ['bs_iud', /intangible\s*assets\s*under/i], ['bs_intg', /intangible\s*assets/i], ['bs_cwip', /capital\s*work/i], ['bs_ppe', /property,?\s*plant|tangible\s*assets|fixed\s*assets/i],
    ['bs_nci', /non.{0,3}current\s*invest/i], ['bs_dta', /deferred\s*tax\s*asset/i], ['bs_ltla', /long.{0,3}term\s*loans/i], ['bs_onca', /other\s*non.{0,3}current\s*assets/i],
    ['bs_ci', /current\s*invest/i], ['bs_inv', /inventor/i], ['bs_tr', /trade\s*receiv|sundry\s*debtors/i], ['bs_cash', /cash\s*(and|&)/i],
    ['bs_stla', /short.{0,3}term\s*loans/i], ['bs_oca', /other\s*current\s*assets/i]
  ];
  const PL = [
    ['pl_rev', /revenue\s*from\s*operation/i], ['pl_oi', /other\s*income/i], ['pl_ti', /total\s*income|total\s*revenue/i],
    ['pl_mat', /cost\s*of\s*material/i], ['pl_pur', /purchases?\s*of\s*stock/i], ['pl_chg', /changes?\s*in\s*inventor/i], ['pl_emp', /employee\s*benefit/i],
    ['pl_fin', /finance\s*cost/i], ['pl_dep', /depreciation/i], ['pl_oth', /other\s*expenses/i], ['pl_te', /total\s*expenses/i],
    ['pl_pbe', /before\s*exceptional/i], ['pl_pbx', /before\s*extra.?ordinary/i], ['pl_exc', /exceptional\s*i?tems?/i], ['pl_ext', /extra.?ordinary\s*i?tems?/i],
    ['pl_pbt', /profit.{0,12}before\s*tax/i], ['pl_ctax', /current\s*tax/i], ['pl_dtax', /deferred\s*tax/i],
    ['pl_tdo', /tax\s*(expense\s*)?(of|from)\s*discontinu/i], ['pl_pdon', /discontinu.*after\s*tax/i], ['pl_pdo', /from\s*discontinu/i], ['pl_pco', /from\s*continuing/i],
    ['pl_pat', /profit.{0,20}for\s*the\s*(per\w*|year)/i], ['pl_epsb', /basic/i], ['pl_epsd', /diluted/i]
  ];
  function facePages(pages, re) { return pages.filter(p => p.type === 'fs' && p.lines && re.test((p.lines || []).slice(0, 14).map(l => l.t).join(' '))); }
  function readTable(pages, rules, out, src) {
    pages.forEach(p => {
      let totals = 0;
      p.lines.forEach(l => {
        const t = l.t; let hit = null;
        if (/^\W*statement\s+of\b|^\W*balance\s+sheet\s+as\s+(at|on)\b/i.test(t)) return;   // the heading, e.g. statement of profit and loss for the year ended ...
        if (/^\W*total\W*$|^\W*total\s+[\d(]/i.test(t.trim()) && rules === BS) { hit = totals === 0 ? 'bs_tot_l' : totals === 1 ? 'bs_tot_a' : null; totals++; }
        else for (const [id, re] of rules) if (re.test(t)) { hit = id; break; }   // the first item the line matches – a line is never used for another item
        if (!hit || out[hit]) return;
        const a = amounts(t.replace(/^.*?([A-Za-z)]\s)/, '$1'));
        if (!a) return;
        out[hit] = { cy: a.cy, py: a.py, src: { kind: 'scan', f: p.f, n: p.n, b: l.b, line: t.trim() } };
      });
    });
  }
  /* unit of the amounts in the statement: 1, 1000, 100000, 1e6, 1e7 */
  function unitOf(p) {
    const t = (p.lines || []).slice(0, 16).map(l => l.t).join(' ');
    if (/in\s*(rs\.?\s*)?(0{3}|'0{3})|0{3}'?s\b|in\s*thousands?/i.test(t)) return 1000;
    if (/in\s*lakhs?|in\s*lacs?/i.test(t)) return 100000;
    if (/in\s*millions?/i.test(t)) return 1e6;
    if (/in\s*crores?/i.test(t)) return 1e7;
    return 1;
  }
  /* figures of ONE balance sheet and ONE statement of profit and loss – the first ones in the documents */
  function readFigures(pages) {
    const out = {}, bs = facePages(pages, /BALANCE\s+SHEET\s+AS/i)[0] || facePages(pages, /BALANCE\s+SHEET/i)[0],
      pl = facePages(pages, /PROFIT\s*(&|AND)\s*LOSS|STATEMENT\s+OF\s+PROFIT/i).filter(p => p !== bs)[0];
    if (bs) readTable([bs], BS, out);
    if (pl) readTable([pl], PL, out);
    out._unit = bs ? unitOf(bs) : pl ? unitOf(pl) : 1;
    return out;
  }

  /* ---------- totals that must agree ---------- */
  const sum = (v, ids, k) => ids.reduce((a, id) => a + (+((v[id] || {})[k]) || 0), 0);
  function checks(v) {
    const g = (id, k) => +((v[id] || {})[k]) || 0, out = [];
    ['cy', 'py'].forEach(k => {
      const yr = k === 'cy' ? 'this year' : 'previous year';
      const L = ['bs_cap', 'bs_res', 'bs_warr', 'bs_app', 'bs_ltb', 'bs_dtl', 'bs_olt', 'bs_ltp', 'bs_stb', 'bs_tp_msme', 'bs_tp_oth', 'bs_ocl', 'bs_stp'];
      const A = ['bs_ppe', 'bs_intg', 'bs_cwip', 'bs_iud', 'bs_nci', 'bs_dta', 'bs_ltla', 'bs_onca', 'bs_ci', 'bs_inv', 'bs_tr', 'bs_cash', 'bs_stla', 'bs_oca'];
      if (!g('bs_tot_l', k) && !g('bs_tot_a', k)) return;
      out.push({ what: `Equity and liabilities add up to the total (${yr})`, a: sum(v, L, k), b: g('bs_tot_l', k), ids: L.concat('bs_tot_l') });
      out.push({ what: `Assets add up to the total (${yr})`, a: sum(v, A, k), b: g('bs_tot_a', k), ids: A.concat('bs_tot_a') });
      out.push({ what: `Balance sheet balances (${yr})`, a: g('bs_tot_l', k), b: g('bs_tot_a', k), ids: ['bs_tot_l', 'bs_tot_a'] });
      if (g('pl_ti', k)) out.push({ what: `Total income = revenue + other income (${yr})`, a: g('pl_rev', k) + g('pl_oi', k), b: g('pl_ti', k), ids: ['pl_rev', 'pl_oi', 'pl_ti'] });
      const E = ['pl_mat', 'pl_pur', 'pl_chg', 'pl_emp', 'pl_fin', 'pl_dep', 'pl_oth'];
      if (g('pl_te', k)) out.push({ what: `Expenses add up to total expenses (${yr})`, a: sum(v, E, k), b: g('pl_te', k), ids: E.concat('pl_te') });
      if (g('pl_pbe', k)) out.push({ what: `Total income – total expenses = profit before exceptional items (${yr})`, a: g('pl_ti', k) - g('pl_te', k), b: g('pl_pbe', k), ids: ['pl_ti', 'pl_te', 'pl_pbe'] });
      if (g('pl_pbt', k)) out.push({ what: `Profit before tax after exceptional / extraordinary items (${yr})`, a: g('pl_pbe', k) - g('pl_exc', k) - g('pl_ext', k), b: g('pl_pbt', k), ids: ['pl_pbe', 'pl_exc', 'pl_ext', 'pl_pbt'] });
      if (g('pl_pat', k)) out.push({ what: `Profit before tax – taxes = profit for the period (${yr})`, a: g('pl_pbt', k) - g('pl_ctax', k) - g('pl_dtax', k) + g('pl_pdon', k), b: g('pl_pat', k), ids: ['pl_pbt', 'pl_ctax', 'pl_dtax', 'pl_pat'] });
    });
    out.forEach(c => { c.ok = Math.abs(c.a - c.b) < 1.5; c.diff = c.a - c.b; });
    return out;
  }

  /* ---------- other details from the text ---------- */
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16 };
  const pad = n => String(n).padStart(2, '0');
  function dateIn(s) {
    let m = s.match(/(\d{1,2})\s*(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]{3,9})\.?,?\s+(\d{4})/);
    if (m && MONTHS[m[2].slice(0, 3).toLowerCase()]) return `${m[3]}-${pad(MONTHS[m[2].slice(0, 3).toLowerCase()])}-${pad(m[1])}`;
    m = s.match(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})\b/);
    if (m && +m[2] <= 12) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
    return '';
  }
  function readDetails(pages, master) {
    const out = {}, put = (id, value, p, l) => { if (value === '' || value == null || out[id]) return; out[id] = { v: value, src: { kind: 'scan', f: p.f, n: p.n, b: l ? l.b : null, line: l ? l.t.trim() : '' } }; };
    const of = t => pages.filter(p => p.lines && p.type === t);
    const each = (list, fn) => list.forEach(p => p.lines.forEach((l, i) => fn(p, l, i, p.lines)));
    // AGM date (notice)
    each(of('notice'), (p, l, i, L) => { const s = L.slice(i, i + 4).map(x => x.t).join(' '); if (/annual\s+general\s+meeting/i.test(s) && /\bon\b/i.test(s)) { const d = dateIn(s.replace(/^.*?\bon\b/i, '')); if (d) put('agm_date', d, p, l); } });
    if (out.agm_date) put('agm_held', 'Yes', pages.find(p => p.f === out.agm_date.src.f && p.n === out.agm_date.src.n), null);
    // balance sheet signing: date, UDIN, auditor, directors
    const bsP = facePages(pages, /BALANCE\s+SHEET\s+AS/i).slice(0, 1).concat(facePages(pages, /BALANCE\s+SHEET/i).slice(0, 1)).slice(0, 1);
    each(bsP, (p, l, i, L) => {
      const t = l.t, t2 = t + ' ' + ((L[i + 1] || {}).t || '');
      if (/^\W*date\b/i.test(t)) { const d = dateIn(t); if (d) { put('bm_fs_date', d, p, l); put('aud_date', d, p, l); } }
      let m = t.match(/\b(\d{8}[A-Z0-9]{6}\d{4})\b/) || t.match(/UDIN\s*[:.-]?\s*([A-Z0-9]{18})\b/i); if (m && /udin/i.test(t)) put('aud_udin', m[1].toUpperCase(), p, l);   // as read – OCR may turn a digit into a letter
      m = t.match(/\bM\.?\s*No\.?\s*[:.-]?\s*(\d{5,6})\b/i) || (!/\b(DIN|CIN|FRN|Note)\b/i.test(t) && /\b(CA|Partner|Proprietor)\b|^\W*\{?CA/i.test(t) ? t.match(/\bNo\.?\s*[:.-]?\s*(\d{6})\b/i) : null); if (m) put('aud_mno', m[1], p, l);
      m = t2.match(/FRN\s*[-:.]?\s*(?:NO\.?\s*)?(\d{6})\s*([A-Z0-9])/i);   // e.g. 012345S – OCR may read the S as 5
      if (m) put('aud_frn', m[1] + (m[2] === '5' ? 'S' : m[2].toUpperCase()), p, l);
      m = t.match(/\bFor\s+([A-Z][A-Z .&]*?(?:&|AND)\s*CO\.?)/i); if (m && !/private|limited/i.test(m[1])) put('aud_name', m[1].replace(/\s+/g, ' ').trim(), p, l);
      m = t.match(/[({\[]\s*CA\.?\s+([A-Z][A-Z .]+?)\s*[)}\]]/i); if (m) put('aud_signer', 'CA ' + m[1].replace(/\s+/g, ' ').trim(), p, l);
    });
    // directors who signed: DINs on the balance sheet page, named from the master data
    const dins = []; each(bsP.slice(0, 1), (p, l) => { (l.t.match(/\bDIN\s*[-:.]*\s*(\d{8})/gi) || []).forEach(x => { const d = x.replace(/\D/g, ''); if (!dins.some(z => z.din === d)) dins.push({ din: d, p, l }); }); });
    if (dins.length) {
      const dirs = (master && master.directors) || [];
      out.signers = { v: dins.map(x => { const d = dirs.find(z => z.din === x.din); return { din: x.din, name: d ? d.name : '', desig: d ? d.desig : 'Director', date: out.bm_fs_date ? out.bm_fs_date.v : '' }; }), src: { kind: 'scan', f: dins[0].p.f, n: dins[0].p.n, b: dins[0].l.b, line: dins[0].l.t.trim() } };
    }
    // Board's report
    const brd = of('board'); let fxSec = false;
    each(brd, (p, l, i, L) => {
      const s = L.slice(i, i + 2).map(x => x.t).join(' ');
      let m = s.match(/(\w+)\s+(?:\(\d+\)\s+)?(?:number\s+of\s+)?board\s+meetings?\s+(?:were\s+)?held/i) || s.match(/board\s+meetings?\s+held[^.]*?\b(\d{1,2}|\w+)\b\s*(?:times|meetings)/i);
      if (m) { const w = m[1].toLowerCase(), n = /^\d+$/.test(w) ? +w : WORDS[w]; if (n) put('bm_count', n, p, l); }
      if (/do\s+not\s+recommend\s+any\s+dividend|no\s+dividend/i.test(s)) put('div_prop', 'Nil – no dividend recommended', p, l);
      if (/not\s+accepted\s+any\s+(public\s+)?deposits/i.test(s)) put('deposits', 'No', p, l);
      if (/foreign\s*exchange/i.test(l.t)) fxSec = true;
      m = l.t.match(/([\d,]+(?:\.\d+)?)\s*(USD|US\$|EUR|GBP|AED|SGD|AUD|CAD|JPY)\b/i);
      if (m && (fxSec || /inflow|outflow|earning|outgo/i.test(l.t))) {
        const nature = l.t.replace(m[0], '').replace(/\b(inflow|outflow)s?\b/ig, '').replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim();
        put(/outflow|outgo|expenditure/i.test(l.t) ? 'fx_out' : 'fx_earn', `${m[1]} ${m[2].toUpperCase()}${nature ? ' – ' + nature : ''}`, p, l); }
      if (/related\s+part/i.test(l.t) && /\bnil\b/i.test((L[i + 1] || {}).t || l.t)) put('rpt_aoc2', 'No', p, l);
    });
    // auditor's report
    const audT = of('auditor').map(p => p.text || '').join('\n');
    if (audT) {
      put('aud_qual', /qualified\s+opinion|adverse\s+opinion|disclaimer\s+of\s+opinion/i.test(audT) ? 'Yes' : 'No', of('auditor')[0], null);
      if (/auditor.{0,3}s.{0,3}\s+report\)\s+order/i.test(audT)) put('caro', /order[^.]{0,80}(is\s+)?not\s+applicable/i.test(audT) ? 'No' : 'Yes', of('auditor')[0], null);
    }
    // share capital note
    const fsP = of('fs');
    let mode = '';
    each(fsP, (p, l) => {
      if (/authori[sz]ed/i.test(l.t)) mode = 'auth'; else if (/issued|subscribed|paid.?up/i.test(l.t)) mode = 'paid';
      const m = l.t.match(/([\d,]+)\s+equity\s+shares?\s+of\s+Rs\.?\s*([\d.]+)/i);
      if (m && mode) put(mode === 'auth' ? 'auth_sh' : 'paid_sh', `${m[1]} equity shares of Rs. ${m[2]} each`, p, l);
      if (/no\s+change\s+in\s+(share\s+capital|equity)/i.test(l.t)) put('cap_change', 'No', p, l);
    });
    // shareholders (list in the share capital note): name, shares, %
    const sh = []; let inList = false, src = null;
    each(fsP, (p, l) => {
      if (/list\s+of\s+share\s*holders|shareholders\s+holding\s+more\s+than/i.test(l.t)) { inList = true; src = src || { p, l }; return; }
      if (inList && /^\W*total\b/i.test(l.t)) { inList = false; return; }
      if (!inList) return;
      const m = l.t.match(/^\W*([A-Z][A-Za-z .]{2,60}?)\s+([\d,]+)\s+([\d.]+)\b/);
      if (m && !/name\s+of/i.test(m[1])) sh.push({ name: m[1].trim(), cat: '', shares: m[2], pct: m[3] });
    });
    if (sh.length && src) out.sh_pattern = { v: sh, src: { kind: 'scan', f: src.p.f, n: src.p.n, b: src.l.b, line: src.l.t.trim() } };
    // promoters (shares held by promoters) – count
    let prom = 0, pIn = false, pSrc = null;
    each(fsP, (p, l) => { if (/shares\s+held\s+by\s+promoters/i.test(l.t)) { pIn = true; pSrc = { p, l }; return; } if (pIn && /^\W*(total|note\s*\d)/i.test(l.t)) pIn = false; if (pIn && /^\W*\d{1,2}\s*[A-Z][A-Za-z]/.test(l.t)) prom++; });
    if (prom && pSrc) put('n_prom_e', prom, pSrc.p, pSrc.l);
    // phone, from any letterhead
    each(pages.filter(p => p.lines), (p, l) => { const m = l.t.match(/phone\s*[-–:.]*\s*([+\d][\d\s-]{7,15}\d)/i); if (m) put('phone', m[1].replace(/\s+/g, ''), p, l); });
    return out;
  }

  root.AocScan = { unitOf, TYPES, OCR_W, open, render, crop, ocrPages, stopOcr, classify, readFigures, readDetails, checks, amounts, dateIn };
})(typeof window !== 'undefined' ? window : globalThis);
