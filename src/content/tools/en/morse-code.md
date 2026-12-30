---
title: "Morse Code Translator with Audio | FastKit"
description: "Translate text to Morse code and Morse back to text, with automatic direction detection and adjustable audio playback. Free and runs in your browser."
h1: "Morse code translator"
lead: "Convert text to International Morse code and back, and listen to the signal right in your browser. Accented letters are simplified automatically."
faq:
  - q: "What happens to accented letters?"
    a: "International Morse only covers plain Latin letters, digits and some punctuation, so accents are removed before translating (“é” becomes “E”, “đ” becomes “D”) and a note tells you so."
  - q: "How should I write Morse code for decoding?"
    a: "Use “.” for dots and “-” for dashes, one space between letters and “/” between words. Look-alike characters such as •, − and _ are accepted too."
  - q: "What does WPM mean?"
    a: "Words per minute, measured with the standard word “PARIS”. At 20 WPM a dot lasts 60 ms and a dash three times as long. Beginners should start slow."
  - q: "Why can’t I hear anything?"
    a: "Make sure your device is not muted and the volume is up. On iPhone, the silent switch can mute web page audio."
---

## How to use it

1. Type text or paste Morse code. In **Auto-detect** mode the direction is guessed for you, or pick **Text → Morse** or **Morse → Text**.
2. The result appears instantly with Copy and Download buttons.
3. Under **Play sound**, set the speed and pitch, then press **Play**. Press **Stop** to cut it short.

## How Morse timing works

Each letter and digit is a sequence of short (dot) and long (dash) signals. A dot lasts one unit and a dash three; the gap inside a letter is one unit, between letters three and between words seven. The audio follows this timing exactly. The best-known signal is SOS: `... --- ...`.

## Things to keep in mind

- Characters with no Morse code (such as #, % or emoji) are skipped and listed.
- Unknown codes are shown as � when decoding.
- Need to strip accents from a whole text? Use [Remove Vietnamese accents](/en/remove-vietnamese-accents).
