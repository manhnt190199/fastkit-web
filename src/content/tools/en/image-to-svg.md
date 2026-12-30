---
title: "Image to SVG Converter: Vectorize PNG, JPG | FastKit"
description: "Trace PNG and JPG images into scalable SVG vectors. Choose colours, detail and smoothing, compare side by side. Runs in your browser, nothing is uploaded."
h1: "Image to SVG converter"
lead: "Turn PNG or JPG logos, icons and drawings into SVG vectors that stay sharp at any size and are easy to recolour in design software. Everything runs right in your browser."
faq:
  - q: "Which images convert best to SVG?"
    a: "Logos, icons, lettering and drawings with flat areas of colour and clear edges. The sharper and cleaner the image, the tidier the traced paths. Photos of people or landscapes still convert, but they look like paintings and the files get heavy."
  - q: "Is transparency preserved?"
    a: "Yes. Transparent areas of PNG and WebP images are not traced into shapes, so the SVG stays transparent. In Black & white line art mode only the dark strokes are kept and the background is always transparent."
  - q: "Why doesn't the SVG look exactly like the original?"
    a: "The tool redraws the image with colour areas and curves (automatic tracing) rather than embedding the original. Tiny details, smooth gradients and shadows get simplified. More colours and detail bring it closer to the original, at the cost of a bigger file."
  - q: "Is there a size limit?"
    a: "Images above roughly 2 megapixels are scaled down before tracing so the browser doesn't freeze. The SVG keeps the original display size, and being a vector it stays smooth when enlarged."
  - q: "What can open the SVG file?"
    a: "Any web browser, Adobe Illustrator, Inkscape, Figma or CorelDRAW. Each colour is a separate path, so recolouring or deleting parts is easy."
  - q: "Is my image uploaded to a server?"
    a: "No. Decoding and tracing both run in your browser, in a background thread. The image never leaves your device."
---

## How to convert an image to SVG

1. Drop a PNG, JPG or WebP (or GIF, BMP, AVIF) image into the box above, or paste one with Ctrl V.
2. Pick an **Image type**: *Logo, flat colours*, *Illustration* or *Black & white line art*.
3. Adjust the **Number of colours** (or the **Light/dark threshold** for line art), **Detail** and **Smoothing**.
4. Click **Convert to SVG** and compare the result with the original next to it.
5. Happy with it? Click **Download SVG**. If not, change the options and convert again.

## Which image type should I choose?

- **Logo, flat colours** — few colours, crisp corners. For logos, icons, lettering and T-shirt prints. Set the number of colours to the colours you actually see (including the background, if any).
- **Illustration** — more colours and softer curves. For drawings, stickers and clipart.
- **Black & white line art** — only dark strokes on a transparent background. For signatures, sketches, vinyl cutting and laser engraving.

## Tips for clean, light SVGs

- Use the largest, sharpest version of the image you have; heavily compressed JPGs carry noise around edges.
- Lower **Detail** to drop specks, raise **Smoothing** for curves with fewer points.
- Fewer colours means a smaller file that is easier to edit later.
- Text in the image becomes shapes, not editable text.

## Related tools

There are dedicated pages for [PNG to SVG](/en/png-to-svg) and [JPG to SVG](/en/jpg-to-svg). Need a file for CAD, CNC or laser cutting? Use [Image to DXF](/en/image-to-dxf). To turn an SVG back into an image or a printable file, use [SVG to PNG](/en/svg-to-png) or [SVG to PDF](/en/svg-to-pdf).
