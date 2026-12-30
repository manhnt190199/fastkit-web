import { describe, expect, it } from 'vitest';
import { contrastRatio, formatAll, hexToRgb, parseColor, rgbToCmyk, rgbToHsl, rgbToHsv, wcag } from './logic';

const fmtOf = (s: string) => {
  const c = parseColor(s);
  if (!c) throw new Error(`không đọc được ${s}`);
  return formatAll(c);
};

describe('color-converter', () => {
  it('đọc HEX 3/4/6/8 chữ số', () => {
    expect(hexToRgb('#f00')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(hexToRgb('1e90ff')).toEqual({ r: 30, g: 144, b: 255, a: 1 });
    expect(hexToRgb('#00000080')!.a).toBeCloseTo(0.502, 3);
    expect(hexToRgb('#12345')).toBeNull();
  });
  it('đổi qua mọi định dạng', () => {
    expect(fmtOf('#1e90ff')).toEqual({
      hex: '#1e90ff',
      rgb: 'rgb(30, 144, 255)',
      hsl: 'hsl(210, 100%, 56%)',
      hsv: 'hsv(210, 88%, 100%)',
      cmyk: 'cmyk(88%, 44%, 0%, 0%)',
    });
    expect(fmtOf('white').cmyk).toBe('cmyk(0%, 0%, 0%, 0%)');
    expect(fmtOf('black').cmyk).toBe('cmyk(0%, 0%, 0%, 100%)');
    expect(fmtOf('rgb(255 0 0 / 50%)').rgb).toBe('rgba(255, 0, 0, 0.5)');
  });
  it('đọc rgb, hsl, hsv, cmyk và ngược lại ra cùng màu', () => {
    expect(fmtOf('rgb(30, 144, 255)').hex).toBe('#1e90ff');
    expect(fmtOf('hsl(210, 100%, 56%)').hex).toBe('#1f8fff');
    expect(fmtOf('hsv(0, 100%, 100%)').hex).toBe('#ff0000');
    expect(fmtOf('hsl(120deg 100% 25%)').hex).toBe('#008000');
    expect(fmtOf('cmyk(0%, 100%, 100%, 0%)').hex).toBe('#ff0000');
    expect(fmtOf('cmyk(0, 1, 1, 0)').hex).toBe('#ff0000');
    expect(fmtOf('255, 255, 0').hex).toBe('#ffff00');
    expect(fmtOf('rgba(0,0,0,0.25)').hsl).toBe('hsla(0, 0%, 0%, 0.25)');
  });
  it('từ chối giá trị sai', () => {
    expect(parseColor('rgb(300, 0, 0)')).toBeNull();
    expect(parseColor('hsl(0, 120%, 50%)')).toBeNull();
    expect(parseColor('màu đỏ')).toBeNull();
    expect(parseColor('')).toBeNull();
    expect(parseColor('cmyk(1,2,3)')).toBeNull();
  });
  it('các phép chuyển cơ bản', () => {
    expect(rgbToHsl({ r: 255, g: 255, b: 255, a: 1 })).toEqual({ h: 0, s: 0, l: 100 });
    expect(rgbToHsv({ r: 0, g: 255, b: 0, a: 1 })).toEqual({ h: 120, s: 100, v: 100 });
    expect(rgbToCmyk({ r: 0, g: 0, b: 255, a: 1 })).toEqual({ c: 100, m: 100, y: 0, k: 0 });
  });
  it('tương phản WCAG', () => {
    const black = parseColor('#000')!;
    const white = parseColor('#fff')!;
    expect(contrastRatio(black, white)).toBeCloseTo(21, 5);
    expect(contrastRatio(white, white)).toBe(1);
    expect(contrastRatio(parseColor('#777777')!, white)).toBeCloseTo(4.48, 2);
    expect(wcag(4.48)).toEqual({ aaNormal: false, aaLarge: true, aaaNormal: false, aaaLarge: false });
    expect(wcag(21)).toEqual({ aaNormal: true, aaLarge: true, aaaNormal: true, aaaLarge: true });
    expect(wcag(contrastRatio(parseColor('#767676')!, white)).aaNormal).toBe(true);
  });
});
