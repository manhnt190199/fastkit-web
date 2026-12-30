---
title: "JSON to CSV Converter (and CSV to JSON) Online | FastKit"
description: "Convert JSON arrays to Excel-ready CSV and back. Comma, semicolon or tab delimiters, flatten nested objects, UTF-8 BOM option. Runs on your device."
h1: "JSON ↔ CSV converter"
lead: "Turn JSON from an API into a CSV table for Excel or Google Sheets, or turn a CSV file into JSON for your code. Everything is processed on your device."
faq:
  - q: "Excel shows garbled accented characters — what should I do?"
    a: "Turn on “Add a UTF-8 BOM when downloading”. The BOM is a few bytes at the start of the file that tell Excel the file is UTF-8, so accents display correctly."
  - q: "Comma or semicolon?"
    a: "In regions where the comma is the decimal separator, Excel expects semicolons. If everything ends up in one column when you open the file, export again with semicolons."
  - q: "How are nested objects handled?"
    a: "With flattening on, {\"address\": {\"city\": \"Hue\"}} becomes a column named address.city. Arrays are written as JSON inside a single cell. In the other direction, a.b columns can be rebuilt into nested objects."
  - q: "Do numbers with a leading zero lose it?"
    a: "No. When converting CSV to JSON, values like 0912… stay strings. Only plain numbers and true/false are converted, and only if type detection is on."
---

## How to use it

1. Choose **JSON → CSV** or **CSV → JSON**.
2. Paste your data or click **Open .json file** / **Open .csv file**.
3. JSON → CSV: pick a **Delimiter** (comma, semicolon, tab), and turn on **Flatten nested objects** and **Add a UTF-8 BOM** if the file is for Excel.
4. CSV → JSON: leave the delimiter on **Auto** or pick one; set **First row is the header**, **Detect numbers and true/false** and **Rebuild a.b columns into nested objects**.
5. Copy or download the result. **Use result as input** flips the direction for a quick round-trip check.

## Which CSV rules are used?

Output follows RFC 4180: cells containing the delimiter, a double quote, a line break or leading/trailing spaces are wrapped in `"…"`, and inner quotes are doubled as `""`. Addresses with commas or multi-line notes never shift columns.

## Things to keep in mind

- JSON input must be an array of objects, or a single object.
- Columns are the union of all keys; items missing a key get an empty cell.
- Need to validate the JSON first? Use the [JSON formatter](/en/json-formatter).
