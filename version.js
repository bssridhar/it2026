/*
 * Version of the tool kit – shown at the bottom of the home page and read by "Update tool kit.bat".
 * Changed with every release; do not edit.
 */
window.KIT_VERSION = {
  version: 48,
  date: "2026-12-10",
  whatsNew: [
    "OCR of low-resolution scans (for example 100 dpi black-and-white) is much more accurate: the scanned page is smoothed before it is read (ROC Annual Form Review and AOC-4 and MGT-7 Data Sheet). The UDIN is shown as read even when a digit is read as a letter, and the auditor's membership number is found when \"M.\" is missing in the scan.",
    "ROC Annual Form Review – signed documents: the unit of the statements (Rs in '000s, lakhs, crores) is found in the column headings, or worked out from AOC-4; rounding of one unit in a total is allowed; the date in the headings of the balance sheet and the statement of profit and loss is checked against the year end.",
    "ROC Annual Form Review: \"Signed documents\" – add the signed financial statements with the auditor's report, the Board's report and the AGM notice (scanned PDFs read by OCR, or PDFs with text). The balance sheet and profit and loss figures (current and previous year) are compared with AOC-4, the totals are checked, and the date at the signatures, signing DINs, UDIN, membership number, AGM date in the notice, number of Board meetings, auditor's opinion and CARO are compared with the forms – the differences appear in the checklist suggestions. Choose the pages to read to save time; the kind of each page can be corrected. OCR works when the tool kit is opened from the tool kit server address.",
    "AOC-4 and MGT-7 Data Sheet: figures read by OCR – a grouping comma read as a dot (4.10,000) is now taken correctly, and the heading \"Statement of profit and loss for the year ended …\" is no longer taken as the profit for the year.",
    "ROC Annual Form Review: \"Read the forms\" – choose or drop the AOC-4, MGT-7 / MGT-7A, Extract of Board's Report and AOC-2 PDFs saved from the MCA portal (read in the browser only). Key figures are compared across the forms (CIN, name, AGM date, capital, members, turnover, net worth, Board meetings, directors, authorising resolution – differences in red), the case details are filled in, and each checklist item gets a suggestion from the forms with the reason (Use, or Apply to all unmarked items). The forms read are kept in the case file. Scanned copies cannot be read here.",
    "New tool: ROC Annual Form Review (Company Law and Audit) – pre-filing checklist for AOC-4 and MGT-7 / MGT-7A with Pass / Fail / Query / N/A and observations, due dates from the AGM date, summary and print; case file per company (files saved from the earlier stand-alone review page open too).",
    "GSTR-9 / 9C Working: GSTR-2B Excel files (monthly or quarterly, also in parts) can be loaded with the PDFs – new \"GSTR-2B data\" sheet month-wise (ITC available Part A / B, not available, rule 37A reversal, rejected, taxable values) with GSTR-3B 4A(5) vs GSTR-2B; GSTR Recon shows nil rated / exempted 3.1(c) and GSTR-1 Table 8 with the difference; the GSTR-3B data sheet now has the months down the rows and the tables across.",
    "New tool: AOC-4 and MGT-7 Data Sheet – reads the MCA master data and the signed scans (OCR), checks the figures, gives a data sheet for every field (Excel), pending items for the client, due dates, and the attachment PDFs made from the signed scans.",
    "DSC Register: Token Sl No (the number on the key tag) – read from \"Sl No\" in the Excel import, shown as a bold boxed number in the tag colour between DSC holder and Valid till, next free number for a new token, duplicates flagged, sort by token; Yellow / Red and other standard tag colours shown in their colour.",
    "Case files: if the tool kit server running on the main computer is older than the tool kit files, Save downloads a copy (as before) instead of failing; the message says how to restart the server.",
    "Case files through the tool kit server: Open lists the case files on the server, Save saves into the opened file without a dialog, Save as… asks for a new name – in all the tools.",
    "Editing password for the notices, holidays and birthdays (\"Set editing password.bat\" on the main computer): everyone can see them, only you can change them.",
    "Tool kit server: accepts new registers without a restart; the home page warns if the running server is older than the tool kit files (with how to restart it).",
    "Holiday List (Office): holidays in their own file, shown year-wise with the day; edit, add several at once, print, copy. The Important strip shows a coming holiday from 5 days before (\"Holiday tomorrow …\"). Notices and Birthdays no longer has the holidays.",
    "Home page: \"Important\" strip (dark brown, bold yellow) below the notices, and colourful birthday wishes for team members. Edit them in Office → Notices, Holidays and Birthdays. Restart is automatic with Update tool kit.bat.",
    "DSC Register: mark a DSC as an inactive client (not renewing / account closed) – it moves out of the expired list and reminders into its own \"Inactive clients\" filter; Reactivate brings it back.",
    "Tool kit server without a window: \"Start tool kit server (hidden).vbs\" and \"Stop tool kit server.bat\"; log in server\\server.log; Update tool kit.bat restarts a running server with the new version.",
    "Tool kit server: fixed \"Not saved in the folder … The path is not of a legal form\" when a register was saved the second time. Restart the server after updating.",
    "Tool kit server for the office LAN: start it on the main computer (\"Start tool kit server.bat\"), open the tool kit at its address on every computer; the DSC Register and Checklists and Procedures are kept by the server in the data folder set in kit-config.json – nothing to connect or allow in the browser.",
    "Home page: the database folder line no longer stays at \"checking…\" – it shows the result or the reason within a few seconds.",
    "Database folder: when the browser refuses without asking, the message explains how to switch on its \"File editing\" permission, and shows the browser's own error text.",
    "Connecting the database folder: says exactly what went wrong (the browser's \"Edit files\" question cancelled, a folder that is not the tool kit, the \"shared\" folder, a system folder); choosing the folder that contains the tool kit folder now works too.",
    "DSC Register and Checklists and Procedures: once the database folder is connected, Save opens and saves the register there (no more \"where should it be saved\"); a clear \"Open the register\" button when the browser needs permission; your name is asked when missing and shared by both tools.",
    "Database folder: clearer Connect on the home page – says what to choose, checks that the folder can be written and lists the registers in it, and explains why if a folder cannot be used.",
    "Updating made simple: \"Update tool kit.bat\" backs up the database folder and installs a new version; your own settings are kept in my-settings.js.",
    "Version number and what's new shown at the bottom of the home page.",
    "Common database folder (next to \"shared\") for the DSC Register and Checklists and Procedures.",
    "Checklists and Procedures: client checklists, procedures and links, copied into emails with the formatting; archive by category.",
    "Save into the opened case file and Save as… in all the tools.",
    "Capital Gains Calculation: formatted copy for Word / Excel, A4 print layout, Rs. 10 crore cap shown in the working."
  ]
};
