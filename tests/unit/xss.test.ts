/**
 * Văn bản người dùng chứa <script>/<img onerror> phải được hiển thị như CHỮ, không thành HTML.
 * Preact escape mọi chuỗi khi render; test này khoá hành vi đó cho component dùng chung.
 */
import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { ErrorMessage } from '@/ui/ErrorMessage';
import { describeError } from '@/ui/errors';
import { vi } from '@/i18n/vi';

const EVIL = '<script>alert(1)</script><img src=x onerror=alert(2)>';

describe('XSS: nội dung người dùng được escape', () => {
  it('ErrorMessage hiển thị tên file độc hại như chữ', () => {
    const html = renderToString(h(ErrorMessage, { messages: `File “${EVIL}” lỗi` }));
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script>');
  });
  it('describeError không làm lộ HTML', () => {
    const msg = describeError(new Error(EVIL), vi.ui);
    const html = renderToString(h(ErrorMessage, { messages: msg }));
    expect(html).not.toMatch(/<script|<img/);
  });
});
