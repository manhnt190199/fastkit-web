---
title: "URL Slug Generator – Vietnamese & English | FastKit"
description: "Turn titles into clean, SEO-friendly URL slugs: strips Vietnamese accents, lowercases, hyphens or underscores, trims at word boundaries, bulk mode."
h1: "URL slug generator"
lead: "Paste one title per line and get tidy slugs like how-to-make-pho-at-home instantly. Works with Vietnamese and English, can drop stop words and respects a maximum length."
faq:
  - q: "What is a URL slug?"
    a: "It is the readable last part of a page address, such as /how-to-make-pho. Short, lowercase slugs with hyphens tell readers and search engines what the page is about."
  - q: "Hyphens or underscores?"
    a: "Use hyphens for URLs — search engines treat them as word separators. Underscores suit variable names, file names or database keys."
  - q: "What does removing stop words do?"
    a: "It drops low-meaning words such as the, of, and, plus common Vietnamese ones like và, của, các. Matching happens before accents are removed, so a word like “cá” (fish) is never mistaken for “các”."
  - q: "Will the length limit cut a word in half?"
    a: "No. The slug is cut at the last separator before the limit. Only a single word longer than the limit is cut hard."
---

## How to use it

1. Paste one or more titles, **one per line**.
2. Choose a separator, an optional maximum length (0 means no limit) and whether to remove stop words.
3. Slugs update as you type, one per line. Copy them or download a .txt file.

Your titles are processed in the browser and never sent anywhere.

## What the generator does

- Removes Vietnamese and other Latin diacritics, turns đ into d and lowercases everything.
- Replaces anything that is not a letter or digit — punctuation, symbols, emoji, spaces — with a single separator, and trims separators from both ends.
- Accepts both precomposed and decomposed Unicode text.

## Tips for SEO-friendly slugs

- Aim for 3–6 meaningful words that include the main keyword; 50–60 characters is plenty for most articles.
- Leave dates and numbering out of slugs for content you plan to update.
- Avoid changing a published slug; if you must, set up a 301 redirect from the old address.
- Need to percent-encode query parameters? Use [URL encode/decode](/en/url-encode-decode). Just want plain text? Use [Remove Vietnamese accents](/en/remove-vietnamese-accents).
