---
title: "Strong Password Generator – Random & Secure | FastKit"
description: "Generate strong random passwords (8–128 characters) with letters, numbers and symbols, minus look-alikes. Made on your device, never sent or saved."
h1: "Strong password generator"
lead: "Create one or many hard-to-guess random passwords with an entropy-based strength rating. Passwords are generated in your browser and nobody else ever sees them."
faq:
  - q: "Are passwords sent or saved anywhere?"
    a: "No. Passwords are generated with JavaScript on your own device. They are not sent to a server and not written to browser storage. Only settings such as length and character types are remembered; close the page and the passwords are gone."
  - q: "How random are the passwords?"
    a: "The generator uses crypto.getRandomValues, the browser’s cryptographically secure random source, with rejection sampling to avoid bias, so every allowed character is equally likely. Math.random is never used."
  - q: "What is entropy and how many bits are enough?"
    a: "Entropy measures how many guesses an attacker would need, calculated as length × log2(size of the character set). The tool rates under 50 bits as Weak, 50–69 Fair, 70–99 Strong and 100 bits or more Very strong. A 16-character password using all four types is about 100 bits."
  - q: "Why exclude look-alike characters?"
    a: "I, l, 1, |, O, 0 and o look alike in many fonts. Leaving them out makes a password easier to read aloud or type by hand, at the cost of a little entropy."
  - q: "Does every password include each type I selected?"
    a: "Yes. If a candidate is missing a selected type, it is thrown away and a new one is generated from scratch, rather than forcing characters into fixed positions. That guarantees every type while keeping the distribution uniform."
---

## How to generate a password

1. Drag the **Length** slider or type a number (8–128). Sixteen characters or more is a good default.
2. Choose **character types**: uppercase, lowercase, numbers and symbols. At least one must stay selected.
3. Turn on **Exclude look-alike characters** if you will read or type the password by hand.
4. Set **how many** passwords you want (1–50). The list refreshes when you change a setting; click **Generate new passwords** for another batch.
5. Click **Copy** next to a password, or **Copy all**.

## What makes a password strong

- **Length**: every extra character multiplies the number of possibilities, which helps more than adding odd symbols.
- **Real randomness**: no names, birthdays, phone numbers or dictionary words.
- **No reuse**: one password per account, so one breach doesn’t unlock everything else.

## Staying safe

- Keep passwords in a password manager rather than notes, chats or spreadsheets.
- Turn on two-factor authentication for email, banking and social accounts.
- The symbol set leaves out quotes, backticks, backslashes and spaces so passwords paste cleanly into terminals and config files. If a site rejects symbols, switch them off and add length instead.
- Need a unique identifier instead of a secret? Use the [UUID generator](/en/uuid-generator).
