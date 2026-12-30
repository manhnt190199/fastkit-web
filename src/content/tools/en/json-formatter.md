---
title: "JSON Formatter & Validator Online | FastKit"
description: "Beautify JSON with 2 or 4 spaces or tabs, minify it, sort keys and find errors by exact line and column. Big numbers stay intact. Free, data stays local."
h1: "JSON formatter and validator"
lead: "Paste JSON to pretty-print, minify or validate it. When something is wrong, you get the exact line and column plus a plain-English explanation."
faq:
  - q: "How does the validator report errors?"
    a: "FastKit uses its own JSON parser, so it points to the exact line and column, shows the offending snippet with a ^ marker and explains the problem, such as “trailing comma before a closing bracket”, “JSON uses double quotes” or “JSON does not support comments”."
  - q: "Will large numbers lose precision?"
    a: "No. Tools that rely on JavaScript’s JSON.parse silently round numbers like 12345678901234567890. This formatter keeps the original text of every number and string (including escapes like \\u00e9) and only changes whitespace and, if you ask, key order."
  - q: "How does key sorting work?"
    a: "Keys in every object, including nested ones, are sorted by character code (A → Z). Array order is never changed, because it is meaningful."
  - q: "Is it safe to paste private data?"
    a: "The JSON is parsed in your browser, never uploaded and never evaluated as code, so nothing inside it can run. That makes it fine for internal API responses or test tokens."
  - q: "Can it handle big files?"
    a: "Yes, up to 5 million characters (or a 10 MB file). Above 200,000 characters, press “Process” to format instead of updating on every keystroke."
---

## How to format JSON

1. Paste JSON into **JSON input** or click **Open .json file**.
2. Choose **Beautify** (indent with 2 spaces, 4 spaces or a tab) or **Minify** (strip all extra whitespace).
3. Turn on **Sort keys A → Z** for a stable, diff-friendly key order.
4. Valid JSON shows a green message with the size before and after. Invalid JSON shows a red box with the line, column and reason.
5. **Copy** the result or **Download .json**.

## Common JSON mistakes

| Problem | Invalid | Fix |
| --- | --- | --- |
| Trailing comma | `[1, 2, ]` | Remove the comma before `]` or `}` |
| Single quotes | `{'a': 1}` | Use double quotes: `"a"` |
| Unquoted key | `{a: 1}` | Write `{"a": 1}` |
| Comments | `// note` | Remove them; JSON has no comments |
| Leading zero | `007` | Write `7`, or use a string `"007"` |
| Raw line break in a string | a string split over two lines | Use `\n` instead |

## When it helps

- Reading API responses, config files and one-line logs.
- Minifying JSON before embedding it in code, a query parameter or a database field.
- Sorting keys on two JSON files and comparing them with [Text compare](/en/text-compare).
- Need to pass JSON through a URL or header? Follow up with [Base64](/en/base64-encode-decode) or [URL encoding](/en/url-encode-decode).
