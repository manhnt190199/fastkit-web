import { describe, expect, it } from 'vitest';
import { applyPercent, percentChange, percentOf, reversePercent, whatPercent } from './logic';

describe('phần trăm', () => {
  it('X% của Y', () => {
    expect(percentOf(15, 200)).toBe(30);
    expect(percentOf(12.5, 80)).toBe(10);
    expect(percentOf(10, 0.3)).toBe(0.03);
    expect(percentOf(null, 5)).toBeNull();
  });
  it('X là bao nhiêu % của Y', () => {
    expect(whatPercent(30, 200)).toBe(15);
    expect(whatPercent(1, 3)).toBe(33.3333333333);
    expect(whatPercent(5, 0)).toBeNull();
  });
  it('% thay đổi', () => {
    expect(percentChange(80, 100)).toBe(25);
    expect(percentChange(100, 80)).toBe(-20);
    expect(percentChange(-50, -25)).toBe(50);
    expect(percentChange(0, 10)).toBeNull();
  });
  it('cộng / trừ %', () => {
    expect(applyPercent(200_000, 10, 'add')).toBe(220_000);
    expect(applyPercent(200_000, 10, 'sub')).toBe(180_000);
    expect(applyPercent(0.1, 200, 'add')).toBe(0.3);
  });
  it('tính ngược giá trị ban đầu', () => {
    expect(reversePercent(220_000, 10, 'add')).toBe(200_000);
    expect(reversePercent(180_000, 10, 'sub')).toBe(200_000);
    expect(reversePercent(108, 8, 'add')).toBe(100);
    expect(reversePercent(50, 100, 'sub')).toBeNull();
  });
});
