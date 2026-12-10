/*
 * Reads the MCA V3 e-forms (AOC-4, MGT-7 / MGT-7A, Extract of Board's Report, AOC-2) saved as PDF from the portal.
 * The forms are flattened: the text layer is read with pdf.js; the radio buttons (Yes / No …) are drawn, so the page is
 * rendered and the circle before each option is checked for the filled dot.
 * window.RocForm = { items(pdf), parse(doc) }   doc = { pages: [{ w, h }], items: [{ p, x, y, w, h, s, dot }] }
 */
(function (root) {
  'use strict';
  const OPT = /^(Yes|No|Not Applicable|Not applicable|Individual|Auditor's firm|Auditor’s firm|Original|Revised|OPC|Small Company|Associate|Fellow|Nil)$/;

  /* ---------- text items with positions (top-down y), and the radio dots ---------- */
  async function items(pdf) {
    const out = [], pages = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p), vp = page.getViewport({ scale: 1 });
      pages.push({ w: vp.width, h: vp.height });
      const tc = await page.getTextContent();
      const list = [];
      tc.items.forEach(it => { const s = String(it.str || '').replace(/\s+/g, ' ').trim(); if (!s) return;
        const t = it.transform, h = Math.abs(t[3]) || 8; list.push({ p, x: t[4], y: vp.height - t[5], w: it.width || 0, h, s }); });
      // radio options: render once and look inside the circle drawn before the label
      const opts = list.filter(it => OPT.test(it.s));
      if (opts.length && typeof document !== 'undefined') {
        const S = 2, v2 = page.getViewport({ scale: S }), cv = document.createElement('canvas'); cv.width = Math.ceil(v2.width); cv.height = Math.ceil(v2.height);
        const ctx = cv.getContext('2d', { willReadFrequently: true }); await page.render({ canvasContext: ctx, viewport: v2 }).promise;
        opts.forEach(it => {
          // the circle is drawn up to about 22 pt before the label, level with the text: scan that strip for the darkest
          // small square – the filled dot of the selected option; an empty circle only gives its thin ring
          const x0 = Math.max(0, Math.round((it.x - 24) * S)), x1 = Math.round((it.x - 1) * S), yc = (it.y - it.h * 0.35) * S;
          const y0 = Math.max(0, Math.round(yc - 6 * S)), y1 = Math.round(yc + 6 * S), r = Math.round(1.3 * S);
          let best = 0;
          try { const W = x1 - x0, H = y1 - y0, d = ctx.getImageData(x0, y0, W, H).data, dk = new Uint8Array(W * H);
            for (let i = 0; i < W * H; i++) dk[i] = d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 300 ? 1 : 0;
            for (let cy = r; cy < H - r; cy++) for (let cx = r; cx < W - r; cx++) { let s = 0; for (let yy = -r; yy < r; yy++) for (let xx = -r; xx < r; xx++) s += dk[(cy + yy) * W + cx + xx]; const f = s / (4 * r * r); if (f > best) best = f; }
          } catch (e) { /* outside the page */ }
          it.dot = best; });
        cv.width = cv.height = 0;
      }
      list.forEach(it => out.push(it));
    }
    return { pages, items: out };
  }

  /* ---------- lines ---------- */
  function lines(doc) {
    const byPage = {};
    doc.items.forEach(it => (byPage[it.p] = byPage[it.p] || []).push(it));
    const L = [];
    Object.keys(byPage).map(Number).sort((a, b) => a - b).forEach(p => {
      const its = byPage[p].slice().sort((a, b) => a.y - b.y || a.x - b.x);
      const rows = [];
      its.forEach(it => { const r = rows.find(r => Math.abs(r.y - it.y) <= 4); if (r) r.items.push(it); else rows.push({ p, y: it.y, items: [it] }); });
      rows.forEach(r => { r.items.sort((a, b) => a.x - b.x); r.text = r.items.map(i => i.s).join(' '); });
      rows.sort((a, b) => a.y - b.y).forEach(r => L.push(r));
    });
    return L;
  }

  const num = s => { if (s === undefined || s === null) return null; const t = String(s).replace(/,/g, '').replace(/\s+/g, '').replace(/^\((.*)\)$/, '-$1'); return /^-?\d+(\.\d+)?$/.test(t) ? +t : null; };
  const isDate = s => /^\d{2}[\/-]\d{2}[\/-]\d{4}$/.test(s || '');
  const iso = s => { const m = /^(\d{2})[\/-](\d{2})[\/-](\d{4})$/.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };

  /* ---------- a reader over the lines ---------- */
  function reader(doc) {
    const L = lines(doc), W = (doc.pages[0] || { w: 595 }).w;
    const VX = W * 0.6;                                         // the value boxes are in the right part of the page
    const left = r => r.items.filter(i => i.x < VX).map(i => i.s).join(' ');
    // an option word is a radio label only where the line has two or more of them (else it is a value, e.g. "Not applicable")
    const right = r => { const radio = r.items.filter(i => OPT.test(i.s)).length > 1; return r.items.filter(i => i.x >= VX && !(radio && OPT.test(i.s))).map(i => i.s).join(' '); };
    const find = (re, from = 0) => { for (let i = from; i < L.length; i++) if (re.test(L[i].text)) return i; return -1; };
    /* value of a labelled field: text in the value column on the label's line, or on the lines just after it (wrapped
       labels / values) or just before it (a value printed above the middle of a two-line label) */
    function val(re, o = {}) {
      const i = find(re, o.from || 0); if (i < 0) return '';
      const same = right(L[i]); if (same) return o.first ? same.split(' ')[0] : collect(i, same);
      for (let k = i + 1; k < Math.min(L.length, i + 4); k++) {
        if (L[k].p !== L[i].p && k > i + 1) break;
        if (left(L[k]) && /^\(?[a-z0-9]{1,4}\)|^\*|^[0-9]+ /i.test(left(L[k]))) break;          // next numbered field
        const v = right(L[k]); if (v) return collect(k, v);
      }
      // a value printed just above a two-line label (in its box, level with the label's first line)
      if (i > 0 && !left(L[i - 1]) && right(L[i - 1]) && L[i].p === L[i - 1].p && L[i].y - L[i - 1].y <= 12) return right(L[i - 1]);
      return '';
    }
    function collect(k, v) {                                    // a value wrapped over several lines (names, addresses)
      let out = v;
      for (let j = k + 1; j < Math.min(L.length, k + 4); j++) { if (left(L[j]) || L[j].p !== L[k].p || L[j].y - L[j - 1].y > 16) break; const t = right(L[j]); if (!t) break; out += ' ' + t; }
      return out.trim();
    }
    /* selected option on a line (radio button): the option with the darkest circle, if clearly darker */
    function opt(re, o = {}) {
      const i = find(re, o.from || 0); if (i < 0) return '';
      for (let k = i; k < Math.min(L.length, i + (o.span || 3)); k++) {
        const os = L[k].items.filter(it => OPT.test(it.s) && typeof it.dot === 'number'); if (os.length < 2) continue;
        const best = os.slice().sort((a, b) => b.dot - a.dot)[0], second = os.filter(x => x !== best).sort((a, b) => b.dot - a.dot)[0];
        if (best.dot < 0.45) return '';                                  // nothing selected
        return best.dot - (second ? second.dot : 0) > 0.3 ? best.s : '?';
      }
      return '';
    }
    /* figures of a row in a table: the numbers on the line of the label (or the next line for a two-line label) */
    function nums(re, o = {}) {
      const i = find(re, o.from || 0); if (i < 0) return [];
      for (let k = i; k < Math.min(L.length, i + 3); k++) {
        const ns = L[k].items.filter(it => it.x > W * 0.3 && num(it.s) !== null).map(it => num(it.s)); if (ns.length) return ns;
        if (k > i && left(L[k]) && !/^[a-z]/.test(left(L[k]))) break;
      }
      return [];
    }
    return { L, W, VX, find, val, opt, nums, left, right };
  }

  /* ---------- AOC-4 ---------- */
  function aoc4(R) {
    const f = {}, v = R.val, o = R.opt;
    f.cin = v(/Corporate identity number \(CIN\)/i, { first: true });
    f.authCap = num(v(/Authorised capital of the company/i));
    f.members = num(v(/Number of members of the company/i));
    f.name = v(/^2 \(a\) \*?Name of the company|\(a\) \*Name of the company/i);
    f.fyFrom = iso(v(/^\*?From \(DD\/MM\/YYYY\)/i)); f.fyTo = iso(v(/^\*?To \(DD\/MM\/YYYY\)/i));
    f.boardFS = iso(v(/Date of Board of directors' meeting in which financial statements are approved/i));
    f.nature = v(/Nature of financial statements/i);
    f.signFS = signers(R, /who have signed the financial statements/i);
    f.boardBR = iso(v(/in which boards' report referred under section/i));
    f.signBR = signers(R, /who have signed the Boards' report/i);
    f.audDate = iso(v(/Date of signing of reports on the financial statements by the auditors/i));
    f.agmHeld = o(/Whether annual general meeting \(AGM\) held/i, { span: 4 });
    f.agmDate = iso(v(/If yes, date of AGM/i)); f.agmDue = iso(v(/Due date of AGM \(DD/i));
    f.agmExt = o(/Whether any extension for AGM granted/i);
    f.isSub = o(/Whether the company is a subsidiary company/i); f.hasSub = o(/Whether the company has a subsidiary company/i);
    const ai = R.find(/SRN of Form ADT-1/i); if (ai >= 0) { const t = R.L[ai].text; f.adt1 = (/ADT-1\s+(\S+)/i.exec(t) || [])[1] || ''; f.nAud = num((/Number of Auditors\s+(\d+)/i.exec(t) || [])[1]); }
    f.audPan = v(/Income-tax PAN of auditor/i, { first: true }); f.audCat = o(/Category of auditor/i);
    f.audMno = v(/Membership number of auditor or auditor's firm's registration number/i, { first: true });
    f.audName = v(/Name of the auditor or auditor's firm/i);
    f.sch3 = o(/Whether Schedule III of the Companies Act/i); f.cfs = o(/Whether consolidated financial statements required/i);
    f.ebooks = o(/maintaining books of account and other relevant books/i);
    // balance sheet (current, previous)
    const bs = (k, re, from) => { const n = R.nums(re, { from }); f.bs[k] = [n[0] ?? null, n[1] ?? null]; };
    f.bs = {}; const b0 = R.find(/PART I -- BALANCE SHEET|Part B - Balance Sheet/i);
    if (b0 >= 0) {
      bs('shareCap', /\(a\) Share capital/i, b0); bs('reserves', /\(b\) Reserves and surplus/i, b0); bs('ltb', /\(a\) Long term borrowings/i, b0);
      bs('stb', /\(a\) Short term borrowings/i, b0); bs('stProv', /\(d\) Short term provisions/i, b0); bs('total1', /^\s*Total\b/i, b0);
      const a0 = R.find(/^\s*II\s+ASSETS/i, b0); if (a0 >= 0) { bs('ppe', /\(i\) Property Plant and Equipment/i, a0); bs('tradeRec', /\(c\) Trade receivables/i, a0); bs('cash', /\(d\) Cash and cash equivalents/i, a0); bs('total2', /^\s*Total\b/i, a0); }
      const t1 = R.find(/Details of long term borrowings \(unsecured\)/i, b0); if (t1 >= 0) bs('ltbBreak', /Total long-term borrowings/i, t1);
      const t2 = R.find(/Details of short-term borrowings \(unsecured\)/i, b0); if (t2 >= 0) bs('stbBreak', /Total short-term borrowings/i, t2);
      const t3 = R.find(/Details of trade receivables/i, b0); if (t3 >= 0) bs('trBreak', /Net trade receivables/i, t3);
    }
    f.netWorth = num((R.nums(/Net Worth of the company/i)[0]));
    // statement of profit and loss
    f.pl = {}; const p0 = R.find(/Statement of Profit and Loss/i);
    if (p0 >= 0) {
      const pl = (k, re) => { const n = R.nums(re, { from: p0 }); f.pl[k] = [n[0] ?? null, n[1] ?? null]; };
      pl('totalIncome', /Total Income \(I\+II\)/i); pl('managerial', /Managerial remuneration/i); pl('auditFee', /Payment to Auditors/i);
      pl('employee', /Employee benefit expenses/i); pl('totalExp', /^\(?\s*Total expenses|Total expenses/i); pl('pbt', /Profit before tax \(VII-VIII\)/i); pl('profit', /Profit \/\(Loss\) \(XI\+XIV\)/i);
      // revenue from operations: the six sale lines (domestic and export)
      const rev = [0, 0]; let k = R.find(/Revenue from operations/i, p0), cnt = 0;
      for (let i = k; i >= 0 && i < R.L.length && cnt < 6 && !/Other Income/i.test(R.L[i].text); i++) if (/^\(?i{1,3}\)\s*Sale/i.test(R.left(R.L[i]))) { const n = R.nums(/./, { from: i }); rev[0] += n[0] || 0; rev[1] += n[1] || 0; cnt++; }
      f.pl.revenue = rev;
      f.eps = num(R.nums(/\(i\) Basic/i, { from: p0 })[0]);
    }
    const pr = R.find(/Details related to principal products or services/i); if (pr >= 0) { const n = R.L.slice(pr, pr + 25).map(r => r.items.find(i => /^\d{4}$/.test(i.s) && i.x < R.W * 0.25)).find(Boolean); f.npcs = n ? n.s : ''; }
    f.rpt = o(/Whether any transactions entered with related party/i);
    f.csr = v(/CSR applicability pursuant to/i);
    f.secAudit = o(/Whether the Secretarial Audit is applicable/i);
    f.costRec = o(/Whether maintenance of cost records by the company has been mandated/i); f.costAudit = o(/Whether audit of cost records of the company has been mandated/i);
    f.attFS = v(/Copy of financial statements duly authenticated/i);
    Object.assign(f, decl(R));
    const ci = R.find(/Certificate by Practicing Professional/i); if (ci >= 0) { const d2 = R.find(/DIN2/i, ci); if (d2 >= 0) f.certMno = (/DIN2\s+(\S+)/.exec(R.L[d2].text) || [])[1] || ''; }
    Object.assign(f, office(R));
    return f;
  }
  /* signatories table: DIN / PAN, name (wrapped over lines above and below the DIN row), designation, date */
  function signers(R, re) {
    const i = R.find(re); if (i < 0) return [];
    const h = R.find(/^\s*(DIN or Income-tax PAN|DIN\/PAN)/i, i); if (h < 0 || h > i + 8) return [];
    const rows = []; let end = h + 1;
    for (let k = h + 1; k < Math.min(R.L.length, h + 16); k++) { const t = R.L[k].text;
      if (/^\s*(\d+\s*)?\(?[a-z]\)|^\s*\d+\s+\*|Page \d+ of/i.test(t) && !R.L[k].items.some(it => /^(\d{8}|[A-Z]{5}\d{4}[A-Z])$/.test(it.s))) break;
      end = k; const din = R.L[k].items.find(it => /^(\d{8}|[A-Z]{5}\d{4}[A-Z])$/.test(it.s) && it.x < R.W * 0.3);
      if (din) { const date = R.L[k].items.find(it => isDate(it.s)), desig = R.L[k].items.find(it => it.x > R.W * 0.42 && it.x < R.W * 0.62 && !isDate(it.s));
        rows.push({ y: R.L[k].y, id: din.s, desig: desig ? desig.s : '', date: date ? iso(date.s) : '', words: [] }); } }
    if (!rows.length) return [];
    for (let k = h + 1; k <= end; k++) R.L[k].items.forEach(it => { if (it.x < R.W * 0.27 || it.x > R.W * 0.45 || isDate(it.s)) return;
      const near = rows.slice().sort((a, b) => Math.abs(a.y - R.L[k].y) - Math.abs(b.y - R.L[k].y))[0]; near.words.push([R.L[k].y, it.s]); });
    return rows.map(r => ({ id: r.id, name: r.words.sort((a, b) => a[0] - b[0]).map(w => w[1]).join(' '), desig: r.desig, date: r.date }));
  }
  function decl(R) {
    const i = R.find(/vide resolution (number|no)\*?/i); if (i < 0) return {};
    const t = R.L.slice(i, i + 3).map(r => r.text).join(' ');
    return { resNo: (/resolution (?:number|no)\*?\s*(?:dated\*?\s*)?([0-9A-Za-z\/.-]+)/i.exec(t) || [])[1] || '', resDate: iso((/(\d{2}\/\d{2}\/\d{4})/.exec(t) || [])[1]),
      signDin: ((R.L[R.find(/DIN1/i, i)] || {}).text || '').replace(/.*DIN1\s*/i, '').split(' ')[0] || '' };
  }
  function office(R) {
    const i = R.find(/eForm Service request number \(SRN\)/i); if (i < 0) return {};
    const nx = (k) => { for (let j = k + 1; j < Math.min(R.L.length, k + 3); j++) { const t = R.right(R.L[j]) || R.L[j].text.trim(); if (t) return t; } return ''; };
    const d = R.find(/eForm filing date/i, i);
    return { srn: nx(i), filedOn: iso(d >= 0 ? nx(d) : '') };
  }

  /* ---------- MGT-7 / MGT-7A ---------- */
  function mgt(R, type) {
    const f = {}, v = R.val, o = R.opt;
    f.cin = v(/Corporate Identity Number \(CIN\)/i, { first: true });
    f.fyFrom = iso(v(/annual return is being filed \(From date\)/i)); f.fyTo = iso(v(/annual return is being filed \(To date\)/i));
    f.filing = o(/Type of Annual filing/i);
    const ni = R.find(/^\s*Name of the company/i); if (ni >= 0) { const t = R.L[ni].text.replace(/^\s*Name of the company\s*/i, '').trim(), m = /^(.+) \1$/.exec(t); f.name = m ? m[1] : t; }
    f.incorp = iso(v(/Date of Incorporation/i)); f.cls = v(/Class of Company/i);
    f.filedFor = o(/Whether the form is filed for/i);
    f.agmHeld = o(/Whether Annual General Meeting \(AGM\) held/i); f.agmDate = iso(v(/If yes, date of AGM/i)); f.agmDue = iso(v(/Due date of AGM/i));
    f.agmExt = o(/Whether any extension for AGM granted/i);
    f.nAct = num(v(/Number of business activities/i));
    const ba = R.find(/Main Activity|PRINCIPAL BUSINESS ACTIVITIES/i);
    if (ba >= 0) { const r = R.L.slice(ba, ba + 14).find(x => /^\s*1\s+[A-Z]\s/.test(x.text));
      if (r) { const its = r.items, g = its.find(it => /^[A-Z]$/.test(it.s)), code = its.find(it => /^\d{2,4}$/.test(it.s) && it.x > (g ? g.x : 0) + 40), pct = its.filter(it => num(it.s) !== null).pop();
        f.activity = { group: g ? g.s : '', code: code ? code.s : '', pct: pct ? num(pct.s) : null }; } }
    f.nAssoc = num(v(/No\. of Companies for which information is to be given/i));
    const sc = R.find(/Total amount of equity/i); if (sc >= 0) { const n = R.nums(/./, { from: sc }); f.eq = { auth: n[0] ?? null, issued: n[1] ?? null, subscr: n[2] ?? null, paid: n[3] ?? null }; }
    const pc = R.find(/Total amount of preference/i); if (pc >= 0) { const n = R.nums(/./, { from: pc }); f.pref = { auth: n[0] || 0, paid: n[3] || 0 }; }
    const uc = R.find(/Total amount of unclassified shares/i); if (uc >= 0) f.unclass = num(R.nums(/./, { from: uc })[0]) || 0;
    f.transfers = num(v(/Number of transfers/i));
    f.turnover = num(v(/^\s*i \*?Turnover|\*Turnover/i)); f.netWorth = num(v(/\*\s*Net worth of the Company/i));
    f.holders = num(v(/Total number of shareholders \(Promoters \+ Other than promoters\)/i));
    const mi = R.find(/^\s*Promoters\s+\d/i); if (mi >= 0) { const n = R.nums(/./, { from: mi }); f.promoters = [n[0], n[1]]; }
    const mo = R.find(/^\s*Members \(other than promoters\)/i); if (mo >= 0) { const n = R.nums(/./, { from: mo }); f.otherMembers = [n[0], n[1]]; }
    const bm = R.find(/^\s*B BOARD MEETINGS/i); if (bm >= 0) { f.boardMeetings = num(v(/Number of meetings held/i, { from: bm })); f.bmDates = []; for (let k = bm; k < Math.min(R.L.length, bm + 60) && !/ATTENDANCE OF DIRECTORS/i.test(R.L[k].text); k++) { const d = R.L[k].items.find(it => isDate(it.s)); if (d && /^\s*\d+\s/.test(R.L[k].text)) f.bmDates.push(iso(d.s)); } }
    const gm = R.find(/MEMBERS\/CLASS \/REQUISITIONED/i); if (gm >= 0) f.genMeetings = num(v(/Number of meetings held/i, { from: gm }));
    const ad = R.find(/ATTENDANCE OF DIRECTORS/i); f.directors = [];
    if (ad >= 0) for (let k = ad; k < Math.min(R.L.length, ad + 40) && !/REMUNERATION OF DIRECTORS/i.test(R.L[k].text); k++) { const din = R.L[k].items.find(it => /^\d{8}$/.test(it.s)); if (din) f.directors.push(din.s); }
    const rm = R.find(/REMUNERATION OF DIRECTORS/i); if (rm >= 0) { const t = R.find(/^\s*Total\b/i, rm); if (t >= 0) { const n = R.nums(/./, { from: t }); f.remun = n.length ? n[n.length - 1] : null; } }
    f.compliance = o(/Whether the company has made compliances and disclosures/i);
    const cnt = re => { const i = R.find(re); if (i < 0) return null; for (let k = i; k < Math.min(R.L.length, i + 2); k++) { const n = R.L[k].items.find(it => it.x > R.W * 0.6 && num(it.s) !== null); if (n) return num(n.s); } return null; };
    f.penalties = cnt(/DETAILS OF PENALTIES \/ PUNISHMENT/i); f.compounding = cnt(/DETAILS OF COMPOUNDING OF OFFENCES/i);
    f.attHolders = v(/List of share holders, debenture holders/i); f.attOptional = v(/Optional Attachment\(s\), if any/i);
    Object.assign(f, decl(R), office(R));
    return f;
  }

  /* ---------- Extract of Board's Report ---------- */
  function br(R) {
    const f = {}, v = R.val, o = R.opt;
    const z = re => { const t = v(re); return t; };
    f.name = v(/^\s*\*?Name of the Company/i);
    f.web = z(/Web address, if any, where annual return/i) || (R.find(/^\s*Web address\s*$/i) >= 0 ? (R.right(R.L[R.find(/^\s*Web address/i) + 1] || { items: [] }) || '') : '');
    f.smallOrOpc = o(/Whether Company is an OPC or Small Company/i);
    const bm = R.find(/BOARD MEETINGS/i); if (bm >= 0) f.boardMeetings = num(R.right(R.L[bm + 1] || { items: [] }) || v(/Number of meetings held/i, { from: bm }));
    const k = { stateOfAffairs: /Description of state of company.s affairs/i, materialChanges: /Details of material changes and commitment/i, riskPolicy: /development and implementation of risk management/i,
      dividend: /Disclosures relating to amount recommended to be paid as dividend/i, finSummary: /Disclosure of financial summary or highlights/i, natureChange: /Disclosure of change in nature of business/i,
      dirChanges: /Details of directors or key managerial personnel who were appointed/i, ifc: /adequacy of internal financial controls/i, costRecords: /maintenance of cost records as specified/i,
      ibc: /Insolvency and Bankruptcy Code/i, posh: /statement that the company has complied with provisions relating to the/i, maternity: /complied with Maternity Benefit Act/i,
      sigOrders: /significant and material orders passed by regulators/i, techAbsorb: /technology absorption as per Rule/i, energy: /energy conservation as per Rule/i, forex: /foreign exchange earnings and outgo as per Rule/i };
    f.text = {}; Object.entries(k).forEach(([n, re]) => { f.text[n] = v(re); });
    const ne = R.find(/Number of employees as on the closure/i); if (ne >= 0) { f.emp = {}; ['Female', 'Male', 'Transgender'].forEach(g => { const i = R.find(new RegExp('^\\s*' + g + '\\b', 'i'), ne); if (i >= 0 && i < ne + 6) f.emp[g] = num(R.right(R.L[i])); }); }
    const ph = R.find(/Number of Sexual Harassment Complaints received/i); if (ph >= 0) f.poshNos = [0, 1, 2].map(d => num(R.right(R.L[ph + d] || { items: [] })));
    f.csrApplicable = o(/Whether CSR is applicable as per section 135/i);
    f.auditorRemarks = (() => { const i = R.find(/^\s*7 Auditor's Remarks/i); if (i < 0) return null; const j = R.find(/^\s*8 Secretarial auditor/i, i); const rows = R.L.slice(i, j < 0 ? i + 8 : j).filter(r => /^\s*\d+\s+\S/.test(r.text) && r.items.length > 1); return rows.length; })();
    Object.assign(f, decl(R));
    return f;
  }

  /* ---------- AOC-2 ---------- */
  function aoc2(R) {
    const f = {}, v = R.val;
    f.name = v(/^\s*\*?Name of the Company/i);
    f.notArm = num(v(/Number of contracts or arrangements or transactions not at arm/i));
    f.arm = num(v(/Number of material contracts or arrangements or transactions at arm/i));
    // AOC-2 has its value column further left
    const rt = r => r ? r.items.filter(it => it.x > R.W * 0.45).map(it => it.s).join(' ') : '';
    f.parties = []; R.L.forEach((r, i) => { if (/^\s*Name\(s\) of the related party/i.test(r.text)) { const t = rt(r) || rt(R.L[i + 1]); if (t) f.parties.push(t); } });
    Object.assign(f, decl(R));
    return f;
  }

  function parse(doc) {
    const R = reader(doc), head = R.L.slice(0, 15).map(r => r.text).join(' ');
    let type = '';
    if (/Form No\. AOC-4\b/i.test(head)) type = /CFS/i.test(head) ? 'AOC-4 CFS' : /XBRL/i.test(head) ? 'AOC-4 XBRL' : 'AOC-4';
    else if (/Form No\. MGT-7A/i.test(head)) type = 'MGT-7A';
    else if (/Form No\. MGT-7\b/i.test(head)) type = 'MGT-7';
    else if (/Extract of Board's Report/i.test(head)) type = 'BR';
    else if (/Form No\. AOC-2/i.test(head)) type = 'AOC-2';
    if (!type) return { type: '', error: 'not an AOC-4, MGT-7 / MGT-7A, Extract of Board\'s Report or AOC-2 saved from the MCA portal (no text found – a scanned copy cannot be read here)' };
    const ref = (/(\S+_SRN_FORM_\d+)/.exec(head) || [])[1] || '';
    const f = type.startsWith('AOC-4') ? aoc4(R) : type.startsWith('MGT') ? mgt(R, type) : type === 'BR' ? br(R) : aoc2(R);
    return { type, ref, f, pages: doc.pages.length };
  }

  root.RocForm = { items, parse, lines, reader, num, iso };
})(typeof window !== 'undefined' ? window : globalThis);
