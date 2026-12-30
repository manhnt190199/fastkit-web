---
title: "Free Barcode Generator: EAN-13, Code 128 | FastKit"
description: "Create EAN-13, EAN-8, UPC-A, Code 128 and Code 39 barcodes with automatic check digits. Adjust bar width and height, then download SVG or PNG."
h1: "Barcode generator"
lead: "Enter a number or text, choose a symbology and download the barcode for product labels, inventory tags or library cards. EAN and UPC check digits are calculated and verified for you."
faq:
  - q: "Where do I get an EAN product number?"
    a: "EAN/UPC numbers for retail products are assigned by GS1 to your company. This tool only draws the barcode for a number you already have."
  - q: "Code 128 or Code 39?"
    a: "Code 128 handles upper and lower case, digits and symbols and is more compact. Code 39 only supports uppercase letters, digits and a few symbols, but older scanners widely support it."
  - q: "Why does it say the check digit is wrong?"
    a: "The last digit of an EAN or UPC is calculated from the others. If it doesn't match, the number was probably mistyped. Enter one digit fewer to have it calculated."
---

## How to use it

1. Choose **EAN-13**, **EAN-8**, **UPC-A**, **Code 128** or **Code 39**.
2. Enter the data. For EAN/UPC, leave out the last digit to get the check digit added.
3. Adjust bar width and height, and toggle the human-readable text.
4. Download a **PNG** or an **SVG**.

## Check digits

- **EAN/UPC**: from the right (excluding the check digit), multiply digits alternately by 3 and 1 and add them up to S; the check digit is (10 − S mod 10) mod 10. Example: 400638133393 → 4006381333931.
- **Code 128**: (start value + Σ symbol value × position) mod 103. Long digit runs use code set C automatically.
- **Code 39**: optional mod 43 check character, always framed by `*`.

## Notes

Keep the quiet zones, print dark bars on white, and test with a real scanner before printing in bulk. Need a QR code instead? Use the [QR code generator](/en/qr-code-generator).
