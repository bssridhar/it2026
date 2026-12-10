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
  items: {}, forms: { aoc4: null, mgt: null, br: [], aoc2: null }, scan: { files: [], pages: [], res: null } });
const norm = d => { const s = blank(); s.caseInfo = Object.assign(s.caseInfo, d.caseInfo || {}); if (!Array.isArray(s.caseInfo.forms)) s.caseInfo.forms = [];
  const F = d.forms || {}; s.forms = { aoc4: F.aoc4 || null, mgt: F.mgt || null, br: Array.isArray(F.br) ? F.br : [], aoc2: F.aoc2 || null };
  const C = d.scan || {}; s.scan = { files: Array.isArray(C.files) ? C.files : [], pages: Array.isArray(C.pages) ? C.pages : [], res: C.res || null };
  Object.entries(d.items || {}).forEach(([k, v]) => { if (v && typeof v === 'object') s.items[k] = { status: ['PASS', 'FAIL', 'QUERY', 'NA'].includes(v.status) ? v.status : '', note: String(v.note || '') }; }); return s; };
let st = blank();
let sugg = {};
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
      STATUSES.map(([v, l]) => `<button type="button" class="sbtn${cur.status === v ? ' active' : ''}" data-s="${v}">${l}</button>`).join('')}</div></div></div><div class="sugg-slot"></div><textarea class="note" placeholder="Observation – what the form says vs the source document, correction required…">${esc(cur.note || '')}</textarea></div>`; }).join('')}</div></div>`).join('');
  document.querySelectorAll('.sec-head').forEach(h => h.onclick = () => h.parentElement.classList.toggle('collapsed'));
  document.querySelectorAll('.item').forEach(box => { const id = box.dataset.id;
    box.querySelectorAll('.sbtn').forEach(b => b.onclick = () => { const c = st.items[id] = st.items[id] || { status: '', note: '' }; c.status = c.status === b.dataset.s ? '' : b.dataset.s;
      box.className = 'item ' + cls(c.status); box.querySelectorAll('.sbtn').forEach(x => x.classList.toggle('active', x.dataset.s === c.status)); updateSummary(); later(); });
    box.querySelector('textarea').oninput = e => { const c = st.items[id] = st.items[id] || { status: '', note: '' }; c.note = e.target.value; later(); }; });
  showSugg(); updateSummary();
}
function updateSummary() {
  const n = { PASS: 0, FAIL: 0, QUERY: 0, NA: 0, open: 0 }; let total = 0;
  SECTIONS.forEach(sec => { const s = { FAIL: 0, QUERY: 0 }; sec.items.forEach(([id]) => { total++; const v = (st.items[id] || {}).status || ''; if (v) n[v]++; else n.open++; if (v in s) s[v]++; });
    const m = $('#meta-' + sec.id); if (m) m.textContent = `${s.FAIL} fail · ${s.QUERY} query`; });
  $('#summary').innerHTML = [['pass', 'Pass', n.PASS], ['fail', 'Fail', n.FAIL], ['query', 'Query', n.QUERY], ['na', 'N/A', n.NA], ['open', 'Not set', n.open]].map(([c, l, v]) => `<div class="chip ${c}"><span class="n">${v}</span><span class="l">${l}</span></div>`).join('');
  const c = st.caseInfo;
  $('#footLine').innerHTML = `<b>${esc(c.company || '(company not entered)')}</b> – ${c.fyFrom ? dmy(parse(c.fyFrom)) : '?'} to ${c.fyTo ? dmy(parse(c.fyTo)) : '?'} · ${total} checks · ${n.FAIL} fail, ${n.QUERY} query, ${n.PASS} pass, ${n.NA} N/A, ${n.open} not set.`;
}
/* ---------- forms read from the PDFs ---------- */
const LABEL = { 'AOC-4': 'AOC-4', 'AOC-4 CFS': 'AOC-4 CFS', 'AOC-4 XBRL': 'AOC-4 XBRL', 'MGT-7': 'MGT-7', 'MGT-7A': 'MGT-7A', BR: 'Extract of Board\'s Report', 'AOC-2': 'AOC-2' };
const STL = { PASS: 'PASS', FAIL: 'FAIL', QUERY: 'QUERY', NA: 'N/A' };
function anyForm() { const F = st.forms; return !!(F.aoc4 || F.mgt || F.aoc2 || F.br.length); }
const anyInput = () => anyForm() || !!st.scan.res;
function showSugg() {
  sugg = anyForm() ? RocCheck.suggest(st.forms) : {};
  if (st.scan.res && window.RocScan) { const R = { FAIL: 3, QUERY: 2, PASS: 1, NA: 0 };
    Object.entries(RocScan.suggest(st.forms, st.scan.res)).forEach(([id, x]) => { const o = sugg[id];
      if (!o) sugg[id] = { status: x.status === 'INFO' ? 'QUERY' : x.status, note: x.note };
      else sugg[id] = { status: x.status !== 'INFO' && R[x.status] > R[o.status] ? x.status : o.status, note: o.note + ' ' + x.note }; }); }
  document.querySelectorAll('.item').forEach(box => { const id = box.dataset.id, x = sugg[id], slot = box.querySelector('.sugg-slot');
    slot.innerHTML = x ? `<div class="sugg"><span class="st ${x.status}">${STL[x.status] || x.status}</span><span class="tx">Suggested: ${esc(x.note)}</span><button type="button" class="no-print" data-use="${id}">Use</button></div>` : '';
    const b = slot.querySelector('[data-use]'); if (b) b.onclick = () => { use(id); renderChecklist(); save(); }; });
}
function use(id) { const x = sugg[id]; if (!x) return; const c = st.items[id] = st.items[id] || { status: '', note: '' };
  c.status = x.status; if (!c.note.includes(x.note)) c.note = c.note ? c.note + '\n' + x.note : x.note; }
function renderForms2() {
  const F = st.forms, list = [];
  if (F.aoc4) list.push(['aoc4', F.aoc4]); if (F.mgt) list.push(['mgt', F.mgt]); F.br.forEach((b, i) => list.push(['br|' + i, b])); if (F.aoc2) list.push(['aoc2', F.aoc2]);
  $('#loaded').innerHTML = list.map(([k, x]) => `<span class="f">${esc(LABEL[x.type] || x.type)}${x.f.srn ? ' · SRN ' + esc(x.f.srn) : ''} – ${esc(x.file)}<button type="button" data-rmf="${k}" title="Remove">✕</button></span>`).join('');
  $('#loaded').querySelectorAll('[data-rmf]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.rmf.split('|'); if (k === 'br') st.forms.br.splice(+i, 1); else st.forms[k] = null; save(); renderForms2(); showSugg(); });
  if (!list.length) { $('#cmpWrap').innerHTML = ''; $('#applyBar').style.display = anyInput() ? '' : 'none'; return; }
  const rows = RocCheck.table(st.forms);
  $('#cmpWrap').innerHTML = `<table class="cmp"><thead><tr><th>Read from the forms</th><th>AOC-4</th><th>${esc((F.mgt && F.mgt.type) || 'MGT-7 / 7A')}</th><th>Board's report extract</th><th>AOC-2</th></tr></thead><tbody>${
    rows.map(r => `<tr class="${r.differ ? 'differ' : ''}"><td>${esc(r.label)}</td>${r.vals.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="hint">Rows in red: the forms do not agree.</p>`;
  $('#applyBar').style.display = '';
}
async function readForms(files) {
  const msgs = [];
  for (const f of files) {
    if (!/\.pdf$/i.test(f.name)) { msgs.push(['err', `${f.name}: not a PDF.`]); continue; }
    try {
      const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false }).promise;
      const r = RocForm.parse(await RocForm.items(pdf));
      if (!r.type) { const m = await addScan(f); msgs.push(['ok', `${f.name}: not an MCA form – ${m}`]); continue; }
      const x = { file: f.name, type: r.type, ref: r.ref, f: r.f };
      const cin = st.forms.aoc4 ? st.forms.aoc4.f.cin : st.forms.mgt ? st.forms.mgt.f.cin : '';
      if (cin && r.f.cin && r.f.cin !== cin) { msgs.push(['err', `${f.name}: CIN ${r.f.cin} differs from ${cin} – not loaded (start a new review for another company).`]); continue; }
      let old = null;
      if (r.type.startsWith('AOC-4')) { old = st.forms.aoc4; st.forms.aoc4 = x; }
      else if (r.type.startsWith('MGT')) { old = st.forms.mgt; st.forms.mgt = x; }
      else if (r.type === 'AOC-2') { old = st.forms.aoc2; st.forms.aoc2 = x; }
      else { const i = st.forms.br.findIndex(b => b.ref && b.ref === x.ref); if (i >= 0) { old = st.forms.br[i]; st.forms.br[i] = x; } else st.forms.br.push(x); }
      msgs.push(['ok', `${f.name}: ${LABEL[r.type] || r.type} read (${r.pages} pages)${old ? ' – replaced the one loaded earlier' : ''}.`]);
    } catch (e) { msgs.push(['err', `${f.name}: could not be read (${e.message || e}).`]); }
  }
  // case details: fill what is blank
  const ci = RocCheck.caseInfo(st.forms);
  ['company', 'cin', 'fyFrom', 'fyTo', 'agmDate', 'filingAoc4', 'filingMgt'].forEach(k => { if (!st.caseInfo[k] && ci[k]) st.caseInfo[k] = ci[k]; });
  ci.forms.forEach(fm => { if (!st.caseInfo.forms.includes(fm)) st.caseInfo.forms.push(fm); });
  save(); refresh();
  $('#formMsgs').innerHTML = msgs.map(([k, t]) => `<div class="m-${k}">${esc(t)}</div>`).join('');
}
const drop = $('#drop');
drop.onclick = () => $('#formPdfs').click();
drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#formPdfs').click(); } };
$('#formPdfs').onchange = e => { const f = Array.from(e.target.files); e.target.value = ''; if (f.length) { $('#formMsgs').innerHTML = `<div>Reading ${f.length} file(s)…</div>`; readForms(f); } };
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { const f = Array.from(e.dataTransfer.files || []); if (f.length) { $('#formMsgs').innerHTML = `<div>Reading ${f.length} file(s)…</div>`; readForms(f); } });
$('#applySugg').onclick = () => { let n = 0; Object.keys(sugg).forEach(id => { if (!(st.items[id] && st.items[id].status)) { use(id); n++; } }); save(); renderChecklist(); $('#formMsgs').innerHTML = `<div class="m-ok">${n} item(s) marked from the suggestions. Items you had already marked were not changed.</div>`; };

/* ---------- signed documents: scanned copies read by OCR ---------- */
const scanDocs = [];   // pdf.js documents of the files added in this session (not kept in the case file)
let ocrStop = false, ocrBusy = false;
async function addScan(file) {
  if (!window.AocScan || !window.RocScan) return 'the OCR files are missing.';
  const o = await AocScan.open(file), C = st.scan;
  let i = C.files.findIndex(x => x.name === file.name && x.pages === o.n);
  const text = await RocScan.hasText(o.doc);
  if (i < 0) { i = C.files.length; C.files.push({ name: file.name, pages: o.n, kind: text ? 'text' : 'scan', range: '' }); }
  scanDocs[i] = o;
  if (text) { for (let n = 1; n <= o.n; n++) { let p = C.pages.find(q => q.f === i && q.n === n); if (!p) { p = { f: i, n }; C.pages.push(p); } p.lines = await RocScan.textLines(o.doc, n); }
    analyseScan(); return `added under "Signed documents" and read from its text (${o.n} pages).`; }
  save(); renderScan(); return `scanned copy (${o.n} pages) – added under "Signed documents"; press "Read the scanned pages (OCR)".`;
}
function pagesIn(range, max) {
  if (!String(range || '').trim()) return Array.from({ length: max }, (_, k) => k + 1);
  const out = new Set(); String(range).split(/[,\s]+/).forEach(t => { const m = /^(\d+)(?:-(\d+))?$/.exec(t); if (!m) return; const a = +m[1], b = m[2] ? +m[2] : a; for (let n = Math.max(1, a); n <= Math.min(max, b); n++) out.add(n); });
  return [...out].sort((a, b) => a - b);
}
function analyseScan() { const C = st.scan; C.pages.sort((a, b) => a.f - b.f || a.n - b.n); C.res = C.pages.some(p => p.lines && p.lines.length) ? RocScan.analyse(C.pages) : null; save(); renderScan(); showSugg(); renderForms2(); }
async function runOcr() {
  if (ocrBusy) return; const C = st.scan, todo = [], gone = [];
  C.files.forEach((x, i) => { if (x.kind !== 'scan') return; if (!scanDocs[i]) { gone.push(x.name); return; }
    pagesIn(x.range, x.pages).forEach(n => { let p = C.pages.find(q => q.f === i && q.n === n); if (!p) { p = { f: i, n }; C.pages.push(p); } if (!p.lines) todo.push(p); }); });
  if (!todo.length) { $('#ocrProg').textContent = gone.length ? `Nothing to read here – add ${gone.join(', ')} again to read more of its pages.` : 'All the pages chosen are already read.'; return; }
  ocrBusy = true; ocrStop = false; $('#ocrRun').disabled = true; $('#ocrStopBtn').hidden = false; const t0 = Date.now();
  try {
    await AocScan.ocrPages(scanDocs, todo, (k, n, p) => { $('#ocrProg').textContent = p ? `Reading page ${k + 1} of ${n} (${C.files[p.f].name}, page ${p.n})…${k ? ` about ${Math.round((Date.now() - t0) / k * (n - k) / 1000)} s left` : ''}` : `${n} page(s) read.`; }, () => ocrStop);
    if (ocrStop) $('#ocrProg').textContent = 'Stopped – the pages read so far are kept; "Read" again continues.';
    else $('#ocrProg').textContent = `${todo.length} page(s) read.`;
  } catch (e) { $('#ocrProg').textContent = location.protocol === 'file:' ? 'Reading the scans (OCR) works only when the tool kit is opened from the tool kit server address (http://<main computer>:8080) – the browser does not allow it for a page opened from the folder. PDFs that have text are read here too.' : 'OCR could not run: ' + (e.message || e); }
  ocrBusy = false; $('#ocrRun').disabled = false; $('#ocrStopBtn').hidden = true; analyseScan();
}
function renderScan() {
  const C = st.scan, T = (window.AocScan && AocScan.TYPES) || {};
  $('#scanFiles').innerHTML = C.files.map((x, i) => { const read = C.pages.filter(p => p.f === i && p.lines).length;
    return `<div class="sfile"><b>${esc(x.name)}</b> <span class="note-s">${x.pages} page(s) · ${x.kind === 'text' ? 'read from its text' : 'scanned'} · ${read} read${scanDocs[i] ? '' : ' · <i>add the file again to read more pages</i>'}</span>
      ${x.kind === 'scan' ? `<label class="note-s">Pages to read <input data-range="${i}" value="${esc(x.range || '')}" placeholder="all, or e.g. 1-8, 12" size="14"></label>` : ''}
      <button type="button" data-rms="${i}" title="Remove">✕</button></div>`; }).join('');
  $('#scanFiles').querySelectorAll('[data-range]').forEach(el => el.onchange = () => { C.files[+el.dataset.range].range = el.value.trim(); save(); });
  $('#scanFiles').querySelectorAll('[data-rms]').forEach(b => b.onclick = () => { const i = +b.dataset.rms; C.files.splice(i, 1); scanDocs.splice(i, 1);
    C.pages = C.pages.filter(p => p.f !== i).map(p => (p.f > i && p.f--, p)); analyseScan(); });
  $('#ocrBar').style.display = C.files.length ? '' : 'none';
  const read = C.pages.filter(p => p.lines);
  $('#pageTypes').style.display = read.length ? '' : 'none';
  $('#pageList').innerHTML = read.length ? `<table class="cmp"><thead><tr><th>File</th><th>Page</th><th>Read as</th><th>First lines</th></tr></thead><tbody>${read.map(p => `<tr><td>${esc((C.files[p.f] || {}).name || '')}</td><td>${p.n}</td><td><select data-pt="${p.f}|${p.n}">${Object.entries(T).map(([k, l]) => `<option value="${k}"${(p.userType || p.type) === k ? ' selected' : ''}>${esc(l.split(' (')[0])}</option>`).join('')}</select></td><td class="note-s">${esc(p.lines.slice(0, 3).map(l => l.t).join(' · ').slice(0, 140))}</td></tr>`).join('')}</tbody></table>` : '';
  $('#pageList').querySelectorAll('[data-pt]').forEach(el => el.onchange = () => { const [f, n] = el.dataset.pt.split('|').map(Number), p = C.pages.find(q => q.f === f && q.n === n); p.userType = el.value; analyseScan(); });
  const R = C.res;
  if (!R) { $('#scanOut').innerHTML = ''; return; }
  const rows = RocScan.compare(st.forms, R), UU = RocScan.unitFor(st.forms, R), dt = RocScan.details(R), bad = (R.checks || []).filter(c => !c.ok), A = !!st.forms.aoc4;
  $('#scanOut').innerHTML = (rows.length ? `<h3>Signed financial statements${A ? ' and AOC-4' : ''}${UU.u > 1 ? ` <span class="note-s">(statement in units of Rs ${UU.u.toLocaleString('en-IN')}${UU.how === 'printed' ? '' : ' – ' + UU.how} – shown in rupees)</span>` : ''}</h3>
    <div class="tw"><table class="cmp num"><thead><tr><th>Item</th><th>Statement – current year</th>${A ? '<th>AOC-4</th>' : ''}<th>Statement – previous year</th>${A ? '<th>AOC-4</th>' : ''}<th>Line read (page)</th></tr></thead><tbody>${
    rows.map(r => `<tr><td>${esc(r.label)}</td><td class="${r.differ[0] ? 'bad' : ''}">${fmtN(r.s[0])}</td>${A ? `<td class="${r.differ[0] ? 'bad' : ''}">${fmtN(r.f[0])}</td>` : ''}<td class="${r.differ[1] ? 'bad' : ''}">${fmtN(r.s[1])}</td>${A ? `<td class="${r.differ[1] ? 'bad' : ''}">${fmtN(r.f[1])}</td>` : ''}<td class="note-s">${esc(r.line.slice(0, 90))} (p. ${r.page})</td></tr>`).join('')}</tbody></table></div>` : '<p class="note-s">No balance sheet / statement of profit and loss figures were found in the pages read – check the kind of each page above.</p>') +
    (bad.length ? `<p class="m-err">Totals that do not add up as read – a figure may be misread; look at the scan: ${bad.map(c => esc(c.what)).join('; ')}.</p>` : (R.checks || []).length ? '<p class="m-ok">The totals read add up.</p>' : '') +
    ((R.heads || []).length ? `<p class="note-s">Headings read: ${R.heads.map(h => esc(`${h.what} (p. ${h.n}): "${h.line}"`)).join('; ')}</p>` : '') +
    (dt.length ? `<h3>Other details read</h3><table class="cmp"><tbody>${dt.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(String(v))}</td></tr>`).join('')}</tbody></table>` : '') +
    '<p class="hint">Read by OCR: a digit can be misread. Every difference shown is a point to look at on the signed document, not a finding by itself.</p>';
}
const fmtN = n => n === null || n === undefined || n === '' ? '–' : Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const sdrop = $('#sdrop');
async function takeScans(files) { const m = []; for (const f of files) { if (!/\.pdf$/i.test(f.name)) { m.push(`${f.name}: not a PDF – scan to PDF first.`); continue; } try { m.push(`${f.name}: ${await addScan(f)}`); } catch (e) { m.push(`${f.name}: could not be opened (${e.message || e}).`); } } $('#ocrProg').textContent = m.join(' '); }
sdrop.onclick = () => $('#scanPdfs').click();
sdrop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#scanPdfs').click(); } };
$('#scanPdfs').onchange = e => { const f = Array.from(e.target.files); e.target.value = ''; if (f.length) takeScans(f); };
['dragenter', 'dragover'].forEach(ev => sdrop.addEventListener(ev, e => { e.preventDefault(); sdrop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => sdrop.addEventListener(ev, e => { e.preventDefault(); sdrop.classList.remove('over'); }));
sdrop.addEventListener('drop', e => { const f = Array.from(e.dataTransfer.files || []); if (f.length) takeScans(f); });
$('#ocrRun').onclick = runOcr;
$('#ocrStopBtn').onclick = () => { ocrStop = true; $('#ocrProg').textContent = 'Stopping after this page…'; };

const refresh = () => { renderForms(); bindInputs(); computeDates(); renderChecklist(); renderForms2(); renderScan(); };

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

window.RocReview = { state: () => st, SECTIONS, suggestions: () => sugg };
refresh();
})();
