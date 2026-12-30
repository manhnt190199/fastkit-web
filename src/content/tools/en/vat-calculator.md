---
title: "VAT Calculator: add or remove VAT | FastKit"
description: "Add VAT to a net price or remove it from a gross total at 0%, 5%, 8%, 10% or any custom rate, with exact rounding and a comparison of rates."
h1: "VAT calculator"
lead: "Enter a net price to get the tax and total, or a VAT-inclusive total to split out the net price. Rates for Vietnam are preset, and any custom rate works too."
faq:
  - q: "How do I remove VAT from a total?"
    a: "Divide the total by (1 + rate). For example 1,080,000 at 8% is 1,080,000 ÷ 1.08 = 1,000,000 net and 80,000 VAT. Multiplying the total by 8% would wrongly tax the tax."
  - q: "Why is there an 8% option?"
    a: "In Vietnam the standard 10% rate has been temporarily reduced by 2 points for some goods and services under government VAT-cut policies. Check the rules in force for your items."
  - q: "How is rounding handled?"
    a: "Amounts are rounded to whole units (half up). In reverse mode VAT is the total minus the net price, so the parts always add up."
---

## How to use it

1. Choose **Net price → Total** or **Total → Net price**.
2. Enter the amount and pick a rate (0, 5, 8, 10% or other).
3. Read the breakdown, the amount in Vietnamese words and the comparison table.

## Formulas

- **VAT** = net price × rate; **total** = net × (1 + rate).
- **Net price** = total ÷ (1 + rate); VAT = total − net.

The result is an estimate for reference, not tax advice. To build a quotation with VAT and export it as PDF, use the [quote generator](/en/quote-invoice-generator).
