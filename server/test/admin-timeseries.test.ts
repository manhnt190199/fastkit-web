import { describe, expect, it } from 'vitest';
import { DAY, HOUR, MIN, bucketsOf, fmtDay, niceAxis, parseTime, pickStep, resolveRange, statPanel, timeChart } from '../src/admin/timeseries.ts';

// 15/12/2026 10:30 giờ Việt Nam (thứ Ba)
const NOW = Date.parse('2026-12-15T10:30:00+07:00');
const MID = Date.parse('2026-12-15T00:00:00+07:00');

describe('khoảng thời gian (theo dõi)', () => {
  it('parseTime: ISO, dd/mm/yyyy, có/không giờ, ngày sai', () => {
    expect(parseTime('2026-12-14')).toBe(Date.parse('2026-12-14T00:00:00+07:00'));
    expect(parseTime('2026-12-14T09:05')).toBe(Date.parse('2026-12-14T09:05:00+07:00'));
    expect(parseTime('14/12/2026 9:05')).toBe(Date.parse('2026-12-14T09:05:00+07:00'));
    expect(parseTime('14/12/2026', true)).toBe(Date.parse('2026-12-15T00:00:00+07:00'));
    expect(parseTime('31/02/2026')).toBeNull();
    expect(parseTime('12/31/2026')).toBeNull();
    expect(parseTime('<x>')).toBeNull();
    expect(parseTime('')).toBeNull();
  });

  it('resolveRange: khoảng nhanh, ngày cụ thể, tuỳ chọn, giá trị sai → Hôm nay', () => {
    const today = resolveRange({}, NOW);
    expect(today).toMatchObject({ key: 'today', from: MID, to: MID + DAY, shift: DAY });
    expect(today.invalid).toBeUndefined();
    expect(resolveRange({ r: '6h' }, NOW)).toMatchObject({ from: NOW - 6 * HOUR, to: NOW, shift: 6 * HOUR });
    expect(resolveRange({ r: '7d' }, NOW)).toMatchObject({ from: MID - 6 * DAY, to: MID + DAY, shift: 7 * DAY });
    expect(resolveRange({ r: 'yesterday' }, NOW)).toMatchObject({ from: MID - DAY, to: MID });
    const d = resolveRange({ d: '2026-12-14' }, NOW);
    expect(d).toMatchObject({ key: 'custom', from: MID - DAY, to: MID, label: 'T2 14/12/2026' });
    const c = resolveRange({ from: '14/12/2026 09:00', to: '14/12/2026 12:00' }, NOW);
    expect(c).toMatchObject({ key: 'custom', from: MID - DAY + 9 * HOUR, to: MID - DAY + 12 * HOUR, shift: 3 * HOUR });
    expect(c.label).toBe('14/12/2026 09:00 – 12:00');
    expect(resolveRange({ r: 'xyz' }, NOW)).toMatchObject({ key: 'today', invalid: true });
    expect(resolveRange({ d: '2099-01-01' }, NOW)).toMatchObject({ key: 'today', invalid: true });
    expect(resolveRange({ from: '15/12/2026 10:00', to: '15/12/2026 09:00' }, NOW).invalid).toBe(true);
    expect(resolveRange({ from: '01/01/2020', to: '02/01/2020' }, NOW, 400).invalid).toBe(true);
  });

  it('pickStep: tự chọn ≤ 200 điểm, trên 10 ngày → theo ngày, bước tự chọn hợp lệ được giữ', () => {
    expect(pickStep(HOUR)).toBe('5m');
    expect(pickStep(DAY)).toBe('15m');
    expect(pickStep(7 * DAY)).toBe('1h');
    expect(pickStep(30 * DAY)).toBe('1d');
    expect(pickStep(DAY, '1h')).toBe('1h');
    expect(pickStep(90 * DAY, '5m')).toBe('1d'); // quá nhiều điểm → tự động
    expect(pickStep(HOUR, '1d')).toBe('5m'); // bước dài hơn khoảng → tự động
    expect(pickStep(DAY, 'abc')).toBe('15m');
  });

  it('bucketsOf căn theo giờ Việt Nam', () => {
    expect(bucketsOf(MID, MID + DAY, HOUR)).toEqual({ start: MID, n: 24 });
    const b = bucketsOf(NOW - 6 * HOUR, NOW, 5 * MIN);
    expect(b.start).toBe(NOW - 6 * HOUR);
    expect(bucketsOf(MID + 7 * MIN, MID + DAY, DAY)).toEqual({ start: MID, n: 1 });
  });

  it('niceAxis cho bước nguyên', () => {
    expect(niceAxis(0)).toEqual({ top: 1, tick: 1 });
    expect(niceAxis(3)).toEqual({ top: 3, tick: 1 });
    expect(niceAxis(1279)).toEqual({ top: 1500, tick: 500 });
    expect(niceAxis(37)).toEqual({ top: 40, tick: 10 });
  });
});

describe('biểu đồ theo dõi', () => {
  it('chỉ vẽ tới hiện tại, có vùng rê chuột + link phóng to, ranh giới ngày, escape tên', () => {
    const vals = Array.from({ length: 48 }, (_, i) => (i < 34 ? i : null));
    const svg = timeChart({
      start: MID - DAY,
      step: HOUR,
      n: 48,
      now: NOW,
      series: [{ name: '<b>', tone: 'g', kind: 'area', values: vals, total: '5' }],
      zoom: (s, e) => `/z?from=${s}&to=${e}`,
    }).value;
    expect(svg.match(/class="hv"/g)?.length).toBe(34);
    expect(svg).toContain(`href="/z?from=${MID - DAY}&amp;to=${MID - DAY + HOUR}"`);
    expect(svg).toContain('class="dsep"');
    expect(svg).toContain(fmtDay(MID)); // T3 15/12
    expect(svg).toContain('class="fut"');
    expect(svg).toContain('&lt;b&gt;');
    expect(svg).not.toMatch(/<text[^>]*><b>/);
  });

  it('bước dưới 1 giờ thì không có link phóng to; dữ liệu rỗng không lỗi', () => {
    const svg = timeChart({ start: MID, step: 5 * MIN, n: 12, now: NOW, series: [{ name: 'A', tone: 'b', values: Array(12).fill(0) }], zoom: () => '/z' }).value;
    expect(svg).not.toContain('<a ');
    expect(svg).toContain('class="hv"');
    expect(timeChart({ start: MID, step: HOUR, n: 3, now: MID, series: [{ name: 'A', tone: 'b', values: [null, null, null] }] }).value).not.toContain('class="hv"');
  });

  it('statPanel: số lớn, so với kỳ trước (lỗi: giảm là tốt)', () => {
    const s = statPanel({ label: 'Lỗi', value: 2, prev: 4, prevLabel: 'so với kỳ trước', spark: [1, 0, 1, null], tone: 'r', lowerIsBetter: true }).value;
    expect(s).toContain('<div class="sv">2</div>');
    expect(s).toContain('delta up');
    expect(s).toContain('class="sp"');
  });
});
