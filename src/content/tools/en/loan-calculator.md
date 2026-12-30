---
title: "Loan Calculator with Repayment Schedule | FastKit"
description: "Work out monthly loan payments with declining-balance or equal (annuity) repayments, an optional promotional rate, and a schedule you can export to CSV."
h1: "Loan calculator and repayment schedule"
lead: "Enter the loan amount, term and interest rate to see the monthly payment, total interest and a month-by-month schedule. Supports a promotional rate for the first months followed by a floating rate."
faq:
  - q: "What is the difference between declining balance and equal payments?"
    a: "Declining balance repays the same principal every month plus interest on what is left, so payments start high and fall. Equal (annuity) payments keep principal + interest constant; at the same rate the total interest is slightly higher because principal is repaid more slowly at first."
  - q: "How is the promotional rate applied?"
    a: "Interest uses the promotional rate during the promotional months and the floating rate afterwards. For equal payments, the monthly amount is recalculated for the remaining balance and months when the rate changes."
  - q: "Why does my bank's schedule differ?"
    a: "This tool uses balance × annual rate ÷ 12 per month. Banks may count actual days ÷ 365, add fees or loan insurance, and reset floating rates periodically."
---

## How to use it

1. Enter the **loan amount**, the **term** in years or months and the **annual interest rate**.
2. Choose **declining balance** or **equal monthly payments**.
3. Tick the promotional option to add a lower rate for the first months; the main rate then applies afterwards.
4. Review the first payment, total interest and the full schedule, and download it as CSV.

## The formulas

- **Monthly interest** = opening balance × annual rate ÷ 12, rounded to the dong.
- **Declining balance**: principal per month = loan ÷ months; the last month absorbs rounding so principal adds up exactly.
- **Equal payments**: A = P × i ÷ (1 − (1 + i)^−n), where i is the monthly rate and n the remaining months.

Example: 100 million VND over 12 months at 12% a year with equal payments costs about 8,884,879 VND a month.

## Notes

Results are **estimates** for comparing options, not a loan offer or financial advice. Compare with the [savings interest calculator](/en/savings-interest-calculator) or check take-home pay with the [salary calculator](/en/vietnam-salary-calculator).
