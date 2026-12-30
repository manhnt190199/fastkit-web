---
title: "Random Name Picker, number draw & groups | FastKit"
description: "Pick random winners from a list of names, draw random numbers in a range, split a class into even groups or shuffle a list — fair and private."
h1: "Random name picker"
lead: "Paste a list of names to pick raffle winners, form teams or decide who presents first — or draw any number from a range."
faq:
  - q: "Is it really random and fair?"
    a: "Yes. It uses crypto.getRandomValues, the browser’s cryptographic random generator, with rejection sampling to avoid bias, so every entry has the same chance."
  - q: "Is my list stored or uploaded?"
    a: "No. Everything runs in your browser. Only options such as the mode and number of winners are remembered — never the names."
  - q: "How do I run several rounds without repeat winners?"
    a: "Turn on “No repeats” and “Remove winners from the list after each draw”."
---

## How to use it

1. Choose **Pick winners**, **Random number**, **Make groups** or **Shuffle**.
2. Paste one name per line (or a single comma-separated line).
3. Set the options and press **Draw**. A short rolling animation plays unless your device asks for reduced motion.

## How it works

Winners are chosen with a partial Fisher–Yates shuffle; numbers are uniform over the inclusive range; groups are filled round-robin from a shuffled list, so sizes differ by at most one.

Need random strings instead? Try the [password generator](/en/password-generator) or the [split bill calculator](/en/split-bill-calculator) after the party.
