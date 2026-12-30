---
title: "Hash Generator – MD5, SHA-256, SHA-512 Online | FastKit"
description: "Calculate MD5, SHA-1, SHA-256, SHA-384 and SHA-512 for text or files up to 100 MB and compare with an expected checksum. Free, runs on your device."
h1: "Hash generator: MD5, SHA-1, SHA-256, SHA-512"
lead: "Calculate hashes (checksums) for text or files right in your browser, then compare with a published value to check that a download is intact."
faq:
  - q: "What is a hash used for?"
    a: "A hash is a fixed-length fingerprint of data. Change a single byte and the hash changes completely, so it is used to check that a downloaded file is not corrupted or tampered with, or to compare two files without opening them."
  - q: "Are my files uploaded?"
    a: "No. Files are read and hashed on your device and never sent anywhere. Each file can be up to 100 MB so your browser stays responsive."
  - q: "Why does another tool give a different hash for the same text?"
    a: "Usually a different character encoding or an extra space or line break at the end. FastKit always hashes the text as UTF-8 bytes, exactly as typed, including line breaks."
  - q: "Should I use MD5 to store passwords?"
    a: "No. MD5 and SHA-1 are broken for collisions, and fast hashes in general are a poor fit for passwords. Use a dedicated algorithm such as bcrypt, scrypt or Argon2 on the server."
---

## How to use it

1. Pick the **Text** or **File** tab.
2. Turn on the algorithms you need: MD5, SHA-1, SHA-256, SHA-384, SHA-512. Enable **UPPERCASE hex** if the value you compare against uses capitals.
3. For text, type or paste and the hashes update instantly. For a file, click **Choose file** (any type, up to 100 MB) and wait for the progress bar.
4. Paste the checksum from the download page into **Compare with an expected hash**. The tool tells you which algorithm matches, or suggests one based on the length.

## Which algorithm should I use?

- **SHA-256** is the most common choice today for installers, disk images and backups.
- **SHA-384 and SHA-512** give longer digests when a system requires them.
- **MD5 and SHA-1** still appear on older download pages. They catch accidental corruption but not deliberate forgery.

## Things to keep in mind

- SHA hashes use the browser’s WebCrypto. When the page is not served over https, browsers disable WebCrypto and the tool switches to an equivalent JavaScript implementation — identical results, just slower on large files.
- Hashing is CPU-heavy: a file of tens of megabytes may take a few seconds on a phone.
- Need to turn data into text rather than fingerprint it? Use [Base64 encode/decode](/en/base64-encode-decode).
