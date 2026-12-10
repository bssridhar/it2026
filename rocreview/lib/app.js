/* ROC Annual Form Review – AOC-4 and MGT-7 / MGT-7A pre-filing checklist (page logic) */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- checklist (Parts A–D); statutory references as in the Act / Rules – check the current position ---------- */
const SECTIONS = [
  { id: 'A', title: 'Part A – Form and timing', items: [
    ['A1', 'must', 'Correct AOC-4 variant selected: standalone / CFS (consolidation) / XBRL (companies covered by the XBRL rules) / NBFC (Ind AS).'],
    ['A2', 'must', 'Correct annual return form: MGT-7, or MGT-7A for a One Person Company or a small company.'],
    ['A3', 'should', 'Small company test recorded (s.2(85) read with Rule 2(1)(t) of the Companies (Specification of Definitions Details) Rules, 2014): paid-up capital not over Rs 10 crore and turnover of the immediately preceding financial year not over Rs 100 crore (limits as amended by G.S.R. 880(E) dated 01.12.2025; earlier Rs 4 crore / Rs 40 crore), and not a public company, a holding or subsidiary company, a Section 8 company or a company governed by a special Act. Note the figures and the year used.'],
    ['A4', 'must', 'AGM held within six months of the end of the financial year (s.96(1)), or within the extension granted; otherwise the reasons for not holding it are recorded.'],
    ['A5', 'must', 'AOC-4 filed within 30 days of the AGM (s.137(1)), or within the relief date for the year. Check the relief circular and the additional fee position afresh.'],
    ['A6', 'must', 'MGT-7 / MGT-7A filed within 60 days of the AGM (s.92(4)), or within the relief date for the year.'],
    ['A7', 'should', 'DSC of each signatory valid; DIR-3 KYC current for every signing director.'],
    ['A8', 'should', 'Auditor details agree with ADT-1 (name, FRN / membership number, PAN, SRN, period of appointment).'],
    ['A9', 'must', 'Board resolution authorising the signatory identified by number and date – and the same resolution cited consistently in every form and attachment.'] ] },
  { id: 'B', title: 'Part B – AOC-4', items: [
    ['B1', 'must', 'Board approval of the financial statements minuted and dated as entered in the form; financial statements signed as required by s.134(1). (Approval at a Board meeting through video conferencing is permitted – Rule 4 of the Companies (Meetings of Board and its Powers) Rules, 2014 was omitted by G.S.R. 409(E) dated 15.06.2021; the Rule 3 procedure applies.)'],
    ['B2', 'must', 'Auditor\'s report signed, with UDIN, and dated on or after the date on which the Board approved and the directors signed the financial statements – never before.'],
    ['B3', 'should', 'AGM date agrees with the notice and the minutes; accounts adopted. If not adopted / no AGM held, reasons attached and the correct option chosen in the form; extension letter attached where taken.'],
    ['B4', 'must', 'General information correct: CIN, name, registered office, email, number of members, authorised capital, holding company and %, consolidation answer, CSR / secretarial audit / cost audit applicability, auditor and signatory details.'],
    ['B5', 'must', 'Every balance sheet and P&L figure (including the previous year) equals the signed financial statements, in the same units / rounding; Schedule III format, additional regulatory information and ageing schedules present; break-ups tie to the face of the statements.'],
    ['B6', 'should', 'Net worth (s.2(57)) and turnover (s.2(91)) correctly worked out and consistent with the accounts and with MGT-7 / MGT-7A.'],
    ['B7', 'should', 'Deposits (ss.73–76), loans / guarantees / investments (ss.185, 186), dividend, EPS and foreign currency items consistent with the notes and the Board\'s report.'],
    ['B8', 'should', 'Audit trail (edit log) reporting under Rule 11(g) of the Companies (Audit and Auditors) Rules, 2014 consistent; any adverse remark addressed by the company.'],
    ['B9', 'must', 'Each auditor qualification / reservation / adverse remark / disclaimer entered item by item with the Board\'s explanation (not "refer report"). Emphasis of matter noted.'],
    ['B10', 'should', 'CARO 2020 applicability or exemption stated correctly – the exemption clause (para 1(2) of CARO 2020) and its thresholds actually tested.'],
    ['B11', 'should', 's.143(3) matters, including the report on internal financial controls under s.143(3)(i) where applicable (exemptions under notification G.S.R. 583(E) dated 13.06.2017 – check the conditions).'],
    ['B12', 'should', 'Frauds reported under s.143(12), if any, reflected in the Board\'s report; CAG comments for government companies.'],
    ['B13', 'must', 'Board\'s report (s.134(3) and Rule 8 of the Companies (Accounts) Rules, 2014): web link of the annual return; number of Board meetings; directors\' responsibility statement; reply to auditor qualifications; AOC-2; state of affairs, reserves, dividend; material changes after the year end; energy / technology / foreign exchange; risk management; CSR; directors / KMP and subsidiary / associate changes; deposits; significant orders; internal financial controls; IBC proceedings; MR-3 where s.204 applies. No mandatory narrative field left blank or "0".'],
    ['B14', 'should', 'Board\'s report disclosures added by the Companies (Accounts) Second Amendment Rules, 2025 (G.S.R. 357(E) dated 30.05.2025, in force from 14.07.2025): details of sexual harassment complaints (Rule 8(5)(x)), statement of compliance with the Maternity Benefit Act, 1961, and the gender-wise number of employees – check the clauses and their applicability (including to an abridged report under Rule 8A) from the notified text.'],
    ['B15', 'note', 'Where a small company / OPC uses the abridged Board\'s report under Rule 8A, the abridged content is complete.'],
    ['B16', 'should', 'Attachments: signed financial statements with notes and the auditor\'s report; Board\'s report with annexures (AOC-2, CSR, MR-3); AOC-1; certified copy of the AGM resolution or statement of reasons; extension letter; CAG documents – each signed, legible and the final version.'],
    ['B17', 'note', 'CSR figures agree between the Board\'s report annexure, the notes and the form; CSR-2 filed separately within its due date.'],
    ['B18', 'should', 'Declaration: Board resolution number and date; authorised signatory with a valid DSC; certification by a practising CA / CS / CMA where required; pre-scrutiny clean.'] ] },
  { id: 'C', title: 'Part C – MGT-7 / MGT-7A', items: [
    ['C1', 'should', 'Signatories correct (s.92(1)): MGT-7 by a director and the company secretary (a company secretary in practice where there is no company secretary); MGT-7A by the company secretary (a director where there is no company secretary). Board resolution identified.'],
    ['C2', 'should', 'MGT-8 by a company secretary in practice where the company is listed, or has paid-up capital of Rs 10 crore or more, or turnover of Rs 50 crore or more (s.92(2), Rule 11(2) of the Companies (Management and Administration) Rules, 2014).'],
    ['C3', 'should', 'Registration details: PAN, email, phone, website, RTA / stock exchange details; principal business activity codes consistent with the objects clause and with AOC-4; every activity of 10% or more listed.'],
    ['C4', 'should', 'Holding / subsidiary / associate / joint venture list agrees with the registers, AOC-1 and the consolidation answer.'],
    ['C5', 'must', 'Authorised, issued, subscribed and paid-up capital (class-wise) agree with the balance sheet, register of members and MCA master data; each change supported (resolutions, MGT-14, SH-7, PAS-3, certificates).'],
    ['C6', 'should', 'Transfers listed with registration dates and SH-4; debentures / other securities; indebtedness agrees with the balance sheet and the register of charges.'],
    ['C7', 'should', 'Turnover and net worth agree with AOC-4 and the audited accounts.'],
    ['C8', 'should', 'Shareholding pattern agrees with the previous year, the register of members and the transfers; promoter / non-promoter classification; number of members; dematerialisation (Rule 9B where applicable); list of shareholders attached.'],
    ['C9', 'should', 'Directors and KMP at the year end and every change agree with the register and DIR-12; names as per DIN; remuneration agrees with the books, the notes and the Board\'s report.'],
    ['C10', 'should', 'Board / committee / general meeting dates and attendance agree with the minutes and attendance register; AGM date same as in AOC-4.'],
    ['C11', 'should', 'Penalties / punishment / compounding / adjudication listed; significant beneficial owner details agree with BEN-1 / BEN-2.'],
    ['C12', 'note', 'Annual return placed on the website, if any, and the link given in the Board\'s report (s.92(3), s.134(3)(a)).'],
    ['C13', 'should', 'Pre-filled fields checked as at the year end; attachments are signed scanned PDFs and the "attached" answers match; form check and pre-scrutiny run.'] ] },
  { id: 'D', title: 'Part D – Cross-checks (AOC-4 vs MGT-7 / 7A vs records)', items: [
    ['D1', 'should', 'AGM date and financial year dates match across the forms.'],
    ['D2', 'must', 'Paid-up and authorised capital match across the forms and the master data.'],
    ['D3', 'should', 'Turnover and net worth match.'],
    ['D4', 'should', 'Directors / KMP and their changes match.'],
    ['D5', 'should', 'Number of Board meetings matches.'],
    ['D6', 'should', 'Managerial remuneration matches.'],
    ['D7', 'should', 'Holding / subsidiary / associate status matches.'],
    ['D8', 'should', 'Borrowings and charges match.'],
    ['D9', 'should', 'Penalties and orders match.'],
    ['D10', 'must', 'Number of members consistent across the forms.'] ] }
];
const FORM_OPTIONS = ['AOC-4', 'AOC-4 CFS', 'AOC-4 XBRL', 'AOC-4 NBFC', 'MGT-7', 'MGT-7A'];
const STATUSES = [['PASS', 'PASS'], ['FAIL', 'FAIL'], ['QUERY', 'QUERY'], ['NA', 'N/A']];
const LS = 'rocreview-draft-v1';

const blank = () => ({ kind: 'roc-review', version: 1,
  caseInfo: { company: '', cin: '', forms: [], fyFrom: '', fyTo: '', agmDate: '', agmExtDate: '', filingAoc4: '', filingMgt: '', reviewer: '', reviewDate: '', reliefNote: '' },
  items: {} });
const norm = d => { const s = blank(); s.caseInfo = Object.assign(s.caseInfo, d.caseInfo || {}); if (!Array.isArray(s.caseInfo.forms)) s.caseInfo.forms = [];
  Object.entries(d.items || {}).forEach(([k, v]) => { if (v && typeof v === 'object') s.items[k] = { status: ['PASS', 'FAIL', 'QUERY', 'NA'].includes(v.status) ? v.status : '', note: String(v.note || '') }; }); return s; };
let st = blank();
try { const v = JSON.parse(localStorage.getItem(LS) || 'null'); if (v && v.caseInfo) st = norm(v); } catch (e) { /* no draft */ }
let timer = null;
const save = () => { timer = null; try { localStorage.setItem(LS, JSON.stringify(st)); $('#savedNote').textContent = 'Draft kept in this browser ' + new Date().toLocaleTimeString(); } catch (e) { $('#savedNote').textContent = 'The draft could not be kept in this browser – save the case file.'; } };
const later = () => { clearTimeout(timer); timer = setTimeout(save, 400); };
window.addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); timer = null; save(); } });

/* ---------- dates ---------- */
const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const dmy = d => d ? `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}` : '–';
const addMonths = (d, m) => { const x = new Date(d.getFullYear(), d.getMonth() + m + 1, 0); return x.getDate() < d.getDate() ? x : new Date(d.getFullYear(), d.getMonth() + m, d.getDate()); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function computeDates() {
  const c = st.caseInfo, fyTo = parse(c.fyTo), agm = parse(c.agmDate), ext = parse(c.agmExtDate);
  const agmDue = fyTo ? (ext || addMonths(fyTo, 6)) : null, aocDue = agm ? addDays(agm, 30) : null, mgtDue = agm ? addDays(agm, 60) : null;
  const cards = [['AGM due (s.96)', dmy(agmDue), ext ? 'as extended' : 'six months after the year end'],
    ['AOC-4 due (s.137)', dmy(aocDue), '30 days after the AGM – subject to any relief'],
    ['MGT-7 / 7A due (s.92(4))', dmy(mgtDue), '60 days after the AGM – subject to any relief']];
  const hints = [], late = (due, key, label) => { const f = parse(c[key]); if (!due || !f) return; const d = Math.round((f - due) / 864e5); hints.push(d > 0 ? `${label}: ${d} day(s) after the statutory due date (check the relief for the year).` : `${label}: within the statutory due date.`); };
  if (agmDue && agm) { const d = Math.round((agm - agmDue) / 864e5); if (d > 0) hints.push(`AGM held ${d} day(s) after the due date.`); }
  late(aocDue, 'filingAoc4', 'AOC-4'); late(mgtDue, 'filingMgt', 'MGT-7 / 7A');
  $('#computed').innerHTML = cards.map(([k, v, s]) => `<div class="c"><div class="k">${k}</div><div class="v">${v}</div><div class="sub">${s}</div></div>`).join('')
    + (hints.length ? `<div class="c" style="grid-column:1/-1"><div class="k">Timing (against the statutory dates)</div><div class="sub">${esc(hints.join(' '))}</div></div>` : '');
}

/* ---------- display ---------- */
function renderForms() {
  $('#formsRow').innerHTML = FORM_OPTIONS.map(f => `<label><input type="checkbox" value="${f}"${st.caseInfo.forms.includes(f) ? ' checked' : ''}>${f}</label>`).join('');
  $('#formsRow').querySelectorAll('input').forEach(cb => cb.onchange = () => { const s = new Set(st.caseInfo.forms); cb.checked ? s.add(cb.value) : s.delete(cb.value); st.caseInfo.forms = FORM_OPTIONS.filter(x => s.has(x)); later(); });
}
function bindInputs() {
  document.querySelectorAll('[data-k]').forEach(inp => { inp.value = st.caseInfo[inp.dataset.k] || ''; inp.oninput = () => { st.caseInfo[inp.dataset.k] = inp.value; computeDates(); updateSummary(); later(); }; });
}
const cls = s => s ? 'st-' + s : '';
function renderChecklist() {
  $('#checklist').innerHTML = SECTIONS.map(sec => `<div class="section" data-id="${sec.id}"><div class="sec-head"><span class="tw">▼</span><h3>${esc(sec.title)}</h3><span class="meta" id="meta-${sec.id}"></span></div><div class="items">${
    sec.items.map(([id, sev, t]) => { const cur = st.items[id] || {}; return `<div class="item ${cls(cur.status)}" data-id="${id}"><div class="top"><div class="idx">${id}</div><div class="txt"><div class="q">${esc(t)} <span class="sev ${sev}">${sev}</span></div><div class="statusbtns">${
      STATUSES.map(([v, l]) => `<button type="button" class="sbtn${cur.status === v ? ' active' : ''}" data-s="${v}">${l}</button>`).join('')}</div></div></div><textarea class="note" placeholder="Observation – what the form says vs the source document, correction required…">${esc(cur.note || '')}</textarea></div>`; }).join('')}</div></div>`).join('');
  document.querySelectorAll('.sec-head').forEach(h => h.onclick = () => h.parentElement.classList.toggle('collapsed'));
  document.querySelectorAll('.item').forEach(box => { const id = box.dataset.id;
    box.querySelectorAll('.sbtn').forEach(b => b.onclick = () => { const c = st.items[id] = st.items[id] || { status: '', note: '' }; c.status = c.status === b.dataset.s ? '' : b.dataset.s;
      box.className = 'item ' + cls(c.status); box.querySelectorAll('.sbtn').forEach(x => x.classList.toggle('active', x.dataset.s === c.status)); updateSummary(); later(); });
    box.querySelector('textarea').oninput = e => { const c = st.items[id] = st.items[id] || { status: '', note: '' }; c.note = e.target.value; later(); }; });
  updateSummary();
}
function updateSummary() {
  const n = { PASS: 0, FAIL: 0, QUERY: 0, NA: 0, open: 0 }; let total = 0;
  SECTIONS.forEach(sec => { const s = { FAIL: 0, QUERY: 0 }; sec.items.forEach(([id]) => { total++; const v = (st.items[id] || {}).status || ''; if (v) n[v]++; else n.open++; if (v in s) s[v]++; });
    const m = $('#meta-' + sec.id); if (m) m.textContent = `${s.FAIL} fail · ${s.QUERY} query`; });
  $('#summary').innerHTML = [['pass', 'Pass', n.PASS], ['fail', 'Fail', n.FAIL], ['query', 'Query', n.QUERY], ['na', 'N/A', n.NA], ['open', 'Not set', n.open]].map(([c, l, v]) => `<div class="chip ${c}"><span class="n">${v}</span><span class="l">${l}</span></div>`).join('');
  const c = st.caseInfo;
  $('#footLine').innerHTML = `<b>${esc(c.company || '(company not entered)')}</b> – ${c.fyFrom ? dmy(parse(c.fyFrom)) : '?'} to ${c.fyTo ? dmy(parse(c.fyTo)) : '?'} · ${total} checks · ${n.FAIL} fail, ${n.QUERY} query, ${n.PASS} pass, ${n.NA} N/A, ${n.open} not set.`;
}
const refresh = () => { renderForms(); bindInputs(); computeDates(); renderChecklist(); };

/* ---------- case files (also opens a file exported from the earlier stand-alone review tool) ---------- */
const slug = s => String(s || 'company').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'company';
$('#saveCase').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' }));
  a.download = `ROC_review_${slug(st.caseInfo.company)}_${(st.caseInfo.fyTo || '').slice(0, 4) || 'FY'}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
$('#openCase').onclick = () => $('#caseFile').click();
$('#caseFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d || !d.caseInfo || !d.items) throw 0; st = norm(d); save(); refresh(); $('#msg').textContent = `Opened ${f.name}.`; }
  catch (err) { $('#msg').textContent = 'That file is not a ROC annual form review case file.'; } };
$('#printBtn').onclick = () => window.print();
function ask(title, text) { return new Promise(done => { $('#askTitle').textContent = title; $('#askBody').textContent = text; const dl = $('#askDlg'); const end = v => { dl.close(); done(v); };
  $('#askYes').onclick = () => end(true); $('#askNo').onclick = () => end(false); dl.oncancel = () => done(false); dl.showModal(); }); }
$('#newCase').onclick = async () => { if (await ask('New review?', 'The review on this screen will be cleared. Save the case file first if you need it.')) { st = blank(); save(); refresh(); $('#msg').textContent = ''; } };

window.RocReview = { state: () => st, SECTIONS };
refresh();
})();
