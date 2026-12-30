---
title: "Image to Base64 Converter (Data URL) | FastKit"
description: "Convert an image to Base64: data URL, raw Base64, CSS background, img tag with width and height, or Markdown. Copy or download as .txt, in your browser."
h1: "Image to Base64"
lead: "Embed small icons and images directly in HTML, CSS, JSON or email templates. Drop an image and copy the snippet you need."
faq:
  - q: "When should I embed an image as Base64?"
    a: "For small icons and images (a few KB) where saving an extra request matters. Base64 is about 33% larger than the file and cannot be cached separately, so larger images are better as normal files."
  - q: "Is my image uploaded?"
    a: "No. The conversion happens in your browser."
  - q: "What is the size limit?"
    a: "5 MB. Long results are shortened in the text box, but Copy and Download always use the full text."
---

## How to use

1. Choose or drop an image (up to 5 MB).
2. Pick the output: **Data URL**, **Raw Base64**, **CSS background**, **&lt;img&gt; tag** or **Markdown**.
3. Click **Copy**, or **Download .txt** for very long strings.

## Examples

- HTML: `<img src="data:image/png;base64,...">`
- CSS: `background-image: url("data:image/svg+xml;base64,...");`
- JSON for an API: put the raw Base64 in a string field.

SVG files are encoded exactly as they are. The generated `<img>` tag includes `width` and `height` to avoid layout shifts.

## Things to know

- Compress larger images first with [Compress image](/en/compress-image).
- To encode text rather than images, use [Base64 encode/decode](/en/base64-encode-decode).
