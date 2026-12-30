import { describe, expect, it } from 'vitest';
import {
  BarcodeError,
  C128,
  C39,
  C39_CHARS,
  EAN_TABLES,
  code128Values,
  code39CheckChar,
  encode,
  encodeCode39,
  encodeEan13,
  encodeEan8,
  encodeUpcA,
  gs1CheckDigit,
  layout,
  layoutToSvg,
  normalizeGs1,
} from './logic';

const str = (m: boolean[]) => m.map((b) => (b ? '1' : '0')).join('');

describe('số kiểm tra GS1', () => {
  it('ví dụ đã biết', () => {
    expect(gs1CheckDigit('400638133393')).toBe(1); // EAN-13 4006381333931
    expect(gs1CheckDigit('03600029145')).toBe(2); // UPC-A 036000291452
    expect(gs1CheckDigit('9638507')).toBe(4); // EAN-8 96385074
    expect(gs1CheckDigit('893460200001')).toBe(9); // tự tính tay: 8934602000019
  });
  it('tự thêm hoặc kiểm tra số cuối', () => {
    expect(normalizeGs1('400638133393', 13)).toBe('4006381333931');
    expect(normalizeGs1('4006 3813 3393 1', 13)).toBe('4006381333931');
    expect(() => normalizeGs1('4006381333932', 13)).toThrow(BarcodeError);
    try {
      normalizeGs1('4006381333932', 13);
    } catch (e) {
      expect((e as BarcodeError).code).toBe('checkDigit');
      expect((e as BarcodeError).detail.expected).toBe(1);
    }
    expect(() => normalizeGs1('12a', 13)).toThrow('digitsOnly');
    expect(() => normalizeGs1('123', 13)).toThrow('length');
    expect(() => normalizeGs1('', 13)).toThrow('empty');
  });
});

describe('bảng mã EAN', () => {
  it('L, G, R chuẩn', () => {
    expect(EAN_TABLES.R[0]).toBe('1110010');
    expect(EAN_TABLES.G[0]).toBe('0100111');
    expect(EAN_TABLES.G[8]).toBe('0001001');
    expect(EAN_TABLES.R[9]).toBe('1110100');
  });
});

describe('EAN-13', () => {
  it('4006381333931 — đúng từng module', () => {
    const e = encodeEan13('4006381333931');
    // Chữ số đầu 4 → chẵn lẻ LGLLGG cho 0,0,6,3,8,1
    const expected =
      '101' +
      '0001101' + '0100111' + '0101111' + '0111101' + '0001001' + '0110011' +
      '01010' +
      '1000010' + '1000010' + '1000010' + '1110100' + '1000010' + '1100110' +
      '101';
    expect(str(e.modules)).toBe(expected);
    expect(e.modules).toHaveLength(95);
    expect(e.guards.filter(Boolean)).toHaveLength(11);
    expect(e.text.map((t) => t.text)).toEqual(['4', '006381', '333931']);
  });
});

describe('EAN-8 / UPC-A', () => {
  it('EAN-8 dài 67 module, có số kiểm tra', () => {
    const e = encodeEan8('9638507');
    expect(e.value).toBe('96385074');
    expect(e.modules).toHaveLength(67);
    expect(str(e.modules).slice(0, 10)).toBe('101' + '0001011'); // L9
  });
  it('UPC-A = EAN-13 có số 0 đứng đầu', () => {
    const u = encodeUpcA('036000291452');
    const e = encodeEan13('0036000291452');
    expect(str(u.modules)).toBe(str(e.modules));
    expect(u.modules).toHaveLength(95);
    // vạch của chữ số đầu và cuối dài như vạch bảo vệ
    expect(u.guards.filter(Boolean)).toHaveLength(11 + 14);
  });
});

describe('Code 128', () => {
  it('bảng 107 ký hiệu hợp lệ (mỗi ký hiệu 11 module, không trùng)', () => {
    expect(C128).toHaveLength(107);
    C128.slice(0, 106).forEach((p) => {
      expect(p).toHaveLength(6);
      expect([...p].reduce((s, c) => s + Number(c), 0)).toBe(11);
    });
    expect(new Set(C128).size).toBe(107);
    expect(C128[106]).toBe('2331112');
  });
  it('"Wikipedia" dùng bộ B, số kiểm tra 88', () => {
    expect(code128Values('Wikipedia')).toEqual([104, 55, 73, 75, 73, 80, 69, 68, 73, 65, 88, 106]);
  });
  it('toàn chữ số chẵn → bộ C', () => {
    // 105 + 12·1 + 34·2 + 56·3 = 353 → 353 mod 103 = 44
    expect(code128Values('123456')).toEqual([105, 12, 34, 56, 44, 106]);
    expect(code128Values('42')).toEqual([105, 42, (105 + 42) % 103, 106]);
  });
  it('chuỗi số lẻ ở đầu → 1 chữ số bộ B rồi chuyển C', () => {
    const v = code128Values('12345');
    expect(v.slice(0, 5)).toEqual([104, 17, 99, 23, 45]);
  });
  it('chữ rồi số dài → chuyển sang C', () => {
    const v = code128Values('AB1234');
    expect(v.slice(0, 6)).toEqual([104, 33, 34, 99, 12, 34]);
  });
  it('số ngắn ở giữa vẫn dùng B', () => {
    const v = code128Values('A1234B');
    expect(v.slice(0, 7)).toEqual([104, 33, 17, 18, 19, 20, 34]);
  });
  it('chặn ký tự ngoài ASCII in được', () => {
    expect(() => code128Values('Tiếng Việt')).toThrow('charset');
    expect(() => code128Values('')).toThrow('empty');
  });
  it('module: start B + stop, kết thúc bằng vạch', () => {
    const e = encode('code128', 'Hi');
    // start(11) + 2 ký tự(22) + check(11) + stop(13)
    expect(e.modules).toHaveLength(57);
    expect(str(e.modules).slice(0, 11)).toBe('11010010000'); // Start B = 211214
    expect(str(e.modules).slice(-13)).toBe('1100011101011'); // Stop = 2331112
  });
});

describe('Code 39', () => {
  it('bảng: 3 phần tử rộng; 40 ký tự đầu có 1 khoảng rộng, $ / + % có 3', () => {
    for (const ch of [...C39_CHARS, '*']) {
      const p = C39[ch]!;
      expect(p).toMatch(/^[nw]{9}$/);
      const wideSpaces = [1, 3, 5, 7].filter((i) => p[i] === 'w').length;
      const wideBars = [0, 2, 4, 6, 8].filter((i) => p[i] === 'w').length;
      expect(wideSpaces + wideBars).toBe(3);
      expect(wideSpaces).toBe('$/+%'.includes(ch) ? 3 : 1);
    }
    expect(new Set(Object.values(C39)).size).toBe(44);
  });
  it('số kiểm tra mod 43', () => {
    expect(code39CheckChar('CODE39')).toBe('W'); // 12+24+13+14+3+9 = 75 → 32 → W
  });
  it('"A" → *A* = 3 ký tự × 15 module + 2 khoảng', () => {
    const e = encodeCode39('a');
    expect(e.value).toBe('A');
    expect(e.modules).toHaveLength(47);
    // "*" = n w n n w n w n n → 1 000 1 1 111 0 111 0 1 (vạch=1)
    expect(str(e.modules).slice(0, 15)).toBe('100010111011101');
  });
  it('kèm số kiểm tra, chặn ký tự lạ', () => {
    expect(encodeCode39('CODE39', true).value).toBe('CODE39W');
    expect(() => encodeCode39('a_b')).toThrow('charset');
  });
});

describe('layout / SVG', () => {
  it('gộp vạch liền nhau, chiều rộng gồm vùng trống, escape chữ', () => {
    const e = encode('code128', '<a&b>');
    const l = layout(e, { moduleWidth: 2, height: 50, showText: true, fontSize: 14 });
    expect(l.width).toBe((10 + e.modules.length + 10) * 2);
    const dark = e.modules.filter(Boolean).length * 2;
    expect(l.rects.reduce((s, r) => s + r.w, 0)).toBe(dark);
    const svg = layoutToSvg(l);
    expect(svg).toContain('&lt;a&amp;b&gt;');
    expect(svg).not.toContain('<a&b>');
  });
  it('không hiện chữ → không có text, vạch bảo vệ không kéo dài', () => {
    const l = layout(encodeEan13('400638133393'), { moduleWidth: 1, height: 40, showText: false, fontSize: 12 });
    expect(l.texts).toHaveLength(0);
    expect(new Set(l.rects.map((r) => r.h))).toEqual(new Set([40]));
  });
});
