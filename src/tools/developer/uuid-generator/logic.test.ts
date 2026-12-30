import { describe, expect, it } from 'vitest';
import { clampCount, formatUuid, generateUuids } from './logic';

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('uuid', () => {
  it('sinh đúng định dạng v4/v7, không trùng', () => {
    const a = generateUuids(500, 'v4');
    expect(a.every((u) => V4.test(u))).toBe(true);
    expect(new Set(a).size).toBe(500);
    const b = generateUuids(200, 'v7');
    expect(b.every((u) => V7.test(u))).toBe(true);
    expect([...b].sort()).toEqual(b);
  });
  it('v7 chứa thời gian hiện tại', () => {
    const u = generateUuids(1, 'v7')[0]!;
    const ms = parseInt(u.replace(/-/g, '').slice(0, 12), 16);
    expect(Math.abs(ms - Date.now())).toBeLessThan(5000);
  });
  it('tuỳ chọn định dạng', () => {
    const u = '0190a6b2-1c3d-7e4f-8a9b-0c1d2e3f4a5b';
    expect(formatUuid(u, { upper: true, noHyphens: true, braces: true })).toBe(
      '{0190A6B21C3D7E4F8A9B0C1D2E3F4A5B}',
    );
  });
  it('giới hạn số lượng 1–1000', () => {
    expect(clampCount(0)).toBe(1);
    expect(clampCount(5000)).toBe(1000);
    expect(clampCount(NaN)).toBe(1);
    expect(generateUuids(2000, 'v4').length).toBe(1000);
  });
});
