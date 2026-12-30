---
title: "PDF to Excel (XLSX) Converter Online, Free | FastKit"
description: "Extract tables from a PDF into an Excel file: automatic rows and columns, numbers converted to real numeric cells, and a preview before download."
h1: "Convert PDF to Excel"
lead: "Have a bank statement, report or price list as a PDF that you need to calculate with? The tool rebuilds tables from text positions and creates an .xlsx file for Excel, LibreOffice or Google Sheets."
faq:
  - q: "Which PDFs convert best?"
    a: "PDFs exported directly from Excel, Word or other software (statements, invoices, reports) have a text layer and aligned columns, so they work best. Merged cells, multi-line cells or tightly packed columns may be split or shifted."
  - q: "Do amounts like 1,234,567.89 become numbers?"
    a: "Yes, with number conversion turned on. The tool understands both the English style (1,234,567.89) and the Vietnamese style (1.234.567,89), percentages and negatives in parentheses, and guesses which style the file uses. Turn the option off to keep everything as text."
  - q: "Do phone numbers and IDs lose their leading zero?"
    a: "No. Values with a leading zero and digit strings of 10 or more digits (account numbers, IDs) are kept as text."
  - q: "Can scanned PDFs be converted?"
    a: "No. A scanned PDF only contains images without a text layer, and the tool does not include OCR (text recognition)."
  - q: "Is my data sent anywhere?"
    a: "No. The file is read and converted in your browser and never uploaded."
---

## How to convert

1. Choose or drop your PDF. Text is read page by page with a progress bar.
2. Choose **One sheet per page** or **All pages in one sheet** (useful for tables spanning several pages, such as statements).
3. Turn **Convert numbers to numeric cells** on or off.
4. Check the preview of the first rows, then click **Download .xlsx**.

## How rows and columns are found

Text fragments on the same baseline form a row. Within a row, fragments that are far apart become separate cells. Column boundaries are the vertical gaps shared by all table rows; long titles and notes are placed in the first column. In single-sheet mode the columns are found across all pages, so a table that continues over several pages stays aligned.

## Things to know

- No OCR: scans and photos of documents have no text to extract.
- Multi-line cells become several rows and merged cells may land in a neighbouring column. Review the numbers before relying on them.
- Need paragraphs rather than tables? Use [PDF to Word](/en/pdf-to-word). Plain text only? Use [PDF to text](/en/pdf-to-text).
