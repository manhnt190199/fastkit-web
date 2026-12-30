import { describe, expect, it } from 'vitest';
import { fancy, STYLES } from './logic';

const stripMarks = (s: string) => s.replace(/\p{M}/gu, '');

describe('fancy-text', () => {
  it('chữ đậm, chữ số', () => {
    expect(fancy('Ab9', 'bold')).toBe('𝐀𝐛𝟗');
    expect(fancy('Az', 'monospace')).toBe('𝙰𝚣');
    expect(fancy('Az0', 'doubleStruck')).toBe('𝔸𝕫𝟘');
  });
  it('xử lý "lỗ" trong khối Mathematical Alphanumeric', () => {
    expect(fancy('h', 'italic')).toBe('ℎ');
    expect(fancy('BEFHILMRego', 'script')).toBe('ℬℰℱℋℐℒℳℛℯℊℴ');
    expect(fancy('A', 'script')).toBe('𝒜');
    expect(fancy('CHNPQRZ', 'doubleStruck')).toBe('ℂℍℕℙℚℝℤ');
    expect(fancy('CHIRZ', 'fraktur')).toBe('ℭℌℑℜℨ');
    expect(fancy('a', 'fraktur')).toBe('𝔞');
  });
  it('mọi kiểu đổi được đủ bảng chữ cái, không sinh ký tự chưa gán', () => {
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    for (const s of STYLES) {
      const out = fancy(abc, s);
      expect(out, s).not.toMatch(/\p{Cn}/u);
    }
  });
  it('tiếng Việt: giữ dấu kết hợp sau chữ đã đổi', () => {
    const out = fancy('Việt', 'bold');
    expect(stripMarks(out)).toBe('𝐕𝐢𝐞𝐭');
    expect(out).toBe('𝐕𝐢𝐞̣̂𝐭');
    expect(stripMarks(fancy('ươ', 'italic'))).toBe('𝑢𝑜');
    // đ không có trong khối toán học → giữ nguyên
    expect(fancy('đ', 'bold')).toBe('đ');
  });
  it('small caps, khoanh tròn, toàn độ rộng', () => {
    expect(fancy('Hello', 'smallCaps')).toBe('ʜᴇʟʟᴏ');
    expect(fancy('Ab10', 'circled')).toBe('Ⓐⓑ①⓪');
    expect(fancy('Hi 1!', 'fullwidth')).toBe('Ｈｉ　１！');
  });
  it('gạch ngang, gạch chân bằng dấu kết hợp', () => {
    expect(fancy('ab', 'strike')).toBe('a̶b̶');
    expect(fancy('a\nb', 'underline')).toBe('a̲\nb̲');
    expect(fancy('ế', 'strike')).toBe('ế̶');
  });
  it('lộn ngược', () => {
    expect(fancy('hello', 'upsideDown')).toBe('ollǝɥ');
    expect(fancy('Việt', 'upsideDown')).toBe('ʇǝᴉΛ');
    expect(fancy('a\nb', 'upsideDown')).toBe('q\nɐ');
  });
});
