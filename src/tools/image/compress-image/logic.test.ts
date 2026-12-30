import { describe, expect, it } from 'vitest';
import { compressPlan, outputType, sanitizeOptions } from './logic';
import { clampToCanvas, fitLongEdge, keepFormatType, shouldKeepOriginal } from '@/lib/image/plan';

const src = { kind: 'png' as const, name: 'anh chup.png', width: 4000, height: 3000, size: 5_000_000 };

describe('nén ảnh', () => {
  it('giới hạn cạnh dài, giữ tỉ lệ, không phóng to', () => {
    expect(fitLongEdge(4000, 3000, 1920)).toEqual({ width: 1920, height: 1440 });
    expect(fitLongEdge(3000, 4000, 1920)).toEqual({ width: 1440, height: 1920 });
    expect(fitLongEdge(800, 600, 1920)).toEqual({ width: 800, height: 600 });
    expect(fitLongEdge(800, 600, 0)).toEqual({ width: 800, height: 600 });
  });

  it('chọn định dạng xuất', () => {
    expect(outputType('png', 'keep', true)).toBe('image/png');
    expect(outputType('png', 'webp', false)).toBe('image/jpeg');
    expect(outputType('gif', 'keep', true)).toBe('image/png');
    expect(outputType('bmp', 'keep', true)).toBe('image/jpeg');
    expect(outputType('avif', 'keep', false)).toBe('image/jpeg');
    expect(keepFormatType('webp', true)).toBe('image/webp');
  });

  it('kế hoạch xuất: JPEG luôn có nền trắng, PNG không có quality', () => {
    const p = compressPlan(src, { quality: 0.7, maxEdge: 1920, format: 'jpeg' }, true, '-nen');
    expect(p.spec).toMatchObject({
      outW: 1920,
      outH: 1440,
      type: 'image/jpeg',
      quality: 0.7,
      background: '#ffffff',
    });
    expect(p.filename).toBe('anh chup-nen.jpg');
    const q = compressPlan(src, { quality: 0.7, maxEdge: 0, format: 'keep' }, true, '-nen');
    expect(q.spec.type).toBe('image/png');
    expect(q.spec.quality).toBeUndefined();
    expect(q.spec.background).toBeUndefined();
  });

  it('giữ bản gốc khi bản nén không nhỏ hơn (cùng định dạng, không đổi kích thước)', () => {
    const base = { srcKind: 'png' as const, outType: 'image/png' as const, srcBytes: 100, resized: false };
    expect(shouldKeepOriginal({ ...base, outBytes: 120 })).toBe(true);
    expect(shouldKeepOriginal({ ...base, outBytes: 80 })).toBe(false);
    expect(shouldKeepOriginal({ ...base, outBytes: 120, resized: true })).toBe(false);
    expect(shouldKeepOriginal({ ...base, outBytes: 120, outType: 'image/webp' })).toBe(false);
  });

  it('tuỳ chọn đã lưu bị hỏng → về mặc định', () => {
    expect(sanitizeOptions({ quality: 'x', maxEdge: 123, format: 'gif' })).toEqual({
      quality: 0.8,
      maxEdge: 0,
      format: 'keep',
    });
    expect(sanitizeOptions({ quality: 5, maxEdge: 1920, format: 'webp' })).toEqual({
      quality: 1,
      maxEdge: 1920,
      format: 'webp',
    });
  });

  it('giới hạn canvas', () => {
    expect(clampToCanvas(20000, 10000, 16384, 1e12)).toMatchObject({
      width: 16384,
      height: 8192,
      limited: true,
    });
    expect(clampToCanvas(10000, 10000, 16384, 50_000_000).limited).toBe(true);
    expect(clampToCanvas(100, 100).limited).toBe(false);
  });
});
