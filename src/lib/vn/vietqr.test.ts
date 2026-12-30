import { describe, expect, it } from 'vitest';
import { buildVietQrPayload, crc16ccitt, parseTlv, sanitizeMessage, tlv, validateVietQr, verifyCrc } from './vietqr';
import { BANKS_VN } from '@/config/banks-vn';

describe('CRC16-CCITT (FALSE)', () => {
  it('vector chuẩn "123456789" → 0x29B1', () => expect(crc16ccitt('123456789')).toBe(0x29b1));
  it('chuỗi rỗng → 0xFFFF', () => expect(crc16ccitt('')).toBe(0xffff));
});

describe('TLV', () => {
  it('độ dài 2 chữ số', () => {
    expect(tlv('58', 'VN')).toBe('5802VN');
    expect(tlv('54', '1')).toBe('54011');
    expect(tlv('00', 'x'.repeat(12))).toBe(`0012${'x'.repeat(12)}`);
  });
  it('từ chối giá trị > 99 ký tự hoặc ngoài ASCII', () => {
    expect(() => tlv('62', 'x'.repeat(100))).toThrow();
    expect(() => tlv('08', 'Tiền')).toThrow();
  });
});

describe('payload VietQR', () => {
  const base = { bin: '970436', accountNumber: '0011001234567' };

  it('QR tĩnh: cấu trúc đúng từng trường', () => {
    const p = buildVietQrPayload(base);
    expect(verifyCrc(p)).toBe(true);
    const top = parseTlv(p);
    expect(top.map((f) => f.id)).toEqual(['00', '01', '38', '53', '58', '63']);
    expect(top[0]!.value).toBe('01');
    expect(top[1]!.value).toBe('11');
    const m = parseTlv(top[2]!.value);
    expect(m).toEqual([
      { id: '00', value: 'A000000727' },
      { id: '01', value: '00069704360113' + '0011001234567' },
      { id: '02', value: 'QRIBFTTA' },
    ]);
    expect(parseTlv(m[1]!.value)).toEqual([
      { id: '00', value: '970436' },
      { id: '01', value: '0011001234567' },
    ]);
    expect(top[3]!.value).toBe('704');
    expect(top[4]!.value).toBe('VN');
    expect(p.startsWith('000201010211385')).toBe(true);
  });

  it('QR động: có số tiền và nội dung', () => {
    const p = buildVietQrPayload({ ...base, amount: 150000, message: 'Thanh toan don 123' });
    const top = parseTlv(p);
    expect(top.map((f) => f.id)).toEqual(['00', '01', '38', '53', '54', '58', '62', '63']);
    expect(top[1]!.value).toBe('12');
    expect(top[4]!.value).toBe('150000');
    expect(parseTlv(top[6]!.value)).toEqual([{ id: '08', value: 'Thanh toan don 123' }]);
    expect(verifyCrc(p)).toBe(true);
    // CRC phải khớp với tính độc lập trên toàn chuỗi kể cả "6304".
    expect(p.slice(-4)).toBe(crc16ccitt(p.slice(0, -4)).toString(16).toUpperCase().padStart(4, '0'));
  });

  it('khớp chuỗi tính độc lập (bản cài đặt Python riêng)', () =>
    expect(buildVietQrPayload({ ...base, amount: 150000, message: 'Thanh toan don 123' })).toBe(
      '00020101021238570010A00000072701270006970436011300110012345670208QRIBFTTA530370454061500005802VN62220818Thanh toan don 12363045DDA',
    ));

  it('số thẻ dùng QRIBFTTC', () => {
    const p = buildVietQrPayload({ bin: '970436', accountNumber: '9704360000000000', service: 'card' });
    expect(p).toContain('0208QRIBFTTC');
  });

  it('phát hiện payload bị sửa', () => {
    const p = buildVietQrPayload({ ...base, amount: 10000 });
    expect(verifyCrc(p.replace('10000', '90000'))).toBe(false);
  });

  it('kiểm tra đầu vào', () => {
    expect(validateVietQr({ bin: '97043', accountNumber: '123456' })).toContain('bin');
    expect(validateVietQr({ bin: '970436', accountNumber: '12345' })).toContain('account');
    expect(validateVietQr({ bin: '970436', accountNumber: '1234-5678' })).toContain('account');
    expect(validateVietQr({ bin: '970436', accountNumber: '1'.repeat(20) })).toContain('account');
    expect(validateVietQr({ ...base, amount: 0 })).toContain('amount');
    expect(validateVietQr({ ...base, amount: 1.5 })).toContain('amount');
    expect(validateVietQr({ ...base, amount: 1_000_000_000_000 })).toContain('amount');
    expect(validateVietQr({ ...base, amount: 999_999_999_999 })).toEqual([]);
    expect(validateVietQr({ ...base, message: 'Tiền nhà' })).toContain('message');
    expect(() => buildVietQrPayload({ ...base, message: 'Tiền nhà' })).toThrow();
  });
});

describe('làm sạch nội dung', () => {
  it('bỏ dấu và ký tự đặc biệt', () => {
    const r = sanitizeMessage('Tiền nhà tháng 12/2026 — phòng #3!');
    expect(r.value).toBe('Tien nha thang 12 2026 phong 3');
    expect(r.changed).toBe(true);
    expect(r.value).toMatch(/^[A-Za-z0-9 ]*$/);
  });
  it('NFD và đ', () => expect(sanitizeMessage('Đóng học phí'.normalize('NFD')).value).toBe('Dong hoc phi'));
  it('cắt còn 50 ký tự', () => {
    const r = sanitizeMessage('a'.repeat(60));
    expect(r.value).toHaveLength(50);
    expect(r.truncated).toBe(true);
  });
  it('nội dung hợp lệ giữ nguyên', () => expect(sanitizeMessage('Chuyen tien').changed).toBe(false));
  it('emoji bị loại', () => expect(sanitizeMessage('Mừng sinh nhật 🎂').value).toBe('Mung sinh nhat'));
});

describe('danh sách ngân hàng', () => {
  it('≥ 40 mục, BIN 6 chữ số, không trùng', () => {
    expect(BANKS_VN.length).toBeGreaterThanOrEqual(40);
    expect(BANKS_VN.every((b) => /^\d{6}$/.test(b.bin))).toBe(true);
    expect(new Set(BANKS_VN.map((b) => b.bin)).size).toBe(BANKS_VN.length);
  });
});
