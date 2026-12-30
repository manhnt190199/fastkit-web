import { describe, expect, it } from 'vitest';
import { numberToVietnameseWords as w, parseVietnameseNumber, NumberParseError } from './number-to-words';

const r = (v: number | bigint | string, opts = {}) => w(v, { capitalize: false, ...opts });

describe('đọc số thành chữ — các trường hợp cơ bản', () => {
  const cases: [number | bigint | string, string][] = [
    [0, 'không'],
    [5, 'năm'],
    [4, 'bốn'],
    [1, 'một'],
    [10, 'mười'],
    [11, 'mười một'],
    [14, 'mười bốn'],
    [15, 'mười lăm'],
    [20, 'hai mươi'],
    [21, 'hai mươi mốt'],
    [24, 'hai mươi tư'],
    [25, 'hai mươi lăm'],
    [55, 'năm mươi lăm'],
    [91, 'chín mươi mốt'],
    [100, 'một trăm'],
    [101, 'một trăm linh một'],
    [104, 'một trăm linh bốn'],
    [105, 'một trăm linh năm'],
    [110, 'một trăm mười'],
    [111, 'một trăm mười một'],
    [114, 'một trăm mười bốn'],
    [115, 'một trăm mười lăm'],
    [121, 'một trăm hai mươi mốt'],
    [999, 'chín trăm chín mươi chín'],
    [1000, 'một nghìn'],
    [1001, 'một nghìn không trăm linh một'],
    [1010, 'một nghìn không trăm mười'],
    [1015, 'một nghìn không trăm mười lăm'],
    [1100, 'một nghìn một trăm'],
    [10000, 'mười nghìn'],
    [21000, 'hai mươi mốt nghìn'],
    [100005, 'một trăm nghìn không trăm linh năm'],
    [1000000, 'một triệu'],
    [1000005, 'một triệu không trăm linh năm'],
    [1005000, 'một triệu không trăm linh năm nghìn'],
    [1250000, 'một triệu hai trăm năm mươi nghìn'],
    [1000000000, 'một tỷ'],
    [1000000001, 'một tỷ không trăm linh một'],
    [2_000_000_000_000, 'hai nghìn tỷ'],
    [1_000_000_000_000_000n, 'một triệu tỷ'],
    [10n ** 18n, 'một tỷ tỷ'],
    [10n ** 18n + 5n, 'một tỷ tỷ không trăm linh năm'],
    [123_456_789_012n, 'một trăm hai mươi ba tỷ bốn trăm năm mươi sáu triệu bảy trăm tám mươi chín nghìn không trăm mười hai'],
  ];
  for (const [n, text] of cases) it(`${n} → ${text}`, () => expect(r(n)).toBe(text));
});

describe('tuỳ chọn', () => {
  it('ví dụ bắt buộc: 1.250.000 → Một triệu hai trăm năm mươi nghìn đồng', () => {
    expect(w('1.250.000', { suffix: 'đồng' })).toBe('Một triệu hai trăm năm mươi nghìn đồng');
  });
  it('đồng chẵn', () => expect(w(500000, { suffix: 'đồng chẵn' })).toBe('Năm trăm nghìn đồng chẵn'));
  it('lẻ / ngàn', () => expect(r(1005, { zeroTens: 'lẻ', thousand: 'ngàn' })).toBe('một ngàn không trăm lẻ năm'));
  it('viết hoa chữ đầu mặc định', () => expect(w(21)).toBe('Hai mươi mốt'));
  it('số âm', () => expect(r(-15)).toBe('âm mười lăm'));
  it('số âm dạng chuỗi', () => expect(r('-1.000')).toBe('âm một nghìn'));
  it('thập phân 12,5', () => expect(r('12,5')).toBe('mười hai phẩy năm'));
  it('thập phân 3,25', () => expect(r('3,25')).toBe('ba phẩy hai mươi lăm'));
  it('thập phân có số 0 đầu đọc từng chữ số', () => expect(r('0,05')).toBe('không phẩy không năm'));
  it('thập phân bỏ số 0 cuối', () => expect(r('7,50')).toBe('bảy phẩy năm'));
});

describe('phân tích chuỗi số', () => {
  const ints: [string, bigint][] = [
    ['1.250.000', 1250000n],
    ['1,250,000', 1250000n],
    ['1250000', 1250000n],
    ['1 250 000', 1250000n],
    ['1 250 000', 1250000n],
    ['+42', 42n],
    ['0007', 7n],
  ];
  for (const [s, n] of ints) it(`"${s}" → ${n}`, () => expect(parseVietnameseNumber(s).integer).toBe(n));

  it('1.250.000,75 (kiểu Việt Nam)', () => {
    const p = parseVietnameseNumber('1.250.000,75');
    expect([p.integer, p.fraction]).toEqual([1250000n, '75']);
  });
  it('1,250,000.75 (kiểu Anh – Mỹ)', () => {
    const p = parseVietnameseNumber('1,250,000.75');
    expect([p.integer, p.fraction]).toEqual([1250000n, '75']);
  });
  it('"1.250" hiểu là nghìn và có gợi ý', () => {
    const p = parseVietnameseNumber('1.250');
    expect(p.integer).toBe(1250n);
    expect(p.notes).toContain('dotAsThousands');
  });
  it('"1,250" hiểu là thập phân và có gợi ý mơ hồ', () => {
    const p = parseVietnameseNumber('1,250');
    expect([p.integer, p.fraction]).toEqual([1n, '25']);
    expect(p.notes).toContain('commaAmbiguous');
  });
  it('"12.5" hiểu là thập phân', () => {
    const p = parseVietnameseNumber('12.5');
    expect([p.integer, p.fraction]).toEqual([12n, '5']);
  });
  it('"0.500" là thập phân', () => expect(parseVietnameseNumber('0.500').fraction).toBe('5'));
  it('"-0" không âm', () => expect(parseVietnameseNumber('-0').negative).toBe(false));
  for (const bad of ['', 'abc', '1.2.34', '12,34,5', '1..2', '1,2.3,4'])
    it(`báo lỗi với "${bad}"`, () => expect(() => parseVietnameseNumber(bad)).toThrow(NumberParseError));
  it('quá dài', () => expect(() => parseVietnameseNumber('1'.repeat(40))).toThrow(NumberParseError));
});
