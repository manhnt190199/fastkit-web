---
title: "Favicon Generator: ICO, PNG and Manifest | FastKit"
description: "Turn a logo into a complete favicon pack: favicon.ico, PNG icons, apple-touch-icon, Android icons and site.webmanifest, plus the HTML to paste."
h1: "Favicon generator"
lead: "Drop your logo, adjust padding and background, preview it on a browser tab and download every icon size your site needs in one .zip."
faq:
  - q: "Which files are included?"
    a: "favicon.ico (16, 32 and 48 px inside), PNG icons in several sizes, an apple-touch-icon for iPhone home screens, 192 and 512 px icons for Android, and a site.webmanifest."
  - q: "Can I use an SVG logo?"
    a: "Yes. SVG works well because it stays sharp at every size. Raster images should be at least 512 px."
  - q: "Why does the apple-touch-icon have a background?"
    a: "iPhones fill transparent areas with black, so that icon always gets a background — white if you chose transparent."
  - q: "My site still shows the old icon. Why?"
    a: "Browsers cache favicons aggressively. Try a private window or clear the cache to check the new one."
---

## How to use

1. Drop your logo (PNG, SVG, JPG, WebP…).
2. Adjust **Padding**, choose a transparent or colored **Background** and a corner radius if you like.
3. Check the large preview and the browser tab preview.
4. Click **Generate favicons**, then **Download favicon pack (.zip)**.
5. Unzip it into the root of your website and paste the HTML snippet into `<head>`.

## How the favicon.ico is built

An .ico file is a container that holds several images. FastKit embeds 16, 32 and 48 px PNG images in one .ico — a format supported by Windows and modern browsers — so each screen can use the best size. The separate PNG files are referenced by `<link>` tags and the web manifest.

## Things to know

- The website name field is only used in site.webmanifest and can be left empty.
- Have a vector logo but need a large PNG? Use [SVG to PNG](/en/svg-to-png).
