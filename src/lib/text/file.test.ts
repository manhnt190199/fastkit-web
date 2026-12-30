import { describe, expect, it } from 'vitest';
import { decodeTextBytes } from './file';

describe('decodeTextBytes', () => {
  it('UTF-8 tiếng Việt, bỏ BOM', () => {
    const b = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Xin chào')]);
    expect(decodeTextBytes(b)).toEqual({ ok: true, text: 'Xin chào' });
  });
  it('UTF-16LE có BOM', () => {
    const b = new Uint8Array([0xff, 0xfe, 0x41, 0x00, 0x42, 0x00]);
    expect(decodeTextBytes(b)).toEqual({ ok: true, text: 'AB' });
  });
  it('từ chối file nhị phân (nhiều byte NUL)', () => {
    const b = new Uint8Array(1000);
    b[0] = 0x50;
    expect(decodeTextBytes(b)).toEqual({ ok: false, reason: 'binary' });
  });
});
