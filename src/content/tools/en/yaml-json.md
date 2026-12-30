---
title: "YAML to JSON Converter (and JSON to YAML) Online | FastKit"
description: "Convert YAML to JSON and back with your choice of indentation or minified JSON. Errors show the exact line and column with a plain explanation."
h1: "YAML ↔ JSON converter"
lead: "Convert YAML config files (Docker Compose, Kubernetes, CI pipelines…) to JSON and back. Syntax errors point to the line, column and the usual cause."
faq:
  - q: "Why do I get an indentation error?"
    a: "YAML uses indentation for nesting: sibling keys must line up and only spaces are allowed, never tabs. The tool shows the line and column of the problem with a hint on how to fix it."
  - q: "What about files with several documents separated by ---?"
    a: "Each document becomes one item, so the JSON result is an array in file order."
  - q: "Are YAML comments kept?"
    a: "No. JSON has no comments, so they are dropped when converting to JSON, and YAML generated from JSON has none either."
  - q: "Is my config sent anywhere?"
    a: "No. It is parsed in your browser. The tool only reads data, never runs custom tags, and limits alias expansion to block malicious files."
---

## How to use it

1. Choose **YAML → JSON** or **JSON → YAML**.
2. Paste your content or click **Open .yaml file** / **Open .json file**.
3. Pick the **Indent** (number of spaces). For JSON output you can choose **Minify** for a single line.
4. The result appears instantly; copy it, download it, or click **Use result as input** to convert back.

## YAML vs JSON

Both describe the same kinds of data: objects, arrays, strings, numbers, booleans and null. JSON is strict, with brackets and quotes, and suits APIs. YAML is easier to read, uses indentation and supports comments, anchors and aliases, which is why config files favour it.

## Things to keep in mind

- Duplicate keys in the same mapping are reported as errors instead of silently overwritten.
- Values that start with special characters such as `@`, `*` or `&` should be quoted.
- Just need to beautify or validate JSON? Use the [JSON formatter](/en/json-formatter).
