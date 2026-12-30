import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { zlibSync } from 'fflate';
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber } from '@cantoo/pdf-lib';
import type { Block } from '@/lib/epub/model';
import { epubToPdf, tokenize, type EpubPdfTask } from './layout';

const ttf = (name: string) => {
  const b = readFileSync(`public/fonts/pdf/${name}`);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/** PNG RGB w×h một màu (đủ hợp lệ để pdf-lib nhúng). */
function makePng(w: number, h: number): Uint8Array {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Uint8Array) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    dv.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
    return out;
  };
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const raw = new Uint8Array(h * (1 + w * 3));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set([200, 50, 50], y * (1 + w * 3) + 1 + x * 3);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibSync(raw)),
    chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const para = (text: string): Block => ({ k: 'p', runs: [{ text }] });
const LONG = 'Đây là một đoạn văn tiếng Việt khá dài để kiểm tra việc tự ngắt dòng và sang trang. '.repeat(12);

function task(over: Partial<EpubPdfTask['opts']> = {}): EpubPdfTask {
  return {
    fonts: { regular: ttf('Nunito_400Regular.ttf'), bold: ttf('Nunito_700Bold.ttf') },
    meta: { title: 'Sách thử', author: 'Tác giả', language: 'vi' },
    chapters: [
      { title: null, blocks: [{ k: 'img', src: 'OPS/cover.png', alt: 'Bìa' }] },
      {
        title: 'Chương 1',
        blocks: [
          { k: 'h', level: 1, runs: [{ text: 'Chương 1' }] },
          { k: 'p', runs: [{ text: 'Chữ ' }, { text: 'đậm', bold: true }, { text: ' và ' }, { text: 'nghiêng', italic: true }] },
          ...Array.from({ length: 20 }, () => para(LONG)),
          { k: 'h', level: 2, runs: [{ text: 'Mục 1.1' }] },
          { k: 'p', runs: [{ text: 'Mục danh sách' }], list: { depth: 1, marker: '•' } },
          { k: 'p', runs: [{ text: 'Trích dẫn' }], quote: 1 },
          { k: 'p', runs: [{ text: '  mã\n    thụt lề', mono: true }], pre: true },
          { k: 'hr' },
          para('https://example.com/' + 'x'.repeat(400)),
          para('Chữ Hán 中文 không có trong font'),
        ],
      },
      { title: 'Chương 2', blocks: [{ k: 'h', level: 1, runs: [{ text: 'Chương 2' }] }, para('Hết.')] },
    ],
    toc: [
      { title: 'Chương 1', depth: 0, chapter: 1, block: 0 },
      { title: 'Mục 1.1', depth: 1, chapter: 1, block: 22 },
      { title: 'Chương 2', depth: 0, chapter: 2, block: 0 },
    ],
    images: [{ src: 'OPS/cover.png', data: makePng(400, 600), kind: 'png' }],
    opts: { paper: 'a5', fontSize: 11, marginMm: 15, images: true, tocPage: true, pageNumbers: true, ...over },
    labels: { contents: 'Mục lục' },
  };
}

describe('EPUB → PDF: dàn trang', () => {
  it('tách token: từ, khoảng trắng, xuống dòng, tab', () => {
    expect(tokenize([{ text: 'a  b\nc\td', bold: true }]).map((t) => [t.t, t.text])).toEqual([
      ['w', 'a'],
      ['s', '  '],
      ['w', 'b'],
      ['br', '\n'],
      ['w', 'c'],
      ['tab', '\t'],
      ['w', 'd'],
    ]);
  });

  it('tạo PDF nhiều trang có trang mục lục, dấu trang lồng nhau, liên kết và metadata', async () => {
    const res = await epubToPdf(task());
    const doc = await PDFDocument.load(res.pdf);
    expect(doc.getPageCount()).toBe(res.pages);
    expect(res.pages).toBeGreaterThan(5);
    expect(res.missingChars).toBe(2);
    expect(res.skippedImages).toBe(0);
    expect(doc.getTitle()).toBe('Sách thử');
    expect(doc.getAuthor()).toBe('Tác giả');
    // A5
    expect(doc.getPage(0).getWidth()).toBeCloseTo(419.53, 1);
    // Trang 1 = mục lục, có 3 liên kết
    const annots = doc.getPage(0).node.lookup(PDFName.of('Annots'), PDFArray);
    expect(annots.size()).toBe(3);
    // Dấu trang: 2 mục cấp 1, "Chương 1" có 1 mục con
    const outlines = doc.catalog.lookup(PDFName.of('Outlines'), PDFDict);
    expect(outlines.lookup(PDFName.of('Count'), PDFNumber).asNumber()).toBe(2);
    const first = outlines.lookup(PDFName.of('First'), PDFDict);
    expect(first.lookup(PDFName.of('Title'), PDFHexString).decodeText()).toBe('Chương 1');
    const child = first.lookup(PDFName.of('First'), PDFDict);
    expect(child.lookup(PDFName.of('Title'), PDFHexString).decodeText()).toBe('Mục 1.1');
    const last = outlines.lookup(PDFName.of('Last'), PDFDict);
    expect(last.lookup(PDFName.of('Title'), PDFHexString).decodeText()).toBe('Chương 2');
  });

  it('bỏ ảnh và trang mục lục khi tắt; ảnh hỏng được đếm', async () => {
    const t = task({ images: false, tocPage: false });
    const without = await epubToPdf(t);
    const doc = await PDFDocument.load(without.pdf);
    expect(doc.getPage(0).node.lookupMaybe(PDFName.of('Annots'), PDFArray)?.size() ?? 0).toBe(0);
    // Không có trang bìa (chỉ có ảnh) và không có trang mục lục
    const withAll = await epubToPdf(task());
    expect(without.pages).toBe(withAll.pages - 2);

    const broken = task();
    broken.images = [{ src: 'OPS/cover.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), kind: 'png' }];
    const r = await epubToPdf(broken);
    expect(r.skippedImages).toBe(1);
  });
});
