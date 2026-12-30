---
title: "Redact PDF – Black Out Text for Real | FastKit"
description: "Draw black boxes over ID numbers, account numbers or addresses. Redacted pages become images, so hidden text is truly removed. Runs in your browser."
h1: "Redact a PDF"
lead: "Sharing a copy of a document but need to hide an ID number, bank account or address? Draw boxes over it — the content underneath is removed from the file, not just covered."
faq:
  - q: "Isn’t drawing a black rectangle enough?"
    a: "Usually not. A shape only sits on top; the text underneath is still in the file and can be selected, copied or uncovered. This tool turns redacted pages into images, so the original text on those pages is gone."
  - q: "Are pages without boxes converted to images?"
    a: "No. Only pages with redaction boxes are rasterized; other pages keep their text and links."
  - q: "Which quality should I pick?"
    a: "200 DPI is clear for normal documents and printing. Use 300 DPI for high-quality print, 150 DPI for smaller files."
  - q: "Is my file uploaded?"
    a: "No. Drawing boxes and building the new file both happen in your browser."
---

## How to redact a PDF

1. Choose or drop your PDF.
2. Drag on the page to draw a box over what you want to hide. Drag a box to move it, drag the corner dot to resize, press Delete to remove the selected box.
3. Switch pages to redact more.
4. Choose the quality for redacted pages, click **Redact and save PDF**, then **Download**.
5. Open the result and try selecting the redacted area to check.

## Why rasterize?

In a PDF, text and graphics are stored separately, so covering text with a shape does not delete it. The tool renders each redacted page as an image, paints the boxes onto the image and replaces the original page — the hidden content no longer exists in the file. The trade-off is that text on those pages is no longer selectable or searchable.

## Things to know

- Document properties (title, author…) are not copied to the new file. See [Edit PDF metadata](/en/edit-pdf-metadata).
- Check headers, footers and appendices — sensitive details often appear more than once.
- To add a password afterwards, use [Protect PDF](/en/protect-pdf).
