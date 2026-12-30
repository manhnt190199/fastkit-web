---
title: "URL Encode & Decode Online (Percent-Encoding) | FastKit"
description: "Percent-encode text with encodeURIComponent or encodeURI, decode %XX strings with clear error spots, and break any URL into parts and query parameters."
h1: "URL encode and decode"
lead: "Turn spaces, accents and special characters into safe %XX sequences, or decode them back. Includes a URL breakdown with a decoded query parameter table."
faq:
  - q: "Should I use “Encode component” or “Encode full URL”?"
    a: "Encode component (encodeURIComponent) also escapes / ? & = #, which is what you want for a single query value or path segment. Encode full URL (encodeURI) leaves those structural characters alone and is meant for a whole link that contains spaces or non-ASCII characters."
  - q: "Why isn’t + turned into a space when decoding?"
    a: "In URLs, + is an ordinary character; only form data (application/x-www-form-urlencoded) uses + for spaces. Turn on “Treat + as a space” when decoding form submissions or search queries."
  - q: "When does decoding fail?"
    a: "When a % is not followed by two hex digits (for example “100%” or “%2”), or when a run of %XX bytes is not valid UTF-8. The error shows the broken sequence and its position so you can fix it."
  - q: "Does the URL breakdown open the link?"
    a: "No. The URL is only split into protocol, host, port, path, query and fragment and shown as plain text. No clickable link is created and no request is made to that address."
---

## How to encode or decode a URL

1. Choose **Encode component**, **Encode full URL** or **Decode**.
2. Paste text or a URL. The result appears instantly in the **Result** box.
3. Decoding form data? Turn on **Treat + as a space**.
4. Scroll to **URL breakdown** to see every part of the URL on the first line and a table of decoded query parameters, each with its own copy button.

## Quick examples

| Input | Mode | Output |
| --- | --- | --- |
| `coffee & cake` | Component | `coffee%20%26%20cake` |
| `https://example.com/my page?q=a b` | Full URL | `https://example.com/my%20page?q=a%20b` |
| `caf%C3%A9%20au%20lait` | Decode | `café au lait` |

## When you need URL encoding

- Building search links, share links or UTM-tagged campaign URLs with spaces or non-English words.
- Reading long, %-encoded paths from server logs or analytics reports.
- Checking which query parameters a link carries and what their real values are.

## Notes

- Internationalized domain names are shown in their punycode form (`xn--…`) in the breakdown; that is the form DNS actually uses.
- To turn a title into a clean, accent-free URL slug, use the [Slug generator](/en/slug-generator). To pack binary data into a URL, see [Base64](/en/base64-encode-decode) with the URL-safe option.
