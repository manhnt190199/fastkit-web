import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { diffTexts } from '@/lib/text/diff';
import { DiffView, buildItems } from './DiffView';

const XSS = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>'];

describe('DiffView: văn bản người dùng không bao giờ thành HTML', () => {
  const a = `dòng đầu\n${XSS[0]}\nchung`;
  const b = `dòng đầu\n${XSS[1]}\nchung\n${XSS[0]} thêm`;

  it('diff giữ nguyên chuỗi', () => {
    const r = diffTexts(a, b);
    const texts = r.rows.flatMap((x) => [x.a?.text, x.b?.text]).filter(Boolean);
    expect(texts).toContain(XSS[0]);
    expect(texts).toContain(XSS[1]);
    const joined = r.rows
      .flatMap((x) => [x.a?.segs, x.b?.segs])
      .filter(Boolean)
      .map((segs) => segs!.map((s) => s.t).join(''));
    expect(joined).toContain(XSS[0]);
  });

  for (const mode of ['split', 'inline'] as const) {
    it(`render ${mode} chỉ có &lt; (escape), không có thẻ thật`, () => {
      const html = render(h(DiffView, { result: diffTexts(a, b), mode, locale: 'vi' }));
      expect(html).not.toMatch(/<script/i);
      expect(html).not.toMatch(/<img/i);
      // Bỏ các thẻ thật (của component) → phần chữ còn lại chứa nguyên văn bản người dùng đã escape.
      const textOnly = html.replace(/<[^>]+>/g, '');
      expect(textOnly).toContain('&lt;script>alert(1)&lt;/script>');
      expect(textOnly).toContain('&lt;img src=x onerror=alert(1)>');
      // Có ký hiệu +/− (không chỉ dựa vào màu)
      expect(html).toContain('−');
      expect(html).toContain('+');
    });
  }

  it('thu gọn đoạn giống nhau dài', () => {
    const same = Array.from({ length: 30 }, (_, i) => `x${i}`).join('\n');
    const r = diffTexts(`${same}\nA\n${same}`, `${same}\nB\n${same}`);
    const items = buildItems(r.rows, new Set());
    const gaps = items.filter((x) => x.t === 'gap');
    expect(gaps.length).toBe(2);
    expect(items.length).toBeLessThan(r.rows.length);
    expect(buildItems(r.rows, new Set([0, 31])).length).toBe(r.rows.length);
  });
});
