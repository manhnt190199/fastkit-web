import { describe, expect, it } from 'vitest';
import { isoToLocalInput, localInputToIso, normalizeKeywords } from './logic';

describe('thông tin PDF', () => {
  it('chuyển đổi ngày qua lại', () => {
    const local = '2026-12-07T09:30';
    expect(isoToLocalInput(localInputToIso(local))).toBe(local);
    expect(isoToLocalInput('')).toBe('');
    expect(isoToLocalInput('rác')).toBe('');
    expect(localInputToIso('')).toBe('');
  });
  it('chuẩn hoá từ khoá', () => {
    expect(normalizeKeywords(' hợp đồng ; Hợp đồng,  báo   giá ,,')).toBe('hợp đồng, báo giá');
  });
});
