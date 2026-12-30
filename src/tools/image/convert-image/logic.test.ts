import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { detectKind } from '@/lib/security/magic-bytes';
import { loadStrategy, svgRasterSize } from '@/lib/image/svg';
import { convertPlan, sanitizeOptions, variantFormat } from './logic';

const enc = (s: string) => new TextEncoder().encode(s);
/** Bỏ comment để chỉ kiểm tra mã thật (comment có nhắc tên API nguy hiểm để giải thích). */
const code = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

describe('đổi định dạng ảnh', () => {
  it('JPG: tô màu nền người dùng chọn; PNG/WebP giữ trong suốt', () => {
    const src = { kind: 'png' as const, name: 'logo.png', width: 300, height: 200, size: 1000 };
    const jpg = convertPlan(src, { format: 'jpeg', quality: 0.85, background: '#112233', svgScale: 1 }, '');
    expect(jpg.spec).toMatchObject({
      type: 'image/jpeg',
      background: '#112233',
      quality: 0.85,
      outW: 300,
      outH: 200,
    });
    expect(jpg.filename).toBe('logo.jpg');
    const png = convertPlan(src, { format: 'png', quality: 0.85, background: '#112233', svgScale: 1 }, '');
    expect(png.spec.background).toBeUndefined();
    expect(png.spec.quality).toBeUndefined();
    const webp = convertPlan(
      src,
      { format: 'webp', quality: 0.85, background: '#112233', svgScale: 1 },
      '-moi',
    );
    expect(webp.spec.background).toBeUndefined();
    expect(webp.filename).toBe('logo-moi.webp');
  });

  it('tuỳ chọn lưu sai → mặc định an toàn', () => {
    expect(sanitizeOptions({ background: 'red;x', format: 'svg', svgScale: 99 })).toMatchObject({
      background: '#ffffff',
      format: 'jpeg',
      svgScale: 2,
    });
  });

  it('trang biến thể chọn sẵn định dạng đầu ra; trang chính giữ lựa chọn đã lưu', () => {
    expect(variantFormat('webp-png')).toBe('png');
    expect(variantFormat('webp-jpg')).toBe('jpeg');
    expect(variantFormat('avif-jpg')).toBe('jpeg');
    expect(variantFormat('avif-png')).toBe('png');
    expect(variantFormat('png-jpg')).toBe('jpeg');
    expect(variantFormat('jpg-png')).toBe('png');
    expect(variantFormat(undefined)).toBeUndefined();
    expect(variantFormat('khac')).toBeUndefined();
  });

  it('kích thước raster SVG theo hệ số, có giới hạn', () => {
    expect(svgRasterSize(100, 50, 2)).toEqual({ width: 200, height: 100, limited: false });
    expect(svgRasterSize(0, 0, 1)).toEqual({ width: 1024, height: 1024, limited: false });
    expect(svgRasterSize(10000, 10000, 4).limited).toBe(true);
  });
});

describe('SVG chứa script — không bao giờ được chèn vào DOM', () => {
  const evil =
    '<?xml version="1.0"?>\n<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" width="10" height="10">' +
    '<script>alert(document.cookie)</script><rect width="10" height="10"/></svg>';

  it('magic bytes nhận là "svg" (không nhầm thành loại khác)', () => {
    expect(detectKind(enc(evil))).toBe('svg');
  });

  it('SVG luôn nạp qua phần tử <img> (script không chạy trong ngữ cảnh ảnh)', () => {
    expect(loadStrategy('svg')).toBe('img-element');
    expect(loadStrategy('heic')).toBe('heic-decoder');
    expect(loadStrategy('png')).toBe('bitmap');
  });

  it('mã xử lý SVG không đọc nội dung thành văn bản, không phân tích, không chèn vào DOM', () => {
    const banned =
      /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|createContextualFragment|srcdoc|\.text\(\)|readAsText|appendChild|<object|<iframe|<embed|dangerouslySetInnerHTML/;
    for (const f of [
      '../../../lib/image/svg.ts',
      '../../../lib/image/decode.ts',
      './Tool.tsx',
      './logic.ts',
    ]) {
      expect(code(f), f).not.toMatch(banned);
    }
    // Cách nạp duy nhất: new Image() + object URL
    expect(code('../../../lib/image/svg.ts')).toMatch(/new Image\(\)/);
  });
});
