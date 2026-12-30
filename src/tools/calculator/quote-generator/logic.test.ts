import { describe, expect, it } from 'vitest';
import {
  amountInWords,
  computeTotals,
  docLabels,
  emptyDoc,
  formatDocDate,
  sanitizeDoc,
  sanitizeDrafts,
  upsertDraft,
  wrapText,
  type LineItem,
} from './logic';

const item = (name: string, qty: string, price: string, discount = '', unit = ''): LineItem => ({
  id: name || Math.random().toString(36),
  name,
  unit,
  qty,
  price,
  discount,
});

describe('computeTotals', () => {
  it('ví dụ tính tay: chiết khấu, số lượng lẻ, VAT 8%', () => {
    const t = computeTotals(
      {
        items: [
          item('Bàn làm việc', '2', '1.250.000', '10'), // 2.500.000 − 250.000 = 2.250.000
          item('Ghế', '3', '333.333'), // 999.999
          item('Dây cáp', '1,5', '12.345', '5'), // 18.517,5 → 18.518; CK 925,9 → 926; 17.592
          item('', '1', ''), // dòng trống bị bỏ
        ],
        vatRate: '8',
      },
      'vi',
    );
    expect(t.lines.map((l) => l.amount)).toEqual([2_250_000, 999_999, 17_592]);
    expect(t.lines.map((l) => l.index)).toEqual([1, 2, 3]);
    expect(t.grossTotal).toBe(3_518_517);
    expect(t.discountTotal).toBe(250_926);
    expect(t.subtotal).toBe(3_267_591);
    expect(t.vat).toBe(261_407); // 261.407,28
    expect(t.total).toBe(3_528_998);
    expect(t.errors).toEqual([]);
  });
  it('làm tròn nửa lên tới đồng', () => {
    const t = computeTotals({ items: [item('A', '3', '0,5')], vatRate: '10' }, 'vi');
    expect(t.lines[0]!.gross).toBe(2);
    expect(t.vat).toBe(0); // 0,2 → 0
  });
  it('không VAT', () => {
    const t = computeTotals({ items: [item('A', '1', '100.000')], vatRate: '' }, 'vi');
    expect(t.vatRate).toBeNull();
    expect(t.total).toBe(100_000);
  });
  it('báo lỗi theo dòng và bỏ dòng lỗi khỏi tổng', () => {
    const t = computeTotals(
      { items: [item('A', 'abc', '1000'), item('B', '1', '-5'), item('C', '1', '1000', '120'), item('D', '2', '500')], vatRate: '150' },
      'vi',
    );
    expect(t.errors).toEqual([
      { id: 'A', field: 'qty' },
      { id: 'B', field: 'price' },
      { id: 'C', field: 'discount' },
    ]);
    expect(t.subtotal).toBe(1000);
    expect(t.vatError).toBe(true);
    expect(t.vat).toBe(0);
  });
  it('số lượng trống = 1; nhập kiểu tiếng Anh', () => {
    const t = computeTotals({ items: [item('A', '', '1,500.5')], vatRate: '5' }, 'en');
    expect(t.lines[0]!.gross).toBe(1501);
    expect(t.vat).toBe(75); // 75,05
  });
});

describe('chữ, nhãn, ngày', () => {
  it('số tiền bằng chữ', () => {
    expect(amountInWords(1_250_000)).toBe('Một triệu hai trăm năm mươi nghìn đồng');
    expect(amountInWords(0)).toBe('Không đồng');
  });
  it('nhãn theo loại chứng từ', () => {
    expect(docLabels('receipt', 'vi').title).toBe('PHIẾU THU');
    expect(docLabels('retail', 'vi').sign).toEqual(['Người mua hàng', 'Người bán hàng']);
    expect(docLabels('quote', 'en').title).toBe('QUOTATION');
    expect(docLabels('quote', 'vi').disclaimer).toContain('123/2020/NĐ-CP');
  });
  it('ngày', () => {
    expect(formatDocDate('2026-12-07', 'vi')).toBe('Ngày 07 tháng 12 năm 2026');
    expect(formatDocDate('2026-12-07', 'en')).toBe('7 December 2026');
    expect(formatDocDate('x', 'vi')).toBe('');
  });
});

describe('wrapText', () => {
  const m = (s: string) => s.length;
  it('ngắt theo từ', () => {
    expect(wrapText('một hai ba bốn năm', 7, m)).toEqual(['một hai', 'ba bốn', 'năm']);
  });
  it('giữ xuống dòng, dòng trống', () => {
    expect(wrapText('a\n\nb c', 10, m)).toEqual(['a', '', 'b c']);
  });
  it('cắt từ quá dài', () => {
    expect(wrapText('abcdefghij xy', 4, m)).toEqual(['abcd', 'efgh', 'ij', 'xy']);
    expect(wrapText('ab abcdefgh', 4, m)).toEqual(['ab', 'abcd', 'efgh']);
  });
  it('chuỗi rỗng → một dòng rỗng', () => expect(wrapText('', 5, m)).toEqual(['']));
});

describe('dữ liệu nháp', () => {
  const today = '2026-12-07';
  it('bỏ dữ liệu hỏng, giữ phần hợp lệ', () => {
    const d = sanitizeDoc(
      { type: 'hack', date: '07/12/2026', seller: { name: 'Shop', bank: 1 }, items: [{ name: 'X', qty: 2, price: '10' }], vatRate: 8 },
      emptyDoc(today),
    );
    expect(d.type).toBe('quote');
    expect(d.date).toBe(today);
    expect(d.seller.name).toBe('Shop');
    expect(d.seller.bank).toBe('');
    expect(d.items[0]).toMatchObject({ name: 'X', qty: '', price: '10' });
    expect(d.vatRate).toBe('8');
    expect(sanitizeDoc(null, emptyDoc(today)).items).toHaveLength(1);
  });
  it('giới hạn số dòng và độ dài', () => {
    const d = sanitizeDoc({ items: Array.from({ length: 500 }, () => ({ name: 'x'.repeat(9999) })) }, emptyDoc(today));
    expect(d.items).toHaveLength(200);
    expect(d.items[0]!.name.length).toBe(500);
  });
  it('danh sách nháp: thay bản trùng tên, mới nhất lên đầu', () => {
    const doc = emptyDoc(today);
    let list = sanitizeDrafts('x', today);
    expect(list).toEqual([]);
    list = upsertDraft(list, { name: 'A', savedAt: 1, doc });
    list = upsertDraft(list, { name: 'B', savedAt: 2, doc });
    list = upsertDraft(list, { name: 'A', savedAt: 3, doc });
    expect(list.map((d) => `${d.name}${d.savedAt}`)).toEqual(['A3', 'B2']);
    expect(sanitizeDrafts([{ name: 'Z', savedAt: 'x', doc: {} }], today)[0]!.savedAt).toBe(0);
  });
});
