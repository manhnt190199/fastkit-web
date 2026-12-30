---
title: "PNG to DXF Converter for Laser and CNC | FastKit"
description: "Convert PNG logos and icons into DXF files with closed outlines in millimetres for laser cutters, CNC and AutoCAD. Transparency counts as white."
h1: "PNG to DXF converter"
lead: "Logos and graphics exported from design software as PNG usually have crisp edges and clean backgrounds — ideal for DXF. Trace closed outlines, set the size in millimetres and download the file straight away."
faq:
  - q: "How is the PNG's transparent background handled?"
    a: "Transparent areas are treated as a white background, so dark coloured parts become outlines. A black or dark logo on a transparent background gives the cleanest result."
  - q: "What about a white logo on a transparent background?"
    a: "The white logo and the transparent background (treated as white) are both light, so they can't be separated, even with Invert. Export the logo in a dark colour, or place it on a dark background before saving the PNG and turn on Invert."
  - q: "What happens with multi-colour logos?"
    a: "Everything darker than the threshold merges into one shape. Light colours (yellow, light blue) may count as background; raise the threshold until they show in the quick preview, or split parts into separate images."
  - q: "Can I convert a small PNG icon?"
    a: "Yes, but an image only a few dozen pixels wide gives rough curves. Use the largest PNG you have; the DXF size in millimetres doesn't depend on the pixel count."
  - q: "Is my file uploaded?"
    a: "No. The PNG is processed entirely in your browser."
---

## How to convert PNG to DXF

1. Drop a PNG file into the box above.
2. Check the quick preview: the black parts are what will become cut paths. Adjust the **Light/dark threshold** if needed.
3. Set the size by **width** or **height** (mm).
4. Click **Create DXF**, check the outlines on the right, then **Download DXF**.

## Why do PNGs usually give cleaner DXFs than JPGs?

PNG is lossless, so edges exported from design software stay crisp, without the noisy fringes of JPG. Less noise means fewer fragments, tidier outlines and smoother machine motion.

## Notes

- Drop shadows and soft glows in the PNG may be counted as part of the shape — turn effects off before exporting.
- Every hole inside a shape is its own outline, so the machine will cut the holes too.
- Double-check the size in your software before cutting for real.

Got a JPG instead? See [JPG to DXF](/en/jpg-to-dxf). For multi-colour vectors: [PNG to SVG](/en/png-to-svg).
