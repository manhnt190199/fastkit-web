import { describe, expect, it } from 'vitest';
import { extractAll, normalizePhone, trimUrl } from './logic';

const opts = { dedupe: true, normalizePhones: true };

describe('extract-data', () => {
  it('email, bỏ trùng không phân biệt hoa thường', () => {
    const r = extractAll('Liên hệ an.nguyen@example.com, AN.NGUYEN@example.com hoặc hotro@sub.example.org.', opts);
    expect(r.emails).toEqual(['an.nguyen@example.com', 'hotro@sub.example.org']);
  });
  it('số di động Việt Nam nhiều dạng', () => {
    const t = 'Gọi 0912 345 678, 091.234.5678, +84 912-345-678, (+84)388123456, 84987654321 hoặc 0123456789 và 02838123456';
    const r = extractAll(t, opts);
    expect(r.phones).toEqual(['0912345678', '0388123456', '0987654321']);
    expect(extractAll(t, { dedupe: false, normalizePhones: false }).phones).toEqual([
      '0912 345 678',
      '091.234.5678',
      '+84 912-345-678',
      '(+84)388123456',
      '84987654321',
    ]);
  });
  it('không lấy chuỗi số dài hơn', () => {
    expect(extractAll('Mã 109123456789 và 50912345678', opts).phones).toEqual([]);
    expect(normalizePhone('+84 912 345 678')).toBe('0912345678');
  });
  it('URL, bỏ dấu câu cuối', () => {
    const r = extractAll('Xem https://example.com/a?b=1. Hoặc (www.example.org/x) và https://example.com/wiki/A_(b)', opts);
    expect(r.urls).toEqual(['https://example.com/a?b=1', 'www.example.org/x', 'https://example.com/wiki/A_(b)']);
    expect(trimUrl('https://example.com/!')).toBe('https://example.com/');
  });
  it('số, hashtag tiếng Việt, mention', () => {
    const r = extractAll('Giá 1.250.000đ, giảm 3,5% #KhuyếnMãi #2026 #mùa_hè @fastkit_vn gửi a@example.com', opts);
    expect(r.numbers).toEqual(['1.250.000', '3,5', '2026']);
    expect(r.hashtags).toEqual(['#KhuyếnMãi', '#mùa_hè']);
    expect(r.mentions).toEqual(['@fastkit_vn']);
  });
});
