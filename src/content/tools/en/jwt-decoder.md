---
title: "JWT Decoder – Read Header, Payload and Expiry | FastKit"
description: "Decode a JSON Web Token: pretty-printed header and payload, exp, iat and nbf as readable dates with an expiry badge. The token never leaves your device."
h1: "JWT decoder"
lead: "Paste a token to read its header and payload and see whether it has expired. Everything runs in your browser — the token is never sent anywhere."
faq:
  - q: "Does this tool verify the token?"
    a: "No. It only decodes the token so you can read it. It does NOT verify the signature, which requires the issuer’s secret or public key. A token that decodes is not necessarily valid or trustworthy."
  - q: "Is it safe to paste a real token here?"
    a: "The token is processed entirely in your browser, never uploaded and never stored. Still, a live token works like a temporary password, so do not paste it anywhere you do not trust."
  - q: "What are exp, iat and nbf?"
    a: "Time claims in Unix seconds: exp is the expiry time, iat is when the token was issued and nbf is when it becomes valid. The tool shows them in Vietnam time (UTC+7) with how long ago or how far ahead they are."
  - q: "Why does it say the token has 5 parts?"
    a: "That is a JWE — an encrypted token, not just a signed one. Its content cannot be read without the decryption key."
---

## How to use it

1. Paste the JWT into **JWT string**. A “Bearer …” prefix is removed automatically.
2. Read the **Header** (algorithm, token type) and **Payload** (claims) as formatted JSON, each with its own copy button.
3. The **Times in the token** table lists exp, iat and nbf in Vietnam time with a status: not expired, expired or not valid yet.

## What is inside a JWT?

A JWT has three parts joined by dots: `header.payload.signature`. The first two are just Base64URL-encoded JSON — anyone can read them; they are not secret. The signature lets the server detect tampering.

## Things to keep in mind

- **The signature is not verified.** Do not use this tool to decide whether a token can be trusted.
- If the header’s `alg` is “none”, the token is unsigned and anyone can change it.
- Since anyone can read the payload, never put passwords or sensitive data in a JWT.
- Need to convert any timestamp to a date? Use the [Unix timestamp converter](/en/unix-timestamp-converter).
