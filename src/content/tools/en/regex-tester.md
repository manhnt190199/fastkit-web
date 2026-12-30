---
title: "Regex Tester – Test JavaScript Regular Expressions | FastKit"
description: "Test JavaScript regular expressions: highlighted matches, index, groups and named groups, replacement preview with $1. Runs safely without freezing."
h1: "Regex tester"
lead: "Type a pattern and some test text to see every match, its position and each group’s value. Includes a replacement preview and a quick syntax reference."
faq:
  - q: "Which regex flavour does it use?"
    a: "Your browser’s JavaScript RegExp, including named groups, lookahead, lookbehind and \\p{L} with the u flag. Results are exactly what your JavaScript code would get."
  - q: "Why was my regex stopped after a few seconds?"
    a: "Some patterns such as (a+)+$ can run almost forever on certain inputs (catastrophic backtracking). The tool runs the regex in a separate Web Worker and stops it after 3 seconds so the page never freezes. Try a more specific pattern."
  - q: "Is my test data sent anywhere?"
    a: "No. The pattern and text are processed in your browser and never uploaded."
---

## How to use it

1. Type the pattern into **Regular expression**, without the surrounding `/` slashes.
2. Pick the **Flags**: g (global), i (ignore case), m (multiline ^ $), s (dot matches newline), u (Unicode), y (sticky), d (group indices).
3. Paste your **Test text**. Matches are highlighted, counted and listed with index, matched text and group values.
4. Turn on **Preview replacement** and enter a replacement using `$1`, `$<name>` or `$&` to see the result, then copy or download it.

## Handy patterns

- A dd/mm/yyyy date: `(\d{2})/(\d{2})/(\d{4})`; replace with `$3-$2-$1` to get yyyy-mm-dd.
- Repeated spaces: ` {2,}`.
- Any letter in any language (with the u flag): `\p{L}+`.

## Things to keep in mind

- The list shows the first 200 matches and highlighting covers the first 100,000 characters; the count is always complete.
- Without the g flag only the first match is returned.
- Just need to replace text in a long document? Use [Find and replace](/en/find-and-replace).
