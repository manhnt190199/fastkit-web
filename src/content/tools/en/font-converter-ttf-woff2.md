---
title: "TTF to WOFF2 Converter Online, Light Web Fonts | FastKit"
description: "Convert TTF or OTF fonts to WOFF2 so your website loads faster, with ready @font-face CSS. Converted in your browser — the font is never uploaded."
h1: "Convert TTF to WOFF2"
lead: "A TTF embedded on a website is often heavier than it needs to be. WOFF2 packs the same font with Brotli compression so pages load faster. Drop in a TTF and get a WOFF2 plus ready CSS."
faq:
  - q: "How much smaller is WOFF2 than TTF?"
    a: "It depends on the font: fonts with many glyphs and tables usually shrink more. The tool shows the size of the result so you can compare it with the original."
  - q: "Does the text look any different?"
    a: "No. WOFF2 is lossless: outlines, spacing and character maps stay the same; only the file wrapper changes."
  - q: "Can I convert OTF to WOFF2?"
    a: "Yes. OTF fonts (CFF outlines) can be packed into WOFF2 too; unpacking it again gives you the .otf back."
  - q: "Why can't my browser create WOFF2?"
    a: "Creating WOFF2 needs the browser's built-in Brotli compressor. If it's missing, the tool says so — choose WOFF (still lighter than TTF) or try another browser."
  - q: "Will the WOFF2 work in every browser?"
    a: "It's standard W3C WOFF2, which current browsers read. If you must support very old browsers, also create a WOFF as a fallback."
---

## How to convert TTF to WOFF2

1. Drop a **.ttf** (or .otf) file into the box above — **WOFF2** is preselected.
2. Click **Convert**.
3. Check the family, weight and glyph count, then download the **.woff2** file.
4. Copy the **@font-face CSS** into your website's stylesheet.

## Tips for web fonts

- Only embed the weights you actually use (e.g. 400 and 700) to cut downloads.
- Make sure the font covers every language your site uses.
- Keep `font-display: swap` so text shows immediately in a fallback font while the web font loads.

The tool Brotli-compresses all font tables but doesn't apply the glyph-table transform used by Google's encoder, so its WOFF2 may be slightly larger. Converting doesn't change the licence — check that it allows web embedding. See also the [Font converter](/en/font-converter) or the reverse, [WOFF2 to TTF](/en/woff2-to-ttf).
