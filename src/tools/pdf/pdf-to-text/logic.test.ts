import { describe, expect, it } from 'vitest';
import { joinPages, piecesToText, visibleChars } from './logic';

const P = (str: string, x: number, y: number, w = str.length * 5, h = 10, eol = false) => ({ str, x, y, w, h, eol });

describe('PDF sang văn bản', () => {
  it('cùng dòng ghép lại, khác dòng xuống dòng', () => {
    expect(piecesToText([P('Xin', 0, 700), P('chào', 20, 700), P('Dòng hai', 0, 688)])).toBe('Xin chào\nDòng hai');
  });
  it('không thêm dấu cách khi hai mẩu chữ sát nhau', () => {
    expect(piecesToText([P('Việt', 0, 700, 20), P('Nam', 20.5, 700)])).toBe('ViệtNam');
  });
  it('khoảng cách lớn → dòng trống (sang đoạn)', () => {
    expect(piecesToText([P('Đoạn 1', 0, 700), P('Đoạn 2', 0, 640)])).toBe('Đoạn 1\n\nĐoạn 2');
  });
  it('tôn trọng hasEOL của pdf.js', () => {
    expect(piecesToText([P('A', 0, 700, 5, 10, true), P('B', 50, 700)])).toBe('A\nB');
  });
  it('đếm ký tự hiển thị và ghép trang', () => {
    expect(visibleChars(' a \n b ')).toBe(2);
    expect(joinPages(['x', 'y'], (n) => `--- Trang ${n} ---`)).toBe('--- Trang 1 ---\nx\n\n--- Trang 2 ---\ny');
    expect(joinPages(['x', '', 'z'], null)).toBe('x\n\nz');
  });
});
