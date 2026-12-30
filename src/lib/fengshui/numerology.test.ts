import { describe, expect, it } from 'vitest';
import {
  MEANINGS,
  PERSONAL_YEAR,
  analyzeName,
  birthChart,
  computeNumerology,
  letterValue,
  lifePath,
  personalMonth,
  personalYear,
  reduce,
  reduceChain,
  type NumerologyResult,
} from './numerology';

const run = (
  name: string,
  day: number,
  month: number,
  year: number,
  viewYear = 2026,
  currentMonth = 12,
): NumerologyResult => {
  const r = computeNumerology({ name, day, month, year, viewYear, currentMonth });
  if ('error' in r) throw new Error(r.error);
  return r;
};

describe('bảng chữ cái Pythagoras', () => {
  it('A=1 … I=9, J=1 … R=9, S=1 … Z=8', () => {
    const values = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(letterValue).join('');
    expect(values).toBe('12345678912345678912345678');
    expect(letterValue('a')).toBe(1);
    expect(letterValue('1')).toBe(0);
  });
});

describe('rút gọn và số master', () => {
  it('giữ 11, 22, 33', () => {
    expect(reduceChain(1990)).toEqual([1990, 19, 10, 1]);
    expect(reduceChain(29)).toEqual([29, 11]);
    expect(reduceChain(29, false)).toEqual([29, 11, 2]);
    expect(reduce(22)).toBe(22);
    expect(reduce(33)).toBe(33);
    expect(reduce(44)).toBe(8);
    expect(reduce(9)).toBe(9);
    expect(reduce(38)).toBe(11); // 3 + 8 = 11, dừng ở master
  });

  it('số chủ đạo 33: 11/11/2009 → 11 + 11 + 11', () => {
    // Năm 2009: 2 + 0 + 0 + 9 = 11 (master, giữ nguyên).
    const lp = lifePath(11, 11, 2009);
    expect(lp.year).toEqual([2009, 11]);
    expect(lp.sum).toEqual([33]);
    expect(lp.value).toBe(33);
  });

  it('số chủ đạo 22 và số ngày sinh 22', () => {
    // 22/4/1985: 22 + 4 + (1+9+8+5 = 23 → 5) = 31 → 4; số ngày sinh 22.
    const r = run('An', 22, 4, 1985);
    expect(r.birthday).toEqual([22]);
    expect(r.lifePath.value).toBe(4);
    // Năm 1993: 1 + 9 + 9 + 3 = 22 (giữ master).
    expect(lifePath(9, 9, 1993).year).toEqual([1993, 22]);
    // 2/9/2009: 2 + 9 + (2009 → 11) = 22.
    expect(lifePath(2, 9, 2009)).toMatchObject({ sum: [22], value: 22 });
  });
});

describe('chữ Y và chữ Đ', () => {
  const vowelsOf = (name: string) =>
    analyzeName(name)
      .flat()
      .filter((l) => l.vowel)
      .map((l) => l.ch)
      .join('');

  it('Y là nguyên âm khi không đứng sát nguyên âm khác', () => {
    expect(vowelsOf('Vy')).toBe('Y');
    expect(vowelsOf('Lý')).toBe('Y');
    expect(vowelsOf('Thúy')).toBe('U'); // Y sát U → phụ âm
    expect(vowelsOf('Yến')).toBe('E'); // Y sát E → phụ âm
    expect(vowelsOf('Duyên')).toBe('UE');
    expect(vowelsOf('Mỹ Uyên')).toBe('YUE'); // xét trong từng từ
  });

  it('Đ được đổi thành D (giá trị 4)', () => {
    const r = run('Đạt', 1, 1, 2000);
    // Đạt → DAT: D 4 + A 1 + T 2 = 7.
    expect(
      analyzeName('Đạt')
        .flat()
        .map((l) => l.ch)
        .join(''),
    ).toBe('DAT');
    expect(r.expression).toMatchObject({ total: 7, value: 7 });
    expect(run('Dat', 1, 1, 2000).expression.value).toBe(7);
    expect(run('ĐỖ ĐỨC', 1, 1, 2000).expression.total).toBe(run('do duc', 1, 1, 2000).expression.total);
  });
});

describe('ca tính tay: Nguyễn Văn An, sinh 29/11/1990, năm xem 2026', () => {
  /*
   * NGUYEN VAN AN (bỏ dấu):
   *   NGUYEN: N5 G7 U3 Y7 E5 N5 = 32; VAN: V4 A1 N5 = 10; AN: A1 N5 = 6 → tổng 48.
   *   Nguyên âm: U3, E5 (Y nằm giữa U và E nên là phụ âm), A1, A1 → 10.
   *   Phụ âm: N5 G7 Y7 N5, V4 N5, N5 → 38.
   * Số sứ mệnh: 48 → 12 → 3. Số linh hồn: 10 → 1. Số nhân cách: 38 → 11 (master).
   * Số chủ đạo: ngày 29 → 11 (giữ), tháng 11 (giữ), năm 1990 → 19 → 10 → 1; 11 + 11 + 1 = 23 → 5.
   * Số ngày sinh: 29 → 11.
   * Năm cá nhân 2026: 29 → 2, 11 → 2, 2026 → 10 → 1; 2 + 2 + 1 = 5. Tháng 12: 5 + 12 = 17 → 8.
   * Biểu đồ: chữ số 2,9,1,1,1,9,9,0 → 1 ×3, 2 ×1, 9 ×3. Không có mũi tên đầy đủ;
   *   mũi tên trống 4-5-6 và 3-5-7.
   */
  const r = run('Nguyễn Văn An', 29, 11, 1990, 2026, 12);

  it('các số từ họ tên', () => {
    expect(r.expression).toEqual({ total: 48, chain: [48, 12, 3], value: 3 });
    expect(r.soul).toEqual({ total: 10, chain: [10, 1], value: 1 });
    expect(r.personality).toEqual({ total: 38, chain: [38, 11], value: 11 });
  });

  it('số chủ đạo và số ngày sinh', () => {
    expect(r.lifePath).toEqual({
      day: [29, 11],
      month: [11],
      year: [1990, 19, 10, 1],
      sum: [23, 5],
      value: 5,
    });
    expect(r.birthday).toEqual([29, 11]);
  });

  it('năm và tháng cá nhân', () => {
    expect(r.personalYear).toEqual({ parts: [2, 2, 1], sum: [5], value: 5 });
    expect(r.personalMonths).toEqual([6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(personalMonth(5, 12)).toBe(8);
  });

  it('biểu đồ ngày sinh và mũi tên', () => {
    expect(r.chart.counts).toEqual([0, 3, 1, 0, 0, 0, 0, 0, 0, 3]);
    expect(r.chart.full).toEqual([]);
    expect(r.chart.empty.map((a) => a.digits.join('-'))).toEqual(['4-5-6', '3-5-7']);
  });
});

describe('mũi tên đầy đủ', () => {
  it('12/3/1999 có mũi tên kế hoạch 1-2-3', () => {
    const c = birthChart(12, 3, 1999);
    expect(c.full.map((a) => a.name)).toEqual(['Mũi tên kế hoạch']);
  });
  it('15/9/1987 có 1-5-9 và 7-8-9', () => {
    // Chữ số 1,5,9,1,9,8,7 → đủ 1-5-9 và 7-8-9; hàng/cột/chéo nào cũng có ít nhất một số nên không có mũi tên trống.
    const c = birthChart(15, 9, 1987);
    expect(c.full.map((a) => a.digits.join('-')).sort()).toEqual(['1-5-9', '7-8-9']);
    expect(c.empty).toEqual([]);
  });
});

describe('năm cá nhân', () => {
  it('luôn trong 1–9', () => {
    for (let d = 1; d <= 31; d += 3)
      for (let m = 1; m <= 12; m++) {
        const v = personalYear(d, m, 2026).value;
        expect(v).toBeGreaterThanOrEqual(1);
        expect(v).toBeLessThanOrEqual(9);
      }
  });
});

describe('lỗi và nội dung', () => {
  it('báo lỗi tên rỗng, ngày sai', () => {
    expect(
      computeNumerology({ name: '123 !!', day: 1, month: 1, year: 2000, viewYear: 2026, currentMonth: 1 }),
    ).toEqual({
      error: 'noName',
    });
    expect(
      computeNumerology({ name: 'An', day: 29, month: 2, year: 2001, viewYear: 2026, currentMonth: 1 }),
    ).toEqual({
      error: 'invalidDate',
    });
    expect(
      'error' in
        computeNumerology({ name: 'An', day: 29, month: 2, year: 2000, viewYear: 2026, currentMonth: 1 }),
    ).toBe(false);
    expect(
      computeNumerology({ name: 'An', day: 31, month: 4, year: 2000, viewYear: 2026, currentMonth: 1 }),
    ).toEqual({
      error: 'invalidDate',
    });
  });
  it('có ý nghĩa cho 1–9, 11, 22, 33 và năm cá nhân 1–9', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33])
      expect(MEANINGS[n]?.text.length).toBeGreaterThan(40);
    for (let n = 1; n <= 9; n++) expect(PERSONAL_YEAR[n]?.text.length).toBeGreaterThan(30);
  });
});
