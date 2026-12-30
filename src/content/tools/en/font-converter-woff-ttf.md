---
title: "WOFF to TTF Converter Online, Install Web Fonts | FastKit"
description: "Convert WOFF web fonts back to TTF (or OTF) to install on Windows or macOS and use in Word or Photoshop. Outlines unchanged. Runs in your browser."
h1: "Convert WOFF to TTF"
lead: "WOFF is a website font format that Windows and macOS can't install directly. Turn it back into TTF/OTF for Word, PowerPoint or Photoshop — the glyphs stay exactly as in the original."
faq:
  - q: "Will I get a .ttf or an .otf file?"
    a: "It depends on the original. WOFF is just a compressed wrapper around a TrueType or CFF font. TrueType fonts come out as .ttf, CFF fonts as .otf — both install on Windows and macOS."
  - q: "Is the result identical to the original font?"
    a: "Yes. WOFF compression is lossless; the tool unpacks every table and checks its declared size, so the font tables are kept byte for byte."
  - q: "Can I convert a WOFF downloaded from another website?"
    a: "Technically yes, but web font licences usually only allow use on that website. Converting doesn't change the licence — only use fonts you have the right to use."
  - q: "How do I install a TTF?"
    a: "Windows: right-click the .ttf → Install. macOS: open the file and click Install Font. Restart Word or Photoshop to see the new font."
---

## How to convert WOFF to TTF

1. Drop a **.woff** file into the box above — **TTF / OTF** is preselected.
2. Click **Convert**.
3. Download the file: .ttf or .otf depending on the original outlines.
4. Install it like any other font.

## Why can't I pick TTF or OTF?

TTF (TrueType outlines) and OTF (CFF outlines) draw glyphs in two different ways. WOFF only wraps one of them, so unpacking gives back the original type. Turning TrueType into CFF means redrawing outlines in font-design software and can change how the font renders.

Have a .woff2 file? Use [WOFF2 to TTF](/en/woff2-to-ttf). Going the other way for a website? See [TTF to WOFF2](/en/ttf-to-woff2).
