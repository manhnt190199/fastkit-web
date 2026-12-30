---
title: "WOFF2 to TTF Converter Online, Unpack Web Fonts | FastKit"
description: "Convert WOFF2 fonts back to TTF or OTF to install on your computer and use in Word or Photoshop. Glyph tables are fully rebuilt. Runs in your browser."
h1: "Convert WOFF2 to TTF"
lead: "WOFF2 is the most compact web font format, but Windows and macOS can't install it. Unpack it to TTF/OTF in your browser to use it in office and design apps."
faq:
  - q: "Does converting WOFF2 to TTF lose quality?"
    a: "No. WOFF2 is lossless for glyph data. Glyphs are stored in a transformed layout for better compression; the tool rebuilds a standard TrueType glyph table per the W3C spec, so shapes stay the same."
  - q: "Will I get .ttf or .otf?"
    a: "Whatever the original was: TrueType outlines give .ttf, CFF outlines give .otf. The tool never converts TrueType to CFF or back."
  - q: "Does it work in older browsers?"
    a: "Yes. If the browser has no built-in Brotli decompressor, the tool falls back to a JavaScript one, just a little slower."
  - q: "What about font collections?"
    a: "Font collections (TTC) aren't supported yet; the tool shows a clear error instead of producing a broken file."
  - q: "May I use a WOFF2 taken from another website?"
    a: "Check the licence. Converting doesn't change it, and many web fonts may only be used on the site that licensed them. Open-source fonts (e.g. OFL) usually allow free use."
---

## How to convert WOFF2 to TTF

1. Drop a **.woff2** file into the box above — **TTF / OTF** is preselected.
2. Click **Convert**.
3. Check the family, style and glyph count, then download the file.
4. Install it: on Windows right-click → *Install*; on macOS open the file → *Install Font*.

## How WOFF2 differs from WOFF

WOFF2 uses Brotli compression and rearranges the glyph table to compress better, so it's usually much smaller than WOFF. That's why WOFF2 → TTF is more than unzipping: the tool has to rebuild the glyph table, the glyph location table and (when present) the advance-width table exactly as the spec describes — all on your device.

Have a .woff file? Use [WOFF to TTF](/en/woff-to-ttf). Need every format? See the [Font converter](/en/font-converter).
