import { describe, expect, it } from 'vitest';
import { degToDirection, parseDeg } from './logic';

describe('độ la bàn → hướng', () => {
  it.each([
    [0, 'N'],
    [22.4, 'N'],
    [22.5, 'NE'],
    [45, 'NE'],
    [90, 'E'],
    [112.4, 'E'],
    [135, 'SE'],
    [180, 'S'],
    [225, 'SW'],
    [270, 'W'],
    [315, 'NW'],
    [337.4, 'NW'],
    [337.5, 'N'],
    [359, 'N'],
  ])('%f° → %s', (d, dir) => expect(degToDirection(d)).toBe(dir));

  it('đọc số độ', () => {
    expect(parseDeg('135')).toBe(135);
    expect(parseDeg('112,5')).toBe(112.5);
    expect(parseDeg(' 0 ')).toBe(0);
    expect(parseDeg('360')).toBeNull();
    expect(parseDeg('-5')).toBeNull();
    expect(parseDeg('abc')).toBeNull();
    expect(parseDeg('')).toBeNull();
  });
});
