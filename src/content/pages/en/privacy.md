---
title: "Privacy policy | FastKit"
description: "FastKit processes files in your browser — nothing is uploaded. Accounts are optional and statistics use no cookies. See what is stored and for how long."
h1: "Privacy policy"
updated: "2026-12-08"
---

FastKit is built on one principle: **your data stays on your device**. This page explains, plainly, what happens when you use FastKit, in line with Vietnam's Decree 13/2023/ND-CP on personal data protection.

## 1. Files and text you process

- Every tool (PDF, image, text, developer and Vietnam tools) runs **entirely in your browser** using JavaScript and WebAssembly.
- The files you select and the text you type are **never sent to FastKit's servers**, or to any third-party server, service or API — signed in or not.
- Results (compressed or converted files, etc.) are created in your browser's memory and downloaded straight to your device. Closing or reloading the page clears them.
- The **"High quality (LibreOffice)"** mode of the Word/Excel/PowerPoint to PDF tools also runs in your browser: when you choose it, your browser downloads the LibreOffice converter (about 80 MB, released under the MPL-2.0 licence) **from FastKit's own server** and caches it for next time. That is a download only; your file is still never sent anywhere.
- FastKit's server cannot receive uploads: requests to it are capped at a few tens of KB, just enough for the account and statistics data described below.

## 2. Accounts (optional)

Every tool works without an account. If you **choose** to create one, FastKit stores on its own server:

| Data | Purpose |
|---|---|
| Email | Sign-in, confirmation and password reset emails |
| Display name (if you enter one) | Shown in the interface |
| Password — stored **only as a hash** (scrypt); nobody can read the original | Email sign-in |
| With Google sign-in: your Google account ID, name and profile picture provided by Google | Google sign-in |
| Favorite and recently used tools (tool IDs only) | Syncing across devices |
| Sign-in sessions: created time, last activity, browser information (User-Agent) | Keeping you signed in; letting you review and sign out other devices |
| When and which version of the terms you accepted; sign-up date, last sign-in; plan | Proof of consent, operating the service |
| Security log (sign-up, sign-in, failed sign-in, password change…) linked to your account number | Detecting unauthorized access |

**Legal basis:** your consent when creating the account (ticking the consent box, or clicking "Continue with Google" after reading the notice). Accounts are for people aged 16 or over; under 16 requires consent from a parent or guardian.

**Who can see it:** only FastKit administrators, when needed to operate the service, provide support or handle abuse. FastKit **does not sell, rent or share** account data with third parties for advertising.

**Third parties involved:**

- **Google** — only if you choose "Continue with Google": sign-in happens on Google's pages under Google's policies; FastKit only receives your (Google-verified) email, name, profile picture and account ID.
- **Email delivery service** — to send confirmation and password reset emails, your address and the message pass through the email provider FastKit uses.

**How long we keep it:**

- Account data: until you delete your account.
- Sign-in sessions: expire after 30 days of inactivity.
- Email confirmation / password reset links: valid for 24 hours / 1 hour, deleted within 7 days.
- Security log: 12 months. Copies of sent emails: 90 days.
- When you delete your account, your email, password, sessions, synced data and copies of emails sent to you are **deleted immediately**; the security log keeps only the account number, not your email. Database backups (if any) are rotated and expire over time.

## 3. Cookies

FastKit uses **no advertising or tracking cookies**. Only the following **essential** cookies exist, and only when you use an account:

| Cookie | Purpose | Lifetime |
|---|---|---|
| `fk_sid` | Keeps you signed in (random value, not readable by JavaScript) | 30 days, removed on sign-out |
| `fk_oauth` | Prevents forgery during Google sign-in | 10 minutes |

If you don't sign in, FastKit sets no cookies at all.

## 4. Data stored in your browser

A few small items are kept in your browser's local storage for convenience. You can clear them at any time in your browser settings:

| Item | Purpose |
|---|---|
| Light/dark theme | Remember your choice |
| Favorite and recently used tools (tool IDs only, e.g. "compress-image") | Show them on the home, Favorites and Recent pages |
| Some tool settings (e.g. password length) | Remember your settings |
| Language suggestion dismissed | Don't ask again |
| When signed in: display name and last sync time | Show your name in the header without asking the server |

In addition:

- **"Recent" file history**: when you open a file in a PDF/image tool, your browser remembers **the file name, size, type, the tool used and a small thumbnail** (max 320px, images only) in its own IndexedDB — **never the file itself**; nothing is sent to the server and it is **not synced to your account**. Up to 30 files, deleted automatically after 30 days. On the **Recent** page you can remove a file, clear everything, or turn it off (turning it off deletes the list immediately). Turn it off on shared computers.
- When you drop a file on the home page and pick a tool, the file is held **temporarily** in your browser's own IndexedDB to hand it over to the tool page. It is deleted as soon as the tool reads it, or after 10 minutes.
- When FastKit is served over HTTPS, your browser may cache **the website's own files** (via a service worker) so tools keep working offline. This cache never contains your files, text or account data.

## 5. Visit statistics (cookie-free, self-hosted)

To learn which tools are useful and to catch bugs, FastKit counts visits on **its own server** — no Google Analytics or any third-party analytics or advertising service. On each page view your browser sends:

- the page path (**without** anything after "?" or "#") and the referring site's domain (e.g. "google.com", without its path);
- the tool ID and action type when you download or copy a result (e.g. "download") — **never** the file, file name or content;
- when a page hits a technical error: the error name and message with anything in quotes removed.

The server derives device type, browser, operating system and page language, and stores them with an **anonymous visitor code** = a hash of (IP address + browser information + a random value that changes every day). Old daily values are deleted, so this code can only count "distinct visitors in one day" and **cannot** be used to identify you or link days together. Your IP address is **not** stored in the statistics, and statistics are **not** linked to your account, even when you are signed in.

Browsers with **Do Not Track** or **Global Privacy Control** enabled are not counted. Bots and automated tools are ignored. Detailed statistics are kept for up to 400 days.

## 6. Server logs

Like any website, the web server keeps technical access logs for operation and abuse prevention: IP address, time, requested path (**without anything after "?"**), response code, referring page (without query string) and browser User-Agent. Logs rotate daily and are deleted after about 14 days. They never contain your files, text or passwords.

IP addresses showing attack behaviour (password guessing, vulnerability scanning) may be blocked temporarily and automatically.

## 7. Security

Passwords are hashed with scrypt; session tokens and email links are stored only as SHA-256 hashes; failed sign-ins are rate-limited; the database is readable only by the account service. Fonts, processing libraries and all required files are hosted on FastKit's own server — nothing is loaded from external CDNs.

**Support via Zalo and email.** The "Zalo chat" button is only a link that opens a Zalo conversation with the author — FastKit does not embed any Zalo code or tracking in its pages. When you click it you leave FastKit, and the conversation is handled by Zalo under Zalo's own policy; emails you send to our support address are kept in FastKit's mailbox so we can reply. Never send passwords or sensitive files over Zalo or email — we will never ask for your password.

## 8. Your rights

You have the right to be informed, to access, correct and delete your data, to withdraw consent and to object to processing. On **My account** you can, yourself:

- **download all the data** FastKit stores about you (JSON file);
- edit your display name, change your password, sign out other devices;
- **permanently delete your account** — which also withdraws your consent.

For anything else (complaints, questions about server logs), contact us using the details at the end of this page; we respond within the time required by law.

## 9. Changes

When this policy changes, the "Last updated" date at the top will change. Changes affecting your rights will be announced clearly on the website **before** they take effect; if new consent is needed, we will ask you.
