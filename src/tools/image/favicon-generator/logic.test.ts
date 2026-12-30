import { describe, expect, it } from 'vitest';
import { fitInSquare, htmlSnippet, webManifest } from './logic';

describe('đầu ra favicon', () => {
  it('đoạn HTML và manifest', () => {
    expect(htmlSnippet()).toContain('rel="apple-touch-icon"');
    const m = JSON.parse(webManifest('  Cửa hàng ABC  ', '#ffffff', '#000000'));
    expect(m.name).toBe('Cửa hàng ABC');
    expect(m.icons).toHaveLength(2);
  });
  it('căn ảnh trong ô vuông có lề', () => {
    expect(fitInSquare(200, 100, 100, 0)).toEqual({ x: 0, y: 25, w: 100, h: 50 });
    expect(fitInSquare(100, 100, 100, 10)).toEqual({ x: 10, y: 10, w: 80, h: 80 });
  });
});
