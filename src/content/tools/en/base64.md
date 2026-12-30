---
title: "Base64 Encode & Decode Online – Text and Files | FastKit"
description: "Encode and decode Base64 with full UTF-8 support, URL-safe and no-padding options. Convert files to Base64 or Data URLs and back. Free, runs locally."
h1: "Base64 encode and decode"
lead: "Convert text or files to Base64 and back, right in your browser. Unicode text, accents and emoji are encoded correctly as UTF-8."
faq:
  - q: "Why do some Base64 tools break on accents or emoji?"
    a: "The browser’s built-in btoa only accepts Latin-1 characters, so it fails or produces wrong output for most Unicode text. FastKit converts text to UTF-8 bytes first, so “é”, “đ” or “😀” always round-trip correctly."
  - q: "What is URL-safe Base64?"
    a: "A variant that uses “-” and “_” instead of “+” and “/”, usually without trailing “=”, so the string can sit in a URL, file name or JWT. When decoding, the tool accepts both alphabets with or without padding."
  - q: "Is decoding Base64 to a file safe?"
    a: "The file type is detected from the signature bytes at the start of the data to pick the right extension, and only PNG, JPG, WebP and GIF images are previewed. Anything else, including SVG and HTML, can only be downloaded and is never rendered on the page."
  - q: "Are my files uploaded?"
    a: "No. Files are read and encoded on your device and never sent anywhere. Each file can be up to 10 MB so your browser stays responsive."
  - q: "Why does it say the data is not UTF-8 text?"
    a: "The Base64 is valid, but what is inside is binary data such as an image or PDF. Switch to the “File” tab and use “Base64 → File” to download it."
---

## How to use it

### Text tab

1. Choose **Encode** or **Decode**.
2. When encoding, optionally turn on **URL-safe** and **Remove trailing =**.
3. Paste your input and the result appears instantly. When decoding, spaces and line breaks are ignored, and a `data:...;base64,` prefix is accepted too.
4. Click **Use result as input** to flip direction and double-check.

### File tab

- **File → Base64**: pick any file up to 10 MB and get plain Base64 or a ready-to-use Data URL with the detected MIME type.
- **Base64 → File**: paste a string, click **Decode to file**, see the detected type and size, then download it.

## What Base64 is good for

- Embedding small images or icons in CSS, HTML or emails as Data URLs.
- Sending binary data through JSON, APIs or environment variables that only accept text.
- Inspecting the payload of a JWT or an encoded config value.

## Things to keep in mind

- **Base64 is not encryption.** Anyone can decode it, so never use it to hide passwords.
- Encoded data is about 33% larger than the original.
- Very long results are only partly shown in the box, but Copy and Download always use the full text.
- Need to escape special characters in a link instead? Use [URL encode/decode](/en/url-encode-decode).
