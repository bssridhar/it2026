/* AOC-4 and MGT-7 Data Sheet – page logic */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const F = window.AocFields.list, FB = window.AocFields.byId, M = window.AocMaster, SC = window.AocScan, OUT = window.AocOut;
  const dmy = iso => iso ? String(iso).split('-').reverse().join('-') : '';
  const inr = n => n === '' || n == null || isNaN(+n) ? '' : (+n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const addDays = (iso, d) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
  const LS = 'aocmgt-draft-v1';
  const msg = (k, t) => { $('#msgs').innerHTML = t ? `<div class="m-${k}">${esc(t)}</div>` : ''; };

  /* ---------- state ---------- */
  const thisFy = (() => { const d = new Date(); return d.getMonth() >= 3 ? d.getFullYear() - 1 : d.getFullYear() - 1; })();
  const blank = () => ({ kind: 'aoc-mgt-case', version: 1, fy: thisFy, master: null, vals: {}, pages: [], fileNames: [], due: [] });
  let st; try { st = Object.assign(blank(), JSON.parse(localStorage.getItem(LS) || 'null') || {}); } catch (e) { st = blank(); }
  let files = [];               // loaded PDFs in this session: { name, bytes, doc, n }
  let atts = [];
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { try { const s2 = Object.assign({}, st, { pages: st.pages.map(p => Object.assign({}, p, { lines: null, text: '' })) }); localStorage.setItem(LS, JSON.stringify(s2)); } catch (e2) { /* too large */ } } };

  /* a value from master data / scan / calculation does not replace one typed by the user */
  function setVal(id, val, src) {
    const cur = st.vals[id];
    if (cur && cur.src && cur.src.kind === 'user') return;
    if (cur && cur.na) return;
    st.vals[id] = Object.assign({}, val, { src });
  }
  const V = id => st.vals[id] || null;
  const num = id => { const v = V(id); return v ? +(FB[id] && FB[id].t === 'amt' ? v.cy : v.v) || 0 : 0; };

  /* ---------- financial year ---------- */
  function fillFy() {
    const y = new Date().getFullYear(), opts = [];
    for (let s = y - 4; s <= y; s++) opts.push(`<option value="${s}"${+st.fy === s ? ' selected' : ''}>${s}-${String(s + 1).slice(2)} (01-04-${s} to 31-03-${s + 1})</option>`);
    $('#fy').innerHTML = opts.join('');
  }
  $('#fy').onchange = () => { st.fy = +$('#fy').value; applyMaster(); calc(); save(); renderAll(); };

  /* ---------- master data ---------- */
  function applyMaster() {
    const m = st.master; if (!m) return;
    const src = { kind: 'master' };
    [['cin', m.cin], ['name', m.name], ['regaddr', m.regaddr], ['email', m.email], ['doi', m.doi], ['listed', m.listed], ['roc', m.roc]].forEach(([id, v]) => { if (v) setVal(id, { v }, src); });
    setVal('category', { v: [m.category, m.subcategory, m.cls].filter(Boolean).join(' / ') }, src);
    if (m.auth_cap != null) setVal('auth_cap', { v: m.auth_cap }, src);
    if (m.paid_cap != null) setVal('paid_cap', { v: m.paid_cap }, src);
    const from = `${st.fy}-04-01`, to = `${+st.fy + 1}-03-31`;
    const atEnd = m.directors.filter(d => (!d.appt || d.appt <= to) && (!d.cess || d.cess > to));
    setVal('directors', { v: atEnd.map(d => ({ din: d.din, name: d.name, desig: d.desig, cat: d.cat, appt: dmy(d.appt), shares: '', cess: dmy(d.cess) })) }, src);
    const ch = [];
    m.directors.forEach(d => { if (d.appt && d.appt >= from && d.appt <= to) ch.push({ name: d.name, din: d.din, change: 'Appointment' + (/additional/i.test(d.desig) ? ' (additional director)' : ''), date: dmy(d.appt) }); if (d.cess && d.cess >= from && d.cess <= to) ch.push({ name: d.name, din: d.din, change: 'Cessation', date: dmy(d.cess) }); });
    setVal('dir_changes', { v: ch }, src);
  }
  $('#mdFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { st.master = M.read(new Uint8Array(await f.arrayBuffer())); applyMaster(); calc(); save(); renderAll(); msg('ok', `Master data of ${st.master.name} read – ${st.master.directors.length} director(s).`); }
    catch (err) { msg('err', 'Not read: ' + (err.message || err)); }
  };

  /* ---------- calculated fields ---------- */
  function calc() {
    const src = { kind: 'calc' }, from = `${st.fy}-04-01`, to = `${+st.fy + 1}-03-31`;
    setVal('fy_from', { v: from }, src); setVal('fy_to', { v: to }, src);
    setVal('agm_due', { v: `${+st.fy + 1}-09-30` }, src);
    const rev = num('pl_rev'), paid = (V('paid_cap') || {}).v, listed = (V('listed') || {}).v;
    if (V('pl_rev')) setVal('turnover', { v: rev }, src);
    if (V('bs_cap') || V('bs_res')) setVal('networth', { v: num('bs_cap') + num('bs_res') }, src);
    if (paid != null && V('pl_rev')) {
      const pvt = /private/i.test(((V('category') || {}).v || '') + ' ' + ((V('name') || {}).v || ''));
      setVal('small', { v: pvt && +paid <= 4e7 && rev <= 4e8 ? 'Yes' : 'No' }, src);
      setVal('mgt8', { v: listed === 'Yes' || +paid >= 1e8 || rev >= 5e8 ? 'Yes' : 'No' }, src);
    }
    if (V('pl_rev')) setVal('csr_app', { v: (num('bs_cap') + num('bs_res')) >= 5e9 || rev >= 1e10 || num('pl_pbt') >= 5e7 ? 'Yes' : 'No' }, src);
    let aud = null; try { aud = JSON.parse(localStorage.getItem('aocmgt-auditor') || 'null'); } catch (e) { aud = null; }
    if (aud) Object.entries(aud).forEach(([id, v]) => { if (v && !V(id)) st.vals[id] = { v, src: { kind: 'calc', note: 'auditor details of the last case' } }; });
    const agm = (V('agm_date') || {}).v;
    st.due = [['Due date of AGM (unless extended)', dmy(`${+st.fy + 1}-09-30`)]];
    if (agm) { st.due.push(['AOC-4 – due within 30 days of the AGM', dmy(addDays(agm, 30))]); st.due.push(['MGT-7 / MGT-7A – due within 60 days of the AGM', dmy(addDays(agm, 60))]); }
  }

  /* ---------- documents ---------- */
  $('#pdfFiles').onchange = async e => {
    const list = Array.from(e.target.files); e.target.value = ''; if (!list.length) return;
    msg('info', 'Opening the PDFs…');
    try {
      for (const f of list) {
        const o = await SC.open(f); let fi = files.findIndex(x => x && x.name === o.name); if (fi < 0) fi = files.length; files[fi] = o;
        if (!st.fileNames.includes(o.name)) st.fileNames.push(o.name);
        for (let n = 1; n <= o.n; n++) if (!st.pages.some(p => p.fname === o.name && p.n === n)) st.pages.push({ fname: o.name, f: fi, n, type: 'other' });
        st.pages.forEach(p => { if (p.fname === o.name) p.f = fi; });
      }
      save(); renderDocs(); msg('ok', `${list.length} file(s) added – ${st.pages.length} page(s). Click "Read the documents (OCR)".`);
    } catch (err) { msg('err', 'The PDF could not be opened: ' + (err.message || err)); }
  };
  let stopFlag = false;
  $('#ocrStop').onclick = () => { stopFlag = true; };
  $('#ocrBtn').onclick = async () => {
    const todo = st.pages.filter(p => files[p.f] && !p.lines);
    if (!todo.length && !confirm('All the pages have been read. Read them again?')) return;
    if (!todo.length) st.pages.forEach(p => { if (files[p.f]) { p.lines = null; p.text = ''; } });
    stopFlag = false; $('#ocrBtn').disabled = true; $('#ocrStop').hidden = false; $('#prog').hidden = false;
    const pend = st.pages.filter(p => files[p.f] && !p.lines);
    try {
      await SC.ocrPages(files, pend, (i, n, p) => { $('#prog div').style.width = (100 * i / Math.max(1, n)) + '%'; $('#ocrHint').textContent = p ? `Reading page ${i + 1} of ${n} – ${p.fname} p.${p.n}…` : 'Reading done.'; }, () => stopFlag);
      SC.classify(st.pages); readFromScan(); save(); renderAll();
      msg('ok', 'The pages have been read and sorted. Check the kind of each page below, then the figures under "3. Figures".');
    } catch (err) { msg('err', (location.protocol === 'file:' ? 'Reading the scans (OCR) works only when the tool kit is opened from the tool kit server address (http://<main computer>:8080) – the browser does not allow it for a page opened from the folder. Here, choose the kind of each page by hand and type the figures.' : 'OCR could not run: ' + (err.message || err) + '. The kind of each page can be chosen by hand and the figures typed in.')); }
    $('#ocrBtn').disabled = false; $('#ocrStop').hidden = true; setTimeout(() => { $('#prog').hidden = true; }, 800);
  };
  function readFromScan() {
    const fig = SC.readFigures(st.pages);
    if (!st.unitUser) st.unit = fig._unit || 1; delete fig._unit;
    Object.entries(fig).forEach(([id, v]) => setVal(id, { cy: v.cy, py: v.py }, Object.assign({ fname: (st.pages.find(p => p.f === v.src.f) || {}).fname }, v.src)));
    const det = SC.readDetails(st.pages, st.master);
    Object.entries(det).forEach(([id, v]) => { if (FB[id]) setVal(id, { v: v.v }, Object.assign({ fname: (st.pages.find(p => p.f === v.src.f) || {}).fname }, v.src)); });
    if ((V('aud_name') || {}).v && !V('aud_cat')) setVal('aud_cat', { v: /&\s*co|associates|llp/i.test(V('aud_name').v) ? 'Auditor’s firm' : 'Individual' }, { kind: 'calc' });
    if (V('aud_mno') && V('aud_udin') && !V('aud_cat')) { /* nothing */ }
    calc();
  }
  const thumbs = new Map();
  async function thumb(p) {
    const k = p.fname + '#' + p.n; if (thumbs.has(k)) return thumbs.get(k);
    const c = await SC.render(files[p.f].doc, p.n, 240); const u = c.toDataURL('image/jpeg', .7); thumbs.set(k, u); return u;
  }
  function renderDocs() {
    $('#ocrBtn').disabled = !files.some(Boolean);
    const cnt = {}; st.pages.forEach(p => { cnt[p.type] = (cnt[p.type] || 0) + 1; });
    const missing = st.fileNames.filter(n => !files.some(f => f && f.name === n));
    $('#docSummary').innerHTML = (st.pages.length ? Object.keys(SC.TYPES).filter(k => cnt[k]).map(k => `<span class="badge b-user" style="font-size:.82rem;margin-right:6px">${esc(SC.TYPES[k].split(' (')[0])}: ${cnt[k]}</span>`).join('') : '') +
      (missing.length ? `<div class="msgs" style="margin-top:8px"><div class="m-warn">Add these PDFs again to see the pages and make the attachments: ${missing.map(esc).join(', ')} (the case file keeps what was read, not the scans).</div></div>` : '');
    $('#pages').innerHTML = st.pages.map((p, i) => `<div class="pg t-${p.type}"><img data-i="${i}" alt="${esc(p.fname)} p.${p.n}"><div style="margin-top:3px"><b>p.${p.n}</b> <span class="hint">${esc(p.fname)}</span>${p.lines ? '' : ' <span class="badge b-pend">not read</span>'}</div>
      <select data-pi="${i}">${Object.entries(SC.TYPES).map(([k, l]) => `<option value="${k}"${p.type === k ? ' selected' : ''}>${esc(l.split(' (')[0])}</option>`).join('')}</select></div>`).join('');
    (async () => { for (const img of $$('#pages img')) { const p = st.pages[+img.dataset.i]; if (files[p.f]) { try { img.src = await thumb(p); } catch (e) { /* skip */ } } } })();
  }
  $('#pages').addEventListener('change', e => { const i = e.target.dataset.pi; if (i == null) return; const p = st.pages[+i]; p.userType = e.target.value; p.type = e.target.value;
    SC.classify(st.pages); readFromScan(); save(); renderDocs(); });
  $('#pages').addEventListener('click', async e => { const img = e.target.closest('img'); if (!img) return; const p = st.pages[+img.dataset.i]; if (!files[p.f]) return; const c = await SC.render(files[p.f].doc, p.n, 1100); zoom(c.toDataURL('image/png')); });
  function zoom(src) { $('#zoomImg').src = src; $('#zoom').showModal(); }

  /* ---------- crops of the lines values were read from ---------- */
  const crops = new Map(); let cropQ = Promise.resolve();
  function cropImg(id, src) {
    if (!src || src.kind !== 'scan' || !src.b) return '';
    const fi = files.findIndex(f => f && f.name === src.fname); if (fi < 0) return '<span class="hint">(add the PDF to see the line)</span>';
    const k = `${src.fname}#${src.n}#${src.b.join(',')}`;
    if (crops.has(k)) return `<img class="crop" src="${crops.get(k)}" data-zf="${fi}" data-zn="${src.n}" alt="line on p.${src.n}">`;
    cropQ = cropQ.then(async () => { try { const u = await SC.crop(files[fi].doc, src.n, src.b, 10); crops.set(k, u); $$(`[data-crop="${CSS.escape(k)}"]`).forEach(el => { el.outerHTML = `<img class="crop" src="${u}" data-zf="${fi}" data-zn="${src.n}" alt="line on p.${src.n}">`; }); } catch (e) { /* skip */ } });
    return `<span class="hint" data-crop="${esc(k)}">…</span>`;
  }
  document.addEventListener('click', async e => { const im = e.target.closest('img.crop'); if (!im) return; const c = await SC.render(files[+im.dataset.zf].doc, +im.dataset.zn, 1100); zoom(c.toDataURL('image/png')); });

  /* ---------- badges ---------- */
  function badge(f, v) {
    const s = OUT.status(f, v);
    if (s === 'Not applicable') return '<span class="badge b-na">not applicable</span>';
    if (s === 'Pending') return '<span class="badge b-pend">pending</span>';
    if (s === 'Optional – blank') return '<span class="badge b-user">optional</span>';
    const k = v && v.src && v.src.kind;
    return k === 'master' ? '<span class="badge b-master">master data</span>' : k === 'scan' ? (v.src.checked ? '<span class="badge b-ok">scan – checked</span>' : `<span class="badge b-scan">scan p.${v.src.n} – check</span>`) : k === 'calc' ? '<span class="badge b-calc">worked out</span>' : '<span class="badge b-user">entered</span>';
  }

  /* ---------- 3. figures ---------- */
  function renderFigures() {
    const ch = SC.checks(st.vals);
    const U = [[1, 'Rupees'], [1000, 'Rs. in thousands'], [100000, 'Rs. in lakhs'], [1e6, 'Rs. in millions'], [1e7, 'Rs. in crores']];
    $('#unitBox').innerHTML = `<label style="display:inline;margin-right:6px">Amounts in the statements are in</label><select id="unitSel">${U.map(([k, l]) => `<option value="${k}"${+(st.unit || 1) === k ? ' selected' : ''}>${l}</option>`).join('')}</select>${+(st.unit || 1) !== 1 ? ' <span class="badge b-scan">enter the amounts in the form in the unit allowed there – check the rounding-off option of the form</span>' : ''}`;
    $('#unitSel').onchange = e => { st.unit = +e.target.value; st.unitUser = true; save(); renderFigures(); };
    $('#checks').innerHTML = ch.length ? '<b>Checks</b><ul style="margin:4px 0 10px;padding-left:20px">' + ch.map(c => `<li class="${c.ok ? 'good' : 'bad'}">${c.ok ? '✓' : '✗'} ${esc(c.what)}${c.ok ? '' : ` – worked out ${inr(c.a)}, statement ${inr(c.b)}, difference ${inr(c.diff)}`}</li>`).join('') + '</ul>' : '<p class="hint">The checks appear when the figures are read or entered.</p>';
    const bad = new Set(); ch.filter(c => !c.ok).forEach(c => c.ids.forEach(i => bad.add(i)));
    const secs = [...new Set(F.filter(f => f.t === 'amt').map(f => f.sec))];
    $('#figTables').innerHTML = secs.map(s => `<h3>${esc(s)}</h3><table class="t"><thead><tr><th>Item</th><th class="n">This year</th><th class="n">Previous year</th><th>Source</th></tr></thead><tbody>` +
      F.filter(f => f.t === 'amt' && f.sec === s).map(f => { const v = V(f.id) || {};
        return `<tr${bad.has(f.id) && v.src && v.src.kind === 'scan' && !v.src.checked ? ' style="background:var(--warn-bg)"' : ''}><td>${esc(f.label)}${cropImg(f.id, v.src)}</td>
          <td class="n"><input class="amt" data-amt="${f.id}" data-k="cy" value="${esc(v.cy ?? '')}" inputmode="decimal"></td><td class="n"><input class="amt" data-amt="${f.id}" data-k="py" value="${esc(v.py ?? '')}" inputmode="decimal"></td>
          <td>${badge(f, v)}${v.src && v.src.kind === 'scan' ? `<br><label style="display:inline-flex;gap:4px;align-items:center;margin-top:4px;color:var(--ink)"><input type="checkbox" data-chk="${f.id}"${v.src.checked ? ' checked' : ''}> Checked</label>` : ''}</td></tr>`; }).join('') + '</tbody></table>').join('');
  }
  $('#figTables').addEventListener('change', e => {
    const id = e.target.dataset.amt, ck = e.target.dataset.chk;
    if (id) { const v = st.vals[id] = st.vals[id] || {}; const raw = e.target.value.replace(/[,\s]/g, ''); v[e.target.dataset.k] = raw === '' ? '' : (isNaN(+raw.replace(/^\((.*)\)$/, '-$1')) ? raw : +raw.replace(/^\((.*)\)$/, '-$1'));
      v.src = v.src && v.src.kind === 'scan' ? Object.assign({}, v.src, { checked: true, edited: true }) : { kind: 'user' }; calc(); save(); renderFigures(); badgeCounts(); }
    if (ck) { const v = st.vals[ck]; if (v && v.src) { v.src.checked = e.target.checked; save(); renderFigures(); badgeCounts(); } }
  });

  /* ---------- 4. details ---------- */
  function control(f, v) {
    const val = v ? v.v : '';
    if (f.t === 'list') {
      const rows = (v && v.v) || [];
      return `<table class="t lst"><thead><tr>${f.cols.map(c => `<th>${esc(c[1])}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map((r, i) => `<tr>${f.cols.map(c => `<td><input data-l="${f.id}" data-r="${i}" data-c="${c[0]}" value="${esc(r[c[0]] || '')}"></td>`).join('')}<td><button type="button" class="link" data-ldel="${f.id}" data-r="${i}">✕</button></td></tr>`).join('')}</tbody></table><button type="button" class="link" data-ladd="${f.id}">+ Add a row</button>`;
    }
    if (f.t === 'sel' || f.t === 'yn') return `<select data-f="${f.id}"><option value="">–</option>${f.opt.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    if (f.t === 'long') return `<textarea data-f="${f.id}">${esc(val)}</textarea>`;
    if (f.t === 'date') return `<input type="date" data-f="${f.id}" value="${esc(val)}">`;
    if (f.t === 'num') return `<input data-f="${f.id}" value="${esc(val)}" inputmode="decimal" style="text-align:right">`;
    return `<input data-f="${f.id}" value="${esc(val)}">`;
  }
  function fieldRow(f) {
    const v = V(f.id), na = v && v.na;
    return `<div class="fld${na ? ' na' : ''}" id="row-${f.id}"><div class="lbl">${esc(f.label)}<small>${f.form === 'both' ? 'AOC-4 and MGT-7' : f.form === 'mgt' ? 'MGT-7' : 'AOC-4'}${f.hint ? ' · ' + esc(f.hint) : ''}</small>${cropImg(f.id, v && v.src)}</div>
      <div class="ctl">${control(f, v)}</div>
      <div class="meta">${badge(f, v)}${v && v.src && v.src.kind === 'scan' ? `<label style="display:inline-flex;gap:4px;align-items:center;color:var(--ink);font-size:.8rem"><input type="checkbox" data-dchk="${f.id}"${v.src.checked ? ' checked' : ''}> Checked</label>` : ''}<label style="display:inline-flex;gap:4px;align-items:center;color:var(--ink);font-size:.8rem"><input type="checkbox" data-na="${f.id}"${na ? ' checked' : ''}> Not applicable</label></div></div>`;
  }
  function detFields(flt) {
    return F.filter(f => f.t !== 'amt').filter(f => flt === 'all' || (flt === 'aoc' && f.form !== 'mgt') || (flt === 'mgt' && f.form !== 'aoc') ||
      (flt === 'pend' && OUT.status(f, V(f.id)) === 'Pending') || (flt === 'check' && OUT.status(f, V(f.id)) === 'To be checked'));
  }
  function renderDetails() {
    const list = detFields($('#detFilter').value); let last = '';
    $('#detList').innerHTML = list.map(f => { const h = f.sec !== last ? `<h3>${esc(f.sec)}</h3>` : ''; last = f.sec; return h + fieldRow(f); }).join('') || '<p class="hint">Nothing here.</p>';
  }
  $('#detFilter').onchange = renderDetails;
  function onDetail(e) {
    const t = e.target, id = t.dataset.f;
    if (id) { st.vals[id] = Object.assign({}, st.vals[id] || {}, { v: t.value, src: { kind: 'user' } }); if (FB[id].t === 'num' && t.value !== '' && !isNaN(+t.value.replace(/,/g, ''))) st.vals[id].v = +t.value.replace(/,/g, ''); }
    if (t.dataset.l) { const v = st.vals[t.dataset.l] = st.vals[t.dataset.l] || { v: [] }; v.v = v.v || []; v.v[+t.dataset.r][t.dataset.c] = t.value; v.src = v.src && v.src.kind !== 'user' ? Object.assign({}, v.src, { checked: true, edited: true }) : { kind: 'user' }; }
    if (t.dataset.na) { const v = st.vals[t.dataset.na] = st.vals[t.dataset.na] || {}; v.na = t.checked; }
    if (t.dataset.dchk) { const v = st.vals[t.dataset.dchk]; if (v && v.src) v.src.checked = t.checked; }
    if (id && /^aud_(cat|name|frn|pan|addr|mno|signer)$/.test(id)) { try { const a = JSON.parse(localStorage.getItem('aocmgt-auditor') || '{}') || {}; a[id] = st.vals[id].v; localStorage.setItem('aocmgt-auditor', JSON.stringify(a)); } catch (e2) { /* not kept */ } }
    calc(); save(); badgeCounts();
    if (t.dataset.na || t.dataset.dchk) rerenderRow(t.dataset.na || t.dataset.dchk, t);
  }
  function rerenderRow(id, t) { const box = t.closest('.fld'); if (box) box.outerHTML = fieldRow(FB[id]); }
  function onDetailClick(e) {
    const a = e.target.dataset.ladd, d = e.target.dataset.ldel; if (!a && !d) return;
    const id = a || d, v = st.vals[id] = st.vals[id] || { v: [] }; v.v = v.v || [];
    if (a) v.v.push({}); else v.v.splice(+e.target.dataset.r, 1);
    if (!v.src) v.src = { kind: 'user' }; save(); badgeCounts(); rerenderRow(id, e.target);
  }
  ['#detList', '#pendList'].forEach(s => { $(s).addEventListener('change', onDetail); $(s).addEventListener('click', onDetailClick); });

  /* ---------- 5. pending ---------- */
  const pendingFields = () => F.filter(f => OUT.status(f, V(f.id)) === 'Pending');
  function renderPending() {
    const P = pendingFields(), C = F.filter(f => OUT.status(f, V(f.id)) === 'To be checked');
    $('#pendList').innerHTML = (P.length ? `<h3>Not yet available (${P.length})</h3>` + P.map(fieldRow).join('') : '<div class="msgs"><div class="m-ok">Nothing pending.</div></div>') +
      (C.length ? `<h3>Read from the scan – to be checked (${C.length})</h3><p class="hint">Compare these with the signed documents and tick "Checked" (amounts under "3. Figures").</p><ul>${C.map(f => `<li>${esc(f.label)}</li>`).join('')}</ul>` : '');
  }
  function requestText() {
    const P = pendingFields().filter(f => f.src !== 'calc'), nm = (V('name') || {}).v || 'the company';
    const g = { aoc: [], mgt: [], both: [] }; P.forEach(f => g[f.form].push(f));
    let n = 0; const line = f => `${++n}. ${f.label}`;
    return `Information required for filing the annual forms (AOC-4 and MGT-7) of ${nm} for the financial year ${st.fy}-${String(+st.fy + 1).slice(2)}:\n\n` +
      [['General', g.both], ['Financial statements (AOC-4)', g.aoc], ['Annual return (MGT-7)', g.mgt]].filter(x => x[1].length).map(([h, L]) => `${h}\n${L.map(line).join('\n')}`).join('\n\n') + '\n';
  }
  $('#reqCopy').onclick = async () => { try { await navigator.clipboard.writeText(requestText()); msg('ok', 'The request list is copied – paste it into an email or message.'); } catch (e) { msg('err', 'The browser did not allow copying.'); } };
  $('#reqMail').onclick = () => { location.href = `mailto:?subject=${encodeURIComponent('Information required for AOC-4 and MGT-7 – ' + ((V('name') || {}).v || ''))}&body=${encodeURIComponent(requestText())}`; };

  /* ---------- 6. outputs ---------- */
  const dl = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  $('#mkAtt').onclick = async () => {
    if (!files.some(Boolean)) return msg('warn', 'Add the scanned PDFs under "2. Documents" first.');
    msg('info', 'Making the attachment PDFs…');
    try {
      atts = await OUT.attachments(files, st.pages.filter(p => files[p.f]), (V('name') || {}).v || (st.master || {}).name);
      $('#attList').innerHTML = atts.length ? `<table class="t"><thead><tr><th>Form</th><th>Attachment</th><th class="n">Pages</th><th class="n">Size</th><th></th></tr></thead><tbody>${atts.map((a, i) => `<tr><td>${esc(a.form)}</td><td>${esc(a.label)}<br><span class="hint">${esc(a.name)} – ${esc(a.from.join(', '))}</span></td><td class="n">${a.pages}</td><td class="n">${Math.round(a.size / 1024).toLocaleString('en-IN')} KB</td><td><button type="button" class="link" data-dl="${i}">Download</button></td></tr>`).join('')}</tbody></table>` : '<p class="hint">No pages are marked for an attachment.</p>';
      $('#zipAtt').disabled = !atts.length; msg('ok', `${atts.length} attachment PDF(s) made from the signed scans.`);
    } catch (err) { msg('err', 'The attachments could not be made: ' + (err.message || err)); }
  };
  $('#attList').addEventListener('click', e => { const i = e.target.dataset.dl; if (i != null) dl(atts[+i].name, new Blob([atts[+i].bytes], { type: 'application/pdf' })); });
  $('#zipAtt').onclick = () => dl(`Attachments_${String((V('name') || {}).v || 'company').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 30)}_FY${st.fy}-${String(+st.fy + 1).slice(2)}.zip`, OUT.zip(atts));
  $('#xlsx').onclick = async () => {
    try { calc(); const buf = await OUT.workbook(st, F, SC.checks(st.vals), atts);
      dl(`AOC4_MGT7_data_sheet_${String((V('name') || {}).v || 'company').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 30)}_FY${st.fy}-${String(+st.fy + 1).slice(2)}.xlsx`, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); }
    catch (err) { msg('err', 'The data sheet could not be made: ' + (err.message || err)); }
  };

  /* ---------- company view ---------- */
  function renderCompany() {
    const m = st.master;
    $('#coView').innerHTML = m ? `<div class="kv">${[['Company', `${m.name} (${m.cin})`], ['ROC', m.roc], ['Date of incorporation', dmy(m.doi)], ['Category / class', [m.category, m.subcategory, m.cls].filter(Boolean).join(' / ')], ['Authorised / paid-up capital', `Rs. ${inr(m.auth_cap)} / Rs. ${inr(m.paid_cap)}`], ['Last AGM / balance sheet (as per MCA)', `${dmy(m.last_agm)} / ${dmy(m.bs_date)}`], ['Small company (as per MCA)', m.small], ['Status', `${m.status} – ${m.compliance}`], ['Charges', m.charges.length ? m.charges.length + ' charge(s)' : 'None registered']].map(([k, v]) => `<div>${esc(k)}</div><div>${esc(v)}</div>`).join('')}</div>
      <h3>Directors (as per MCA)</h3><table class="t"><thead><tr><th>DIN / PAN</th><th>Name</th><th>Designation</th><th>Category</th><th>Appointed</th><th>Ceased</th></tr></thead><tbody>${m.directors.map(d => `<tr><td>${esc(d.din)}</td><td>${esc(d.name)}</td><td>${esc(d.desig)}</td><td>${esc(d.cat)}</td><td>${dmy(d.appt)}</td><td>${dmy(d.cess)}</td></tr>`).join('')}</tbody></table>
      ${st.due.length ? `<h3>Due dates</h3><div class="kv">${st.due.map(([k, v]) => `<div>${esc(k)}</div><div><b>${esc(v)}</b></div>`).join('')}</div>` : ''}` : '<p class="hint">Add the master data downloaded from the MCA portal.</p>';
  }

  /* ---------- tabs ---------- */
  function badgeCounts() { const n = pendingFields().length; $('[data-tab="pend"]').innerHTML = `5. Pending items${n ? `<span class="cnt">${n}</span>` : ''}`; $('#caseInfo').textContent = st.master ? `${st.master.name} · FY ${st.fy}-${String(+st.fy + 1).slice(2)}` : ''; }
  let tab = 'co';
  function show(t) { tab = t; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); $$('.pane').forEach(p => { p.hidden = p.id !== 'p-' + t; });
    if (t === 'co') renderCompany(); if (t === 'docs') renderDocs(); if (t === 'fig') renderFigures(); if (t === 'det') renderDetails(); if (t === 'pend') renderPending(); }
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.tab); };
  function renderAll() { fillFy(); badgeCounts(); show(tab); }

  /* ---------- case file ---------- */
  $('#saveCase').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: 'application/json' })); a.download = `AOC4_MGT7_${String((V('name') || {}).v || 'company').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 30)}_FY${st.fy}-${String(+st.fy + 1).slice(2)}.json`; document.body.appendChild(a); a.click(); a.remove(); };
  $('#openCase').onclick = () => $('#caseFile').click();
  $('#caseFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (d.kind !== 'aoc-mgt-case') throw 0; st = Object.assign(blank(), d); files = []; atts = []; thumbs.clear(); crops.clear(); save(); renderAll();
      msg('ok', `Opened. ${st.fileNames.length ? 'Add the scanned PDFs again under "2. Documents" to see the pages and make the attachments.' : ''}`); }
    catch (err) { msg('err', 'That file is not an AOC-4 / MGT-7 case file.'); }
  };
  $('#newCase').onclick = () => { if (!confirm('Start a new case? The details on screen will be cleared (save the case file first if you need it).')) return; st = blank(); files = []; atts = []; thumbs.clear(); crops.clear(); calc(); save(); renderAll(); msg('', ''); };

  calc(); renderAll();
  window.AocApp = { state: () => st, files: () => files, readFromScan, renderAll };
})();
