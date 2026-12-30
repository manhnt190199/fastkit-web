---
title: "Free QR Code Generator: URL, Wi-Fi, vCard | FastKit"
description: "Make QR codes for links, text, Wi-Fi, vCard contacts, email, SMS and phone numbers. Set colours, error correction and margin; download PNG or SVG."
h1: "QR code generator"
lead: "Pick a content type, fill in the details and get a QR code for flyers, business cards, tables or shop windows. Download a PNG or a crisp, scalable SVG."
faq:
  - q: "Do these QR codes expire?"
    a: "No. They are static codes: the content is stored in the code itself, with no redirect server, so they never expire and scans are not tracked."
  - q: "Is a Wi-Fi QR code safe?"
    a: "The Wi-Fi password is stored as plain text in the code, so anyone who scans it can read it. Only display it where you are happy to share the password, such as a guest network."
  - q: "Which error correction level should I use?"
    a: "M suits most uses. Choose Q or H if the code may get dirty or scratched; higher levels make denser codes, so print them larger."
---

## How to use it

1. Choose **Link**, **Text**, **Wi-Fi**, **Contact**, **Email**, **SMS** or **Phone**.
2. Enter the content. Links without "https://" get it added automatically.
3. Adjust error correction, PNG size, colours and the quiet zone.
4. Download a **PNG** for screens or an **SVG** for large prints.

## Data formats

- **Wi-Fi**: `WIFI:T:WPA;S:name;P:password;;` with `\ ; , : "` escaped by a backslash.
- **Contact**: vCard 3.0, which phones can save straight to the address book.
- **Email** uses `mailto:` with an encoded subject and body; **SMS** uses `SMSTO:`; **Phone** uses `tel:`.

## Notes

- Test-scan with a few phones before printing in bulk, and keep a dark code on a light background with a quiet zone of at least 4 modules.
- For Vietnamese bank transfers, use the [VietQR generator](/en/vietqr-generator). For product barcodes, see the [barcode generator](/en/barcode-generator).
