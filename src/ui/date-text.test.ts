import { describe, expect, it } from 'vitest';
import { autoSeparate, inRange, isoToText, textToIso } from './date-text';

describe('ô ngày dd/mm/yyyy', () => {
  it('hiển thị ISO thành dd/mm/yyyy', () => {
    expect(isoToText('2026-12-10')).toBe('10/12/2026');
    expect(isoToText('2026-12-10T14:30', 'minute')).toBe('10/12/2026 14:30');
    expect(isoToText('2026-12-10T14:30:05', 'second')).toBe('10/12/2026 14:30:05');
    expect(isoToText('2026-12-10T14:30', 'second')).toBe('10/12/2026 14:30:00');
    expect(isoToText('')).toBe('');
    expect(isoToText('rác')).toBe('');
  });

  it('đọc ngày trước, tháng sau (không phải kiểu Mỹ)', () => {
    expect(textToIso('10/12/2026')).toBe('2026-12-10');
    expect(textToIso('1/2/2026')).toBe('2026-02-01');
    expect(textToIso('01-02-2026')).toBe('2026-02-01');
    expect(textToIso('01.02.2026')).toBe('2026-02-01');
    expect(textToIso('10122026')).toBe('2026-12-10');
    expect(textToIso(' 31/12/1999 ')).toBe('1999-12-31');
  });

  it('từ chối ngày sai hoặc chưa gõ xong', () => {
    expect(textToIso('12/31/2026')).toBeNull(); // tháng 31
    expect(textToIso('30/02/2024')).toBeNull();
    expect(textToIso('29/02/2023')).toBeNull();
    expect(textToIso('29/02/2024')).toBe('2024-02-29');
    expect(textToIso('10/12/26')).toBeNull();
    expect(textToIso('10/12')).toBeNull();
    expect(textToIso('')).toBeNull();
    expect(textToIso('10/12/2026 14:30')).toBeNull(); // ô chỉ có ngày
  });

  it('có giờ', () => {
    expect(textToIso('10/12/2026 14:30', 'minute')).toBe('2026-12-10T14:30');
    expect(textToIso('10/12/2026 9:05', 'minute')).toBe('2026-12-10T09:05');
    expect(textToIso('10/12/2026 14:30:05', 'second')).toBe('2026-12-10T14:30:05');
    expect(textToIso('10/12/2026', 'second')).toBe('2026-12-10T00:00:00');
    expect(textToIso('10/12/2026 24:00', 'minute')).toBeNull();
    expect(textToIso('10/12/2026 14:60', 'minute')).toBeNull();
  });

  it('khoảng cho phép', () => {
    expect(inRange('1950-05-01', '1900-01-01', '2199-12-31')).toBe(true);
    expect(inRange('1899-12-31', '1900-01-01')).toBe(false);
    expect(inRange('2200-01-01', undefined, '2199-12-31')).toBe(false);
    expect(inRange('2026-12-10T10:00', '2026-12-10', '2026-12-10')).toBe(true);
  });
});

describe('tự chèn dấu phân cách khi gõ trên bàn phím số', () => {
  const type = (keys: string, time: Parameters<typeof autoSeparate>[1] = 'none') =>
    [...keys].reduce((acc, k) => autoSeparate(acc + k, time), '');
  it('gõ liền 8 số thành dd/mm/yyyy', () => {
    expect(type('10121990')).toBe('10/12/1990');
    expect(textToIso(type('10121990'))).toBe('1990-12-10');
  });
  it('gõ kèm dấu "/" (máy tính) không bị nhân đôi dấu', () => {
    expect(type('10/12/1990')).toBe('10/12/1990');
    expect(type('1/5/1990')).toBe('1/5/1990');
  });
  it('có giờ: tự chèn dấu cách và dấu hai chấm', () => {
    expect(type('101219901430', 'minute')).toBe('10/12/1990 14:30');
    expect(type('10121990143005', 'second')).toBe('10/12/1990 14:30:05');
  });
});
