/*
 * Suggestions for the checklist from the forms read (RocForm.parse results).
 * window.RocCheck = { suggest(forms), table(forms), caseInfo(forms) }
 *   forms = { aoc4: {type, f, file}, mgt: {type, f, file}, br: [{f, file}], aoc2: {f, file} }  (any may be missing)
 * A suggestion is only a starting point: PASS is suggested only for comparisons the forms themselves settle (Part D and
 * figures that must agree between the forms); anything that needs the signed documents, minutes or registers is QUERY
 * (or FAIL where the forms already show the problem).
 */
(function (root) {
  'use strict';
  const fmt = n => n === null || n === undefined || n === '' ? '–' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const dmy = s => s ? s.split('-').reverse().join('/') : '–';
  const eq = (a, b) => a !== null && a !== undefined && b !== null && b !== undefined && Math.abs(a - b) < 0.005;   // forms are in rupees and paise
  const has = v => v !== null && v !== undefined && v !== '';
  const blank0 = t => !has(t) || /^0+(\.0+)?$/.test(String(t).trim());
  const day = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null; };
  const addMonthsIso = (s, k) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return ''; const last = new Date(Date.UTC(+m[1], +m[2] - 1 + k + 1, 0)), d = Math.min(+m[3], last.getUTCDate()); return `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
  const addDaysIso = (s, k) => { const d = day(s); if (d === null) return ''; const x = new Date((d + k) * 864e5); return x.toISOString().slice(0, 10); };
  const CR = 1e7;

  function suggest(forms) {
    const A = forms.aoc4 && forms.aoc4.f, M = forms.mgt && forms.mgt.f, Mt = forms.mgt && forms.mgt.type, B = (forms.br || []).map(x => x.f), B0 = B[B.length - 1], C2 = forms.aoc2 && forms.aoc2.f;
    const S = {}, put = (id, status, note) => { S[id] = { status, note }; };
    const fy = (A && A.fyTo) || (M && M.fyTo), agm = (A && A.agmDate) || (M && M.agmDate);
    const paid = M && M.eq ? M.eq.paid : (A && A.bs.shareCap ? A.bs.shareCap[0] : null);
    const mAuth = M && M.eq ? (M.eq.auth || 0) + ((M.pref && M.pref.auth) || 0) + (M.unclass || 0) : null;
    const revCur = A && A.pl && A.pl.revenue ? A.pl.revenue[0] : null, revPrev = A && A.pl && A.pl.revenue ? A.pl.revenue[1] : null;

    /* ----- Part A ----- */
    if (A) {
      if (A.hasSub === 'No' && A.cfs !== 'Yes') put('A1', 'PASS', `AOC-4 (standalone): the form says the company has no subsidiary / associate / joint venture and consolidated statements are not required${A.isSub === 'Yes' ? '; it is itself a subsidiary' : ''}.`);
      else if (A.hasSub === 'Yes' && A.cfs !== 'Yes') put('A1', 'QUERY', 'The form says the company has a subsidiary / associate / joint venture, but "consolidated financial statements required" is not Yes – check whether AOC-4 CFS is also to be filed.');
      else if (A.cfs === 'Yes') put('A1', 'QUERY', 'Consolidated financial statements required – AOC-4 CFS to be filed in addition to AOC-4.');
    }
    if (M) {
      const small = (paid !== null && paid <= 10 * CR) && (revPrev === null || revPrev <= 100 * CR) && !(A && (A.isSub === 'Yes' || A.hasSub === 'Yes'));
      if (Mt === 'MGT-7A') put('A2', M.filedFor && (small || M.filedFor === 'OPC') ? 'PASS' : 'QUERY', `MGT-7A filed as "${M.filedFor || '?'}" – class ${M.cls || '?'}. ${small ? 'Consistent with the small company figures below.' : 'Check eligibility for MGT-7A.'}`);
      else put('A2', 'QUERY', `MGT-7 filed${paid !== null && paid <= 10 * CR && (revPrev === null || revPrev <= 100 * CR) ? ' – the figures fall within the small company limits; MGT-7A may have been available (check the other conditions)' : ''}.`);
      const parts = [`paid-up capital Rs ${fmt(paid)}`, revPrev !== null ? `turnover of the preceding year Rs ${fmt(revPrev)} (AOC-4 previous-year revenue from operations)` : 'turnover of the preceding year not available – check', A ? `subsidiary: ${A.isSub || '?'}, has subsidiary / associate: ${A.hasSub || '?'}` : ''].filter(Boolean);
      put('A3', 'QUERY', `From the forms: ${parts.join('; ')}. Limits Rs 10 crore / Rs 100 crore (G.S.R. 880(E) dated 01.12.2025). Confirm it is a private company and not a Section 8 / special-Act company, and record the result.`);
    }
    if (fy && agm) { const due = A && A.agmDue || addMonthsIso(fy, 6), late = day(agm) - day(due);
      put('A4', late > 0 ? (((A && A.agmExt === 'Yes') || (M && M.agmExt === 'Yes')) ? 'QUERY' : 'FAIL') : 'PASS', `Year ended ${dmy(fy)}; AGM held on ${dmy(agm)}; due date shown ${dmy(due)}${late > 0 ? ` – ${late} day(s) late` : ''}; extension: ${(A && A.agmExt) || (M && M.agmExt) || '?'}.`); }
    if (A && agm && A.filedOn) { const due = addDaysIso(agm, 30), late = day(A.filedOn) - day(due);
      put('A5', late > 0 ? 'QUERY' : 'PASS', `AOC-4 SRN ${A.srn || '–'} filed on ${dmy(A.filedOn)}; 30 days from the AGM: ${dmy(due)}${late > 0 ? ` – ${late} day(s) after; check the relief circular for the year and the additional fee` : ''}.`); }
    else if (A && agm) put('A5', 'QUERY', `AOC-4 not yet filed (no SRN / filing date in the form). Due within 30 days of the AGM: ${dmy(addDaysIso(agm, 30))}, or the relief date for the year.`);
    if (M && agm && M.filedOn) { const due = addDaysIso(agm, 60), late = day(M.filedOn) - day(due);
      put('A6', late > 0 ? 'QUERY' : 'PASS', `${Mt} SRN ${M.srn || '–'} filed on ${dmy(M.filedOn)}; 60 days from the AGM: ${dmy(due)}${late > 0 ? ` – ${late} day(s) after; check the relief circular for the year and the additional fee` : ''}.`); }
    else if (M && agm) put('A6', 'QUERY', `${Mt} not yet filed. Due within 60 days of the AGM: ${dmy(addDaysIso(agm, 60))}, or the relief date for the year.`);
    if (A) put('A8', 'QUERY', `AOC-4: ADT-1 SRN ${A.adt1 || '(blank)'}, number of auditors ${has(A.nAud) ? A.nAud : '?'}, ${A.audCat || '?'} – ${A.audName || '?'}, PAN ${A.audPan || '?'}, membership / FRN ${A.audMno || '?'}. Compare with ADT-1.`);
    const res = [];
    if (A && (A.resNo || A.resDate)) res.push(['AOC-4', A.resNo, A.resDate]);
    if (M && (M.resNo || M.resDate)) res.push([Mt, M.resNo, M.resDate]);
    (forms.br || []).forEach((x, i) => { if (x.f.resNo || x.f.resDate) res.push([`Board's report extract${forms.br.length > 1 ? ' ' + (i + 1) : ''}`, x.f.resNo, x.f.resDate]); });
    if (C2 && (C2.resNo || C2.resDate)) res.push(['AOC-2', C2.resNo, C2.resDate]);
    if (res.length) { const same = res.every(r => r[1] === res[0][1] && r[2] === res[0][2]);
      put('A9', same ? 'PASS' : 'FAIL', `Authorising Board resolution: ${res.map(r => `${r[0]} – No. ${r[1] || '?'} dated ${dmy(r[2])}`).join('; ')}${same ? '' : '. Not the same in every form – reconcile with the minutes.'}`); }

    /* ----- Part B ----- */
    if (A) {
      const early = (A.signFS || []).filter(s => s.date && A.boardFS && s.date < A.boardFS);
      put('B1', early.length ? 'FAIL' : 'QUERY', `Board approval of the financial statements: ${dmy(A.boardFS)}; signed by ${(A.signFS || []).map(s => `${s.name || s.id} (${s.desig || '?'}) on ${dmy(s.date)}`).join(', ') || '?'}.${early.length ? ' The statements are shown as signed BEFORE the Board meeting that approved them – reconcile with the minutes and the signed statements.' : ' Check with the minutes and the signed statements.'}`);
      const n = [];
      if (A.audDate && A.boardFS && A.audDate < A.boardFS) n.push(`it is before the Board approval of the statements on ${dmy(A.boardFS)}`);
      const fsSign = (A.signFS || []).map(s => s.date).filter(Boolean).sort().pop();
      if (A.audDate && fsSign && A.audDate < fsSign) n.push(`it is before the directors signed the statements (${dmy(fsSign)})`);
      put('B2', n.length ? 'FAIL' : 'QUERY', `Auditor's report dated ${dmy(A.audDate)}${n.length ? ': ' + n.join('; ') + '.' : '.'} Check the signature and UDIN on the signed report.`);
      put('B3', 'QUERY', `AGM held: ${A.agmHeld || '?'} on ${dmy(A.agmDate)}; nature of statements: ${A.nature || '?'}. Check with the AGM notice and minutes.`);
      const b4 = [];
      if (!has(A.members)) b4.push('number of members (1(c)) is blank');
      if (M && !eq(A.authCap, mAuth)) b4.push(`authorised capital Rs ${fmt(A.authCap)} – ${Mt} shows Rs ${fmt(mAuth)}`);
      if (M && has(A.members) && has(M.holders) && A.members !== M.holders) b4.push(`members ${A.members} – ${Mt} shows ${M.holders}`);
      if (M && M.cin && A.cin && M.cin !== A.cin) b4.push('CIN differs from ' + Mt);
      put('B4', b4.length ? 'FAIL' : 'QUERY', b4.length ? 'In AOC-4: ' + b4.join('; ') + '. Correct with the MCA master data / MOA.' : `CIN ${A.cin}, authorised capital Rs ${fmt(A.authCap)}, members ${fmt(A.members)} – agree with ${Mt || 'the other forms'}; check with the master data.`);
      const b5 = [], bs = A.bs || {}, chk = (lbl, a, b) => [0, 1].forEach(k => { if (a && b && has(a[k]) && has(b[k]) && !eq(a[k], b[k])) b5.push(`${lbl} (${k ? 'previous year' : 'current year'}): ${fmt(a[k])} vs ${fmt(b[k])}`); });
      chk('balance sheet totals – liabilities vs assets', bs.total1, bs.total2);
      chk('long-term borrowings – balance sheet vs break-up (unsecured)', bs.ltb, bs.ltbBreak);
      chk('short-term borrowings – balance sheet vs break-up (unsecured)', bs.stb, bs.stbBreak);
      chk('trade receivables – balance sheet vs break-up', bs.tradeRec, bs.trBreak);
      if (A.pl) { const p = A.pl; [0, 1].forEach(k => { if (p.totalIncome && p.totalExp && p.pbt && has(p.totalIncome[k]) && has(p.totalExp[k]) && has(p.pbt[k]) && !eq(p.totalIncome[k] - p.totalExp[k], p.pbt[k])) b5.push(`P&L (${k ? 'previous' : 'current'} year): total income less total expenses ${fmt(p.totalIncome[k] - p.totalExp[k])} vs profit before tax ${fmt(p.pbt[k])} (exceptional / extraordinary items?)`); }); }
      put('B5', b5.length ? 'FAIL' : 'QUERY', (b5.length ? 'Figures in AOC-4 that do not tie: ' + b5.join('; ') + '. (Where the break-up covers only unsecured items, the difference may be secured borrowings – check.) ' : 'Totals and break-ups in AOC-4 tie. ') + 'Compare every figure with the signed financial statements.');
      const b6 = [];
      if (M && !eq(A.netWorth, M.netWorth)) b6.push(`net worth ${fmt(A.netWorth)} vs ${Mt} ${fmt(M.netWorth)}`);
      if (M && !eq(revCur, M.turnover)) b6.push(`turnover (revenue from operations) ${fmt(revCur)} vs ${Mt} ${fmt(M.turnover)}`);
      const nwBS = bs.shareCap && bs.reserves ? bs.shareCap[0] + bs.reserves[0] : null;
      put('B6', b6.length ? 'FAIL' : 'QUERY', `Net worth Rs ${fmt(A.netWorth)} (share capital + reserves in the balance sheet Rs ${fmt(nwBS)}); turnover Rs ${fmt(revCur)}.${b6.length ? ' Differs: ' + b6.join('; ') + '.' : M ? ` Agrees with ${Mt}.` : ''} Check the working under s.2(57) / s.2(91).`);
      if (A.attFS) put('B16', 'QUERY', `Attachment of the financial statements: "${A.attFS}" – check that it is the signed, complete and final version (statements, notes, auditor's report, Board's report and annexures).${B.length > 1 ? ` ${B.length} extracts of the Board's report were loaded – confirm which one was filed.` : ''}`);
      else put('B16', 'FAIL', 'No attachment of the financial statements shown in AOC-4.');
      put('B17', A.csr && /not applicable/i.test(A.csr) ? 'NA' : 'QUERY', `CSR in AOC-4: ${A.csr || '(blank)'}${B0 && B0.csrApplicable ? `; Board's report: CSR applicable – ${B0.csrApplicable}` : ''}.`);
      const b18 = [`Resolution No. ${A.resNo || '?'} dated ${dmy(A.resDate)}; signed by DIN ${A.signDin || '?'}`];
      if (A.certMno) b18.push(`certified by membership No. ${A.certMno}`);
      if (A.certMno && A.audMno && A.certMno === A.audMno) b18.push('the certifying professional\'s membership number is the same as the statutory auditor\'s – confirm that this is in order');
      put('B18', A.certMno && A.audMno && A.certMno === A.audMno ? 'QUERY' : 'QUERY', b18.join('; ') + '.');
    }
    if (B0) {
      const T = B0.text || {}, need = [['stateOfAffairs', 'state of the company\'s affairs (item 11)'], ['riskPolicy', 'risk management policy (item 15)'], ['finSummary', 'financial summary or highlights (23(e)(vii))'], ['natureChange', 'change in nature of business (23(e)(viii))'], ['dirChanges', 'directors / KMP appointed or resigned (23(e)(ix))'], ['materialChanges', 'material changes after the year end (item 14)']];
      const z = need.filter(([k]) => blank0(T[k])).map(x => x[1]);
      const z2 = [['ifc', 'internal financial controls (23(e)(iii))'], ['costRecords', 'maintenance of cost records (23(e)(iv))'], ['techAbsorb', 'technology absorption'], ['energy', 'energy conservation'], ['forex', 'foreign exchange earnings and outgo']].filter(([k]) => blank0(T[k])).map(x => x[1]);
      put('B13', z.length ? 'FAIL' : 'QUERY', (z.length ? `Mandatory items in the Board's report extract shown as "0" / blank: ${z.join('; ')}. ` : '') + (z2.length ? `Also "0" / blank: ${z2.join('; ')} – state "Nil" / "Not applicable" with the reason where that is the position. ` : '') + `Web address of the annual return: ${blank0(B0.web) ? '(none)' : B0.web}. Board meetings: ${fmt(B0.boardMeetings)}.`);
      const e = B0.emp || {}, empTot = ['Female', 'Male', 'Transgender'].reduce((s, k) => s + (e[k] || 0), 0), empCost = A && A.pl && A.pl.employee ? A.pl.employee[0] : null;
      const b14 = [];
      if (blank0(T.posh)) b14.push('statement on the Internal Complaints Committee (POSH) shown as "0" / blank');
      if (blank0(T.maternity)) b14.push('statement on the Maternity Benefit Act shown as "0" / blank');
      if (!empTot && empCost) b14.push(`number of employees shown as 0, though employee benefit expense is Rs ${fmt(empCost)}`);
      put('B14', b14.length ? 'FAIL' : 'QUERY', (b14.length ? b14.join('; ') + '. ' : '') + `POSH complaints received / disposed / beyond 90 days: ${(B0.poshNos || []).map(fmt).join(' / ') || '?'}. Check applicability (G.S.R. 357(E)) and give the actual position.`);
      if (B.length > 1) { const d = B.map(b => `No. ${b.resNo || '?'} dated ${dmy(b.resDate)}`); if (new Set(d).size > 1) S.B16 = { status: 'QUERY', note: ((S.B16 && S.B16.note) || '') + ` The ${B.length} extracts of the Board's report differ: ${d.join(' / ')}.` }; }
    }

    /* ----- Part C ----- */
    if (M) {
      put('C1', 'QUERY', `${Mt} signed by DIN / membership ${M.signDin || '?'} (designation as in the form). ${Mt === 'MGT-7A' ? 'MGT-7A: by the company secretary; by a director where there is none.' : 'MGT-7: by a director and the company secretary (a company secretary in practice where there is none).'}`);
      const big = (paid !== null && paid >= 10 * CR) || (M.turnover !== null && M.turnover >= 50 * CR);
      put('C2', big ? 'QUERY' : 'NA', big ? 'Paid-up capital / turnover at or above the MGT-8 thresholds – MGT-8 certificate required.' : `MGT-8 not required on these figures (paid-up Rs ${fmt(paid)} < Rs 10 crore; turnover Rs ${fmt(M.turnover)} < Rs 50 crore) – unless listed.`);
      put('C3', 'QUERY', `${Mt}: business activity ${M.activity ? `group ${M.activity.group}, code ${M.activity.code}, ${fmt(M.activity.pct)}% of turnover` : '?'}${A && A.npcs ? `; AOC-4 product / service code ${A.npcs}` : ''}. The codes follow different lists – check that both describe the same business and agree with the objects clause.`);
      if (A) put('C4', (M.nAssoc === 0) === (A.hasSub === 'No') ? 'PASS' : 'FAIL', `${Mt}: ${fmt(M.nAssoc)} associate / joint venture companies; AOC-4: has subsidiary / associate / JV – ${A.hasSub || '?'}.`);
      const c5 = [];
      if (A && !eq(A.authCap, mAuth)) c5.push(`authorised capital ${Mt} Rs ${fmt(mAuth)} vs AOC-4 Rs ${fmt(A.authCap)}`);
      if (A && A.bs.shareCap && !eq(paid, A.bs.shareCap[0])) c5.push(`paid-up ${Mt} Rs ${fmt(paid)} vs balance sheet share capital Rs ${fmt(A.bs.shareCap[0])}`);
      put('C5', c5.length ? 'FAIL' : 'QUERY', `${Mt}: authorised Rs ${fmt(mAuth)}, issued Rs ${fmt(M.eq && M.eq.issued)}, subscribed Rs ${fmt(M.eq && M.eq.subscr)}, paid-up Rs ${fmt(paid)}.${c5.length ? ' Differs: ' + c5.join('; ') + '. Reconcile with the MCA master data / MOA / SH-7.' : ' Check with the master data and register of members.'}`);
      put('C6', 'QUERY', `Transfers shown: ${fmt(M.transfers)}. Check with SH-4 / register of transfers; indebtedness with the balance sheet and register of charges.`);
      if (A) { const ok = eq(revCur, M.turnover) && eq(A.netWorth, M.netWorth); put('C7', ok ? 'PASS' : 'FAIL', `${Mt}: turnover Rs ${fmt(M.turnover)}, net worth Rs ${fmt(M.netWorth)}; AOC-4: Rs ${fmt(revCur)}, Rs ${fmt(A.netWorth)}.`); }
      put('C8', 'QUERY', `Shareholders: ${fmt(M.holders)} (promoters ${M.promoters ? M.promoters.join(' → ') : '?'}; others ${M.otherMembers ? M.otherMembers.join(' → ') : '?'}). Attachment "List of share holders": ${M.attHolders || '(none shown)'}${M.attOptional ? `; optional: ${M.attOptional}` : ''}. Check with the register of members and last year's return.`);
      const c9 = [];
      if (A && A.pl && A.pl.managerial && !eq(M.remun, A.pl.managerial[0])) c9.push(`remuneration ${Mt} Rs ${fmt(M.remun)} vs AOC-4 managerial remuneration Rs ${fmt(A.pl.managerial[0])}`);
      put('C9', c9.length ? 'FAIL' : 'QUERY', `Directors (DIN) in ${Mt}: ${(M.directors || []).join(', ') || '?'}; remuneration Rs ${fmt(M.remun)}.${c9.length ? ' ' + c9.join('; ') + '.' : ''} Check names as per DIN, and changes with DIR-12 / register.`);
      const c10 = [];
      if (B0 && has(B0.boardMeetings) && B0.boardMeetings !== M.boardMeetings) c10.push(`Board meetings ${Mt} ${M.boardMeetings} vs Board's report ${B0.boardMeetings}`);
      if (A && A.agmDate && M.agmDate && A.agmDate !== M.agmDate) c10.push(`AGM date ${dmy(M.agmDate)} vs AOC-4 ${dmy(A.agmDate)}`);
      put('C10', c10.length ? 'FAIL' : 'QUERY', `Board meetings: ${fmt(M.boardMeetings)} (${(M.bmDates || []).map(dmy).join(', ')}); general meetings other than AGM: ${fmt(M.genMeetings)}; AGM ${dmy(M.agmDate)}.${c10.length ? ' ' + c10.join('; ') + '.' : ''} Check with the minutes and attendance register.`);
      put('C11', 'QUERY', `Penalties / punishment: ${fmt(M.penalties)}; compounding: ${fmt(M.compounding)}. Confirm; check significant beneficial owners with BEN-1 / BEN-2.`);
      if (B0) put('C12', blank0(B0.web) ? 'QUERY' : 'PASS', blank0(B0.web) ? 'No web address given for the annual return (Board\'s report item 1 is "0" / blank) – in order only if the company has no website.' : `Web address of the annual return: ${B0.web}.`);
    }

    /* ----- Part D ----- */
    if (A && M) {
      const pd = (id, ok, note) => put(id, ok ? 'PASS' : 'FAIL', note);
      pd('D1', A.fyFrom === M.fyFrom && A.fyTo === M.fyTo && A.agmDate === M.agmDate, `Year ${dmy(A.fyFrom)}–${dmy(A.fyTo)} / ${dmy(M.fyFrom)}–${dmy(M.fyTo)}; AGM ${dmy(A.agmDate)} / ${dmy(M.agmDate)} (AOC-4 / ${Mt}).`);
      pd('D2', eq(A.authCap, mAuth) && (!A.bs.shareCap || eq(A.bs.shareCap[0], paid)), `Authorised: AOC-4 Rs ${fmt(A.authCap)} / ${Mt} Rs ${fmt(mAuth)}; paid-up: balance sheet Rs ${fmt(A.bs.shareCap && A.bs.shareCap[0])} / ${Mt} Rs ${fmt(paid)}.`);
      pd('D3', eq(revCur, M.turnover) && eq(A.netWorth, M.netWorth), `Turnover Rs ${fmt(revCur)} / Rs ${fmt(M.turnover)}; net worth Rs ${fmt(A.netWorth)} / Rs ${fmt(M.netWorth)}.`);
      const sA = new Set((A.signFS || []).concat(A.signBR || []).map(s => s.id).filter(x => /^\d{8}$/.test(x))), sM = new Set(M.directors || []);
      const miss = [...sA].filter(x => !sM.has(x));
      put('D4', miss.length ? 'FAIL' : 'QUERY', miss.length ? `DIN ${miss.join(', ')} signed in AOC-4 but is not among the directors in ${Mt}.` : `Directors who signed in AOC-4 (${[...sA].join(', ')}) are among the directors in ${Mt} (${[...sM].join(', ')}). Check changes during the year.`);
      if (B0) pd('D5', B0.boardMeetings === M.boardMeetings, `Board meetings: ${Mt} ${fmt(M.boardMeetings)} / Board's report ${fmt(B0.boardMeetings)}.`);
      if (A.pl && A.pl.managerial) pd('D6', eq(A.pl.managerial[0], M.remun), `Managerial remuneration: AOC-4 Rs ${fmt(A.pl.managerial[0])} / ${Mt} Rs ${fmt(M.remun)}.`);
      pd('D7', (M.nAssoc === 0) === (A.hasSub === 'No'), `AOC-4: subsidiary ${A.isSub || '?'}, has subsidiary / associate ${A.hasSub || '?'}; ${Mt}: associates / JVs ${fmt(M.nAssoc)}.`);
      const bsb = A.bs || {}, d8 = bsb.ltb && bsb.ltbBreak && [0, 1].some(k => has(bsb.ltb[k]) && has(bsb.ltbBreak[k]) && !eq(bsb.ltb[k], bsb.ltbBreak[k]));
      put('D8', d8 ? 'FAIL' : 'QUERY', `Long-term borrowings: balance sheet Rs ${fmt(bsb.ltb && bsb.ltb[0])} (previous year Rs ${fmt(bsb.ltb && bsb.ltb[1])}); break-up Rs ${fmt(bsb.ltbBreak && bsb.ltbBreak[0])} (Rs ${fmt(bsb.ltbBreak && bsb.ltbBreak[1])}).${d8 ? ' The break-up does not tie.' : ''} Check with the register of charges.`);
      put('D9', 'QUERY', `${Mt}: penalties ${fmt(M.penalties)}, compounding ${fmt(M.compounding)}${B0 ? `; Board's report – significant orders: ${blank0((B0.text || {}).sigOrders) ? '"0" / blank' : 'given'}` : ''}. Confirm.`);
      pd('D10', has(A.members) && A.members === M.holders, `Members: AOC-4 ${has(A.members) ? A.members : '(blank)'} / ${Mt} ${fmt(M.holders)}.`);
    }
    return S;
  }

  /* side-by-side figures for the screen */
  function table(forms) {
    const A = forms.aoc4 && forms.aoc4.f, M = forms.mgt && forms.mgt.f, B0 = forms.br && forms.br.length ? forms.br[forms.br.length - 1].f : null, C2 = forms.aoc2 && forms.aoc2.f;
    const mAuth = M && M.eq ? (M.eq.auth || 0) + ((M.pref && M.pref.auth) || 0) + (M.unclass || 0) : null;
    const rows = [
      ['CIN', A && A.cin, M && M.cin, '', ''],
      ['Name', A && A.name, M && M.name, B0 && B0.name, C2 && C2.name],
      ['Financial year', A && `${dmy(A.fyFrom)} – ${dmy(A.fyTo)}`, M && `${dmy(M.fyFrom)} – ${dmy(M.fyTo)}`, '', ''],
      ['AGM date', A && dmy(A.agmDate), M && dmy(M.agmDate), '', ''],
      ['Authorised capital', A && fmt(A.authCap), M && fmt(mAuth), '', ''],
      ['Paid-up capital', A && A.bs.shareCap && fmt(A.bs.shareCap[0]), M && M.eq && fmt(M.eq.paid), '', ''],
      ['Number of members', A && (has(A.members) ? fmt(A.members) : '(blank)'), M && fmt(M.holders), '', ''],
      ['Turnover', A && A.pl && A.pl.revenue && fmt(A.pl.revenue[0]), M && fmt(M.turnover), '', ''],
      ['Net worth', A && fmt(A.netWorth), M && fmt(M.netWorth), '', ''],
      ['Board meetings', '', M && fmt(M.boardMeetings), B0 && fmt(B0.boardMeetings), ''],
      ['Managerial remuneration', A && A.pl && A.pl.managerial && fmt(A.pl.managerial[0]), M && fmt(M.remun), '', ''],
      ['Directors (DIN)', A && [...new Set((A.signFS || []).map(s => s.id))].join(', '), M && (M.directors || []).join(', '), '', ''],
      ['Authorising resolution', A && `No. ${A.resNo || '?'} / ${dmy(A.resDate)}`, M && `No. ${M.resNo || '?'} / ${dmy(M.resDate)}`, (forms.br || []).map(x => `No. ${x.f.resNo || '?'} / ${dmy(x.f.resDate)}`).join(' · '), C2 && `No. ${C2.resNo || '?'} / ${dmy(C2.resDate)}`],
      ['SRN / filed on', A && (A.srn ? `${A.srn} / ${dmy(A.filedOn)}` : 'not filed'), M && (M.srn ? `${M.srn} / ${dmy(M.filedOn)}` : 'not filed'), '', '']
    ];
    // differ: the values given do not agree (lists such as DINs compared as sets; SRNs are different by nature)
    const norm = v => String(v).replace(/\s+/g, ' ').trim().toUpperCase().split(/\s*[,·]\s*/).sort().join(',');
    return rows.map(r => { const vals = r.slice(1).map(v => v || ''), filled = vals.filter(v => v && v !== '–');
      let differ = r[0] !== 'SRN / filed on' && filled.length > 1 && new Set(filled.map(norm)).size > 1;
      if (r[0] === 'Authorising resolution') differ = new Set(filled.join(' · ').split(' · ').map(x => x.trim())).size > 1;
      return { label: r[0], vals, differ }; });
  }

  function caseInfo(forms) {
    const A = forms.aoc4 && forms.aoc4.f, M = forms.mgt && forms.mgt.f, out = {};
    const pick = (...v) => v.find(x => x);
    out.company = pick(A && A.name, M && M.name, forms.br && forms.br[0] && forms.br[0].f.name);
    out.cin = pick(A && A.cin, M && M.cin);
    out.fyFrom = pick(A && A.fyFrom, M && M.fyFrom); out.fyTo = pick(A && A.fyTo, M && M.fyTo);
    out.agmDate = pick(A && A.agmDate, M && M.agmDate);
    out.filingAoc4 = A && A.filedOn; out.filingMgt = M && M.filedOn;
    out.forms = [forms.aoc4 && forms.aoc4.type, forms.mgt && forms.mgt.type].filter(Boolean);
    return out;
  }

  root.RocCheck = { suggest, table, caseInfo };
})(typeof window !== 'undefined' ? window : globalThis);
