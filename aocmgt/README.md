# AOC-4 and MGT-7 Data Sheet

Prepares the information for filing **AOC-4** (financial statements) and **MGT-7 / MGT-7A** (annual return) from:

1. the **MCA master data** of the company (`.xlsx` downloaded from the MCA portal – "View company / LLP master data"):
   CIN, name, address, email, date of incorporation, category / class, listing, authorised and paid-up capital and
   the directors (with dates of appointment / cessation);
2. the **signed, scanned documents** (PDF – one file or several): financial statements, notice of the AGM, Board’s
   report and auditor’s report.

## Steps

1. **Company** – choose the financial year and add the master data.
2. **Documents** – add the scanned PDFs and click **Read the documents (OCR)**. Every page is read and sorted into
   financial statements / auditor’s report / Board’s report / notice / other; correct the kind of any page with its
   drop-down (this decides what goes into each attachment). OCR works when the tool kit is opened from the **tool kit
   server** address; opened from the folder, choose the kinds by hand and type the figures.
3. **Figures** – the balance sheet and the statement of profit and loss (this year and the previous year) as read from the
   scan, each with the strip of the scanned line it came from (click to enlarge). The **checks** confirm that the totals
   agree (equity and liabilities = assets, income – expenses = profit, profit – taxes = profit for the period); a misread
   digit shows up there. Compare each figure with the signed statement and tick **Checked**; correct a figure by typing
   over it. The unit of the statements (rupees / thousands / lakhs …) is detected and shown.
4. **Details** – every other field of AOC-4 and MGT-7, grouped as in the forms, filled where possible from the master
   data (company, directors, changes in directors during the year), the scans (AGM date, date of signing, auditor, FRN,
   membership number, UDIN, Board meetings, dividend, deposits, foreign exchange, share capital, shareholders, CARO …)
   and worked out (due dates, turnover, net worth, small company → MGT-7A, MGT-8, CSR). Mark a field **Not applicable**
   where it does not apply. The auditor’s details entered are remembered for the next case.
5. **Pending items** – what is still missing; **Copy the request list** / **Email it** to ask the client.
6. **Attachments and data sheet** – **Make the attachment PDFs**: one PDF for each kind of document, made from the signed
   scanned pages as they are (no change to the scan) – financial statements, auditor’s report, Board’s report, notice;
   download singly or as a ZIP. **Download the data sheet (Excel)**: Summary (due dates), AOC-4, MGT-7 or MGT-7A, Pending
   items, Checks, Attachments.

The case file (Save / Open) keeps everything read and entered, not the scans – add the PDFs again to see the pages or to
make the attachments.

## Notes

- Values read from the scans are suggestions – each is marked "to be checked" until ticked. OCR on 150 dpi scans is good
  but not perfect; the totals checks catch most misread figures.
- The field names follow the structure of the forms (MCA V3). Check them against the form on the MCA portal when filing,
  and the attachment size limits shown there.
- MGT-9 (extract of annual return) is no longer required to be attached to the Board’s report after the Companies
  (Management and Administration) Amendment Rules, 2021.
- OCR: Tesseract.js (Apache-2.0) with the English language data, in `shared/ocr/`; PDFs: pdf-lib (MIT), `shared/pdf-lib.min.js`.
