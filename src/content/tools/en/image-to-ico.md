---
title: "Image to ICO Converter: Windows & Mac Icons | FastKit"
description: "Convert PNG, JPG or SVG to a multi-size .ico (16–256 px) for Windows shortcuts and folders, plus .icns for Mac. Runs entirely in your browser."
h1: "Image to ICO converter"
lead: "Turn a logo or a PNG, JPG or SVG image into a proper Windows .ico file (and a Mac .icns). Crop to square or keep the whole image, add padding, rounded corners or a background colour, and preview every size at real scale."
faq:
  - q: "Which sizes are inside the ICO file?"
    a: "By default all seven: 16, 24, 32, 48, 64, 128 and 256 px in one file. Windows picks the best size for each place (taskbar, menus, large icon views) and display scaling. You can drop some, but keep at least 16, 32, 48 and 256."
  - q: "Why are small sizes stored as bitmaps and 256 as PNG?"
    a: "That follows Microsoft's guidance: 32-bit bitmaps are understood by every Windows version and ICO reader, while a 256 px bitmap would weigh about 260 KB, so that size is PNG-compressed. If you only target Windows Vista or later, or a website, turn on Store every size as PNG for a smaller file."
  - q: "Can I change the icon of an .exe file?"
    a: "No. This tool makes .ico files you assign to shortcuts or folders. The icon inside an .exe is part of the program; changing it needs a resource editor and breaks the program's digital signature. The safe way is to create a shortcut to the .exe and change the shortcut's icon."
  - q: "I changed the icon but Windows still shows the old one."
    a: "Windows caches icons. Restart Windows Explorer (Ctrl+Shift+Esc, find Windows Explorer, choose Restart) or sign out and back in. For apps pinned to the taskbar, unpin and pin them again."
  - q: "How large should the source image be?"
    a: "At least 256 px for ICO, 1024 px if you also need a Mac ICNS, or use an SVG. Smaller images still work, but large sizes get upscaled and look soft; the tool warns you when that happens."
  - q: "Can I convert several images at once?"
    a: "Yes. Drop up to 20 images; each becomes its own .ico (and .icns if selected) with the same settings. A single result downloads directly, several results come as a ZIP."
  - q: "Are my images uploaded?"
    a: "No. Images are decoded, redrawn and packed into ICO files in your browser and never sent to a server."
---

## How to convert an image to ICO

1. Drop one or more PNG, JPG, WebP or SVG images into the box above (or paste with Ctrl+V).
2. Choose how to fit the image: *Crop to square* keeps the centre and fills the icon; *Keep whole* fits the entire image and leaves the rest transparent or filled with a background colour.
3. Adjust **Padding** if the logo touches the edges, **Corner radius** for a rounded-square icon, and pick a transparent or coloured **Background**.
4. Check the real-size previews from 16 to 128 px on light and dark backgrounds, like a desktop or a dark taskbar.
5. Choose **Output formats**: ICO (Windows), ICNS (Mac), PNG per size — you can tick several.
6. Click **Create icons** and download.

## Which sizes should you keep?

An .ico file is a container holding the same picture at several sizes. Windows takes the closest size available and scales it to fit, so missing sizes look blurry while a complete set stays sharp everywhere:

| Size | Typically used for |
| --- | --- |
| 16 px | Small icons, Details and List views in File Explorer, window title bars |
| 24, 32 px | Taskbar, Start menu |
| 48 px | Medium icons view, desktop |
| 64, 128 px | Display scaling of 125–200%, larger UI spots |
| 256 px | Large and Extra large icons views |

At 150% display scaling a 16 px icon is drawn with 24 real pixels and a 32 px icon with 48, which is why the 24 and 48 px sizes keep icons crisp on high-resolution laptops.

## Assign the icon to a shortcut or folder in Windows

**Shortcut:** right-click the shortcut → **Properties** → **Shortcut** tab → **Change Icon…** → **Browse…** → pick the downloaded .ico → **OK** → **Apply**.

**Folder:** right-click the folder → **Properties** → **Customize** tab → **Change Icon…** → **Browse…** → pick the .ico → **OK**. Some special locations (system folders, drive roots) have no Customize tab.

Good to know:

- Keep the .ico file in a permanent place (for example `C:\Icons`). Windows only stores the path, so if you delete or move the file the icon reverts to the default.
- Apps pinned to the taskbar: change the icon of a desktop shortcut, unpin the old item and pin the app again from that shortcut.
- If the icon doesn't update right away, that's the icon cache: restart Windows Explorer from Task Manager or restart the PC.
- This changes the icon of a shortcut or folder, not the icon embedded inside an .exe file.

## Using the icon on a Mac

Open the large PNG (or the .icns file) in Preview, choose **Edit → Select All**, then **Edit → Copy**. Select the folder or app you want to change, press **Cmd+I** to open **Get Info**, click the small icon in the top-left corner and press **Cmd+V**. To restore the original, click that small icon and press Delete.

The .icns file contains sizes from 16 to 1024 px, including Retina @2x versions. Sizes larger than your source image are skipped rather than upscaled; macOS uses the largest size in the file.

## ICO vs favicon vs PNG

- **ICO for Windows** needs every size up to 256 px — that's what this tool is for.
- **A website favicon** only needs 16, 32 and 48 px plus a few PNGs for phones: use the [Favicon generator](/en/favicon-generator), which also gives you the HTML.
- **A PNG set** helps when software asks for separate PNG files, or for pasting as a Mac icon.

Image not square yet? Crop it first with [Circle crop](/en/circle-crop-image) or [Crop image](/en/crop-image).
