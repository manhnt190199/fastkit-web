---
title: "Roman Numeral Converter (1–3999) | FastKit"
description: "Convert numbers to Roman numerals and Roman numerals back to numbers, from 1 to 3999, with a step-by-step breakdown and strict validation."
h1: "Roman numeral converter"
lead: "Type a number or a Roman numeral. The direction is detected automatically and you get the result plus a breakdown of every part."
faq:
  - q: "What is the largest Roman numeral?"
    a: "With the seven standard symbols I, V, X, L, C, D and M, the largest number you can write is MMMCMXCIX = 3999. Larger numbers need an overline (×1000), which is not part of the standard notation."
  - q: "Why are IIII or IC rejected?"
    a: "In standard notation a symbol repeats at most three times (4 is IV), and only I can precede V and X, X can precede L and C, and C can precede D and M. So 99 is XCIX, not IC."
  - q: "Is there a zero or negative number?"
    a: "No. Roman numerals have no symbol for zero or negative numbers, so the tool accepts whole numbers from 1 to 3999."
  - q: "Can I type lowercase letters?"
    a: "Yes. Input is case-insensitive and surrounding spaces are ignored."
---

## How to use it

1. Type a number (e.g. **2026**) or a Roman numeral (e.g. **MCMXCIV**).
2. The tool detects the direction and shows the result instantly.
3. Check the **Breakdown** to see which symbols make up the number, then click **Copy**.

## How Roman numerals work

There are seven symbols: I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. They are written from largest to smallest and added up, so VIII = 5 + 1 + 1 + 1 = 8.

When a smaller symbol comes **before** a larger one, it is subtracted. Only six subtractive pairs are valid: IV (4), IX (9), XL (40), XC (90), CD (400) and CM (900). That is why 1994 is M + CM + XC + IV = MCMXCIV.

## Things to keep in mind

- Validation is strict: only the single standard form is accepted, so the IIII seen on some clock faces is flagged.
- Numbers may include thousands separators (e.g. 1,994).
- Need other number systems? Try the [Number base converter](/en/number-base-converter).
