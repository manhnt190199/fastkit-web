import { describe, expect, it } from 'vitest';
import { convertCase, splitIdentifierWords, stripDiacritics } from './case';

describe('case', () => {
  const vi = 'đường phố hà nội. đẹp lắm! ổn chứ?';
  it('IN HOA / chữ thường đúng tiếng Việt, kể cả đ/Đ', () => {
    expect(convertCase(vi, 'upper')).toBe('ĐƯỜNG PHỐ HÀ NỘI. ĐẸP LẮM! ỔN CHỨ?');
    expect(convertCase('ĐẤT NƯỚC', 'lower')).toBe('đất nước');
  });
  it('Viết Hoa Đầu Mỗi Từ', () => {
    expect(convertCase('đÀ nẵng xinh đẹp', 'title')).toBe('Đà Nẵng Xinh Đẹp');
    expect(convertCase("don't stop", 'title')).toBe("Don't Stop");
  });
  it('Viết hoa đầu câu', () => {
    expect(convertCase(vi, 'sentence')).toBe('Đường phố hà nội. Đẹp lắm! Ổn chứ?');
    expect(convertCase('GIÁ 3.5 TRIỆU. xong\nDÒNG MỚI', 'sentence')).toBe('Giá 3.5 triệu. Xong\nDòng mới');
  });
  it('đảo hoa/thường', () => {
    expect(convertCase('Đà Nẵng', 'toggle')).toBe('đÀ nẴNG');
  });
  it('kiểu lập trình bỏ dấu', () => {
    expect(stripDiacritics('Đường đi')).toBe('Duong di');
    const s = 'Tên khách hàng';
    expect(convertCase(s, 'camel')).toBe('tenKhachHang');
    expect(convertCase(s, 'pascal')).toBe('TenKhachHang');
    expect(convertCase(s, 'snake')).toBe('ten_khach_hang');
    expect(convertCase(s, 'kebab')).toBe('ten-khach-hang');
    expect(convertCase(s, 'constant')).toBe('TEN_KHACH_HANG');
    expect(splitIdentifierWords('parseHTTPResponse2Fast')).toEqual(['parse', 'HTTP', 'Response2', 'Fast']);
    expect(convertCase('userId\nđơn hàng', 'snake')).toBe('user_id\ndon_hang');
  });
});
