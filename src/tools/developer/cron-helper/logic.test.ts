import { describe, expect, it } from 'vitest';
import { CronError, explainCron, nextRuns, parseCron, usesOrRule, wallToUtc } from './logic';

const VN = 'Asia/Ho_Chi_Minh';
/** Giờ Việt Nam (UTC+7) → ms. */
const vn = (y: number, mo: number, d: number, h = 0, mi = 0) => Date.UTC(y, mo - 1, d, h - 7, mi);
const iso = (ms: number) => new Date(ms).toISOString();

function err(expr: string) {
  try {
    parseCron(expr);
  } catch (e) {
    return e as CronError;
  }
  throw new Error('không báo lỗi');
}

describe('cron: phân tích', () => {
  it('khai triển danh sách, khoảng, bước, tên', () => {
    const e = parseCron('*/15 9-17 1,15 JAN-MAR mon-fri');
    expect(e.minute.values).toEqual([0, 15, 30, 45]);
    expect(e.hour.values).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
    expect(e.dom.values).toEqual([1, 15]);
    expect(e.month.values).toEqual([1, 2, 3]);
    expect(e.dow.values).toEqual([1, 2, 3, 4, 5]);
    expect(parseCron('0 0 * * 1-7').dow.values).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(parseCron('5/20 * * * *').minute.values).toEqual([5, 25, 45]);
    expect(parseCron('0 0 ? * 7').dow.values).toEqual([0]);
  });
  it('macro @daily, @hourly…', () => {
    expect(parseCron('@daily').expanded).toBe('0 0 * * *');
    expect(parseCron('@HOURLY').expanded).toBe('0 * * * *');
    expect(parseCron('@weekly').dow.values).toEqual([0]);
    expect(parseCron('@yearly').expanded).toBe('0 0 1 1 *');
  });
  it('báo lỗi rõ ràng', () => {
    expect(err('').code).toBe('empty');
    expect(err('* * * *')).toMatchObject({ code: 'fieldCount', count: 4 });
    expect(err('0 * * * * *').code).toBe('seconds');
    expect(err('@reboot').code).toBe('reboot');
    expect(err('@sometimes').code).toBe('unknownMacro');
    expect(err('60 * * * *')).toMatchObject({ code: 'outOfRange', field: 'minute', value: '60' });
    expect(err('0 24 * * *')).toMatchObject({ code: 'outOfRange', field: 'hour' });
    expect(err('0 0 0 * *')).toMatchObject({ code: 'outOfRange', field: 'dom' });
    expect(err('0 0 * 13 *')).toMatchObject({ code: 'outOfRange', field: 'month' });
    expect(err('0 0 * * 8')).toMatchObject({ code: 'outOfRange', field: 'dow' });
    expect(err('0 10-5 * * *')).toMatchObject({ code: 'badRange', field: 'hour' });
    expect(err('*/0 * * * *')).toMatchObject({ code: 'badStep' });
    expect(err('*/x * * * *')).toMatchObject({ code: 'badStep' });
    expect(err('a * * * *')).toMatchObject({ code: 'badValue' });
    expect(err('0 0 L * *')).toMatchObject({ code: 'unsupported', field: 'dom' });
    expect(err('0 0 * * 1#2')).toMatchObject({ code: 'unsupported', field: 'dow' });
    expect(err('1,,2 * * * *')).toMatchObject({ code: 'badValue' });
  });
});

describe('cron: lần chạy tiếp theo', () => {
  const from = vn(2026, 12, 7, 10, 30); // Thứ Hai 07/12/2026 10:30 giờ VN
  it('mỗi 15 phút, không tính phút hiện tại', () => {
    const r = nextRuns(parseCron('*/15 * * * *'), from, VN, 3);
    expect(r).toEqual([vn(2026, 12, 7, 10, 45), vn(2026, 12, 7, 11, 0), vn(2026, 12, 7, 11, 15)]);
  });
  it('@daily theo giờ Việt Nam và theo UTC', () => {
    expect(nextRuns(parseCron('@daily'), from, VN, 2)).toEqual([vn(2026, 12, 8), vn(2026, 12, 9)]);
    expect(nextRuns(parseCron('@daily'), from, 'UTC', 1).map(iso)).toEqual(['2026-12-08T00:00:00.000Z']);
  });
  it('ngày làm việc lúc 8:30, đủ 10 lần', () => {
    const r = nextRuns(parseCron('30 8 * * 1-5'), from, VN, 10);
    expect(r).toHaveLength(10);
    expect(r[0]).toBe(vn(2026, 12, 8, 8, 30));
    expect(r[4]).toBe(vn(2026, 12, 14, 8, 30)); // bỏ qua Thứ Bảy, Chủ nhật
  });
  it('quy tắc HOẶC khi cả ngày và thứ đều bị giới hạn', () => {
    const e = parseCron('0 0 13 * 5');
    expect(usesOrRule(e)).toBe(true);
    const r = nextRuns(e, from, VN, 3);
    // Thứ Sáu 11/12, ngày 13/12 (Chủ nhật), Thứ Sáu 18/12
    expect(r).toEqual([vn(2026, 12, 11), vn(2026, 12, 13), vn(2026, 12, 18)]);
    // Trường ngày bắt đầu bằng * → quy tắc VÀ
    const and = parseCron('0 0 */2 * 5');
    expect(usesOrRule(and)).toBe(false);
    expect(nextRuns(and, from, VN, 1)).toEqual([vn(2026, 12, 11)]);
  });
  it('ngày 29/2 → năm nhuận kế tiếp; 31/2 không bao giờ chạy', () => {
    expect(nextRuns(parseCron('0 0 29 2 *'), from, VN, 1)).toEqual([vn(2028, 2, 29)]);
    expect(nextRuns(parseCron('0 0 31 2 *'), from, VN, 1)).toEqual([]);
  });
  it('múi giờ có đổi giờ mùa hè: bỏ qua giờ không tồn tại', () => {
    // New York chuyển sang giờ mùa hè 08/03/2026: 02:00–02:59 không tồn tại
    expect(wallToUtc({ y: 2026, mo: 3, d: 8, h: 2, mi: 30 }, 'America/New_York')).toBeNull();
    const r = nextRuns(parseCron('30 2 * * *'), Date.UTC(2026, 2, 7, 12), 'America/New_York', 2);
    expect(r.map(iso)).toEqual(['2026-03-09T06:30:00.000Z', '2026-03-10T06:30:00.000Z']);
  });
});

describe('cron: diễn giải', () => {
  it('tiếng Việt', () => {
    expect(explainCron(parseCron('30 8 * * 1-5'), 'vi')).toBe('Lúc 08:30, vào Thứ Hai đến Thứ Sáu.');
    expect(explainCron(parseCron('* * * * *'), 'vi')).toBe('Mỗi phút, mỗi ngày.');
    expect(explainCron(parseCron('*/5 * * * *'), 'vi')).toBe('Mỗi 5 phút, mỗi ngày.');
    expect(explainCron(parseCron('0 0 1 * *'), 'vi')).toBe('Lúc 00:00, vào ngày 1 trong tháng.');
    expect(explainCron(parseCron('15 * * * *'), 'vi')).toBe('Vào phút 15 của mỗi giờ, mỗi ngày.');
    expect(explainCron(parseCron('0 9,18 * 1 0'), 'vi')).toBe('Lúc 09:00 và 18:00, vào Chủ nhật, trong tháng 1.');
    expect(explainCron(parseCron('0 0 13 * 5'), 'vi')).toBe('Lúc 00:00, vào ngày 13 trong tháng hoặc vào Thứ Sáu.');
  });
  it('tiếng Anh', () => {
    expect(explainCron(parseCron('30 8 * * 1-5'), 'en')).toBe('At 08:30, on Monday through Friday.');
    expect(explainCron(parseCron('0 */2 * * *'), 'en')).toBe('At minute 0, every 2 hours, every day.');
  });
});
