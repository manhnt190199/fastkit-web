import { describe, expect, it } from 'vitest';
import { PDFDocument } from '@cantoo/pdf-lib';
import { zlibSync } from 'fflate';
import { runPdfOp } from './ops';

async function makePdf(sizes: [number, number][], rotate?: number): Promise<ArrayBuffer> {
  const doc = await PDFDocument.create();
  for (const s of sizes) {
    const p = doc.addPage(s);
    if (rotate) p.setRotation({ type: 'degrees' as never, angle: rotate } as never);
  }
  const b = await doc.save();
  return b.slice().buffer as ArrayBuffer;
}

const sizesOf = async (buf: ArrayBuffer) =>
  (await PDFDocument.load(buf)).getPages().map((p) => [Math.round(p.getWidth()), Math.round(p.getHeight())]);

/** PNG 2×1 RGBA tối giản (để test embedPng). */
function tinyPng(): ArrayBuffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: number[]) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const u32 = (v: number) => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  const chunk = (type: string, data: number[]) => {
    const td = [...type].map((c) => c.charCodeAt(0)).concat(data);
    return [...u32(data.length), ...td, ...u32(crc(td))];
  };
  const raw = [0, 255, 0, 0, 255, 0, 0, 255, 128];
  const bytes = [
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ...chunk('IHDR', [...u32(2), ...u32(1), 8, 6, 0, 0, 0]),
    ...chunk('IDAT', Array.from(zlibSync(new Uint8Array(raw)))),
    ...chunk('IEND', []),
  ];
  return new Uint8Array(bytes).buffer;
}

describe('runPdfOp', () => {
  const noop = () => {};

  it('ghép giữ thứ tự file', async () => {
    const a = await makePdf([[100, 100], [101, 101]]);
    const b = await makePdf([[200, 200]]);
    const r = await runPdfOp({ op: 'merge', files: [b, a] }, noop);
    expect(r.pages).toBe(3);
    expect(await sizesOf(r.pdfs[0]!)).toEqual([[200, 200], [100, 100], [101, 101]]);
  });

  it('tách theo nhóm', async () => {
    const src = await makePdf([[100, 100], [101, 101], [102, 102]]);
    const r = await runPdfOp({ op: 'split', file: src, groups: [[0, 2], [1]] }, noop);
    expect(r.pdfs).toHaveLength(2);
    expect(await sizesOf(r.pdfs[0]!)).toEqual([[100, 100], [102, 102]]);
    expect(await sizesOf(r.pdfs[1]!)).toEqual([[101, 101]]);
  });

  it('xoay cộng dồn góc sẵn có', async () => {
    const src = await makePdf([[100, 100], [100, 100]], 90);
    const r = await runPdfOp({ op: 'rotate', file: src, rotations: [270, 90] }, noop);
    const doc = await PDFDocument.load(r.pdfs[0]!);
    expect(doc.getPages().map((p) => p.getRotation().angle)).toEqual([0, 180]);
  });

  it('sắp xếp + xoá trang; thứ tự không hợp lệ bị từ chối', async () => {
    const src = await makePdf([[100, 100], [101, 101], [102, 102]]);
    const r = await runPdfOp({ op: 'reorder', file: src.slice(0), order: [2, 0] }, noop);
    expect(await sizesOf(r.pdfs[0]!)).toEqual([[102, 102], [100, 100]]);
    await expect(runPdfOp({ op: 'reorder', file: src.slice(0), order: [5] }, noop)).rejects.toMatchObject({ code: 'empty' });
  });

  it('ảnh → PDF đặt đúng khổ trang', async () => {
    const r = await runPdfOp(
      { op: 'images', pages: [{ bytes: tinyPng(), format: 'png', place: { pageW: 300, pageH: 400, x: 10, y: 10, w: 280, h: 140 } }] },
      noop,
    );
    expect(await sizesOf(r.pdfs[0]!)).toEqual([[300, 400]]);
  });

  it('nén (Node) trả về PDF hợp lệ và thống kê', async () => {
    const src = await makePdf([[100, 100]]);
    const r = await runPdfOp({ op: 'compress', file: src, level: 'high' }, noop);
    expect(r.compress).toBeDefined();
    expect(r.pages).toBe(1);
  });
});
