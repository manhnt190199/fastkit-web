import { describe, expect, it } from 'vitest';
import { strToU8, zipSync, type Zippable } from 'fflate';
import { DOMParser } from '@xmldom/xmldom';
import { detectOffice } from '@/lib/security/magic-bytes';
import { readEpub, resolveHref, unzipEpub, type ParseFn, type XDoc } from './read';
import { buildEpub, escapeXml, xmlSafe } from './write';
import { bookToText, SEPARATOR } from './text';
import { EpubError } from './errors';
import type { Block } from './model';

/** DOMParser cho Node: lỗi cú pháp XML → null (giống ./dom.ts trên trình duyệt). */
const parse: ParseFn = (text, type) => {
  try {
    const doc = new DOMParser({
      onError: (level, msg) => {
        if (type !== 'text/html' && level !== 'warning') throw new Error(msg);
      },
    }).parseFromString(text, type);
    return doc as unknown as XDoc;
  } catch {
    return null;
  }
};

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 2, 0, 0, 0, 3]);

function epubFrom(files: Record<string, string | Uint8Array>): Uint8Array {
  const z: Zippable = { mimetype: [strToU8('application/epub+zip'), { level: 0 }] };
  for (const [k, v] of Object.entries(files)) z[k] = typeof v === 'string' ? strToU8(v) : v;
  return zipSync(z);
}

const CONTAINER = `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`;

describe('ghi EPUB', () => {
  it('mimetype là mục đầu tiên, không nén (nhận dạng được là EPUB)', () => {
    const bytes = buildEpub({ title: 'T', language: 'vi', identifier: 'urn:uuid:1', chapters: [{ title: 'A', blocks: [] }] });
    const ascii = (o: number, n: number) => String.fromCharCode(...bytes.subarray(o, o + n));
    expect(ascii(0, 4)).toBe('PK\x03\x04');
    expect(bytes[8]! | (bytes[9]! << 8)).toBe(0); // phương thức nén = stored
    expect(ascii(30, 8)).toBe('mimetype');
    expect(ascii(38, 20)).toBe('application/epub+zip');
    expect(detectOffice(bytes.subarray(0, 512), bytes)).toBe('epub');
  });

  it('escape mọi chữ, bỏ ký tự không hợp lệ trong XML', () => {
    expect(escapeXml(`a<b>&"'`)).toBe('a&lt;b&gt;&amp;&quot;&#39;');
    expect(xmlSafe('a\u0001b\u000bc😀\ud800d')).toBe('abc😀d');
  });
});

describe('đọc EPUB', () => {
  it('ghi rồi đọc lại giữ nguyên nội dung (round-trip)', async () => {
    const ch1: Block[] = [
      { k: 'h', level: 1, runs: [{ text: 'Chương 1: Mở đầu' }] },
      { k: 'p', runs: [{ text: 'Tiếng Việt có dấu, ' }, { text: 'đậm', bold: true }, { text: ' và ' }, { text: 'nghiêng', italic: true }, { text: '.' }] },
      { k: 'p', runs: [{ text: 'Ký tự đặc biệt <script>alert(1)</script> & "ngoặc" \'đơn\'' }] },
      { k: 'p', runs: [{ text: 'Dòng một\nDòng hai' }] },
      { k: 'img', src: 'page-001.png', alt: 'Hình 1' },
    ];
    const ch2: Block[] = [
      { k: 'h', level: 2, runs: [{ text: 'Phần hai' }] },
      { k: 'p', runs: [{ text: 'Kết thúc.' }] },
    ];
    const bytes = buildEpub({
      title: 'Sách <thử>',
      author: 'Tác Giả & Cộng sự',
      language: 'vi',
      identifier: 'urn:uuid:12345678-1234-4234-8234-123456789abc',
      modified: new Date('2026-12-09T08:30:15.123Z'),
      chapters: [
        { title: 'Chương 1: Mở đầu', blocks: ch1 },
        { title: 'Phần hai', blocks: ch2 },
      ],
      images: [{ name: 'page-001.png', data: PNG, mime: 'image/png' }],
    });

    const files = unzipEpub(bytes);
    const opf = new TextDecoder().decode(files.get('OEBPS/content.opf'));
    expect(opf).toContain('<meta property="dcterms:modified">2026-12-09T08:30:15Z</meta>');
    // Mọi phần XML đều well-formed
    for (const [name, data] of files) {
      if (!/\.(xhtml|opf|ncx|xml)$/.test(name)) continue;
      expect(parse(new TextDecoder().decode(data), 'application/xml'), name).not.toBeNull();
    }

    const book = await readEpub(bytes, parse, { images: true });
    expect(book.title).toBe('Sách <thử>');
    expect(book.author).toBe('Tác Giả & Cộng sự');
    expect(book.language).toBe('vi');
    expect(book.chapters.map((c) => c.title)).toEqual(['Chương 1: Mở đầu', 'Phần hai']);
    expect(book.toc.map((t) => [t.title, t.chapter, t.block])).toEqual([
      ['Chương 1: Mở đầu', 0, 0],
      ['Phần hai', 1, 0],
    ]);
    expect(book.chapters[0]!.blocks).toEqual(ch1.map((b) => (b.k === 'img' ? { ...b, src: 'OEBPS/page-001.png' } : b)));
    expect(book.chapters[1]!.blocks).toEqual(ch2);
    expect(book.images.get('OEBPS/page-001.png')).toEqual(PNG);
  });

  it('EPUB 2 (NCX): bỏ script/style/form, đọc danh sách, trích dẫn, bảng, ảnh trong gói; bỏ ảnh bên ngoài', async () => {
    const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="id">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Old Book</dc:title><dc:creator>A</dc:creator><dc:creator>B</dc:creator><dc:language>en</dc:language></metadata>
<manifest>
<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
<item id="cover" href="Text/cover.xhtml" media-type="application/xhtml+xml"/>
<item id="c1" href="Text/ch%201.xhtml" media-type="application/xhtml+xml"/>
<item id="notes" href="Text/notes.xhtml" media-type="application/xhtml+xml"/>
<item id="img" href="Images/cover.jpg" media-type="image/jpeg"/>
<item id="pic" href="Images/p.png" media-type="image/png"/>
</manifest>
<spine toc="ncx"><itemref idref="notes" linear="no"/><itemref idref="cover"/><itemref idref="c1"/></spine>
</package>`;
    const ncx = `<?xml version="1.0"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><navMap>
<navPoint id="a"><navLabel><text>Chapter One</text></navLabel><content src="Text/ch%201.xhtml"/>
<navPoint id="b"><navLabel><text>Section B</text></navLabel><content src="Text/ch%201.xhtml#secb"/></navPoint></navPoint>
</navMap></ncx>`;
    const cover = `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink"><head><title>Cover</title></head><body>
<svg xmlns="http://www.w3.org/2000/svg"><image xlink:href="../Images/cover.jpg"/></svg></body></html>`;
    // &nbsp; không khai báo → XML lỗi → đọc lại kiểu HTML
    const ch1 = `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>x</title>
<style>p { color: red }</style><script>alert('x')</script><link rel="stylesheet" href="http://example.com/a.css"/></head><body>
<h1>Chapter&nbsp;One</h1>
<p>Hello   <b>bold</b><i> italic</i><br/>next line<span epub:type="pagebreak" title="5">5</span></p>
<form><input value="secret"/><button>Click</button></form>
<ul><li>one</li><li>two<ol start="3"><li>three</li></ol></li></ul>
<blockquote><p>quoted</p></blockquote>
<pre>  code
    indented</pre>
<table><tr><th>H1</th><th>H2</th></tr><tr><td>a</td><td>b</td></tr></table>
<p id="secb">Section B <img src="http://example.com/track.png" alt="x"/><img src="../Images/p.png" alt="pic"/> after</p>
<p hidden="hidden">invisible</p>
<iframe src="http://example.com"></iframe>
</body></html>`;
    const notes = `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><p>Note 1</p></body></html>`;
    const bytes = epubFrom({
      'META-INF/container.xml': CONTAINER,
      'OPS/book.opf': opf,
      'OPS/toc.ncx': ncx,
      'OPS/Text/cover.xhtml': cover,
      'OPS/Text/ch 1.xhtml': ch1,
      'OPS/Text/notes.xhtml': notes,
      'OPS/Images/cover.jpg': new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
      'OPS/Images/p.png': PNG,
    });
    const book = await readEpub(bytes, parse, { images: true });
    expect(book.title).toBe('Old Book');
    expect(book.author).toBe('A, B');
    expect(book.chapters.map((c) => c.path)).toEqual(['OPS/Text/cover.xhtml', 'OPS/Text/ch 1.xhtml', 'OPS/Text/notes.xhtml']);
    expect(book.chapters[0]!.blocks).toEqual([{ k: 'img', src: 'OPS/Images/cover.jpg', alt: '' }]);
    const b = book.chapters[1]!.blocks;
    expect(b[0]).toEqual({ k: 'h', level: 1, runs: [{ text: 'Chapter One' }] });
    expect(b[1]).toEqual({
      k: 'p',
      runs: [{ text: 'Hello ' }, { text: 'bold', bold: true }, { text: ' italic', italic: true }, { text: '\nnext line' }],
    });
    expect(b[2]).toEqual({ k: 'p', runs: [{ text: 'one' }], list: { depth: 1, marker: '•' } });
    expect(b[3]).toEqual({ k: 'p', runs: [{ text: 'two' }], list: { depth: 1, marker: '•' } });
    expect(b[4]).toEqual({ k: 'p', runs: [{ text: 'three' }], list: { depth: 2, marker: '3.' } });
    expect(b[5]).toEqual({ k: 'p', runs: [{ text: 'quoted' }], quote: 1 });
    expect(b[6]).toEqual({ k: 'p', runs: [{ text: '  code\n    indented', mono: true }], pre: true });
    expect(b[7]).toEqual({ k: 'p', runs: [{ text: 'H1', bold: true }, { text: '\t' }, { text: 'H2', bold: true }] });
    expect(b[8]).toEqual({ k: 'p', runs: [{ text: 'a\tb' }] });
    expect(b[9]).toEqual({ k: 'p', runs: [{ text: 'Section B' }] });
    expect(b[10]).toEqual({ k: 'img', src: 'OPS/Images/p.png', alt: 'pic' });
    expect(b[11]).toEqual({ k: 'p', runs: [{ text: 'after' }] });
    expect(b).toHaveLength(12);
    const all = JSON.stringify(book.chapters);
    for (const bad of ['secret', 'Click', 'alert', 'color', 'evil', 'invisible']) expect(all).not.toContain(bad);
    expect(book.toc).toEqual([
      { title: 'Chapter One', depth: 0, chapter: 1, block: 0 },
      { title: 'Section B', depth: 1, chapter: 1, block: 9 },
    ]);
    expect(book.chapters[1]!.title).toBe('Chapter One');
    expect([...book.images.keys()].sort()).toEqual(['OPS/Images/cover.jpg', 'OPS/Images/p.png']);
  });

  it('mục lục trỏ tới id trùng tên thuộc tính của Object ("constructor", "toString", "__proto__")', async () => {
    const opf = `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>T</dc:title></metadata>
<manifest><item id="c1" href="c1.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="c1"/></spine></package>`;
    const c1 = `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><p>intro</p><h2 id="constructor">Constructor</h2><p>x</p><h2 id="toString">toString</h2><p>y</p><h2 id="__proto__">Proto</h2><p>z</p></body></html>`;
    const nav = `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>
<li><a href="c1.xhtml#constructor">Constructor</a></li><li><a href="c1.xhtml#toString">toString</a></li><li><a href="c1.xhtml#__proto__">Proto</a></li><li><a href="c1.xhtml#valueOf">Missing</a></li></ol></nav></body></html>`;
    const book = await readEpub(
      epubFrom({ 'META-INF/container.xml': CONTAINER, 'OPS/book.opf': opf, 'OPS/c1.xhtml': c1, 'OPS/nav.xhtml': nav }),
      parse,
    );
    expect(book.toc.map((t) => [t.title, t.block])).toEqual([
      ['Constructor', 1],
      ['toString', 3],
      ['Proto', 5],
      ['Missing', 0],
    ]);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('sách có DRM → lỗi drm; chỉ làm rối font thì vẫn đọc được', async () => {
    const base = {
      'META-INF/container.xml': CONTAINER,
      'OPS/book.opf': `<package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>X</dc:title></metadata><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="c"/></spine></package>`,
      'OPS/c.xhtml': `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Hi</p></body></html>`,
    };
    const enc = (uri: string, alg: string) =>
      `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#"><enc:EncryptedData><enc:EncryptionMethod Algorithm="${alg}"/><enc:CipherData><enc:CipherReference URI="${uri}"/></enc:CipherData></enc:EncryptedData></encryption>`;
    await expect(
      readEpub(epubFrom({ ...base, 'META-INF/encryption.xml': enc('OPS/c.xhtml', 'http://www.w3.org/2001/04/xmlenc#aes128-cbc') }), parse),
    ).rejects.toMatchObject({ code: 'drm' });
    await expect(readEpub(epubFrom({ ...base, 'META-INF/rights.xml': '<rights/>' }), parse)).rejects.toMatchObject({ code: 'drm' });
    const ok = await readEpub(
      epubFrom({ ...base, 'META-INF/encryption.xml': enc('OPS/fonts/a.otf', 'http://www.idpf.org/2008/embedding') }),
      parse,
    );
    expect(ok.chapters[0]!.blocks).toEqual([{ k: 'p', runs: [{ text: 'Hi' }] }]);
  });

  it('chặn zip bomb và file không phải zip', () => {
    const big = zipSync({ mimetype: strToU8('application/epub+zip'), 'a.xhtml': new Uint8Array(5000) });
    expect(() => unzipEpub(big, 1000)).toThrow(EpubError);
    expect(() => unzipEpub(big, 1000)).toThrow(/tooLarge/);
    expect(() => unzipEpub(new Uint8Array([1, 2, 3, 4, 5]))).toThrow(/not zip/);
  });

  it('đường dẫn: giải mã URL, bỏ liên kết ngoài', () => {
    expect(resolveHref('OPS/Text/', '../Images/a%20b.jpg#x')).toEqual({ path: 'OPS/Images/a b.jpg', frag: 'x' });
    expect(resolveHref('OPS/', '/root.xhtml')).toEqual({ path: 'root.xhtml', frag: '' });
    for (const ext of ['http://x/a.png', 'data:image/png;base64,AAA', '//x/a.png', 'javascript:alert(1)', 'file:///etc/passwd'])
      expect(resolveHref('OPS/', ext)).toBeNull();
  });
});

describe('EPUB → TXT', () => {
  const book = {
    title: 'Sách',
    author: 'Tác giả',
    chapters: [
      { path: 'a', title: null, anchors: {}, blocks: [{ k: 'img', src: 'x', alt: '' }] as Block[] },
      {
        path: 'b',
        title: 'Chương 1',
        anchors: {},
        blocks: [
          { k: 'h', level: 1, runs: [{ text: 'Chương 1' }] },
          { k: 'p', runs: [{ text: 'Đoạn một.' }] },
          { k: 'p', runs: [{ text: 'Mục' }], list: { depth: 1, marker: '•' } },
        ] as Block[],
      },
    ],
  };
  it('có dòng phân cách chương, bỏ chương chỉ có ảnh, không lặp tên chương', () => {
    expect(bookToText(book, { blankLines: true, separators: true })).toBe(
      `Sách\nTác giả\n\n${SEPARATOR}\nChương 1\n${SEPARATOR}\n\nĐoạn một.\n\n• Mục\n`,
    );
  });
  it('bỏ dòng trống và dòng phân cách', () => {
    expect(bookToText(book, { blankLines: false, separators: false })).toBe('Sách\nTác giả\nChương 1\nĐoạn một.\n• Mục\n');
  });
});
