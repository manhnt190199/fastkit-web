---
title: "Audio Converter: MP3, M4A, WAV, OGG Online | FastKit"
description: "Convert MP3, M4A, WAV, OGG, OPUS and FLAC audio in your browser: pick the bitrate, mix down to mono, convert several files at once. Nothing is uploaded."
h1: "Audio converter"
lead: "A recording that won't play in your car, on a speaker or in the app you need? Pick one or more files, choose the target format and download the result — every step runs on your device."
faq:
  - q: "Which format should I choose?"
    a: "MP3 plays almost everywhere. M4A (AAC) is compact and suits iPhones. OGG (Opus) gives the smallest files at the same quality, but older devices may not read it. WAV is uncompressed — use it for further editing or software that only accepts WAV."
  - q: "Does converting reduce quality?"
    a: "Every encode to a compressed format (MP3, AAC, Opus) loses a little detail. Choose 192–320 kbps for music to keep the difference hard to hear. Converting an MP3 back to WAV can't restore what was already lost."
  - q: "Are my files uploaded?"
    a: "No. Files are read and encoded in your browser using WebCodecs and the LAME MP3 encoder compiled to WebAssembly. Nothing is sent anywhere."
  - q: "Why is the M4A or OGG button greyed out?"
    a: "These formats need an AAC/Opus encoder built into the browser. Some browsers or operating systems lack one; pick MP3 or WAV instead, or open the page in a recent Chrome, Edge, Firefox or Safari."
  - q: "Is there a size limit?"
    a: "Up to 20 files at a time and 1 GB per file. Files are read in chunks, but results stay in browser memory until you download them, so convert a few files at a time on a phone."
  - q: "Can I convert music bought on iTunes?"
    a: "Only DRM-free files. Copy-protected songs (usually .m4p) can't be decoded in a browser."
---

## How to convert audio

1. Drop one or more files (MP3, M4A, AAC, WAV, OGG, OPUS, FLAC or audio-only WEBM) into the box above. Each file shows its duration, codec and sample rate.
2. Choose a format under **Convert to**.
3. For MP3, M4A and OGG, pick a **bitrate**: 64–128 kbps is enough for speech, 192–320 kbps for music.
4. Optional: **mix down to mono** for voice recordings (pair it with 64–96 kbps for small, clear files; mono WAV is about half the size), or change the **sample rate** to 44.1/48 kHz if your software requires it.
5. Click **Convert**, listen right on the page, then download each file or everything as a .zip.

## Which format for what

| Format | Best for | Note |
|---|---|---|
| MP3 | Sharing, USB sticks for the car, speakers | Most compatible |
| M4A (AAC) | iPhone, iTunes, Android | Needs a browser AAC encoder |
| OGG (Opus) | Web, games, voice recordings | Older players may not read it |
| WAV | Editing in audio software, burning CDs | Uncompressed, large |

When the codec inside already matches the target (for example a raw .aac file to M4A), the tool only repackages it — very fast and lossless.

## Limits

- Decoding uses WebCodecs. In browsers without it (such as older Safari), a fallback converts to MP3/WAV only, for files up to 200 MB.
- DRM-protected files, damaged files or rare codecs (such as AC-3) may not be readable.
- Need the sound from a video? Use [Extract audio from video](/en/extract-audio-from-video). To change a video format, see [Video converter](/en/video-converter).
