import { describe, expect, it } from 'vitest';
import { slugify, slugifyLines } from './slug';

describe('tạo slug', () => {
  it('tiêu đề tiếng Việt', () =>
    expect(slugify('Hướng dẫn nấu phở bò Hà Nội ngon chuẩn vị')).toBe('huong-dan-nau-pho-bo-ha-noi-ngon-chuan-vi'));
  it('gộp ký tự đặc biệt', () => expect(slugify('  Giá iPhone 16 — rẻ nhất?!!  ')).toBe('gia-iphone-16-re-nhat'));
  it('đ → d', () => expect(slugify('Đặc sản Đà Lạt')).toBe('dac-san-da-lat'));
  it('gạch dưới', () => expect(slugify('Tin tức mới', { separator: '_' })).toBe('tin_tuc_moi'));
  it('bỏ từ dừng', () =>
    expect(slugify('Cách làm bánh mì và cà phê của người Việt', { removeStopWords: true })).toBe(
      'cach-lam-banh-mi-ca-phe-nguoi-viet',
    ));
  it('không xoá nhầm "cá" khi bỏ từ dừng "các"', () =>
    expect(slugify('Các món cá ngon', { removeStopWords: true })).toBe('mon-ca-ngon'));
  it('toàn từ dừng thì giữ nguyên', () => expect(slugify('và của là', { removeStopWords: true })).toBe('va-cua-la'));
  it('cắt độ dài không cắt giữa từ', () => {
    const s = slugify('Hướng dẫn nấu phở bò Hà Nội ngon chuẩn vị', { maxLength: 20 });
    expect(s).toBe('huong-dan-nau-pho-bo');
    expect(s.length).toBeLessThanOrEqual(20);
  });
  it('cắt độ dài vừa đúng ranh giới', () => expect(slugify('abc def ghi', { maxLength: 7 })).toBe('abc-def'));
  it('từ đầu dài hơn giới hạn thì cắt cứng', () => expect(slugify('supercalifragilistic', { maxLength: 5 })).toBe('super'));
  it('Unicode tổ hợp (NFD)', () => expect(slugify('Việt Nam'.normalize('NFD'))).toBe('viet-nam'));
  it('chuỗi rỗng / chỉ ký tự đặc biệt', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!! ???')).toBe('');
  });
  it('nhiều dòng → nhiều slug, bỏ dòng trống', () =>
    expect(slugifyLines('Bài một\n\n  Bài hai  \r\nBài ba')).toEqual(['bai-mot', 'bai-hai', 'bai-ba']));
});
