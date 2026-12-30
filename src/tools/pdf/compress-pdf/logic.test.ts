import { describe, expect, it } from 'vitest';
import { sizeChange } from './logic';

describe('sizeChange', () => {
  it('tính % giảm và nhận biết không nhỏ hơn', () => {
    expect(sizeChange(1000, 400)).toEqual({ smaller: true, pct: 60 });
    expect(sizeChange(1000, 1000)).toEqual({ smaller: false, pct: 0 });
    expect(sizeChange(1000, 1200)).toEqual({ smaller: false, pct: -20 });
    expect(sizeChange(1000, 998)).toEqual({ smaller: false, pct: 0 });
    expect(sizeChange(0, 10)).toEqual({ smaller: false, pct: 0 });
  });
});
