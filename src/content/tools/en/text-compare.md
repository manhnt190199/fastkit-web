---
title: "Text Compare – Online Diff Checker | FastKit"
description: "Compare two texts and highlight added, removed and changed lines down to the word. Side-by-side or unified view, ignore case or spaces. Free, private."
h1: "Text compare (diff checker)"
lead: "Paste two versions of a text to see exactly which lines were added, removed or changed, with word-level highlights. Both texts stay in your browser."
faq:
  - q: "Does it compare by line or by word?"
    a: "Both. It first finds added, removed and changed lines, then compares changed lines word by word. Removed words are struck through on a red background and added words are underlined on a green background."
  - q: "Can I use it if I can’t tell red from green?"
    a: "Yes. Removed lines always carry a “−” sign and added lines a “+” sign, and changed words are struck through or underlined, so color is never the only cue."
  - q: "How large can the texts be?"
    a: "Up to 20,000 lines per side. Large texts are compared in a background thread (Web Worker) when you press “Compare”, so the page stays responsive. If two versions are extremely different, some sections are compared approximately and the tool tells you so."
  - q: "Are my texts uploaded?"
    a: "No. The diff algorithm runs entirely in your browser. Nothing is sent to a server or stored, even when you open .txt files."
  - q: "Can I ignore whitespace or capitalization?"
    a: "Yes. “Ignore whitespace differences” treats extra spaces and indentation as equal, and “Ignore case differences” treats “Hello” and “HELLO” as the same line."
---

## How to compare two texts

1. Paste the old version into **Original text** and the new version into **Changed text**, or open a .txt file for each.
2. The summary shows how many lines were added, removed, changed and left unchanged.
3. Switch between **Side by side** (two columns that stack into one on phones) and **Unified** (old line directly above new line).
4. Pasted them the wrong way round? Click **Swap texts**.
5. Use **Copy result** or **Download .txt** to save the diff as “− old / + new” lines.

## Reading the result

- **Green with +**: lines or words that exist only in the changed text.
- **Red with −**: lines or words that exist only in the original.
- **Changed lines** show both versions with the edited words marked.
- Long runs of identical lines are folded, keeping a few lines of context around each change. Click “Show … unchanged lines” to expand them.

## What people use it for

- Checking what a client or colleague changed in a contract or document without tracked changes.
- Comparing two drafts, two translations, config files or code snippets.
- Spotting items missing from one list compared with another (deduplicate both first with [Remove duplicate lines](/en/remove-duplicate-lines)).
- Comparing JSON: format both sides the same way with the [JSON formatter](/en/json-formatter) first for a much cleaner diff.

## Limitations

This is a plain-text diff. It does not see bold text, colors or tables inside Word or PDF files, so copy the text out of the document and paste it here.
