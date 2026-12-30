import { describe, expect, it } from 'vitest';
import { detectEncoding, isPlausibleSyllable, legacyToUnicode, unicodeToLegacy } from './legacy-encodings';
import { VI_LOWER_ACCENTED, VI_UPPER_ACCENTED } from './diacritics';

const SENTENCE = 'Cộng hoà xã hội chủ nghĩa Việt Nam';
const SENTENCE_TCVN3 = 'Céng hoµ x· héi chñ nghÜa ViÖt Nam';
const SENTENCE_VNI = 'Coäng hoaø xaõ hoäi chuû nghóa Vieät Nam';

describe('TCVN3 (ABC)', () => {
  it('câu mẫu đã biết', () => expect(legacyToUnicode(SENTENCE_TCVN3, 'tcvn3')).toBe(SENTENCE));
  it('Độc lập – Tự do – Hạnh phúc', () =>
    expect(legacyToUnicode('§éc lËp - Tù do - H¹nh phóc', 'tcvn3')).toBe('Độc lập - Tự do - Hạnh phúc'));
  it('chữ "ư" (mã 0xAD, soft hyphen)', () => expect(legacyToUnicode('tr­êng', 'tcvn3')).toBe('trường'));
  it('vòng tròn 67 chữ thường', () =>
    expect(legacyToUnicode(unicodeToLegacy(VI_LOWER_ACCENTED, 'tcvn3'), 'tcvn3')).toBe(VI_LOWER_ACCENTED));
  it('vòng tròn 67 chữ hoa qua font .VnTimeH', () =>
    expect(legacyToUnicode(unicodeToLegacy(VI_UPPER_ACCENTED, 'tcvn3h'), 'tcvn3h')).toBe(VI_UPPER_ACCENTED));
  it('7 chữ hoa có trong font thường', () =>
    expect(legacyToUnicode(unicodeToLegacy('ĂÂÊÔƠƯĐ', 'tcvn3'), 'tcvn3')).toBe('ĂÂÊÔƠƯĐ'));
  it('mỗi chữ có dấu mã hoá thành đúng 1 ký tự khác nhau', () => {
    const enc = Array.from(VI_LOWER_ACCENTED, (c) => unicodeToLegacy(c, 'tcvn3'));
    expect(enc.every((e) => e.length === 1)).toBe(true);
    expect(new Set(enc).size).toBe(67);
  });
  it('font chữ hoa .VnTimeH', () =>
    expect(legacyToUnicode('CéNG HOµ X· HéI CHñ NGHÜA VIÖT NAM', 'tcvn3h')).toBe('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM'));
  it('giữ nguyên ASCII', () => expect(legacyToUnicode('ABC xyz 123 !?', 'tcvn3')).toBe('ABC xyz 123 !?'));
});

describe('VNI Windows', () => {
  it('câu mẫu', () => expect(legacyToUnicode(SENTENCE_VNI, 'vni')).toBe(SENTENCE));
  it('ươ + dấu (người, trường)', () => expect(legacyToUnicode('ngöôøi tröôøng', 'vni')).toBe('người trường'));
  it('đ, Đ', () => expect(legacyToUnicode('ñi Ñaø Naüng', 'vni')).toBe('đi Đà Nẵng'));
  it('chữ hoa', () => expect(legacyToUnicode('VIEÄT NAM', 'vni')).toBe('VIỆT NAM'));
  it('chữ gốc hoa + dấu thường', () => expect(legacyToUnicode('Aùnh', 'vni')).toBe('Ánh'));
  it('vòng tròn 67 chữ thường', () =>
    expect(legacyToUnicode(unicodeToLegacy(VI_LOWER_ACCENTED, 'vni'), 'vni')).toBe(VI_LOWER_ACCENTED));
  it('vòng tròn 67 chữ hoa', () =>
    expect(legacyToUnicode(unicodeToLegacy(VI_UPPER_ACCENTED, 'vni'), 'vni')).toBe(VI_UPPER_ACCENTED));
  it('vòng tròn từng ký tự đứng giữa phụ âm', () => {
    for (const c of VI_LOWER_ACCENTED + VI_UPPER_ACCENTED) {
      const s = `t${c}n`;
      expect(legacyToUnicode(unicodeToLegacy(s, 'vni'), 'vni')).toBe(s);
    }
  });
  it('giữ nguyên ASCII', () => expect(legacyToUnicode('Hello 2026', 'vni')).toBe('Hello 2026'));
});

describe('tự nhận dạng', () => {
  it('TCVN3', () => expect(detectEncoding(SENTENCE_TCVN3)).toMatchObject({ kind: 'legacy', encoding: 'tcvn3' }));
  it('TCVN3 chữ hoa (.VnTimeH)', () =>
    expect(detectEncoding('CéNG HOµ X· HéI CHñ NGHÜA VIÖT NAM')).toMatchObject({ kind: 'legacy', encoding: 'tcvn3h' }));
  it('VNI', () => expect(detectEncoding(SENTENCE_VNI)).toMatchObject({ kind: 'legacy', encoding: 'vni' }));
  it('đoạn TCVN3 dài', () =>
    expect(detectEncoding(unicodeToLegacy('Hôm nay trời đẹp, chúng tôi đi dạo quanh hồ Gươm và ăn kem Tràng Tiền.', 'tcvn3'))).toMatchObject({
      kind: 'legacy',
      encoding: 'tcvn3',
    }));
  it('đoạn VNI dài', () =>
    expect(detectEncoding(unicodeToLegacy('Hôm nay trời đẹp, chúng tôi đi dạo quanh hồ Gươm và ăn kem Tràng Tiền.', 'vni'))).toMatchObject({
      kind: 'legacy',
      encoding: 'vni',
    }));
  it('Unicode sẵn', () => expect(detectEncoding(SENTENCE).kind).toBe('unicode'));
  it('Unicode chỉ có chữ Latin-1', () => expect(detectEncoding('Tôi là ai').kind).toBe('unicode'));
  it('ASCII', () => expect(detectEncoding('Hello world').kind).toBe('ascii'));
  it('âm tiết hợp lệ', () => {
    expect(isPlausibleSyllable('nghiêng')).toBe(true);
    expect(isPlausibleSyllable('khuya')).toBe(true);
    expect(isPlausibleSyllable('hoứa')).toBe(false);
  });
});
