import { describe, expect, it } from 'vitest';
import { PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { compressImages, downscaleFactor, unpredictPng } from './compress';

describe('unpredictPng', () => {
  it('giải các bộ lọc None/Sub/Up/Average/Paeth', () => {
    // 2 kênh "màu" (colors=1), 3 cột, 5 hàng — mỗi hàng một bộ lọc
    const rows = [
      [0, 10, 20, 30], // None
      [1, 5, 5, 5], // Sub: 5,10,15
      [2, 1, 1, 1], // Up: 6,11,16
      [3, 2, 2, 2], // Average
      [4, 1, 1, 1], // Paeth
    ];
    const out = unpredictPng(new Uint8Array(rows.flat()), 1, 3, 5)!;
    expect(Array.from(out.slice(0, 3))).toEqual([10, 20, 30]);
    expect(Array.from(out.slice(3, 6))).toEqual([5, 10, 15]);
    expect(Array.from(out.slice(6, 9))).toEqual([6, 11, 16]);
    // Average: x0 = 2 + floor((0+6)/2)=5; x1 = 2 + floor((5+11)/2)=10; x2 = 2 + floor((10+16)/2)=15
    expect(Array.from(out.slice(9, 12))).toEqual([5, 10, 15]);
    // Paeth hàng cuối: a=trái, b=trên, c=trên-trái
    expect(out.length).toBe(15);
  });
  it('dữ liệu thiếu hoặc bộ lọc lạ → null', () => {
    expect(unpredictPng(new Uint8Array([0, 1]), 1, 3, 1)).toBeNull();
    expect(unpredictPng(new Uint8Array([9, 1, 2, 3]), 1, 3, 1)).toBeNull();
  });
});

describe('downscaleFactor', () => {
  it('ảnh vượt DPI mục tiêu bị thu nhỏ, ảnh nhỏ giữ nguyên', () => {
    // A4 cạnh dài 842pt ở 150 DPI → tối đa 1754 px
    expect(downscaleFactor(3508, 2480, 842, 150)).toBeCloseTo(1754 / 3508, 3);
    expect(downscaleFactor(1000, 800, 842, 150)).toBe(1);
  });
});

describe('compressImages (Node: không có OffscreenCanvas)', () => {
  it('vẫn nén Flate các stream chưa nén và tài liệu lưu/đọc lại được', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const big = new TextEncoder().encode('BT /F1 12 Tf 72 712 Td (Hello) Tj ET\n'.repeat(200));
    const ref = doc.context.register(doc.context.stream(big));
    const stats = await compressImages(doc, 'medium', () => {});
    expect(stats.imageSupport).toBe(false);
    expect(stats.streamsCompressed).toBeGreaterThanOrEqual(1);
    const s = doc.context.lookup(ref) as PDFRawStream;
    expect(s.dict.get(PDFName.of('Filter'))).toBe(PDFName.of('FlateDecode'));
    expect(s.contents.length).toBeLessThan(big.length);
    const bytes = await doc.save();
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });
});
