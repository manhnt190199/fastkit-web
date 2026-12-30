---
title: "UUID Generator – Create UUID v4 & v7 Online | FastKit"
description: "Generate random UUID v4 or time-ordered UUID v7, from 1 to 1000 at a time, with uppercase, no-hyphen and brace options. Copy or download as .txt."
h1: "UUID generator (v4 and v7)"
lead: "Create RFC 9562 UUIDs with your browser’s cryptographically secure random generator. One ID or a thousand, in a single click."
faq:
  - q: "What is the difference between UUID v4 and v7?"
    a: "A v4 UUID is 122 random bits with no embedded meaning. A v7 UUID starts with a 48-bit Unix timestamp in milliseconds followed by random bits, so IDs created later sort after IDs created earlier."
  - q: "Which version should I use as a database primary key?"
    a: "v7 is usually the better choice: new rows land at the end of the index, which keeps inserts fast and fragmentation low, and you can sort by creation time. Use v4 when you don’t want to reveal when a record was created."
  - q: "Can generated UUIDs collide?"
    a: "The chance is so small it can be ignored in practice. Random bits come from crypto.getRandomValues in your browser, never from Math.random."
  - q: "Are UUIDs and GUIDs the same thing?"
    a: "Yes. GUID is Microsoft’s name for the same 128-bit format. Turn on “Uppercase” and “Wrap in { }” to get the style used in Windows, .NET and SQL Server."
---

## How to generate UUIDs

1. Choose **v4 (random)** or **v7 (time-ordered)**.
2. Enter **how many** you need, from 1 to 1000.
3. Pick formatting: **Uppercase**, **Remove hyphens**, **Wrap in { }**. Formatting applies to the current list immediately.
4. Click **Generate** for a fresh batch, then **Copy** them all or **Download .txt**.

## Anatomy of a UUID

A UUID is 32 hex digits in five groups, 8-4-4-4-12, for example `0190a6b2-1c3d-7e4f-8a9b-0c1d2e3f4a5b`:

- The first digit of the third group is the **version** (4 or 7).
- The first digit of the fourth group is the **variant** (8, 9, a or b for standard UUIDs).
- In v7, the first 12 hex digits are the creation time in milliseconds since 1 January 1970.

## Where UUIDs are useful

- Primary keys, order numbers and session IDs that don’t need a central counter.
- Unique file names or object-storage keys.
- Seed data and fixtures for software testing.

## Note

IDs are generated in your browser and not stored anywhere; reload the page and you get a new list. Only your formatting preferences are remembered. Need a secret rather than an identifier? Use the [Password generator](/en/password-generator).
