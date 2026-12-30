---
title: "Extract Emails, URLs & Phone Numbers from Text | FastKit"
description: "Extract emails, Vietnamese mobile numbers, URLs, hashtags, @mentions and numbers from any text. Remove duplicates, then copy or download each list."
h1: "Extract emails, URLs and phone numbers"
lead: "Paste comments, customer lists or page content and get separate lists of emails, phone numbers, links, hashtags and @mentions."
faq:
  - q: "Which phone numbers are recognized?"
    a: "Vietnamese mobile numbers: 10 digits starting with 03, 05, 07, 08 or 09, or the +84 / 84 forms instead of the leading 0. Digits may be grouped with spaces, dots or hyphens, e.g. 0912 345 678 or +84 912-345-678."
  - q: "What does “Normalize phone numbers” do?"
    a: "It rewrites every format as 10 digits starting with 0, so +84 912 345 678 becomes 0912345678. When removing duplicates, different spellings of the same number always count as one."
  - q: "Are hashtags with accents supported?"
    a: "Yes. Hashtags and @mentions may contain any Unicode letters. Hashtags made only of digits, such as #2026, are skipped."
  - q: "Is my data uploaded?"
    a: "No. Extraction runs in your browser and nothing is sent to a server."
---

## How to use it

1. Paste your text or open a .txt file.
2. Choose which lists to show: **Emails**, **Vietnamese mobile numbers**, **Links**, **Numbers**, **Hashtags**, **@mentions**.
3. Keep **Remove duplicates** on (default) and optionally **Normalize phone numbers**.
4. Each list has its own **Copy** and **Download .txt** button, one item per line.

## How items are detected

- **Emails**: `name@domain.tld`, without a trailing sentence dot.
- **Links**: starting with `http://`, `https://` or `www.`, with trailing punctuation and unbalanced brackets removed.
- **Numbers**: kept as written, such as 1.250.000 or 3,5.

## Things to keep in mind

- Detection is pattern-based, so unusual formats may be missed and some digit runs may look like phone numbers. Review the lists before using them.
- Only process data you are allowed to handle, and follow applicable privacy rules.
- Need the list sorted? Use [Sort lines](/en/sort-lines).
