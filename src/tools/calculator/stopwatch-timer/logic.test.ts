import { describe, expect, it } from 'vitest';
import {
  cdDone,
  cdNew,
  cdPause,
  cdRemaining,
  cdStart,
  formatDuration,
  formatRemaining,
  hmsToMs,
  lapRows,
  nextPhase,
  phaseMs,
  POMODORO_DEFAULT,
  sanitizeConfig,
  swElapsed,
  swLap,
  swNew,
  swPause,
  swStart,
} from './logic';

describe('định dạng', () => {
  it('mm:ss và hh:mm:ss', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65_000)).toBe('01:05');
    expect(formatDuration(3_723_450, true)).toBe('01:02:03.45');
    expect(formatDuration(59_999, true)).toBe('00:59.99');
    expect(formatDuration(-5)).toBe('00:00');
  });
  it('đếm ngược làm tròn lên giây', () => {
    expect(formatRemaining(200)).toBe('00:01');
    expect(formatRemaining(60_000)).toBe('01:00');
    expect(formatRemaining(59_001)).toBe('01:00');
    expect(formatRemaining(0)).toBe('00:00');
  });
  it('h/m/s → ms', () => {
    expect(hmsToMs(1, 2, 3)).toBe(3_723_000);
    expect(hmsToMs(0, 1.5, 0)).toBe(90_000);
    expect(hmsToMs(-1, NaN, 5)).toBe(5000);
  });
});

describe('bấm giờ theo mốc thời gian (không trôi)', () => {
  it('chạy, dừng, chạy tiếp, vòng', () => {
    let w = swStart(swNew(), 1000);
    expect(swElapsed(w, 4000)).toBe(3000);
    w = swLap(w, 2500);
    w = swPause(w, 4000);
    expect(swElapsed(w, 99_999)).toBe(3000); // đang dừng → không tăng
    w = swStart(w, 10_000);
    w = swLap(w, 11_000);
    expect(w.laps).toEqual([1500, 4000]);
    expect(lapRows(w.laps)).toEqual([
      { n: 2, split: 2500, total: 4000 },
      { n: 1, split: 1500, total: 1500 },
    ]);
  });
  it('bấm bắt đầu hai lần không làm sai mốc', () => {
    const w = swStart(swStart(swNew(), 100), 500);
    expect(w.startedAt).toBe(100);
  });
});

describe('đếm ngược', () => {
  it('chạy, tạm dừng, tiếp tục, hết giờ', () => {
    let c = cdStart(cdNew(60_000), 0);
    expect(cdRemaining(c, 20_000)).toBe(40_000);
    c = cdPause(c, 20_000);
    expect(cdRemaining(c, 500_000)).toBe(40_000);
    c = cdStart(c, 100_000);
    expect(cdDone(c, 139_999)).toBe(false);
    expect(cdDone(c, 140_000)).toBe(true);
    expect(cdRemaining(c, 200_000)).toBe(0);
  });
  it('thời lượng 0 không chạy', () => {
    const c = cdStart(cdNew(0), 0);
    expect(c.endAt).toBeNull();
    expect(cdDone(c, 10)).toBe(false);
  });
});

describe('Pomodoro', () => {
  it('chu kỳ 25/5, nghỉ dài sau 4 phiên', () => {
    const cfg = POMODORO_DEFAULT;
    expect(phaseMs(cfg, 'work')).toBe(1_500_000);
    expect(nextPhase('work', 1, cfg)).toBe('short');
    expect(nextPhase('short', 1, cfg)).toBe('work');
    expect(nextPhase('work', 4, cfg)).toBe('long');
    expect(nextPhase('long', 4, cfg)).toBe('work');
    expect(nextPhase('work', 8, cfg)).toBe('long');
  });
  it('làm sạch cấu hình', () => {
    expect(sanitizeConfig({ work: 50, short: -1, long: 'x' as unknown as number, every: 2.6 })).toEqual({
      work: 50,
      short: 5,
      long: 15,
      every: 3,
    });
    expect(sanitizeConfig({ work: 9999 }).work).toBe(180);
  });
});
