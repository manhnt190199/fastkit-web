import { describe, expect, it } from 'vitest';
import { formatDuration } from './logic';

describe('formatDuration', () => {
  it('định dạng giây, phút, giờ', () => {
    expect(formatDuration(0, 'vi')).toBe('0 giây');
    expect(formatDuration(45, 'en')).toBe('45 sec');
    expect(formatDuration(150, 'vi')).toBe('2 phút 30 giây');
    expect(formatDuration(120, 'en')).toBe('2 min');
    expect(formatDuration(3900, 'vi')).toBe('1 giờ 5 phút');
  });
});
