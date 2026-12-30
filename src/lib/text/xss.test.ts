/** Văn bản chứa HTML/JS đi qua các hàm xử lý vẫn chỉ là chuỗi ký tự, không bị biến đổi/diễn giải. */
import { describe, expect, it } from 'vitest';
import { convertCase } from './case';
import { dedupeLines } from './dedupe';
import { diffTexts } from './diff';

const XSS = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>'];

describe('XSS payload giữ nguyên dạng chuỗi', () => {
  it('đổi chữ', () => {
    for (const s of XSS) {
      expect(convertCase(s, 'lower')).toBe(s);
      expect(convertCase(s, 'upper')).toBe(s.toUpperCase());
      expect(convertCase(convertCase(s, 'toggle'), 'toggle')).toBe(s);
    }
  });
  it('xoá dòng trùng', () => {
    const r = dedupeLines([...XSS, ...XSS, 'x'].join('\n'));
    expect(r.lines).toEqual([...XSS, 'x']);
  });
  it('diff', () => {
    const r = diffTexts(XSS.join('\n'), XSS.join('\n'));
    expect(r.identical).toBe(true);
    expect(r.rows.map((x) => x.a!.text)).toEqual(XSS);
  });
});
