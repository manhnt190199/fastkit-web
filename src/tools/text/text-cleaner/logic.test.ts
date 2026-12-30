import { describe, expect, it } from 'vitest';
import { cleanText, DEFAULT_CLEAN, type CleanOptions } from './logic';

const off: CleanOptions = {
  zeroWidth: false,
  nfc: false,
  quotes: false,
  dashes: false,
  extraSpaces: false,
  trimLines: false,
  punctuation: false,
  removeEmpty: false,
  collapseEmpty: false,
};

describe('text-cleaner', () => {
  it('mặc định: gộp khoảng trắng, trim, gộp dòng trống, xoá ký tự ẩn', () => {
    const r = cleanText('  Xin   chào\u200B  \n\n\n\nViệt\tNam  \n\n', DEFAULT_CLEAN);
    expect(r.text).toBe('Xin chào\n\nViệt\tNam');
    expect(r.zeroWidth).toBe(1);
  });
  it('NFC gộp chữ tổ hợp', () => {
    const nfd = 'Tiếng Việt'.normalize('NFD');
    expect(cleanText(nfd, { ...off, nfc: true }).text).toBe('Tiếng Việt');
    expect(cleanText(nfd, off).text).toBe(nfd);
  });
  it('dấu câu, nháy cong, gạch dài', () => {
    expect(cleanText('Chào bạn , khỏe không ?( vâng )', { ...off, punctuation: true }).text).toBe(
      'Chào bạn, khỏe không?(vâng)',
    );
    expect(cleanText('“Hà Nội” – ‘thủ đô’', { ...off, quotes: true, dashes: true }).text).toBe(
      '"Hà Nội" - \'thủ đô\'',
    );
  });
  it('xoá mọi dòng trống và đếm', () => {
    const r = cleanText('a\n\n \nb\n\nc', { ...off, removeEmpty: true });
    expect(r.text).toBe('a\nb\nc');
    expect(r.emptyLinesRemoved).toBe(3);
  });
  it('gộp dòng trống, bỏ dòng trống đầu/cuối, chấp nhận \\r\\n', () => {
    expect(cleanText('\r\n\r\na\r\n\r\n\r\nb\r\n', { ...off, collapseEmpty: true }).text).toBe('a\n\nb');
  });
  it('tắt hết thì chỉ chuẩn hoá xuống dòng', () => {
    expect(cleanText('  a  \r\nb', off).text).toBe('  a  \nb');
  });
});
