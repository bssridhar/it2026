/*
 * MCA "Master Data" download (.xlsx) – sheets "MasterData" (label | value), "Director Details" (table) and
 * "IndexOfCharges" (table or "No Records found"). Uses LLPXlsx.readWorkbook (shared/xlsxread.js).
 * window.AocMaster = { read(bytes) → { company fields…, directors: [...], charges: [...] } }
 */
(function (root) {
  'use strict';
  const colOf = r => r.replace(/\d+$/, ''), rowOf = r => +r.replace(/^[A-Z]+/, '');
  const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();
  const isoDate = v => {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const s = clean(v), m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (typeof v === 'number' && v > 20000 && v < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + v * 864e5); return d.toISOString().slice(0, 10); }
    return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
  };
  const money = v => { const s = clean(v).replace(/[,\s₹]|Rs\.?/gi, ''); return s && !isNaN(+s) ? +s : null; };
  const email = v => clean(v).replace(/\[at\]/gi, '@').replace(/\[dot\]/gi, '.');
  const dash = v => { const s = clean(v); return s === '-' ? '' : s; };

  function rows(cells) {
    const by = {}; Object.keys(cells).forEach(ref => { (by[rowOf(ref)] = by[rowOf(ref)] || {})[colOf(ref)] = cells[ref]; });
    const ci = c => c.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;   // A → 0, B → 1, … (blank cells keep their place)
    return Object.keys(by).map(Number).sort((a, b) => a - b).map(r => { const R = by[r], out = []; Object.keys(R).forEach(c => { out[ci(c)] = R[c]; }); return Array.from(out, v => v === undefined ? '' : v); });
  }
  function sheetLike(sheets, re) { const k = Object.keys(sheets).find(n => re.test(n)); return k ? sheets[k] : null; }

  function read(bytes) {
    const sheets = root.LLPXlsx.readWorkbook(bytes);
    const ms = sheetLike(sheets, /master/i) || sheets[Object.keys(sheets)[0]];
    const kv = {};
    rows(ms || {}).forEach(r => { if (r.length >= 2) kv[clean(r[0]).toLowerCase()] = r[1]; });
    const g = re => { const k = Object.keys(kv).find(x => re.test(x)); return k ? kv[k] : ''; };
    const m = {
      cin: clean(g(/^cin$/)), name: clean(g(/^company name/)), roc: clean(g(/^roc name/)), regno: clean(g(/registration number/)),
      doi: isoDate(g(/date of incorporation/)), email: email(g(/email/)), regaddr: clean(g(/registered address/)), booksaddr: dash(g(/books of account/)),
      listed: /^y/i.test(clean(g(/listed/))) ? 'Yes' : 'No', category: clean(g(/^category/)), subcategory: clean(g(/^subcategory/)), cls: clean(g(/^class/)),
      compliance: clean(g(/compliance/)), auth_cap: money(g(/authorised capital/)), paid_cap: money(g(/paid up capital/)), last_agm: isoDate(g(/last agm/)),
      bs_date: isoDate(g(/date of balance sheet/)), status: clean(g(/company status/)), small: /^y/i.test(clean(g(/small company/))) ? 'Yes' : 'No',
      rd: clean(g(/^rd/)), directors: [], charges: []
    };
    const ds = sheetLike(sheets, /director/i);
    if (ds) {
      const R = rows(ds); const h = R.findIndex(r => r.some(c => /din/i.test(clean(c))) && r.some(c => /^name$/i.test(clean(c))));
      if (h >= 0) {
        const H = R[h].map(c => clean(c).toLowerCase()), ix = re => H.findIndex(c => re.test(c));
        const iD = ix(/din|pan/), iN = ix(/^name$/), iDe = ix(/designation/), iC = ix(/category/), iA = ix(/appointment/), iX = ix(/cessation/), iS = ix(/signatory/);
        R.slice(h + 1).forEach(r => { const din = clean(r[iD]), nm = clean(r[iN]); if (!din && !nm) return;
          m.directors.push({ din: /^\d+$/.test(din) ? din.padStart(8, '0') : din, name: nm, desig: clean(r[iDe]), cat: clean(r[iC]), appt: isoDate(r[iA]), cess: isoDate(r[iX]), signatory: clean(r[iS]) }); });
      }
    }
    const cs = sheetLike(sheets, /charge/i);
    if (cs) {
      const R = rows(cs); const h = R.findIndex(r => r.some(c => /charge\s*id|srn|amount/i.test(clean(c))));
      if (h >= 0) { const H = R[h].map(clean); R.slice(h + 1).forEach(r => { if (r.some(c => clean(c))) { const o = {}; H.forEach((k, i) => { if (k) o[k] = clean(r[i]); }); m.charges.push(o); } }); }
    }
    if (!m.cin && !m.name) throw new Error('This does not look like the MCA master data (no CIN / company name found).');
    return m;
  }
  root.AocMaster = { read, isoDate };
})(typeof window !== 'undefined' ? window : globalThis);
