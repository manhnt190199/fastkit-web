import { describe, expect, it } from 'vitest';
import {
  detectUnit,
  formatOffset,
  humanInZone,
  isoInZone,
  parseLocalInput,
  parseTimestamp,
  relativeTime,
  toLocalInput,
  tzOffsetMinutes,
  zonedToUtc,
} from './logic';

describe('parseTimestamp', () => {
  it('tự nhận giây / mili giây / micro / nano giây', () => {
    expect(detectUnit('1700000000')).toBe('s');
    expect(detectUnit('1700000000123')).toBe('ms');
    expect(detectUnit('1700000000123456')).toBe('us');
    expect(detectUnit('1700000000123456789')).toBe('ns');
    expect(parseTimestamp('1700000000')).toEqual({ ok: true, ms: 1_700_000_000_000, unit: 's' });
    expect(parseTimestamp('1700000000123')).toEqual({ ok: true, ms: 1_700_000_000_123, unit: 'ms' });
    expect(parseTimestamp('1700000000123456789')).toEqual({ ok: true, ms: 1_700_000_000_123, unit: 'ns' });
    expect(parseTimestamp(' 1 700 000 000 ')).toMatchObject({ ok: true, ms: 1_700_000_000_000 });
  });
  it('số âm, phần thập phân, ép đơn vị', () => {
    expect(parseTimestamp('-86400')).toMatchObject({ ok: true, ms: -86_400_000 });
    expect(parseTimestamp('1700000000.5')).toMatchObject({ ok: true, ms: 1_700_000_000_500 });
    expect(parseTimestamp('1700000000', 'ms')).toMatchObject({ ok: true, ms: 1_700_000_000 });
  });
  it('báo lỗi', () => {
    expect(parseTimestamp('')).toEqual({ ok: false, code: 'empty' });
    expect(parseTimestamp('12abc')).toEqual({ ok: false, code: 'invalid' });
    expect(parseTimestamp('99999999999999999', 'ms')).toEqual({ ok: false, code: 'range' });
  });
});

describe('múi giờ', () => {
  const t = 1_700_000_000_000; // 2023-11-14T22:13:20Z
  it('ISO 8601 theo múi giờ', () => {
    expect(isoInZone(t, 'UTC')).toBe('2023-11-14T22:13:20Z');
    expect(isoInZone(t, 'Asia/Ho_Chi_Minh')).toBe('2023-11-15T05:13:20+07:00');
    expect(isoInZone(t, 'America/New_York')).toBe('2023-11-14T17:13:20-05:00');
    expect(isoInZone(t + 45, 'Asia/Kolkata')).toBe('2023-11-15T03:43:20.045+05:30');
    expect(isoInZone(-1000, 'UTC')).toBe('1969-12-31T23:59:59Z');
  });
  it('độ lệch, giờ mùa hè', () => {
    expect(tzOffsetMinutes(t, 'Asia/Ho_Chi_Minh')).toBe(420);
    expect(tzOffsetMinutes(Date.UTC(2024, 6, 1), 'America/New_York')).toBe(-240);
    expect(formatOffset(-330)).toBe('-05:30');
  });
  it('ngày giờ tại múi giờ → UTC (kể cả giờ mùa hè)', () => {
    expect(zonedToUtc(parseLocalInput('2023-11-15T05:13:20')!, 'Asia/Ho_Chi_Minh')).toBe(t);
    expect(zonedToUtc(parseLocalInput('2024-07-01T12:00')!, 'America/New_York')).toBe(Date.UTC(2024, 6, 1, 16));
    expect(zonedToUtc(parseLocalInput('2024-01-15T12:00')!, 'America/New_York')).toBe(Date.UTC(2024, 0, 15, 17));
    expect(zonedToUtc({ year: 2023, month: 2, day: 30, hour: 0, minute: 0, second: 0 }, 'UTC')).toBeNull();
    expect(parseLocalInput('2023-13-01T00:00')).toBeNull();
    expect(toLocalInput(t, 'Asia/Ho_Chi_Minh')).toBe('2023-11-15T05:13:20');
  });
  it('hiển thị dễ đọc và tương đối', () => {
    expect(humanInZone(t, 'Asia/Ho_Chi_Minh', 'vi')).toMatch(/15\/11\/2023/);
    expect(humanInZone(t, 'Asia/Ho_Chi_Minh', 'vi')).toMatch(/05:13:20/);
    expect(relativeTime(t - 120_000, t, 'en')).toBe('2 minutes ago');
    expect(relativeTime(t + 86_400_000, t, 'vi')).toMatch(/ngày mai/i);
  });
});
