import { describe, expect, it } from 'vitest';
import { heicPlan, sanitizeOptions, variantFormat } from './logic';

const src = { kind: 'heic' as const, name: 'IMG_0001.HEIC', width: 4032, height: 3024, size: 2_000_000 };

describe('HEIC sang JPG', () => {
  it('giữ nguyên kích thước, đổi đuôi file', () => {
    const p = heicPlan(src, { format: 'jpeg', quality: 0.9 });
    expect(p.spec).toMatchObject({
      outW: 4032,
      outH: 3024,
      type: 'image/jpeg',
      quality: 0.9,
      background: '#ffffff',
    });
    expect(p.filename).toBe('IMG_0001.jpg');
    expect(heicPlan(src, { format: 'png', quality: 0.9 }).filename).toBe('IMG_0001.png');
  });
  it('tuỳ chọn hỏng → mặc định', () => {
    expect(sanitizeOptions(null)).toEqual({ format: 'jpeg', quality: 0.9 });
    expect(sanitizeOptions({ format: 'png', quality: 0.01 })).toEqual({ format: 'png', quality: 0.05 });
  });
  it('trang biến thể heic-png chọn sẵn PNG; trang chính không ép', () => {
    expect(variantFormat('heic-png')).toBe('png');
    expect(variantFormat(undefined)).toBeUndefined();
    expect(heicPlan(src, { format: variantFormat('heic-png')!, quality: 0.9 }).filename).toBe('IMG_0001.png');
  });
});
