---
title: "Password Protect PDF Online Free | FastKit"
description: "Lock a PDF with a password using AES-256 encryption and optionally block printing, copying or editing. Passwords are never stored or uploaded."
h1: "Password protect a PDF"
lead: "Sending payslips, contracts or personal records? Add an open password so only people who know it can read the file."
faq:
  - q: "What is the difference between the open and owner passwords?"
    a: "The open password is required to view the document. The owner password controls permissions such as printing and copying. If you leave the owner password empty, FastKit uses a random one that is not stored, so the restrictions still apply."
  - q: "Can I recover a forgotten password?"
    a: "No. The file is genuinely encrypted and FastKit never stores your password. Keep an unprotected original."
  - q: "Are print and copy restrictions absolute?"
    a: "No. PDF readers are expected to honour them, but some ignore them. The open password, however, is real encryption."
  - q: "Is my password sent anywhere?"
    a: "No. It only exists in the page’s memory while encrypting."
---

## How to protect a PDF

1. Choose or drop your PDF.
2. Enter the **open password** twice; a strength indicator helps you choose.
3. Choose what readers may do: print, copy, edit.
4. Optionally set an **owner password** (different from the open password).
5. Click **Protect PDF**, then **Download**. Share the password through a different channel than the file.

## Choosing a strong password

AES-256 is very hard to break, so the weak point is usually a short or guessable password, which software can try at high speed. Use 12+ characters mixing letters and digits, or a long passphrase.

## Things to know

- AES-256 is the default and works in current PDF readers. Choose AES-128 only for very old software (ASCII passwords only).
- Already-protected files must be unlocked first with [Unlock PDF](/en/unlock-pdf).
- Need to hide details first? Use [Redact PDF](/en/redact-pdf).
