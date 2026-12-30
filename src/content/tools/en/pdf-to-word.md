---
title: "PDF to Word (DOCX) Converter Online, Free | FastKit"
description: "Convert a PDF into an editable Word file, keeping paragraphs, headings, font sizes, alignment and page breaks. Runs entirely in your browser."
h1: "Convert PDF to Word"
lead: "Need to edit the content of a PDF? The tool reads the PDF text layer, rebuilds paragraphs and headings, and creates a .docx file that opens in Word, LibreOffice or Google Docs."
faq:
  - q: "Will the Word file look exactly like the PDF?"
    a: "Not exactly. A PDF only stores the position of text fragments, not paragraphs, so the layout is rebuilt approximately: paragraphs, headings, font sizes, centred/right alignment and page breaks usually survive; tables, multi-column text, footnotes and drawings may differ."
  - q: "Can I convert a scanned PDF to Word?"
    a: "Scanned pages have no text layer, so they are inserted into the Word file as images and the text is not editable. The tool does not include OCR (text recognition); you need separate OCR software for that."
  - q: "Are images and tables kept?"
    a: "Images on pages that contain text are not copied; the tool lists the pages that have images. Table text is kept row by row with cells separated by tabs, but the table grid itself is not rebuilt."
  - q: "Is bold and italic text preserved?"
    a: "Usually not. Most PDFs embed fonts without saying whether they are bold or italic, so that text comes out regular and may need reformatting. Headings are still recognised by their larger font size."
  - q: "Is my PDF uploaded to a server?"
    a: "No. Reading the PDF and creating the Word file both happen in your browser."
---

## How to convert

1. Choose or drop your PDF.
2. Keep or clear **Keep page breaks**. When cleared, the pages flow together in Word.
3. Click **Convert to Word** and wait while each page is read.
4. Click **Download .docx** and open it in Word, LibreOffice Writer or Google Docs.

## How the text is rebuilt

A PDF stores text as fragments with coordinates. The tool joins fragments on the same baseline into lines, then merges lines that share the same left edge and regular spacing into paragraphs. Lines in a clearly larger font than the body text become headings (Heading 1–3), so you can generate a table of contents in Word. The paper size follows the first page and the margins are estimated from the text area.

Pages without any text (scans) are inserted as JPEG images so the Word file still has every page.

## Things to know

- No OCR: scanned documents and photos come out as images, not editable text.
- The result is an approximation — review it before sending or printing.
- Need the numbers from a table? Use [PDF to Excel](/en/pdf-to-excel). Plain text only? Use [PDF to text](/en/pdf-to-text).
