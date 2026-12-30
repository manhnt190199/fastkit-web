---
title: "SMS Character Counter – GSM-7 and Unicode | FastKit"
description: "Count SMS characters and segments, detect GSM-7 (160) vs UCS-2 Unicode (70), see which characters force Unicode and get an unaccented version."
h1: "SMS character counter"
lead: "See how long your text message is, how many segments it will be split into, and which characters push it into the costlier Unicode encoding."
faq:
  - q: "Why does one accented letter cut my SMS to 70 characters?"
    a: "Plain messages use the 7-bit GSM alphabet, so a single SMS fits 160 characters. One character outside it, such as many Vietnamese accented letters, switches the whole message to 16-bit UCS-2, which fits only 70."
  - q: "Why 153 or 67 characters per part?"
    a: "Multipart messages reserve space in each part for a header (UDH) so the phone can reassemble them in order. It takes 7 GSM characters or 3 UCS-2 characters."
  - q: "Which characters count as two?"
    a: "The GSM extension characters ^ { } [ ] ~ \\ | and €. Each needs an escape character in front of it."
  - q: "How are emoji counted?"
    a: "Emoji force UCS-2 and usually take 2 units (a UTF-16 surrogate pair), so a 70-unit message holds about 35 emoji."
---

## How to use it

1. Type or paste your message.
2. See the **encoding**, characters, billable units, **segments** and what is left in the last segment, updated as you type.
3. If the message is UCS-2, the characters responsible are listed and highlighted.
4. Turn on **Show a version without Vietnamese accents** to get a plain copy with its own count and a Copy button.

## GSM-7 vs UCS-2

| Encoding | Single SMS | Per part (multipart) |
|---|---|---|
| GSM-7 | 160 characters | 153 characters |
| UCS-2 (Unicode) | 70 characters | 67 characters |

## Things to keep in mind

- A two-unit character is never split across parts, so the segment count can be higher than simple division suggests.
- Carriers and bulk SMS providers may substitute characters or bill differently, so treat the result as a guide.
- Counting words for an article instead? Use the [Word counter](/en/word-counter).
