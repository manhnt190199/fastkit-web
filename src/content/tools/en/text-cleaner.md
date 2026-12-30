---
title: "Text Cleaner – Remove Extra Spaces & Blank Lines | FastKit"
description: "Remove extra spaces, blank lines and hidden zero-width characters, fix spaces before punctuation and normalize Unicode. Free and runs in your browser."
h1: "Text cleaner"
lead: "Tidy up text pasted from PDFs, Word, web pages or chats: collapse spaces, drop blank lines, strip hidden characters and normalize accents with a few checkboxes."
faq:
  - q: "What are zero-width characters?"
    a: "Characters such as the zero-width space, BOM or soft hyphen. They are invisible but still part of the text, so they break searching, comparing and character counts. They often sneak in when copying from web pages, PDFs or social media."
  - q: "Why normalize to Unicode NFC?"
    a: "An accented letter like “é” can be stored as one precomposed character or as “e” plus a combining mark. Both look the same but compare as different strings. NFC merges them into the precomposed form so search, sort and counts are reliable."
  - q: "Are tabs removed?"
    a: "A single tab is kept. With “Collapse multiple spaces” on, only runs of two or more whitespace characters (spaces, tabs, non-breaking spaces) become a single space."
  - q: "Is my text uploaded?"
    a: "No. All cleaning happens in your browser. Only your checkbox choices are remembered, never the text."
---

## How to use it

1. Paste your text or open a .txt file.
2. Pick the clean-up steps. Safe defaults are already on: collapse spaces, trim lines, collapse blank lines, remove hidden characters and NFC normalization.
3. The result appears instantly with a summary of what was removed. Click **Copy** or **Download .txt**.

## What each option does

- **Collapse spaces**: “Hello    world” → “Hello world”.
- **Remove spaces before punctuation**: “Hello , world !” → “Hello, world!”, and spaces right after an opening bracket.
- **Straight quotes and hyphens**: handy when moving text from Word into code, CSV files or ASCII-only systems.
- **Collapse blank lines** keeps one empty line between paragraphs; **Remove all blank lines** joins them.

## Things to keep in mind

- Steps always run in the same order: hidden characters → Unicode → punctuation → spaces → blank lines.
- Straightening quotes may not suit text meant for print.
- Need to drop repeated lines? Use [Remove duplicate lines](/en/remove-duplicate-lines), then count words with the [Word counter](/en/word-counter).
