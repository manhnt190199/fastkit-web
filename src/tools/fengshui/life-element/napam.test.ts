import { describe, expect, it } from 'vitest';
import { napAmOfCycle } from '@/lib/fengshui/ganzhi';
import { NAP_AM_MEANING } from './napam';

describe('nghĩa nạp âm', () => {
  it('đủ 30 tên nạp âm trong hoa giáp, không thừa', () => {
    const names = new Set(Array.from({ length: 60 }, (_, i) => napAmOfCycle(i).name));
    expect(names.size).toBe(30);
    expect(new Set(Object.keys(NAP_AM_MEANING))).toEqual(names);
  });
});
