---
title: "HTML Entity Encoder & Decoder Online | FastKit"
description: "Encode & < > \" ' and any non-ASCII character as named or numeric HTML entities, or decode &amp; &copy; &#8364; back to plain text. Free and private."
h1: "HTML entity encoder and decoder"
lead: "Escape special characters before putting text into HTML, or turn a string full of &amp;, &quot; and &#8364; back into readable text."
faq:
  - q: "When is escaping special characters enough?"
    a: "Most pages use UTF-8, so accented letters and symbols display fine as they are. You only need to escape & < > \" ' so the browser does not read them as tags or break attributes."
  - q: "When should I encode all non-ASCII characters?"
    a: "When the text passes through an ASCII-only system, such as an old email template, a config file or a database without UTF-8. Then “é” becomes &eacute; or &#233; and still displays correctly."
  - q: "Which entities can be decoded?"
    a: "Every numeric entity (&#123; and &#x7B;), all named entities from HTML 4 and common HTML5 names such as &apos;. Unknown names are left as they are and listed below the input."
---

## How to use it

1. Choose **Encode** or **Decode**.
2. When encoding, pick the scope — **Special characters only** or **Also every non-ASCII character** — and the style: named (`&copy;`), decimal (`&#169;`) or hex (`&#xA9;`).
3. Paste your text and the result appears instantly. Click **Use result as input** to check the reverse.

## What are HTML entities?

Some characters mean something in HTML: `<` starts a tag, `&` starts an entity and quotes wrap attribute values. To show them literally you write `&lt;`, `&amp;` or `&quot;`. Entities can also express any Unicode character by number — emoji become a single entity such as `&#x1F600;`.

In **Named** mode, a name is used when one exists and a numeric entity otherwise.

## Things to keep in mind

- Single quotes become `&#39;` rather than `&apos;` for compatibility with older HTML.
- Entities need a trailing `;` to be decoded.
- The result is always shown as plain text and never run as HTML. For links, use [URL encode/decode](/en/url-encode-decode).
