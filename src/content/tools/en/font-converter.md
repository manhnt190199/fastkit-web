---
title: "Font Converter: TTF, OTF, WOFF, WOFF2 Online | FastKit"
description: "Convert TTF and OTF fonts to WOFF or WOFF2 for the web, or back to desktop fonts, with ready @font-face CSS. See name, weight and glyph count. No upload."
h1: "Font converter: TTF, OTF, WOFF, WOFF2"
lead: "Websites want light WOFF2 fonts, desktops want TTF/OTF. Convert between them, check the font details and copy a ready @font-face rule — all in your browser."
faq:
  - q: "Can it convert TTF to OTF (or OTF to TTF)?"
    a: "No. TTF uses TrueType outlines and OTF usually uses CFF — two different ways of drawing glyphs. Converting means rebuilding every outline, not renaming the file. With “TTF / OTF” selected, the outline type is kept and the right .ttf or .otf extension is used."
  - q: "WOFF or WOFF2 for my website?"
    a: "WOFF2 is usually the smallest and is supported by current browsers. WOFF is a fallback for very old browsers. TTF/OTF files are heavier and shouldn't be embedded directly."
  - q: "Why is WOFF2 sometimes disabled?"
    a: "Creating WOFF2 needs a Brotli compressor built into the browser. If yours lacks one, the tool tells you and you can choose WOFF or try another browser. Reading WOFF2 (WOFF2 → TTF) still works."
  - q: "Is the WOFF2 as small as Google's woff2 tool?"
    a: "Usually slightly bigger: the tool Brotli-compresses all font tables but doesn't apply the glyph-table transform Google's encoder uses. The file is still valid WOFF2."
  - q: "Does converting change the font licence?"
    a: "No. The licence belongs to the font, not the format. Many commercial fonts allow desktop use only and need a separate web licence — check before you embed one."
  - q: "Are my fonts uploaded?"
    a: "No. Fonts are read and converted inside your browser."
---

## How to convert a font

1. Drop one or more **.ttf, .otf, .woff or .woff2** files into the box above.
2. Choose **Convert to**: *WOFF2*, *WOFF* or *TTF / OTF*.
3. Click **Convert** and check the family, style, weight and glyph count.
4. Download each file (or all as .zip) and copy the **@font-face CSS**.

## Using the font on a website

Put the .woff2 file next to your CSS, paste the @font-face rule and use the `font-family` as usual. The rule includes `font-display: swap`, so text shows immediately in a fallback font while the web font loads.

## Limits

- Font collections (.ttc/.otc) are not supported — split them into single fonts first.
- Up to 100 MB per file and 20 files at a time.

Dedicated pages: [TTF to WOFF2](/en/ttf-to-woff2), [WOFF to TTF](/en/woff-to-ttf), [WOFF2 to TTF](/en/woff2-to-ttf).
