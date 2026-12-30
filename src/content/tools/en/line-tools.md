---
title: "Add Prefix & Suffix to Lines, Number Lines | FastKit"
description: "Add a prefix or suffix to every line, number lines, join lines with commas and quotes for SQL IN lists, or split text into lines. Free, runs locally."
h1: "Add prefix & suffix, join and split lines"
lead: "Add the same text to the start or end of each line, number lines 1, 2, 3…, turn a list into ('a', 'b', 'c'), or split comma-separated text into lines."
faq:
  - q: "How do I build a list for SQL IN?"
    a: "Paste one value per line, choose “Join lines” and click the “SQL IN” preset. You get ('Ann', 'Bob', 'O''Brien'): each value in single quotes with inner quotes doubled, as SQL expects."
  - q: "How do I format line numbers?"
    a: "The “Number format” box uses {n} as the placeholder, e.g. “{n}. ” for 1. 2. 3., “[{n}] ” for [1] [2], or “Step {n}: ”. You can set the start number and pad with zeros (01, 02… 10)."
  - q: "How do I use a newline or tab as separator?"
    a: "Type \\n for a new line or \\t for a tab in the separator box. For example, split by \\t to turn a row copied from a spreadsheet into separate lines."
  - q: "Is my text stored?"
    a: "No. Everything runs on your device; only options like the prefix and separator are remembered."
---

## How to use it

1. Paste your text, one item per line.
2. Choose an action:
   - **Add prefix / suffix**: type what goes before and after each line, and turn on **Number lines** if needed.
   - **Join lines**: pick a separator, a quote style for each item and text before/after the result.
   - **Split into lines**: enter the separator, such as a comma.
3. The result updates instantly; copy it or download a .txt file.

## Common uses

- Add `- ` to make a bulleted list.
- Append `@example.com` to a list of user names.
- Join order IDs into `('A01', 'A02')` for a `WHERE id IN …` query.

## Things to keep in mind

- “Skip empty lines” keeps blank lines untouched and unnumbered.
- Double-check generated SQL before running it on a real database. To tidy the whole query, use the [SQL formatter](/en/sql-formatter).
