import { describe, expect, it } from 'vitest';
import { charClasses, isPrintableAscii, passwordStrength } from './logic';

describe('độ mạnh mật khẩu', () => {
  it('phân loại', () => {
    expect(passwordStrength('')).toBe('empty');
    expect(passwordStrength('abc')).toBe('weak');
    expect(passwordStrength('aaaaaaaaaaaaaaaaa')).toBe('weak');
    expect(passwordStrength('12345678abc')).toBe('weak');
    expect(passwordStrength('hoaDon2026')).toBe('fair');
    expect(passwordStrength('Hoa-don-thang-12')).toBe('strong');
    expect(passwordStrength('mot cum tu rat dai de nho')).toBe('strong');
  });
  it('nhóm ký tự và ASCII', () => {
    expect(charClasses('aB3!')).toBe(4);
    expect(isPrintableAscii('Abc 123!')).toBe(true);
    expect(isPrintableAscii('Mật khẩu')).toBe(false);
  });
});
