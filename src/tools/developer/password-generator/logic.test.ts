import { describe, expect, it } from 'vitest';
import {
  AMBIGUOUS,
  GROUPS,
  charsets,
  entropyBits,
  generatePassword,
  generatePasswords,
  strength,
  type Group,
} from './logic';

const ALL: Group[] = ['upper', 'lower', 'digits', 'symbols'];

describe('password generator', () => {
  it('đúng độ dài, luôn có đủ các nhóm đã chọn', () => {
    for (let i = 0; i < 300; i++) {
      const p = generatePassword({ length: 8, groups: ALL });
      expect(p).toHaveLength(8);
      for (const g of ALL) expect([...p].some((c) => GROUPS[g].includes(c))).toBe(true);
    }
    expect(generatePassword({ length: 500, groups: ['digits'] })).toHaveLength(128);
    expect(generatePassword({ length: 1, groups: ['digits'] })).toHaveLength(8);
  });

  it('chỉ dùng ký tự của nhóm đã chọn', () => {
    const p = generatePassword({ length: 128, groups: ['lower', 'digits'] });
    expect(/^[a-z0-9]+$/.test(p)).toBe(true);
  });

  it('loại ký tự dễ nhầm', () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword({ length: 128, groups: ALL, excludeAmbiguous: true });
      for (const c of AMBIGUOUS) expect(p.includes(c)).toBe(false);
    }
    expect(charsets({ length: 8, groups: ['digits'], excludeAmbiguous: true })[0]).toBe('23456789');
  });

  it('phân phối không lệch rõ rệt (kiểm tra thô)', () => {
    const counts = new Map<string, number>();
    const N = 200;
    for (let i = 0; i < N; i++)
      for (const c of generatePassword({ length: 128, groups: ['digits'] }))
        counts.set(c, (counts.get(c) ?? 0) + 1);
    const total = N * 128;
    const expected = total / 10;
    expect(counts.size).toBe(10);
    for (const v of counts.values()) expect(Math.abs(v - expected) / expected).toBeLessThan(0.1);
  });

  it('ràng buộc "đủ nhóm" không làm lệch vị trí (ký tự đầu vẫn đều giữa các nhóm)', () => {
    // Nếu chèn bắt buộc vào vị trí cố định, ký tự đầu sẽ lệch về một nhóm. Sinh-rồi-kiểm-tra thì không.
    const opts = { length: 8, groups: ['upper', 'digits'] as Group[] };
    let digitsFirst = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) if (/[0-9]/.test(generatePassword(opts)[0]!)) digitsFirst++;
    // Kỳ vọng ≈ 10/36 ≈ 0.278 (điều chỉnh nhẹ do ràng buộc) — chấp nhận ±0.05
    expect(Math.abs(digitsFirst / N - 10 / 36)).toBeLessThan(0.05);
  });

  it('dùng nguồn ngẫu nhiên được truyền vào (mặc định crypto)', () => {
    let k = 0;
    const p = generatePassword({ length: 8, groups: ['digits'] }, (max) => k++ % max);
    expect(p).toBe('01234567');
  });

  it('sinh nhiều mật khẩu, giới hạn số lượng', () => {
    expect(generatePasswords({ length: 12, groups: ALL }, 5)).toHaveLength(5);
    expect(generatePasswords({ length: 12, groups: ALL }, 999)).toHaveLength(50);
  });

  it('entropy và nhãn độ mạnh', () => {
    expect(entropyBits({ length: 16, groups: ['digits'] })).toBeCloseTo(16 * Math.log2(10));
    expect(strength(30)).toBe('weak');
    expect(strength(60)).toBe('fair');
    expect(strength(80)).toBe('strong');
    expect(strength(130)).toBe('veryStrong');
  });
});
