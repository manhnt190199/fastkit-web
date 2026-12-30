import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PDFDocument } from '@cantoo/pdf-lib';
import { buildQuotePdf } from './pdf';
import { computeTotals, emptyDoc, type QuoteDoc } from './logic';

beforeAll(() => {
  // Giả lập fetch font cùng origin bằng file trong public/.
  vi.stubGlobal('fetch', async (url: string) => {
    const buf = await readFile(`public${url}`);
    return { ok: true, status: 200, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
  });
});
afterAll(() => vi.unstubAllGlobals());

describe('buildQuotePdf', () => {
  it('tạo PDF A4 tiếng Việt, tự sang trang khi nhiều dòng', async () => {
    const doc: QuoteDoc = {
      ...emptyDoc('2026-12-07'),
      number: 'BG-001',
      seller: { name: 'Công ty TNHH Ánh Dương', address: '12 Lê Lợi, Quận 1', phone: '0912 345 678', email: 'a@example.com', taxId: '0312345678', bank: '' },
      buyer: { name: 'Anh Nguyễn Văn Bình', address: '', phone: '', email: '', taxId: '' },
      items: Array.from({ length: 60 }, (_, i) => ({
        id: String(i),
        name: `Sản phẩm số ${i + 1} — mô tả rất dài để kiểm tra việc tự động xuống dòng trong ô tên hàng hoá dịch vụ`,
        unit: 'cái',
        qty: '2',
        price: '125.000',
        discount: i % 2 ? '10' : '',
      })),
      notes: 'Giao hàng trong 3 ngày.\nThanh toán chuyển khoản.',
    };
    const totals = computeTotals(doc, 'vi');
    const bytes = await buildQuotePdf(doc, totals, 'vi');
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    const back = await PDFDocument.load(bytes);
    expect(back.getPageCount()).toBeGreaterThan(1);
    const [w, h] = [back.getPage(0).getWidth(), back.getPage(0).getHeight()];
    expect(Math.round(w)).toBe(595);
    expect(Math.round(h)).toBe(842);
  }, 30_000);

  it('bản tiếng Anh, có logo PNG', async () => {
    // PNG 1×1 hợp lệ
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
      (c) => c.charCodeAt(0),
    );
    const doc: QuoteDoc = { ...emptyDoc('2026-12-07'), type: 'receipt', items: [{ id: '1', name: 'Service', unit: '', qty: '1', price: '1,000', discount: '' }] };
    const bytes = await buildQuotePdf(doc, computeTotals(doc, 'en'), 'en', { bytes: png, width: 1, height: 1 });
    const back = await PDFDocument.load(bytes);
    expect(back.getPageCount()).toBe(1);
  }, 30_000);
});
