import { describe, expect, it } from 'vitest';
import { removeAccents, VI_LOWER_ACCENTED, VI_UPPER_ACCENTED } from './diacritics';

const LOWER_PLAIN = 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd';

describe('bỏ dấu tiếng Việt', () => {
  it('đủ 134 ký tự có dấu', () => {
    expect(Array.from(VI_LOWER_ACCENTED)).toHaveLength(67);
    expect(Array.from(VI_UPPER_ACCENTED)).toHaveLength(67);
  });
  it('67 chữ thường (NFC)', () => expect(removeAccents(VI_LOWER_ACCENTED)).toBe(LOWER_PLAIN));
  it('67 chữ hoa (NFC)', () => expect(removeAccents(VI_UPPER_ACCENTED)).toBe(LOWER_PLAIN.toUpperCase()));
  it('67 chữ thường dạng tổ hợp (NFD)', () => expect(removeAccents(VI_LOWER_ACCENTED.normalize('NFD'))).toBe(LOWER_PLAIN));
  it('67 chữ hoa dạng tổ hợp (NFD)', () =>
    expect(removeAccents(VI_UPPER_ACCENTED.normalize('NFD'))).toBe(LOWER_PLAIN.toUpperCase()));
  it('từng ký tự đều thành ASCII', () => {
    for (const ch of VI_LOWER_ACCENTED + VI_UPPER_ACCENTED) expect(removeAccents(ch)).toMatch(/^[A-Za-z]$/);
  });
  it('câu đầy đủ', () =>
    expect(removeAccents('Cộng hoà xã hội chủ nghĩa Việt Nam')).toBe('Cong hoa xa hoi chu nghia Viet Nam'));
  it('đ/Đ', () => expect(removeAccents('Đường đi Đà Lạt')).toBe('Duong di Da Lat'));
  it('chữ Eth Ð gõ nhầm', () => expect(removeAccents('Ðà Nẵng')).toBe('Da Nang'));
  it('giữ nguyên chữ hoa/thường mặc định', () => expect(removeAccents('TIẾNG Việt')).toBe('TIENG Viet'));
  it('chuyển chữ thường', () => expect(removeAccents('TIẾNG Việt', 'lower')).toBe('tieng viet'));
  it('chuyển chữ hoa', () => expect(removeAccents('tiếng việt', 'upper')).toBe('TIENG VIET'));
  it('giữ nguyên số, ký tự đặc biệt, xuống dòng', () =>
    expect(removeAccents('Giá: 1.000đ\n– 50% (ưu đãi)!')).toBe('Gia: 1.000d\n– 50% (uu dai)!'));
  it('không làm hỏng chữ Hàn, chữ Nhật, emoji', () => expect(removeAccents('한국어 がぎ 🙂')).toBe('한국어 がぎ 🙂'));
  it('chuỗi rỗng', () => expect(removeAccents('')).toBe(''));
  it('dấu tiếng Pháp cũng được bỏ', () => expect(removeAccents('café crème')).toBe('cafe creme'));
});
