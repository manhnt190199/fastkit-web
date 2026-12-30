---
title: "Free Quote & Receipt Generator (PDF) | FastKit"
description: "Create quotations and sales receipts with discounts and VAT, save drafts in your browser and export a clean A4 PDF. Free, no sign-up, nothing uploaded."
h1: "Quotation & receipt generator"
lead: "Enter your business, the customer and the line items. The tool calculates amounts, discounts and VAT, and exports an A4 PDF you can send or print."
faq:
  - q: "Is this a legal VAT invoice?"
    a: "No. The documents are quotations and receipts for internal or informational use. In Vietnam, VAT invoices must be e-invoices issued under Decree 123/2020/ND-CP through registered software."
  - q: "Is my data uploaded?"
    a: "No. Calculations and PDF creation run in your browser. The current document and your drafts are stored only in your browser's localStorage."
  - q: "Why is my logo missing after reopening a draft?"
    a: "Logos are kept only in the open page and are not saved in drafts. Choose the PNG or JPEG file again (up to 1 MB)."
  - q: "How is rounding handled?"
    a: "Line amounts, discounts and VAT are each rounded to the nearest whole dong, and the total is the sum of those rounded figures."
---

## How to use it

1. Choose **Quotation**, **Receipt** or **Sales receipt**, then enter a document number and date.
2. Fill in your details (optionally add a logo) and the customer's.
3. Add line items: description, unit, quantity, unit price and discount %.
4. Pick a VAT rate (0, 5, 8, 10%, other, or none) and add notes or terms.
5. Click **Download PDF (A4)** or **Print**. Use **Save draft** to reuse the document later.

## The formula

- **Line amount** = round(quantity × unit price) − round(that amount × discount %).
- **Subtotal** = sum of line amounts; **VAT** = round(subtotal × rate); **Total** = subtotal + VAT.

## Notes

- Documents created here are not e-invoices under Vietnam's Decree 123/2020/ND-CP.
- Long lists flow onto new pages with the table header repeated. Amounts are in VND.
- Need to remove VAT from a total? Try the [VAT calculator](/en/vat-calculator).
