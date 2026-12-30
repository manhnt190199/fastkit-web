---
title: "Extract ZIP, RAR, 7Z Files Online, Free | FastKit"
description: "Open ZIP, RAR, 7Z and TAR.GZ files in your browser: browse the contents, save single files or download them as a ZIP. No software, no upload."
h1: "Extract ZIP, RAR and 7Z files"
lead: "Got a .rar or .7z file but no WinRAR on this computer? Drop it here to see what's inside and pull out exactly the files you need — extraction happens on your own device."
faq:
  - q: "Which formats can it open?"
    a: "ZIP, RAR (RAR4 and RAR5), 7Z, TAR, TAR.GZ (TGZ), TAR.BZ2, TAR.XZ and .gz files containing a single file. Single-file .bz2/.xz (not a TAR) can't be opened yet."
  - q: "What about password-protected archives?"
    a: "For password-protected ZIPs the tool shows a password box and decrypts on your device; the password is never sent anywhere. Password-protected RAR and 7Z files can't be opened yet — use WinRAR or 7-Zip on a computer."
  - q: "Are my files uploaded?"
    a: "No. The archive is read and extracted with WebAssembly inside your browser. FastKit never receives or stores your files."
  - q: "How big can the archive be?"
    a: "Up to 100 MB per archive. Each download can unpack at most 500 MB, and up to 10,000 entries are read — this stops “zip bombs” designed to freeze your device. For very large archives, use desktop software."
  - q: "Can it open split RAR archives (.part1.rar)?"
    a: "Not yet. It reads one complete archive file. Join split RAR sets with WinRAR or 7-Zip on a computer."
---

## How to extract an archive online

1. Drop a **.zip, .rar, .7z or .tar.gz** file into the box above (or click **Choose file**).
2. The tool only reads the list of files at first — nothing is unpacked yet, so even big archives open quickly.
3. Click the download button next to a file to save just that file.
4. For several files, tick files or whole folders and click **Download … selected (.zip)**, or **Download all (.zip)**.
5. If you see a lock icon, enter the password before downloading.

## Opening archives from strangers safely

Archives from email or downloads can contain malicious names (like `../../` to overwrite other folders) or be “zip bombs” — a few KB that expand to tens of GB. The tool sanitises every path before showing or saving it, skips symbolic links, checks sizes before extracting and **never opens or runs** extracted files in the page. Still, an .exe or a macro-enabled Office file from an unknown source can be dangerous once you open it — scan it first.

## Limits

- The browser has to load the whole archive into memory, so very large files can be slow on phones.
- RAR and 7Z are **read-only**; to turn them into ZIP use the [Archive converter](/en/archive-converter) or [RAR to ZIP](/en/rar-to-zip).
- Need to bundle files into an archive instead? Use [Create ZIP file](/en/create-zip).
