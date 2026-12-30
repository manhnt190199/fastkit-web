import { describe, expect, it } from 'vitest';
import {
  canChiDay,
  canChiMonth,
  canChiYear,
  dayInfo,
  getLeapMonth,
  jdFromDate,
  jdToDate,
  lunarMonthLength,
  lunarToSolar,
  monthGrid,
  solarToLunar,
  tietKhi,
} from './lunar';

describe('Tết Nguyên đán (mùng 1 tháng Giêng)', () => {
  const tet: [number, [number, number, number]][] = [
    [2023, [22, 1, 2023]],
    [2024, [10, 2, 2024]],
    [2025, [29, 1, 2025]],
    [2026, [17, 2, 2026]],
    [2000, [5, 2, 2000]],
    [2020, [25, 1, 2020]],
  ];
  for (const [y, [d, m, yy]] of tet) {
    it(`Tết ${y} = ${d}/${m}/${yy}`, () => {
      expect(lunarToSolar({ day: 1, month: 1, year: y, leap: false })).toEqual({
        ok: true,
        date: { day: d, month: m, year: yy },
      });
      expect(solarToLunar(d, m, yy)).toEqual({ day: 1, month: 1, year: y, leap: false });
    });
  }
});

describe('múi giờ', () => {
  it('Tết Mậu Thân 1968: Việt Nam (GMT+7) sớm hơn một ngày so với GMT+8', () => {
    expect(lunarToSolar({ day: 1, month: 1, year: 1968, leap: false })).toEqual({
      ok: true,
      date: { day: 29, month: 1, year: 1968 },
    });
    expect(lunarToSolar({ day: 1, month: 1, year: 1968, leap: false }, 8)).toEqual({
      ok: true,
      date: { day: 30, month: 1, year: 1968 },
    });
  });
});

describe('tháng nhuận', () => {
  it('2023 nhuận tháng 2', () => expect(getLeapMonth(2023)).toBe(2));
  it('2025 nhuận tháng 6', () => expect(getLeapMonth(2025)).toBe(6));
  it('2020 nhuận tháng 4', () => expect(getLeapMonth(2020)).toBe(4));
  it('2024 và 2026 không nhuận', () => {
    expect(getLeapMonth(2024)).toBe(0);
    expect(getLeapMonth(2026)).toBe(0);
  });
  it('ngày trong tháng 6 nhuận 2025 được đánh dấu nhuận', () => {
    // Mùng 1 tháng 6 nhuận năm Ất Tỵ là 25/07/2025.
    expect(solarToLunar(25, 7, 2025)).toEqual({ day: 1, month: 6, year: 2025, leap: true });
    expect(lunarToSolar({ day: 1, month: 6, year: 2025, leap: true })).toEqual({
      ok: true,
      date: { day: 25, month: 7, year: 2025 },
    });
  });
  it('báo lỗi khi tháng nhuận không tồn tại', () => {
    expect(lunarToSolar({ day: 1, month: 3, year: 2025, leap: true })).toEqual({ ok: false, error: 'leapNotExist' });
    expect(lunarToSolar({ day: 1, month: 1, year: 2024, leap: true })).toEqual({ ok: false, error: 'leapNotExist' });
  });
  it('báo lỗi ngày 30 ở tháng thiếu', () => {
    // Tìm một tháng 29 ngày trong năm 2024 rồi thử ngày 30.
    let m = 1;
    while (lunarMonthLength(m, 2024, false) !== 29) m++;
    expect(lunarToSolar({ day: 30, month: m, year: 2024, leap: false })).toEqual({ ok: false, error: 'dayOutOfRange' });
  });
});

describe('can chi, tiết khí', () => {
  it('năm', () => {
    expect(canChiYear(2024)).toBe('Giáp Thìn');
    expect(canChiYear(2025)).toBe('Ất Tỵ');
    expect(canChiYear(2026)).toBe('Bính Ngọ');
    expect(canChiYear(1945)).toBe('Ất Dậu');
  });
  it('tháng Giêng năm Giáp Thìn là Bính Dần', () => expect(canChiMonth(1, 2024)).toBe('Bính Dần'));
  it('ngày Tết 2024 là ngày Giáp Thìn', () => expect(canChiDay(jdFromDate(10, 2, 2024))).toBe('Giáp Thìn'));
  it('Đông chí 2024 (21/12/2024)', () => {
    expect(tietKhi(jdFromDate(20, 12, 2024))).toBe('Đại tuyết');
    expect(tietKhi(jdFromDate(21, 12, 2024))).toBe('Đông chí');
  });
  it('dayInfo có đủ thông tin', () => {
    const info = dayInfo({ day: 10, month: 2, year: 2024 });
    expect(info.weekday).toBe(6); // Thứ bảy
    expect(info.canChiYear).toBe('Giáp Thìn');
    expect(info.gioHoangDao).toHaveLength(6);
    expect([29, 30]).toContain(info.lunarMonthDays);
  });
});

describe('Julius & vòng tròn', () => {
  it('jd ↔ ngày', () => {
    expect(jdFromDate(1, 1, 2000)).toBe(2451545);
    expect(jdToDate(2451545)).toEqual({ day: 1, month: 1, year: 2000 });
  });
  it('dương → âm → dương cho 3000 ngày ngẫu nhiên (1900–2199)', () => {
    let seed = 12345;
    const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const start = jdFromDate(1, 1, 1900);
    const end = jdFromDate(31, 12, 2199);
    for (let i = 0; i < 3000; i++) {
      const jd = start + Math.floor(rand() * (end - start));
      const s = jdToDate(jd);
      const l = solarToLunar(s.day, s.month, s.year);
      const back = lunarToSolar(l);
      expect(back).toEqual({ ok: true, date: s });
    }
  });
  it('mỗi năm âm có 12 hoặc 13 tháng, mỗi tháng 29–30 ngày', () => {
    for (let y = 1900; y <= 2199; y += 7) {
      const leap = getLeapMonth(y);
      for (let m = 1; m <= 12; m++) expect([29, 30]).toContain(lunarMonthLength(m, y, false));
      if (leap) expect([29, 30]).toContain(lunarMonthLength(leap, y, true));
    }
  });
  it('lịch tháng có đủ ngày, bắt đầu từ Thứ Hai', () => {
    const cells = monthGrid(2026, 2);
    expect(cells.filter(Boolean)).toHaveLength(28);
    expect(cells.length % 7).toBe(0);
    // 01/02/2026 là Chủ nhật → 6 ô trống đầu.
    expect(cells.slice(0, 6).every((c) => c === null)).toBe(true);
  });
});
