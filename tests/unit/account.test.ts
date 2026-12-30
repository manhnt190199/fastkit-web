import { describe, expect, it } from 'vitest';
import { scrubError } from '@/lib/track';
import { safeReturn } from '@/lib/account/api';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import { PAGES } from '../../server/src/pages';

describe('thống kê: lược thông báo lỗi', () => {
  it('bỏ phần trong ngoặc kép (có thể chứa nội dung người dùng) và URL blob/data', () => {
    expect(scrubError('SyntaxError', `Unexpected token 'a', "abc secret" is not valid JSON`)).toBe(
      'SyntaxError: Unexpected token "…", "…" is not valid JSON',
    );
    expect(scrubError('Error', 'failed blob:http://x/123-456 load')).toBe('Error: failed blob:… load');
    expect(scrubError('', 'x'.repeat(500)).length).toBeLessThanOrEqual(280);
  });
});

describe('đường dẫn quay lại sau đăng nhập', () => {
  it('chỉ cho path nội bộ', () => {
    expect(safeReturn('/quan-tri', '/tai-khoan')).toBe('/quan-tri');
    expect(safeReturn('//evil.example.com', '/tai-khoan')).toBe('/tai-khoan');
    expect(safeReturn('/\\evil', '/tai-khoan')).toBe('/tai-khoan');
    expect(safeReturn('https://evil.example.com', '/tai-khoan')).toBe('/tai-khoan');
    expect(safeReturn(null, '/x')).toBe('/x');
  });
  it('API và site dùng chung bảng đường dẫn trang tài khoản', () => {
    expect(PAGES).toBe(ACCOUNT_PATHS);
  });
});
