---
title: "Color Converter – HEX, RGB, HSL, CMYK & Contrast | FastKit"
description: "Convert colors between HEX, RGB, HSL, HSV and CMYK, pick colors visually and check text/background contrast against WCAG AA and AAA. Free and private."
h1: "Color converter and contrast checker"
lead: "Enter a color in any format to get HEX, RGB, HSL, HSV and CMYK at once. Check whether text on a background is readable enough under WCAG."
faq:
  - q: "Which input formats are accepted?"
    a: "HEX with 3, 4, 6 or 8 digits, rgb()/rgba(), hsl()/hsla(), hsv(), cmyk(), basic CSS color names such as red or navy, or three numbers like “255, 102, 0” read as RGB. You can also use the color picker."
  - q: "What contrast ratio passes?"
    a: "Under WCAG 2, normal text needs at least 4.5 : 1 for AA and 7 : 1 for AAA. Large text (24px and up, or about 18.7px bold) needs 3 : 1 for AA and 4.5 : 1 for AAA."
  - q: "Can I use the CMYK values for print?"
    a: "They come from a simple RGB formula and are good for reference. Real printed color depends on color profiles, the printer and paper, so check with your print shop for important jobs."
---

## How to use it

1. Type a color into **Color code** or use **Pick a color**.
2. See the swatch and its HEX, RGB, HSL, HSV and CMYK values; copy the one you need.
3. In **Contrast checker**, set **Text color** and **Background color** (or reuse the color above). You get the ratio, pass/fail results and a live sample.

## How the color models differ

- **HEX** and **RGB** describe red, green and blue amounts (0–255) and are standard in CSS.
- **HSL** uses hue (0–360°), saturation and lightness — handy for making a color lighter or softer.
- **HSV/HSB** is similar and common in graphics software.
- **CMYK** describes the four inks: cyan, magenta, yellow and black.

Contrast is computed from the relative luminance of both colors with the WCAG 2 formula, from 1 : 1 (identical) to 21 : 1 (black on white).

## Things to keep in mind

- Alpha is kept in 8-digit HEX, rgba() and hsla() but ignored for contrast.
- The ratio is rounded down to two decimals before comparing, so 4.499 does not pass 4.5.
- Need hex numbers in decimal? Use the [Number base converter](/en/number-base-converter).
