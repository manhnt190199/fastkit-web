---
title: "Sort Lines Online – Alphabetical, Natural, Shuffle | FastKit"
description: "Sort lines A→Z or Z→A with proper accent-aware ordering, natural number order, by length, reverse or shuffle. Remove duplicates and empty lines too."
h1: "Sort lines"
lead: "Paste a list of names, products or codes and sort it alphabetically, numerically, by length, in reverse, or shuffle it randomly."
faq:
  - q: "How are accented letters sorted?"
    a: "The tool uses the browser’s Vietnamese collation rules, so accented letters sit next to their base letter (a < ă < â < b … d < đ) instead of being pushed after “z” as in a plain character-code sort."
  - q: "What is natural sort?"
    a: "Numbers inside each line are compared by value, so “file2” comes before “file10”. A plain A→Z sort compares character by character and puts “file10” first."
  - q: "Is the shuffle really random?"
    a: "Yes. It uses the Fisher–Yates algorithm with cryptographic random numbers from crypto.getRandomValues, so every order is equally likely. Click “Shuffle again” for a new order."
  - q: "Is my list uploaded?"
    a: "No. Sorting runs entirely in your browser."
---

## How to use it

1. Paste your list, one item per line.
2. Choose **A → Z**, **Natural**, **Length**, **Reverse order** or **Shuffle**.
3. For the first three, pick **Ascending** or **Descending**.
4. Optionally turn on **Case-insensitive**, **Remove duplicates**, **Remove empty lines** and **Trim spaces**.
5. Copy or download the result.

## Which mode to use

- **A → Z** for names, cities and keywords.
- **Natural** for file names or product codes with numbers (SP1, SP2, SP10).
- **Length** to find the shortest or longest lines.
- **Shuffle** for draws, random groups or presentation order.

## Things to keep in mind

- With case-insensitive on, “Hanoi” and “hanoi” count as duplicates and the first one is kept.
- Want numbers in front of each line after sorting? Use [Add prefix & suffix](/en/add-prefix-suffix).
