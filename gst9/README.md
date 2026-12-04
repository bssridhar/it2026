# GSTR-9 / 9C Working

Open `index.html` (keep the `shared` and `gst2b` folders of the tool kit next to this folder). Choose or drop the GSTR-1
and GSTR-3B PDFs and the GSTR-2B Excel files downloaded from the GST portal – any number of months, in any order. Each
file's return type, GSTIN, year and month are read from the file; a month loaded again replaces the earlier one. A file of
another GSTIN or year is not loaded.

GSTR-2B: monthly (`MMYYYY_GSTIN_GSTR2B_….xlsx`) or quarterly for QRMP (`MMYYYY_GSTIN_GSTR2BQ_….xlsx`, tax period such as
"Oct-Dec" – shown in the last month of the quarter, like a quarterly GSTR-1 / 3B). A GSTR-2B split into parts: load the
parts together. Only month-wise totals are kept in the case file (read by `../gst2b/lib/read2b.js`). Loading the monthly
GSTR-2B of a month and the quarterly GSTR-2B of its quarter is flagged in the checks (counted twice).

The Excel workbook has:
- **GSTR Recon** – the firm's working-sheet layout: GSTR-3B (with nil rated / exempted 3.1(c)), GSTR-1 (with Table 8
  nil rated + exempted, the 3B vs GSTR-1 difference and 3.1(c) vs Table 8), BOOKS (blank), Input (3B vs books) and ITC
  break-up, with formulas.
- **GSTR-3B data** – every table read, months down the rows and the tables / columns across, with totals.
- **GSTR-1 data** – every table read, month-wise, with totals.
- **GSTR-2B data** (when loaded) – month-wise ITC available (Part A I to IV, Part B), net, not available, rule 37A
  reversal, rejected, taxable values, and GSTR-3B 4A(5) vs GSTR-2B (4A(5) less credit notes).
- **GSTR-9 draft** – Tables 4 to 9 (and 10 to 13 as inputs) linked to the data sheets by formulas. Table 8A stays an
  input (the portal works it out on the document date); the GSTR-2B total loaded is shown below it for reference.
- **Summary 9C** – books vs GSTR-3B vs GSTR-1 (output) and books vs GSTR-3B vs GSTR-2B (ITC).
- **Filing dates** and **Checks**.

Parsing: `lib/parse.js` (pdf.js text, labels + amounts). Workbook: `lib/book.js` (ExcelJS). Test only with dummy data or
data you are permitted to use; do not commit client returns.
