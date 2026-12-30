---
title: "Image to DXF Converter for CNC and Laser | FastKit"
description: "Convert JPG and PNG logos or drawings into DXF files in millimetres for CAD, laser cutters and CNC. Set threshold, speck removal and size. No upload."
h1: "Image to DXF converter"
lead: "Separate the shape from the background, trace it into closed outlines and export a DXF file at the exact size in millimetres you choose — ready to open in CAD software or your cutting machine's software."
faq:
  - q: "Which software can open the DXF file?"
    a: "The file uses the text-based DXF R12 format, a long-established version that most CAD/CAM software reads, such as AutoCAD, LibreCAD and Inkscape. Open it in your own software and check the size before cutting for real."
  - q: "What units and origin does the file use?"
    a: "Units are millimetres. You set the width or height of the traced shape (excluding empty space around it) and the other side follows the proportions. The origin (0,0) is at the bottom-left corner of the shape."
  - q: "Why does the file only contain outlines, no colours?"
    a: "Cutting machines need contours: each dark area becomes one closed outline, and holes (like inside an O or A) are separate outlines. Colour means nothing to a blade or laser, so it isn't written."
  - q: "Are curves kept accurately?"
    a: "Curves are split into many short straight segments (polylines) that closely follow the traced shape. Final accuracy depends mostly on how sharp and large the source image is."
  - q: "Can I convert colour images?"
    a: "Yes. The image is split into light and dark areas by the threshold, and the quick preview shows exactly what will become outlines. For light shapes on a dark background, turn on Invert."
  - q: "Is my image uploaded?"
    a: "No. Thresholding, tracing and writing the DXF all happen in your browser."
---

## How to convert an image to DXF

1. Drop a JPG or PNG (logo, lettering, drawing) into the box above.
2. Move the **Light/dark threshold** until the quick preview shows solid black shapes on a clean white background. For light shapes on dark, turn on **Invert**.
3. Raise **Remove specks** if dust remains, and adjust **Smoothing** for the curves.
4. Choose whether to set the size by **width** or **height**, and enter millimetres.
5. Click **Create DXF**, check the outlines on the right, then **Download DXF**.

## Preparing a good image for cutting

- High contrast works best: black artwork on white.
- Scan or photograph straight on, with even light and no shadows or paper folds.
- The larger the image, the closer the outlines follow the real shape.
- Multi-colour logos: everything darker than the threshold merges into one shape. To keep parts separate, prepare one image per part.

## Before you cut

- Double-check the size in your CAD/CAM software before running the machine.
- The file has no kerf or tool-radius compensation — set that in your CAM software.
- Details smaller than the tool diameter or laser beam width can't be cut.
- Text in the image becomes outlines, not editable text.

There are dedicated pages for [JPG to DXF](/en/jpg-to-dxf) and [PNG to DXF](/en/png-to-dxf). For multi-colour vectors for design or print: [Image to SVG](/en/image-to-svg).
