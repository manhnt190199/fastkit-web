/**
 * Ghi sách EPUB 3 hợp chuẩn (tương thích ngược EPUB 2 nhờ toc.ncx) từ mô hình nội dung thuần (./model.ts).
 * Chạy được ở trình duyệt, Worker và Node (test). Không dùng DOM: XHTML được ghép bằng chuỗi, MỌI chữ đều qua
 * escapeXml (và bỏ ký tự không hợp lệ trong XML 1.0).
 *
 * Cấu trúc gói (OCF):
 *   mimetype                    — mục ĐẦU TIÊN, KHÔNG nén, nội dung "application/epub+zip"
 *   META-INF/container.xml      — trỏ tới OEBPS/content.opf
 *   OEBPS/content.opf           — metadata (tiêu đề, tác giả, ngôn ngữ, dcterms:modified), manifest, spine
 *   OEBPS/nav.xhtml, toc.ncx    — mục lục EPUB 3 + EPUB 2
 *   OEBPS/style.css, chapter-001.xhtml…, ảnh (cùng thư mục)
 */
import { zipSync, strToU8, type Zippable } from 'fflate';
import type { Block, Inline } from './model';

export interface EpubImage {
  /** Tên file trong gói (chỉ chữ, số, gạch, chấm — VD "page-003.jpg"). Khối ảnh dùng đúng tên này làm src. */
  name: string;
  data: Uint8Array;
  mime: 'image/jpeg' | 'image/png';
}

export interface EpubWriteInput {
  title: string;
  author?: string;
  /** Mã ngôn ngữ BCP 47 (VD "vi", "en"). */
  language: string;
  /** Định danh duy nhất (VD "urn:uuid:…"). */
  identifier: string;
  modified?: Date;
  chapters: { title: string; blocks: Block[] }[];
  images?: EpubImage[];
}

/** Bỏ ký tự không hợp lệ trong XML 1.0 (điều khiển, nửa cặp surrogate lẻ, U+FFFE/U+FFFF). */
export function xmlSafe(s: string): string {
  // eslint-disable-next-line no-control-regex
  const out = s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
  // Giữ cặp surrogate hợp lệ (emoji…), bỏ nửa cặp lẻ
  return /[\ud800-\udfff]/.test(out)
    ? out.replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, (m) => (m.length === 2 ? m : ''))
    : out;
}

export function escapeXml(s: string): string {
  return xmlSafe(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/;

/** "2026-12-09T08:30:00Z" (dcterms:modified không có phần nghìn giây). */
export const isoSeconds = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

function inlineXhtml(runs: readonly Inline[]): string {
  return runs
    .map((r) => {
      let t = escapeXml(r.text).replace(/\t/g, ' ').replace(/\n/g, '<br/>');
      if (r.mono) t = `<code>${t}</code>`;
      if (r.italic) t = `<em>${t}</em>`;
      if (r.bold) t = `<strong>${t}</strong>`;
      return t;
    })
    .join('');
}

function blockXhtml(b: Block, images: Set<string>): string {
  switch (b.k) {
    case 'h':
      return `<h${b.level}>${inlineXhtml(b.runs)}</h${b.level}>`;
    case 'hr':
      return '<hr/>';
    case 'img':
      if (!images.has(b.src)) return '';
      return `<figure class="img"><img src="${escapeXml(b.src)}" alt="${escapeXml(b.alt)}"/></figure>`;
    case 'p': {
      if (b.pre) return `<pre>${b.runs.map((r) => escapeXml(r.text)).join('')}</pre>`;
      const marker = b.list?.marker ? `${escapeXml(b.list.marker)} ` : '';
      const cls = b.list ? ` class="li d${Math.min(6, b.list.depth)}"` : '';
      const p = `<p${cls}>${marker}${inlineXhtml(b.runs)}</p>`;
      let out = p;
      for (let i = 0; i < (b.quote ?? 0) && i < 6; i++) out = `<blockquote>${out}</blockquote>`;
      return out;
    }
  }
}

const CSS = `body { margin: 0 4%; line-height: 1.5; }
h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 1.2em 0 0.5em; page-break-after: avoid; }
p { margin: 0 0 0.7em; }
p.li { margin-bottom: 0.3em; }
p.d1 { margin-left: 1.5em; } p.d2 { margin-left: 3em; } p.d3 { margin-left: 4.5em; }
p.d4, p.d5, p.d6 { margin-left: 6em; }
blockquote { margin: 0 0 0.7em 1.5em; }
pre { white-space: pre-wrap; font-family: monospace; }
figure.img { margin: 1em 0; text-align: center; }
figure.img img { max-width: 100%; height: auto; }
`;

function chapterXhtml(title: string, blocks: readonly Block[], lang: string, images: Set<string>): string {
  const body = blocks.map((b) => blockXhtml(b, images)).filter(Boolean).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(lang)}" lang="${escapeXml(lang)}">
<head>
<meta charset="UTF-8"/>
<title>${escapeXml(title)}</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
<section epub:type="chapter">
${body}
</section>
</body>
</html>
`;
}

export function buildEpub(input: EpubWriteInput): Uint8Array {
  const lang = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{1,8})*$/.test(input.language) ? input.language : 'und';
  const title = input.title.trim() || 'Untitled';
  const modified = isoSeconds(input.modified ?? new Date());
  const images = (input.images ?? []).filter((im) => SAFE_NAME.test(im.name) && !/^(?:chapter-\d+\.xhtml|nav\.xhtml|toc\.ncx|style\.css|content\.opf)$/.test(im.name));
  const imageNames = new Set(images.map((i) => i.name));
  const chapters = input.chapters.length ? input.chapters : [{ title, blocks: [] }];
  const pad = Math.max(3, String(chapters.length).length);
  const chapFiles = chapters.map((_, i) => `chapter-${String(i + 1).padStart(pad, '0')}.xhtml`);
  const chapTitle = (i: number) => chapters[i]!.title.trim() || `${title} (${i + 1})`;

  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="${escapeXml(lang)}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">${escapeXml(input.identifier)}</dc:identifier>
<dc:title>${escapeXml(title)}</dc:title>
<dc:language>${escapeXml(lang)}</dc:language>
${input.author?.trim() ? `<dc:creator>${escapeXml(input.author.trim())}</dc:creator>\n` : ''}<meta property="dcterms:modified">${modified}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="css" href="style.css" media-type="text/css"/>
${chapFiles.map((f, i) => `<item id="c${i + 1}" href="${f}" media-type="application/xhtml+xml"/>`).join('\n')}
${images.map((im, i) => `<item id="img${i + 1}" href="${escapeXml(im.name)}" media-type="${im.mime}"/>`).join('\n')}
</manifest>
<spine toc="ncx">
${chapFiles.map((_, i) => `<itemref idref="c${i + 1}"/>`).join('\n')}
</spine>
</package>
`;

  const nav = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(lang)}" lang="${escapeXml(lang)}">
<head>
<meta charset="UTF-8"/>
<title>${escapeXml(title)}</title>
</head>
<body>
<nav epub:type="toc" id="toc">
<h1>${escapeXml(title)}</h1>
<ol>
${chapFiles.map((f, i) => `<li><a href="${f}">${escapeXml(chapTitle(i))}</a></li>`).join('\n')}
</ol>
</nav>
</body>
</html>
`;

  const ncx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1" xml:lang="${escapeXml(lang)}">
<head>
<meta name="dtb:uid" content="${escapeXml(input.identifier)}"/>
<meta name="dtb:depth" content="1"/>
<meta name="dtb:totalPageCount" content="0"/>
<meta name="dtb:maxPageNumber" content="0"/>
</head>
<docTitle><text>${escapeXml(title)}</text></docTitle>
<navMap>
${chapFiles
  .map(
    (f, i) =>
      `<navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>${escapeXml(chapTitle(i))}</text></navLabel><content src="${f}"/></navPoint>`,
  )
  .join('\n')}
</navMap>
</ncx>
`;

  const container = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles>
</container>
`;

  // Thứ tự khoá = thứ tự trong zip: "mimetype" phải đứng đầu và không nén
  const files: Zippable = {
    mimetype: [strToU8('application/epub+zip'), { level: 0 }],
    'META-INF/container.xml': strToU8(container),
    'OEBPS/content.opf': strToU8(opf),
    'OEBPS/nav.xhtml': strToU8(nav),
    'OEBPS/toc.ncx': strToU8(ncx),
    'OEBPS/style.css': strToU8(CSS),
  };
  chapters.forEach((c, i) => {
    files[`OEBPS/${chapFiles[i]}`] = strToU8(chapterXhtml(chapTitle(i), c.blocks, lang, imageNames));
  });
  // Ảnh đã nén sẵn → lưu, không nén lại
  for (const im of images) files[`OEBPS/${im.name}`] = [im.data, { level: 0 }];
  return zipSync(files, { level: 6 });
}
