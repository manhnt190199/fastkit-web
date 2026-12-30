---
title: "Number Base Converter – Binary, Hex, Octal | FastKit"
description: "Convert numbers between binary, octal, decimal, hex and any base from 2 to 36. Handles negative and huge numbers, plus 8/16/32/64-bit two's complement."
h1: "Number base converter"
lead: "Type a number in any base and instantly see it in base 2, 8, 10, 16 and a custom base, plus its two's complement bit pattern for 8, 16, 32 and 64-bit integers."
faq:
  - q: "Can it convert very large numbers?"
    a: "Yes. It uses arbitrary-precision integers (BigInt), so numbers with hundreds of digits stay exact instead of being rounded like floating-point values."
  - q: "What is two's complement?"
    a: "It is how computers store signed integers: a negative number is stored as 2^n minus its absolute value. For example, −1 in 8 bits is 11111111 (FF). The table shows the bit pattern and both its signed and unsigned readings."
  - q: "Can I type 0x or 0b prefixes?"
    a: "Yes, with the matching base selected: 0x for base 16, 0b for base 2, 0o for base 8. Spaces and underscores between digits are ignored, so 1010_1010 and FF FF both work."
---

## How to use it

1. Type a number in **Number to convert**, optionally with a leading `-`.
2. Choose the **Input base**: 2, 8, 10, 16 or **Other** (2–36).
3. Read the binary, octal, decimal, hex and **Custom base** results and copy any of them.
4. Turn on **Group digits** for readability. Copy always gives the plain number without separators.

## Reading the two's complement table

For each width (8, 16, 32, 64 bits) you get the bit pattern, its hex form and two readings. Typing `200` shows `1100 1000` in 8 bits: 200 unsigned, −56 signed. Typing `-1` shows `FF`, `FFFF`, `FFFFFFFF`… Widths that cannot hold the number are marked.

Tip: to find the signed value of a hex pattern like `FFFE`, choose base 16, type it and read the **Signed** column for 16 bits (−2).

## Things to keep in mind

- Integers only; fractions are not supported.
- Input is limited to 4,096 digits.
- Need Roman numerals instead? Try the [Roman numeral converter](/en/roman-numeral-converter).
