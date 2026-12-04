/*
 * AOC-4 and MGT-7 data sheet – the fields, grouped as in the forms.
 * Field: { id, form: 'aoc'|'mgt'|'both', sec, label, t: 'text'|'long'|'date'|'num'|'amt'|'yn'|'sel'|'list', opt, cols, req, src, hint }
 *   t 'amt'  – amount for the current and the previous year (values { cy, py })
 *   t 'list' – a table; cols = [[key, heading]]
 *   src      – where the value usually comes from: 'master' (MCA master data), 'scan' (signed documents), 'calc', 'user'
 * The field names follow the structure of the forms (MCA V3). Check them against the form on the MCA portal when filing.
 */
(function (root) {
  'use strict';
  const F = [];
  let sec = '', form = 'aoc';
  const S = (f, s) => { form = f; sec = s; };
  const add = (id, label, t, o) => F.push(Object.assign({ id, form, sec, label, t: t || 'text', req: true }, o || {}));
  const amt = (id, label, o) => add(id, label, 'amt', Object.assign({ src: 'scan' }, o || {}));
  const YN = ['Yes', 'No'];

  /* ======================= AOC-4 ======================= */
  S('aoc', 'A. General information of the company');
  add('cin', 'Corporate Identity Number (CIN)', 'text', { form: 'both', src: 'master' });
  add('name', 'Name of the company', 'text', { form: 'both', src: 'master' });
  add('regaddr', 'Address of the registered office', 'long', { form: 'both', src: 'master' });
  add('email', 'Email ID of the company', 'text', { form: 'both', src: 'master' });
  add('fy_from', 'Financial year – from', 'date', { form: 'both', src: 'calc' });
  add('fy_to', 'Financial year – to', 'date', { form: 'both', src: 'calc' });
  add('fs_nature', 'Nature of financial statements', 'sel', { opt: ['Adopted in AGM', 'Adopted in adjourned AGM', 'Not adopted in AGM'], src: 'user', hint: 'Usually "Adopted in AGM".' });
  add('agm_held', 'Whether the annual general meeting (AGM) was held', 'yn', { form: 'both', opt: YN, src: 'scan' });
  add('agm_date', 'Date of AGM', 'date', { form: 'both', src: 'scan', hint: 'From the notice of AGM.' });
  add('agm_due', 'Due date of AGM', 'date', { form: 'both', src: 'calc', hint: 'Six months from the end of the financial year (section 96), unless extended.' });
  add('agm_ext', 'Whether extension of AGM was granted', 'yn', { form: 'both', opt: YN, src: 'user' });
  add('agm_ext_srn', 'SRN of the application for extension / date up to which extended', 'text', { form: 'both', src: 'user', req: false });
  add('bm_fs_date', 'Date of the Board meeting in which the financial statements were approved', 'date', { src: 'scan', hint: 'Usually the date on which the balance sheet was signed.' });
  add('industry', 'Type of industry', 'sel', { opt: ['Commercial and Industrial', 'Banking company', 'Insurance company', 'Electricity company', 'Non-banking financial company', 'Housing finance company', 'Others'], src: 'user' });
  add('consol', 'Whether consolidated financial statements are required', 'yn', { opt: YN, src: 'user', hint: 'Required if the company has subsidiaries / associates / joint ventures.' });
  add('sch3', 'Whether Schedule III of the Companies Act, 2013 is applicable', 'yn', { opt: YN, src: 'user' });
  add('signers', 'Directors / officers who signed the financial statements', 'list', { cols: [['din', 'DIN / PAN'], ['name', 'Name'], ['desig', 'Designation'], ['date', 'Date of signing']], src: 'scan' });

  S('aoc', 'B. Auditor');
  add('aud_cat', 'Category of the auditor', 'sel', { opt: ['Individual', 'Auditor’s firm'], src: 'scan' });
  add('aud_name', 'Name of the auditor / firm', 'text', { src: 'scan' });
  add('aud_frn', 'Firm registration number (FRN)', 'text', { src: 'scan' });
  add('aud_mno', 'Membership number of the partner / proprietor who signed', 'text', { src: 'scan' });
  add('aud_signer', 'Name of the member who signed the report', 'text', { src: 'scan' });
  add('aud_pan', 'Income-tax PAN of the auditor / firm', 'text', { src: 'user' });
  add('aud_addr', 'Address of the auditor', 'long', { src: 'scan' });
  add('aud_udin', 'UDIN of the auditor’s report', 'text', { src: 'scan' });
  add('aud_date', 'Date of the auditor’s report', 'date', { src: 'scan' });
  add('aud_srn', 'SRN of form ADT-1 (appointment of the auditor)', 'text', { src: 'user' });

  S('aoc', 'C. Balance sheet – equity and liabilities');
  amt('bs_cap', 'Share capital');
  amt('bs_res', 'Reserves and surplus');
  amt('bs_warr', 'Money received against share warrants', { req: false });
  amt('bs_app', 'Share application money pending allotment', { req: false });
  amt('bs_ltb', 'Long-term borrowings');
  amt('bs_dtl', 'Deferred tax liabilities (net)', { req: false });
  amt('bs_olt', 'Other long-term liabilities', { req: false });
  amt('bs_ltp', 'Long-term provisions', { req: false });
  amt('bs_stb', 'Short-term borrowings', { req: false });
  amt('bs_tp_msme', 'Trade payables – micro and small enterprises', { req: false });
  amt('bs_tp_oth', 'Trade payables – others', { req: false });
  amt('bs_ocl', 'Other current liabilities');
  amt('bs_stp', 'Short-term provisions');
  amt('bs_tot_l', 'TOTAL – equity and liabilities');
  S('aoc', 'D. Balance sheet – assets');
  amt('bs_ppe', 'Property, plant and equipment (tangible assets)');
  amt('bs_intg', 'Intangible assets', { req: false });
  amt('bs_cwip', 'Capital work-in-progress', { req: false });
  amt('bs_iud', 'Intangible assets under development', { req: false });
  amt('bs_nci', 'Non-current investments', { req: false });
  amt('bs_dta', 'Deferred tax assets (net)', { req: false });
  amt('bs_ltla', 'Long-term loans and advances', { req: false });
  amt('bs_onca', 'Other non-current assets', { req: false });
  amt('bs_ci', 'Current investments', { req: false });
  amt('bs_inv', 'Inventories', { req: false });
  amt('bs_tr', 'Trade receivables');
  amt('bs_cash', 'Cash and cash equivalents');
  amt('bs_stla', 'Short-term loans and advances', { req: false });
  amt('bs_oca', 'Other current assets', { req: false });
  amt('bs_tot_a', 'TOTAL – assets');

  S('aoc', 'E. Statement of profit and loss');
  amt('pl_rev', 'Revenue from operations');
  amt('pl_oi', 'Other income');
  amt('pl_ti', 'Total income');
  amt('pl_mat', 'Cost of materials consumed', { req: false });
  amt('pl_pur', 'Purchases of stock-in-trade', { req: false });
  amt('pl_chg', 'Changes in inventories of finished goods, work-in-progress and stock-in-trade', { req: false });
  amt('pl_emp', 'Employee benefit expense');
  amt('pl_fin', 'Finance costs');
  amt('pl_dep', 'Depreciation and amortisation expense');
  amt('pl_oth', 'Other expenses');
  amt('pl_te', 'Total expenses');
  amt('pl_pbe', 'Profit / (loss) before exceptional and extraordinary items and tax');
  amt('pl_exc', 'Exceptional items', { req: false });
  amt('pl_pbx', 'Profit / (loss) before extraordinary items and tax', { req: false });
  amt('pl_ext', 'Extraordinary items', { req: false });
  amt('pl_pbt', 'Profit / (loss) before tax');
  amt('pl_ctax', 'Current tax');
  amt('pl_dtax', 'Deferred tax', { req: false });
  amt('pl_pco', 'Profit / (loss) for the period from continuing operations');
  amt('pl_pdo', 'Profit / (loss) from discontinuing operations', { req: false });
  amt('pl_tdo', 'Tax expense of discontinuing operations', { req: false });
  amt('pl_pdon', 'Profit / (loss) from discontinuing operations (after tax)', { req: false });
  amt('pl_pat', 'Profit / (loss) for the period');
  amt('pl_epsb', 'Earnings per equity share – basic');
  amt('pl_epsd', 'Earnings per equity share – diluted');

  S('aoc', 'F. Revenue – details');
  amt('rv_dom', 'Domestic turnover', { src: 'user' });
  amt('rv_exp', 'Export turnover', { src: 'user' });
  add('fx_earn', 'Earnings in foreign exchange (amount and nature)', 'text', { src: 'scan', hint: 'From the Board’s report (conservation of energy / foreign exchange).' });
  add('fx_out', 'Expenditure (outgo) in foreign exchange', 'text', { src: 'scan' });
  add('cif_imp', 'Value of imports on CIF basis (raw materials, components, capital goods)', 'text', { src: 'user', req: false });

  S('aoc', 'G. Details of borrowings, receivables and other items');
  add('ltb_detail', 'Long-term borrowings – breakup (secured / unsecured; banks / others / related parties / deposits)', 'long', { src: 'scan', hint: 'From the note on long-term borrowings.' });
  add('stb_detail', 'Short-term borrowings – breakup', 'long', { src: 'scan', req: false });
  add('tr_detail', 'Trade receivables – outstanding for more than six months / others; secured / unsecured / doubtful', 'long', { src: 'scan', hint: 'From the ageing schedule in the note on trade receivables.' });
  add('dir_guar', 'Aggregate of loans guaranteed by directors', 'num', { src: 'user', req: false });
  add('dir_due', 'Debts / loans due by directors or other officers', 'num', { src: 'user', req: false });

  S('aoc', 'H. Financial parameters and other information');
  add('div_prop', 'Proposed / declared dividend (amount and rate)', 'text', { src: 'scan', hint: 'From the Board’s report – write "Nil" if no dividend.' });
  add('mgr_rem', 'Managerial remuneration', 'num', { src: 'user' });
  add('aud_fees', 'Payment to auditors (as auditor, taxation, other services)', 'text', { src: 'scan' });
  add('rpt_value', 'Gross value of transactions with related parties', 'num', { src: 'scan', hint: 'From the related party disclosure (AS 18) / Board’s report.' });
  add('n_members', 'Number of shareholders', 'num', { form: 'aoc', src: 'scan' });
  add('deposits', 'Whether the company has accepted deposits', 'yn', { opt: YN, src: 'scan' });

  S('aoc', 'I. Cost records and cost audit');
  add('cost_rec', 'Whether maintenance of cost records is required (section 148)', 'yn', { opt: YN, src: 'user' });
  add('cost_aud', 'Whether audit of cost records is applicable', 'yn', { opt: YN, src: 'user' });

  S('aoc', 'J. Auditor’s report');
  add('aud_qual', 'Whether the auditor’s report has any qualification, reservation or adverse remark', 'yn', { opt: YN, src: 'scan' });
  add('aud_qual_txt', 'Details of the qualifications and the directors’ comments on them', 'long', { src: 'user', req: false });
  add('caro', 'Whether CARO 2020 is applicable', 'yn', { opt: YN, src: 'scan', hint: 'Not applicable to private companies meeting the exemption in its para 1(2), among others.' });
  add('caro_qual', 'Whether the CARO report has any qualification / adverse remark', 'yn', { opt: YN, src: 'scan', req: false });

  S('aoc', 'K. Corporate social responsibility (section 135)');
  add('csr_app', 'Whether CSR is applicable', 'yn', { opt: YN, src: 'calc', hint: 'Net worth ≥ Rs. 500 crore, or turnover ≥ Rs. 1,000 crore, or net profit ≥ Rs. 5 crore in the preceding financial year.' });
  add('csr_oblig', 'Prescribed CSR expenditure (2% of average net profit)', 'num', { src: 'user', req: false });
  add('csr_spent', 'Amount spent on CSR', 'num', { src: 'user', req: false });
  add('csr_unspent', 'Unspent amount and its transfer', 'text', { src: 'user', req: false });

  S('aoc', 'L. Principal products / services');
  add('products', 'Principal products / services', 'list', { cols: [['code', 'Product / service code (ITC / NPCS)'], ['desc', 'Description'], ['turn', 'Turnover'], ['pct', '% of total turnover']], src: 'user' });

  S('aoc', 'M. Related party transactions and secretarial audit');
  add('rpt_aoc2', 'Whether there are contracts / arrangements with related parties (section 188 – form AOC-2)', 'yn', { opt: YN, src: 'scan' });
  add('sec_audit', 'Whether secretarial audit (section 204) is applicable', 'yn', { opt: YN, src: 'user' });

  /* ======================= MGT-7 ======================= */
  S('mgt', 'I. Registration and other details');
  add('phone', 'Telephone number', 'text', { src: 'scan' });
  add('website', 'Website', 'text', { src: 'user', req: false });
  add('doi', 'Date of incorporation', 'date', { src: 'master' });
  add('category', 'Category / sub-category / class of the company', 'text', { src: 'master' });
  add('listed', 'Whether shares are listed on a recognised stock exchange', 'yn', { opt: YN, src: 'master' });
  add('small', 'Whether a small company / OPC (file MGT-7A instead of MGT-7)', 'yn', { opt: YN, src: 'calc', hint: 'Small company: paid-up capital up to Rs. 4 crore and turnover up to Rs. 40 crore (section 2(85)), and not a public / holding / subsidiary company and not covered by the exclusions.' });
  add('roc', 'ROC', 'text', { src: 'master' });

  S('mgt', 'II. Principal business activities');
  add('activities', 'Principal business activities', 'list', { cols: [['grp', 'Main activity group code'], ['grpd', 'Description'], ['code', 'Business activity code'], ['desc', 'Description'], ['pct', '% of turnover']], src: 'user' });

  S('mgt', 'III. Holding, subsidiary and associate companies, joint ventures');
  add('hsa', 'Holding / subsidiary / associate companies and joint ventures', 'list', { cols: [['name', 'Name'], ['cin', 'CIN / FCRN'], ['type', 'Holding / subsidiary / associate / JV'], ['pct', '% of shares held']], src: 'user', req: false });
  add('hsa_none', 'Whether the company has any holding / subsidiary / associate / joint venture', 'yn', { opt: YN, src: 'user' });

  S('mgt', 'IV. Share capital, debentures and other securities');
  add('auth_cap', 'Authorised capital (Rs.)', 'num', { src: 'master' });
  add('auth_sh', 'Authorised – number of equity shares and nominal value', 'text', { src: 'scan' });
  add('paid_cap', 'Issued / subscribed / paid-up capital (Rs.)', 'num', { src: 'master' });
  add('paid_sh', 'Paid-up – number of equity shares and nominal value', 'text', { src: 'scan' });
  add('pref', 'Preference shares (if any)', 'text', { src: 'user', req: false });
  add('cap_change', 'Whether there was any change in share capital during the year', 'yn', { opt: YN, src: 'scan' });
  add('debentures', 'Debentures / other securities outstanding', 'text', { src: 'user', req: false });
  add('transfers', 'Whether there were transfers / transmissions of shares during the year', 'yn', { opt: YN, src: 'user' });
  add('turnover', 'Turnover (Rs.)', 'num', { src: 'calc', hint: 'Revenue from operations for the year.' });
  add('networth', 'Net worth (Rs.)', 'num', { src: 'calc', hint: 'Paid-up capital + reserves and surplus (less accumulated losses, deferred expenditure and miscellaneous expenditure not written off).' });

  S('mgt', 'V. Shareholding pattern');
  add('sh_pattern', 'Shareholding at the end of the year', 'list', { cols: [['name', 'Name of the shareholder'], ['cat', 'Promoter / public'], ['shares', 'Number of shares'], ['pct', '%']], src: 'scan' });

  S('mgt', 'VI. Number of promoters, members and debenture holders');
  add('n_prom_b', 'Promoters – at the beginning of the year', 'num', { src: 'user' });
  add('n_prom_e', 'Promoters – at the end of the year', 'num', { src: 'scan' });
  add('n_mem_b', 'Members (other than promoters) – at the beginning of the year', 'num', { src: 'user' });
  add('n_mem_e', 'Members (other than promoters) – at the end of the year', 'num', { src: 'user' });
  add('n_deb', 'Debenture holders', 'num', { src: 'user', req: false });

  S('mgt', 'VII. Directors and key managerial personnel');
  add('directors', 'Directors and KMP at the end of the year', 'list', { cols: [['din', 'DIN / PAN'], ['name', 'Name'], ['desig', 'Designation'], ['cat', 'Category'], ['appt', 'Date of appointment'], ['shares', 'Equity shares held'], ['cess', 'Date of cessation']], src: 'master' });
  add('dir_changes', 'Appointments / cessations / changes in designation during the year', 'list', { cols: [['name', 'Name'], ['din', 'DIN / PAN'], ['change', 'Nature of change'], ['date', 'Date']], src: 'master', req: false });

  S('mgt', 'VIII. Meetings');
  add('agm_members', 'AGM – total number of members entitled to attend', 'num', { src: 'user' });
  add('agm_attended', 'AGM – number of members who attended', 'num', { src: 'user' });
  add('egm', 'Extraordinary general meetings (date, members entitled, attended)', 'text', { src: 'user', req: false });
  add('bm_count', 'Number of Board meetings held during the year', 'num', { src: 'scan', hint: 'From the Board’s report.' });
  add('bm_list', 'Board meetings – date, total number of directors, number attended', 'list', { cols: [['date', 'Date of meeting'], ['total', 'Directors as on the date'], ['attended', 'Directors who attended']], src: 'user' });
  add('committee', 'Committee meetings (type, date, members, attended)', 'text', { src: 'user', req: false });
  add('dir_attend', 'Attendance of each director (Board meetings / committee meetings / AGM)', 'list', { cols: [['name', 'Director'], ['bm_ent', 'Board meetings entitled'], ['bm_att', 'Attended'], ['agm', 'Attended last AGM (Y/N)']], src: 'user' });

  S('mgt', 'IX. Remuneration of directors and key managerial personnel');
  add('remun', 'Remuneration (name, designation, salary, commission, stock options, others)', 'list', { cols: [['name', 'Name'], ['desig', 'Designation'], ['salary', 'Gross salary'], ['other', 'Commission / others'], ['total', 'Total']], src: 'user', req: false });
  add('remun_nil', 'Whether any remuneration was paid to directors / KMP', 'yn', { opt: YN, src: 'user' });

  S('mgt', 'X. Compliance, penalties and compounding');
  add('complied', 'Whether the company has made compliances and disclosures under the Act during the year', 'yn', { opt: YN, src: 'user' });
  add('penalty', 'Whether any penalty / punishment was imposed on the company, directors or officers', 'yn', { opt: YN, src: 'scan' });
  add('compound', 'Whether any offence was compounded', 'yn', { opt: YN, src: 'user' });

  S('mgt', 'XI. Certification and attachments');
  add('mgt8', 'Whether certification by a company secretary in practice (form MGT-8) is required', 'yn', { opt: YN, src: 'calc', hint: 'Listed company, or paid-up capital ≥ Rs. 10 crore, or turnover ≥ Rs. 50 crore (rule 11(2)).' });
  add('sh_list', 'List of shareholders / debenture holders (attachment)', 'text', { src: 'user', hint: 'Attach if the details are not given in the form.' });

  const byId = {}; F.forEach(f => { byId[f.id] = f; });
  root.AocFields = { list: F, byId };
})(typeof window !== 'undefined' ? window : globalThis);
