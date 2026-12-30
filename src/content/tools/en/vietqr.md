---
title: "VietQR Generator – Bank Transfer QR Code | FastKit"
description: "Create VietQR bank transfer QR codes for Vietnamese banks, with an optional amount and note. Download a printable PNG. Your account data stays local."
h1: "VietQR bank transfer QR generator"
lead: "Pick a bank, enter the account number and optionally an amount and note — a VietQR code appears instantly for payers to scan with any Vietnamese banking app. Download a PNG with the details printed underneath."
faq:
  - q: "What is VietQR?"
    a: "VietQR is the national QR standard for instant 24/7 bank transfers, built by NAPAS and Vietnamese banks on the international EMVCo specification. One code can be scanned by almost every banking app and several e-wallets."
  - q: "Does the QR code contain the account holder’s name?"
    a: "No. It only holds the bank identifier (BIN), account number, amount and note. The payer’s bank looks up and displays the name. The name you type here is only printed on the downloaded image."
  - q: "Why are accents removed from the transfer note?"
    a: "Many banking apps reject accented or special characters in transfer notes, and the QR data must be plain ASCII for its checksum (CRC) to be valid. The tool strips them automatically and limits the note to 50 characters."
  - q: "Do the codes expire?"
    a: "No. They are static codes tied to the account; a code with a preset amount can be reused. Create a new code to change the amount or note."
  - q: "Is my account number stored or uploaded?"
    a: "No. The QR code is generated in your browser and nothing is saved after you close the page."
---

## How to use it

1. Search for the bank or e-wallet (no accents needed, e.g. “vietcom”, “mb”) and select it.
2. Enter the account number (6–19 digits), or switch to **Card number** for a domestic ATM card.
3. Optionally add an amount and a note so the payer does not have to type them. Without an amount the payer enters it.
4. The QR code appears next to the form. Press **Download PNG** for an image showing the bank, account number, holder name and amount.

## What is inside a VietQR code

The code stores a string of fields, each made of an ID, a two-digit length and a value. Open **Raw data inside the QR code** to inspect it:

| Field | Meaning |
|---|---|
| 00, 01 | Format version and type: 11 = static, 12 = with a preset amount |
| 38 | NAPAS identifier (A000000727), bank BIN, account number, transfer-to-account or card service |
| 53, 54 | Currency (704 = VND) and amount |
| 58, 62 | Country (VN) and transfer note |
| 63 | CRC16 checksum that detects corrupted data |

## Staying safe with payment QR codes

- **Always check the recipient name** shown in your banking app before confirming, because the QR code itself carries no name.
- If you display a code at a counter, check now and then that nobody has stuck a different code over it.
- Never scan unexpected QR codes sent with offers to “receive money”, refunds or prizes.
- The bank list uses names only, no logos; if your bank has been renamed, search by its old name or BIN.
