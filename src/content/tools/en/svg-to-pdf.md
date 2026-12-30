---
title: "SVG to PDF Converter, Keeps Vector Paths | FastKit"
description: "Convert SVG to a vector PDF that prints sharp at any size. Page size from the SVG, A4, A3 or Letter; merge several SVGs into one PDF. Runs locally."
h1: "SVG to PDF converter"
lead: "Turn SVG logos, diagrams and drawings into PDF files for printing or for people who can't open SVG. Paths stay as vectors, so zooming in or printing large stays crisp."
faq:
  - q: "Does the PDF keep the SVG's vector paths?"
    a: "Yes. Every path, shape, fill and gradient is redrawn as vector drawing commands in the PDF, not captured as an image. Zooming in a PDF viewer or printing large stays sharp."
  - q: "Why does text in the PDF use a different font or show wrong characters?"
    a: "The PDF uses standard built-in fonts and doesn't embed the SVG's own fonts. Unusual fonts are replaced, and accented or non-Latin characters may display incorrectly. The safest fix is converting text to outlines (Create Outlines / Object to Path) before exporting the SVG."
  - q: "What if my SVG uses mm units or only a viewBox?"
    a: "The tool reads width/height in any unit (px, pt, mm, cm, in) and falls back to the viewBox when they're missing. With Same as SVG, each PDF page has exactly that size."
  - q: "Which effects aren't supported?"
    a: "Filters such as drop shadows and blurs, and masks, aren't supported and are skipped. Only PNG and JPEG images embedded directly in the file are kept; images linked from elsewhere are removed."
  - q: "Can I merge several SVGs into one PDF?"
    a: "Yes. Drop several files, order them with the up/down buttons and choose One combined PDF — one SVG per page. Or choose One PDF per SVG and download them as a .zip."
  - q: "What if an SVG contains malicious code?"
    a: "SVGs are cleaned before conversion: scripts, event attributes, links and all external resources are removed. Files are processed in your browser, never uploaded, and nothing is loaded from the network."
---

## How to convert SVG to PDF

1. Drop one or more SVG files into the box above.
2. Reorder them if you have several.
3. Choose a **Page size**: *Same as SVG*, A4, A3 or Letter. For paper sizes, pick the orientation (auto, portrait, landscape) and margin.
4. With several files, choose **One combined PDF** or **One PDF per SVG**.
5. Click **Create PDF** and download the result.

## Which page size should I choose?

- **Same as SVG** — the PDF page matches the size declared in the SVG. Good for sending artwork to a printer or placing it in other documents.
- **A4, A3, Letter** — the SVG is scaled to fit inside the margins, keeping its proportions, and centred. Good for printing straight away on an office printer. *Auto* orientation turns the page sideways for wide artwork.

## Notes

- Text with custom fonts or accented characters: convert it to outlines in your design app first.
- Filters (shadows, blurs) and masks are skipped; gradients, clip paths and patterns are kept.
- Want a PNG image instead of a PDF? Use [SVG to PNG](/en/svg-to-png). To combine photos or scans into a PDF: [Image to PDF](/en/image-to-pdf). To create an SVG from an image: [Image to SVG](/en/image-to-svg).
