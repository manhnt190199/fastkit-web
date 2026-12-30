---
title: "Find and Replace Text Online – With Regex | FastKit"
description: "Find and replace words or phrases in long text with match case, whole word and regular expressions with $1 groups. Counts and highlights matches locally."
h1: "Find and replace"
lead: "Replace a word, a phrase or a complex pattern throughout your text. See how many matches there are and where they are before you copy the result."
faq:
  - q: "Does “Whole words only” work with accented letters?"
    a: "Yes. Every Unicode letter counts as part of a word, so searching “café” will not match inside “cafés”. Tools that rely on \\b often get this wrong for non-English text."
  - q: "How do I use $1, $2 groups?"
    a: "Turn on “Use regular expression” and wrap the part to keep in parentheses. For example, find (\\d+)k and replace with $1,000 to turn “50k” into “50,000”. In plain-text mode a $ is kept literally."
  - q: "Why did it say the expression ran too long?"
    a: "Nested patterns such as (a+)+ can make the engine try billions of combinations. The regex runs in a separate thread and is stopped after 3 seconds so the page never freezes. Try a simpler pattern."
  - q: "Is my text stored?"
    a: "No. Your text stays in your browser; only the option checkboxes are remembered."
---

## How to use it

1. Paste your text or open a .txt file.
2. Type what to find in **Find** and the new text in **Replace with** (leave empty to delete matches).
3. Turn on **Match case**, **Whole words only** or **Use regular expression** as needed.
4. Check the match count and highlighted preview, then copy or download. Click **Use result as input** to run another pass.

## Handy regex patterns

- `(\d{4})-(\d{2})-(\d{2})` → `$2/$3/$1`: turn 2026-12-07 into 12/07/2026.
- `\s{2,}` → a single space: collapse extra whitespace.
- To add text to every line, use [Add prefix & suffix](/en/add-prefix-suffix) instead.

## Things to keep in mind

- The highlighted preview covers the first 100,000 characters and 5,000 matches; the replaced result is always complete.
- Patterns use JavaScript regex syntax. To inspect groups in detail, try the [Regex tester](/en/regex-tester).
