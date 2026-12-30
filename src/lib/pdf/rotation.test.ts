import { describe, expect, it } from 'vitest';
import { addRotation, normalizeAngle } from './rotation';

describe('normalizeAngle', () => {
  it('chuẩn hoá về 0/90/180/270', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(90)).toBe(90);
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(-180)).toBe(180);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(450)).toBe(90);
    expect(normalizeAngle(-450)).toBe(270);
    expect(normalizeAngle(89)).toBe(90);
    expect(normalizeAngle(NaN)).toBe(0);
  });
  it('cộng dồn góc hiện có', () => {
    expect(addRotation(90, 90)).toBe(180);
    expect(addRotation(270, 90)).toBe(0);
    expect(addRotation(0, -90)).toBe(270);
    expect(addRotation(-90, -90)).toBe(180);
  });
});
