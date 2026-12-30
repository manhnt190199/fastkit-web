import { describe, expect, it } from 'vitest';
import { encode } from 'uqr';
import { modulesToPath } from './render';

describe('modulesToPath', () => {
  it('gộp ô đen liên tiếp trên một hàng', () => {
    expect(modulesToPath([[true, true, false, true]])).toBe('M0 0h2v1h-2zM3 0h1v1h-1z');
  });
  it('hàng trắng không sinh path', () => expect(modulesToPath([[false, false]])).toBe(''));
  it('số ô đen trong path khớp ma trận QR thật', () => {
    const qr = encode('00020101021138570010A000000727', { ecc: 'M', border: 4 });
    const dark = qr.data.flat().filter(Boolean).length;
    const sum = [...modulesToPath(qr.data).matchAll(/h(\d+)v1/g)].reduce((s, m) => s + Number(m[1]), 0);
    expect(sum).toBe(dark);
    expect(qr.size).toBe(qr.data.length);
  });
});
