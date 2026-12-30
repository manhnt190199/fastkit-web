import { beforeAll, describe, expect, it } from 'vitest';
import { CHI, lunarToSolar, solarToLunar, type LunarDate } from '@/lib/vn/lunar';
import { cycleIndex, napAmOfCycle, type Element } from './ganzhi';
import {
  HOURS,
  TU_HOA,
  astrolabeFromVnLunar,
  buildChart,
  hourIndexOfClock,
  loadIztro,
  palaceNotes,
  resolveBirth,
  type IztroAstro,
  type TuViChart,
  type TuViInput,
} from './tuvi';

let api: IztroAstro;
beforeAll(async () => {
  api = await loadIztro();
});

const mod = (n: number, m: number) => ((n % m) + m) % m;
const BR = (name: string) => CHI.indexOf(name);

/**
 * Bộ an sao độc lập (viết theo quy tắc sách, KHÔNG dùng iztro) để kiểm chứng rằng iztro nhận đúng
 * ngày âm Việt Nam. Chỉ số địa chi: Tý = 0 … Hợi = 11.
 */
const CUC_OF: Record<Element, number> = { thuy: 2, moc: 3, kim: 4, tho: 5, hoa: 6 };
function reference(lunar: LunarDate, hourChi: number) {
  // Tháng hiệu dụng: tháng nhuận từ ngày 16 tính sang tháng sau.
  const m = lunar.leap && lunar.day > 15 ? lunar.month + 1 : lunar.month;
  // Mệnh: từ Dần đếm thuận tới tháng sinh, rồi đếm nghịch tới giờ sinh. Thân: đếm thuận tới giờ sinh.
  const menh = mod(2 + (m - 1) - hourChi, 12);
  const than = mod(2 + (m - 1) + hourChi, 12);
  // Ngũ hổ độn: can của cung Dần theo can năm; can cung Mệnh = can Dần + số cung tính từ Dần.
  const yearCan = mod(lunar.year + 6, 10);
  const danCan = ((yearCan % 5) * 2 + 2) % 10;
  const menhCan = (danCan + mod(menh - 2, 12)) % 10;
  const cuc = CUC_OF[napAmOfCycle(cycleIndex(menhCan, menh)).element];
  // An Tử Vi: tìm k nhỏ nhất để (ngày + k) chia hết cho cục; đi (thương − 1) cung từ Dần,
  // k lẻ thì lùi k cung, k chẵn thì tiến k cung.
  let k = 0;
  while ((lunar.day + k) % cuc !== 0) k++;
  const q = (lunar.day + k) / cuc;
  const z = mod(2 + (q - 1) + (k % 2 ? -k : k), 12);
  const f = mod(4 - z, 12); // Thiên Phủ đối xứng Tử Vi qua trục Dần – Thân
  const stars: Record<string, number> = {
    'Tử Vi': z,
    'Thiên Cơ': mod(z - 1, 12),
    'Thái Dương': mod(z - 3, 12),
    'Vũ Khúc': mod(z - 4, 12),
    'Thiên Đồng': mod(z - 5, 12),
    'Liêm Trinh': mod(z - 8, 12),
    'Thiên Phủ': f,
    'Thái Âm': mod(f + 1, 12),
    'Tham Lang': mod(f + 2, 12),
    'Cự Môn': mod(f + 3, 12),
    'Thiên Tướng': mod(f + 4, 12),
    'Thiên Lương': mod(f + 5, 12),
    'Thất Sát': mod(f + 6, 12),
    'Phá Quân': mod(f + 10, 12),
  };
  return { menh, than, cuc, stars };
}

function expectMatchesReference(chart: TuViChart, hourChi: number) {
  const ref = reference(chart.chartLunar, hourChi);
  expect(chart.soulBranch).toBe(ref.menh);
  expect(chart.bodyBranch).toBe(ref.than);
  expect(chart.cuc.number).toBe(ref.cuc);
  for (const [star, branch] of Object.entries(ref.stars)) {
    expect(
      chart.palaces[branch]!.major.map((s) => s.name),
      `${star} ở ${CHI[branch]}`,
    ).toContain(star);
  }
}

const base = (o: Partial<TuViInput>): TuViInput => ({
  calendar: 'solar',
  day: 1,
  month: 1,
  year: 2000,
  hour: 0,
  gender: 'male',
  viewYear: 2026,
  ...o,
});

function chartOf(o: Partial<TuViInput>): TuViChart {
  const r = buildChart(api, base(o));
  if ('error' in r) throw new Error(r.error);
  return r;
}

/** Tóm tắt lá số iztro để so sánh: tên cung + sao + độ sáng + tứ hoá của 12 cung. */
type Astro = ReturnType<IztroAstro['bySolar']>;
const summary = (a: Astro) => ({
  cuc: a.fiveElementsClass,
  soul: a.soul,
  body: a.body,
  palaces: a.palaces.map((p) => ({
    name: p.name,
    stem: p.heavenlyStem,
    stars: [...p.majorStars, ...p.minorStars, ...p.adjectiveStars].map(
      (s) => `${s.name}|${s.brightness ?? ''}|${s.mutagen ?? ''}`,
    ),
    decadal: p.decadal.range,
    ages: p.ages,
  })),
});

describe('giờ sinh', () => {
  it('13 lựa chọn, Tý sớm 0 và Tý muộn 12 như iztro', () => {
    expect(HOURS).toHaveLength(13);
    expect(HOURS[0]!.range).toBe('00:00 – 00:59');
    expect(HOURS[1]).toMatchObject({ chi: 'Sửu', range: '01:00 – 02:59' });
    expect(HOURS[11]).toMatchObject({ chi: 'Hợi', range: '21:00 – 22:59' });
    expect(HOURS[12]!.range).toBe('23:00 – 23:59');
  });
  it('đổi giờ đồng hồ sang timeIndex', () => {
    expect([0, 1, 2, 3, 11, 12, 13, 21, 22, 23].map(hourIndexOfClock)).toEqual([
      0, 1, 1, 2, 6, 6, 7, 11, 11, 12,
    ]);
  });
});

describe('chuẩn hoá ngày sinh', () => {
  it('dương lịch → âm lịch Việt Nam', () => {
    const r = resolveBirth(base({ day: 21, month: 11, year: 1990, hour: 6 }));
    expect(r).toMatchObject({ lunar: { day: 5, month: 10, year: 1990, leap: false }, lateRat: false });
  });
  it('âm lịch có tháng nhuận', () => {
    // Năm 2023 nhuận tháng 2: 15/2 nhuận = 5/4/2023.
    const r = resolveBirth(base({ calendar: 'lunar', day: 15, month: 2, year: 2023, leap: true }));
    expect(r).toMatchObject({ solar: { day: 5, month: 4, year: 2023 } });
  });
  it('báo lỗi', () => {
    expect(resolveBirth(base({ day: 30, month: 2, year: 2000 }))).toEqual({ error: 'invalidSolar' });
    expect(resolveBirth(base({ year: 1899 }))).toEqual({ error: 'range' });
    expect(resolveBirth(base({ calendar: 'lunar', month: 3, year: 2023, leap: true }))).toEqual({
      error: 'leapNotExist',
    });
    expect(resolveBirth(base({ hour: 13 }))).toEqual({ error: 'hour' });
  });
  it('giờ Tý muộn tính sang ngày hôm sau', () => {
    const r = resolveBirth(base({ day: 31, month: 12, year: 1999, hour: 12 }));
    expect(r).toMatchObject({ chartSolar: { day: 1, month: 1, year: 2000 }, lateRat: true });
  });
});

describe('lá số mẫu (tính tay theo quy tắc sách)', () => {
  it('21/11/1990 giờ Ngọ, nam: Mệnh Tỵ, Kim tứ cục, Thái Âm thủ Mệnh', () => {
    // Âm lịch 5/10 Canh Ngọ. Mệnh: Dần → tháng 10 = Hợi, lùi 6 giờ (Ngọ) → Tỵ.
    // Canh → cung Dần can Mậu, Tỵ cách Dần 3 cung → Tân Tỵ (Bạch Lạp Kim) → Kim tứ cục.
    // Ngày 5, cục 4: k = 3, thương 2 → Mão, lùi 3 → Tử Vi ở Tý; Thiên Phủ ở Thìn, Thái Âm ở Tỵ.
    const c = chartOf({ day: 21, month: 11, year: 1990, hour: 6 });
    expect(CHI[c.soulBranch]).toBe('Tỵ');
    expect(c.cuc).toMatchObject({ name: 'Kim Tứ Cục', number: 4 });
    expect(c.palaces[BR('Tỵ')]!.major.map((s) => s.name)).toEqual(['Thái Âm']);
    expect(c.palaces[BR('Tý')]!.major.map((s) => s.name)).toEqual(['Tử Vi']);
    expect(c.canChi.year).toBe('Canh Ngọ');
    expect(c.yinYangGender).toBe('Dương Nam');
    expect(c.napAm.name).toBe('Lộ Bàng Thổ');
    expect(c.cucRelation).toBe('Mệnh (Thổ) sinh Cục (Kim)');
    expect(c.palaces[BR('Tỵ')]!.stem).toBe('Tân');
    // Canh: Thái Dương Lộc, Vũ Khúc Quyền, Thái Âm Khoa, Thiên Đồng Kỵ.
    expect(c.palaces[BR('Tỵ')]!.major[0]).toMatchObject({ mutagen: 'Khoa' });
    expect(c.substituted).toBe(false);
    expectMatchesReference(c, 6);
  });

  it('đại vận, tiểu hạn, lưu niên của năm xem', () => {
    // Năm xem 2026: tuổi mụ 37. Kim tứ cục, Dương Nam đi thuận: Mệnh 4–13 … 34–43 ở cung thứ 4 = Thân.
    const c = chartOf({ day: 21, month: 11, year: 1990, hour: 6, viewYear: 2026 });
    expect(c.view.age).toBe(37);
    expect(c.view.canChi).toBe('Bính Ngọ');
    expect(CHI[c.view.decadalBranch!]).toBe('Thân');
    expect(c.palaces[BR('Thân')]!.decadal).toEqual([34, 43]);
    // Tuổi Ngọ (Dần Ngọ Tuất) khởi tiểu hạn ở Thìn, nam đi thuận: 1 Thìn, 13, 25, 37 cũng ở Thìn.
    expect(CHI[c.view.ageBranch!]).toBe('Thìn');
    expect(CHI[c.view.yearlyBranch]).toBe('Ngọ');
    expect(c.palaces.filter((p) => p.isDecadalNow)).toHaveLength(1);
    // Bính: Thiên Đồng Lộc, Thiên Cơ Quyền, Văn Xương Khoa, Liêm Trinh Kỵ.
    expect(c.view.tuHoa.map((x) => `${x.star} ${x.hoa}`)).toEqual([
      'Thiên Đồng Lộc',
      'Thiên Cơ Quyền',
      'Văn Xương Khoa',
      'Liêm Trinh Kỵ',
    ]);
  });

  it('nữ, năm âm (Âm Nữ đi thuận) — 8/3/1983 giờ Dần', () => {
    // 8/3/1983 = 24/1 Quý Hợi. Mệnh: tháng 1 ở Dần, lùi 2 (giờ Dần) → Tý.
    const c = chartOf({ day: 8, month: 3, year: 1983, hour: 2, gender: 'female' });
    expect(c.chartLunar).toMatchObject({ day: 24, month: 1, year: 1983 });
    expect(c.yinYangGender).toBe('Âm Nữ');
    expect(CHI[c.soulBranch]).toBe('Tý');
    expectMatchesReference(c, 2);
    // Âm nữ đi thuận: cung sau Mệnh (Sửu) là đại vận thứ hai.
    const first = c.palaces[c.soulBranch]!.decadal[0];
    expect(c.palaces[BR('Sửu')]!.decadal[0]).toBe(first + 10);
  });

  it('cung Mệnh vô chính diệu mượn sao cung đối diện', () => {
    // Tìm một lá số có Mệnh vô chính diệu trong vài giờ sinh của cùng một ngày.
    let found: TuViChart | null = null;
    for (let h = 0; h < 12 && !found; h++) {
      const c = chartOf({ day: 21, month: 11, year: 1990, hour: h });
      if (!c.palaces[c.soulBranch]!.major.length) found = c;
    }
    expect(found).not.toBeNull();
    const notes = palaceNotes(found!, found!.soulBranch);
    expect(notes[0]!.title).toBe('Vô chính diệu');
    expect(notes[0]!.text).toContain('Cung đối diện');
  });
});

describe('dùng âm lịch Việt Nam', () => {
  it('ngày âm VN trùng TQ: kết quả = bySolar của iztro', () => {
    for (const [d, m, y, h, g] of [
      [21, 11, 1990, 6, 'male'],
      [15, 8, 1975, 3, 'female'],
      [2, 9, 2001, 11, 'male'],
    ] as const) {
      const c = chartOf({ day: d, month: m, year: y, hour: h, gender: g });
      const l = solarToLunar(d, m, y);
      const { astrolabe, substituted } = astrolabeFromVnLunar(api, l, h, g);
      expect(substituted).toBe(false);
      expect(astrolabe.solarDate).toBe(`${y}-${m}-${d}`); // cùng ngày dương → âm lịch hai nước trùng
      const direct = api.bySolar(`${y}-${m}-${d}`, h, g === 'male' ? 'Nam' : 'Nữ', true, 'vi-VN');
      expect(summary(astrolabe)).toEqual(summary(direct));
      expect(c.palaces[c.soulBranch]!.major.map((s) => s.name)).toEqual(
        direct.palace('Mệnh')!.majorStars.map((s) => String(s.name)),
      );
    }
  });

  it('Tết Mậu Thân 29/1/1968: VN đã sang năm mới, TQ vẫn là 30 tháng Chạp Đinh Mùi', () => {
    const c = chartOf({ day: 29, month: 1, year: 1968, hour: 4 });
    expect(c.lunar).toEqual({ day: 1, month: 1, year: 1968, leap: false });
    expect(c.canChi.year).toBe('Mậu Thân');
    const tq = api.bySolar('1968-1-29', 4, 'Nam', true, 'vi-VN');
    expect(tq.rawDates.lunarDate).toMatchObject({ lunarYear: 1967, lunarMonth: 12, lunarDay: 30 });
    const vn = api.byLunar('1968-1-1', 4, 'Nam', false, true, 'vi-VN');
    const { astrolabe } = astrolabeFromVnLunar(api, c.chartLunar, 4, 'male');
    expect(summary(astrolabe)).toEqual(summary(vn));
    expect(summary(astrolabe)).not.toEqual(summary(tq));
    expectMatchesReference(c, 4);
  });

  it('ngày 30 không có trong lịch TQ (26/2/1903 = 30 tháng Giêng Quý Mão ở VN)', () => {
    const c = chartOf({ day: 26, month: 2, year: 1903, hour: 5 });
    expect(c.chartLunar).toMatchObject({ day: 30, month: 1, year: 1903, leap: false });
    expect(c.substituted).toBe(true);
    expect(c.canChi.year).toBe('Quý Mão');
    expect(c.view.age).toBe(2026 - 1903 + 1);
    expectMatchesReference(c, 5);
  });

  it('tháng nhuận khác TQ: 5/4/1985 = 16 tháng 2 nhuận Ất Sửu ở VN → tính như tháng 3', () => {
    const c = chartOf({ day: 5, month: 4, year: 1985, hour: 7, gender: 'female' });
    expect(c.chartLunar).toEqual({ day: 16, month: 2, year: 1985, leap: true });
    expect(c.substituted).toBe(true);
    expect(c.canChi.year).toBe('Ất Sửu');
    expectMatchesReference(c, 7);
    // Nửa đầu tháng nhuận vẫn tính như tháng 2.
    const early = chartOf({ calendar: 'lunar', day: 10, month: 2, year: 1985, leap: true, hour: 7 });
    expect(CHI[early.soulBranch]).toBe(CHI[mod(2 + 1 - 7, 12)]);
    expectMatchesReference(early, 7);
  });

  it('giờ Tý muộn = giờ Tý sớm của ngày hôm sau', () => {
    const late = chartOf({ day: 21, month: 11, year: 1990, hour: 12 });
    const next = chartOf({ day: 22, month: 11, year: 1990, hour: 0 });
    expect(late.chartLunar).toEqual(next.lunar);
    expect(late.palaces.map((p) => [p.name, p.major, p.minor, p.small])).toEqual(
      next.palaces.map((p) => [p.name, p.major, p.minor, p.small]),
    );
    expect(late.solar).toEqual({ day: 21, month: 11, year: 1990 });
    expect(late.hour.label).toBe('Tý (muộn)');
  });

  it('khớp bộ an sao độc lập ở các ngày trải đều 1900–2199', () => {
    const lunarSamples: LunarDate[] = [
      { day: 1, month: 1, year: 1900, leap: false },
      { day: 29, month: 12, year: 1937, leap: false },
      { day: 17, month: 7, year: 1955, leap: false },
      { day: 29, month: 5, year: 1984, leap: false },
      { day: 30, month: 5, year: 1984, leap: false }, // không có trong lịch TQ
      { day: 9, month: 9, year: 2012, leap: false },
      { day: 20, month: 4, year: 2020, leap: true },
      { day: 3, month: 6, year: 2025, leap: true },
      { day: 28, month: 11, year: 2150, leap: false },
    ];
    lunarSamples.forEach((l, i) => {
      if (!lunarToSolar(l).ok) throw new Error(`mẫu sai ${JSON.stringify(l)}`);
      const hour = (i * 5) % 12;
      const c = chartOf({ calendar: 'lunar', day: l.day, month: l.month, year: l.year, leap: l.leap, hour });
      expect(c.chartLunar).toEqual(l);
      expectMatchesReference(c, hour);
    });
  });

  it('cả tháng 2 nhuận năm 1985 (lịch TQ không có): khớp bộ an sao độc lập', () => {
    for (let day = 1; day <= 30; day += 3) {
      const c = chartOf({ calendar: 'lunar', day, month: 2, year: 1985, leap: true, hour: day % 12 });
      expect(c.substituted).toBe(true);
      expectMatchesReference(c, day % 12);
    }
  });
});

describe('tứ hóa theo can', () => {
  it('bảng TU_HOA khớp tứ hóa năm sinh của iztro cho 10 thiên can', () => {
    // 1984 Giáp Tý … 1993 Quý Dậu (ngày 15/6 âm để chắc chắn trong năm).
    for (let can = 0; can < 10; can++) {
      const a = api.byLunar(`${1984 + can}-6-15`, 3, 'Nam', false, true, 'vi-VN');
      const got: string[] = ['', '', '', ''];
      for (const p of a.palaces)
        for (const s of [...p.majorStars, ...p.minorStars]) {
          const i = ['Lộc', 'Quyền', 'Khoa', 'Kỵ'].indexOf(String(s.mutagen ?? ''));
          if (i >= 0) got[i] = String(s.name);
        }
      expect(got).toEqual([...TU_HOA[can]!]);
    }
  });
});
