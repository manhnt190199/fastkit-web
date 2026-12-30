import { describe, expect, it } from 'vitest';
// @ts-expect-error — thư viện chỉ dùng làm chuẩn đối chiếu trong test, không có kiểu.
import { LunarUtil, Solar } from 'lunar-javascript';
import { CHI, jdFromDate, jdToDate, solarToLunar } from '@/lib/vn/lunar';
import {
  HY_THAN,
  MAX_RANGE,
  PURPOSE_RULES,
  TAI_THAN,
  THAN_GOOD,
  THAN_NAMES,
  TRUC_NAMES,
  XIU_GOOD_SET,
  XIU_NAMES,
  ageConflict,
  analyzeDay,
  dayCanIndex,
  dayChiIndex,
  findDates,
  gioHacDao,
  kyDays,
  lunarMonthChi,
  thanIndex,
  tietMonthChi,
  trucIndex,
  tuoiXung,
  verdictOf,
  xiuIndex,
} from './days';

const ZH_GAN = '甲乙丙丁戊己庚辛壬癸';
const ZH_ZHI = '子丑寅卯辰巳午未申酉戌亥';
const ZH_THAN = [
  '青龙',
  '明堂',
  '天刑',
  '朱雀',
  '金匮',
  '天德',
  '白虎',
  '玉堂',
  '天牢',
  '玄武',
  '司命',
  '勾陈',
];
const ZH_TRUC = '建除满平定执破危成收开闭';
const ZH_XIU = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const ZH_DIR: Record<string, string> = {
  正北: 'Bắc',
  东北: 'Đông Bắc',
  正东: 'Đông',
  东南: 'Đông Nam',
  正南: 'Nam',
  西南: 'Tây Nam',
  正西: 'Tây',
  西北: 'Tây Bắc',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lj = (jd: number): any => {
  const d = jdToDate(jd);
  return Solar.fromYmd(d.year, d.month, d.day).getLunar();
};

describe('can chi ngày', () => {
  it('khớp lunar-javascript', () => {
    const start = jdFromDate(1, 1, 1950);
    for (let i = 0; i < 2000; i++) {
      const jd = start + i * 37;
      const l = lj(jd);
      expect(dayCanIndex(jd)).toBe(ZH_GAN.indexOf(l.getDayGan()));
      expect(dayChiIndex(jd)).toBe(ZH_ZHI.indexOf(l.getDayZhi()));
    }
  });
});

describe('12 thần trực nhật', () => {
  it('bảng Thanh Long theo chi tháng', () => {
    // Tháng Dần, ngày Tý là Thanh Long; tháng Tý, ngày Thân là Thanh Long.
    expect(thanIndex(0, 2)).toBe(0);
    expect(thanIndex(8, 0)).toBe(0);
    expect(thanIndex(10, 1)).toBe(0);
    expect(THAN_GOOD.filter(Boolean)).toHaveLength(6);
  });

  it('khớp getDayTianShen() với cùng chi tháng (vài trăm ngày)', () => {
    const start = jdFromDate(1, 1, 1980);
    let n = 0;
    for (let i = 0; i < 600; i++) {
      const jd = start + i * 61;
      const l = lj(jd);
      const monthChi = ZH_ZHI.indexOf(l.getMonthZhi());
      const idx = thanIndex(ZH_ZHI.indexOf(l.getDayZhi()), monthChi);
      expect(ZH_THAN[idx]).toBe(l.getDayTianShen());
      expect(THAN_GOOD[idx]).toBe(l.getDayTianShenLuck() === '吉');
      n++;
    }
    expect(n).toBe(600);
  });

  it('FastKit lấy chi tháng ÂM LỊCH (tháng nhuận dùng số tháng chính)', () => {
    expect(lunarMonthChi(1)).toBe(2);
    expect(lunarMonthChi(11)).toBe(0);
    expect(lunarMonthChi(12)).toBe(1);
    // Năm 2025 nhuận tháng 6: tìm một ngày thuộc tháng 6 nhuận.
    let jd = jdFromDate(1, 7, 2025);
    while (!solarToLunar(jdToDate(jd).day, jdToDate(jd).month, jdToDate(jd).year).leap) jd++;
    const a = analyzeDay(jdToDate(jd));
    expect(a.info.lunar).toMatchObject({ month: 6, leap: true });
    expect(a.thanMonthChi).toBe(CHI.indexOf('Mùi'));
    expect(a.than.index).toBe(thanIndex(a.dayChi, CHI.indexOf('Mùi')));
  });
});

describe('12 trực', () => {
  it('chi tháng tiết khí: đổi tại Lập xuân và Kinh trập', () => {
    // Lập xuân 2024 lúc 16:27 giờ VN ngày 4/2 → ngày 4/2 đã thuộc tháng Dần.
    expect(tietMonthChi(jdFromDate(3, 2, 2024))).toBe(1);
    expect(tietMonthChi(jdFromDate(4, 2, 2024))).toBe(2);
    expect(tietMonthChi(jdFromDate(20, 2, 2024))).toBe(2);
    expect(tietMonthChi(jdFromDate(10, 3, 2024))).toBe(3);
  });

  it('ngày giao tiết lặp lại trực của hôm trước', () => {
    const jd = jdFromDate(4, 2, 2024);
    expect(trucIndex(dayChiIndex(jd), tietMonthChi(jd))).toBe(
      trucIndex(dayChiIndex(jd - 1), tietMonthChi(jd - 1)),
    );
  });

  it('khớp getZhiXing() mọi ngày 1960–2060, chỗ lệch chỉ ở ngày giáp ranh tiết', () => {
    const start = jdFromDate(1, 1, 1960);
    const end = jdFromDate(31, 12, 2060);
    let total = 0;
    const mismatches: number[] = [];
    for (let jd = start; jd <= end; jd++) {
      const l = lj(jd);
      const ours = TRUC_NAMES[trucIndex(dayChiIndex(jd), tietMonthChi(jd))];
      const theirs = TRUC_NAMES[ZH_TRUC.indexOf(l.getZhiXing())];
      total++;
      if (ours !== theirs) mismatches.push(jd);
    }
    // Mọi chỗ lệch: chi tháng tiết khí của ngày đó khác hôm trước hoặc hôm sau (ngày giao tiết).
    for (const jd of mismatches) {
      const m = tietMonthChi(jd);
      expect(m !== tietMonthChi(jd - 1) || m !== tietMonthChi(jd + 1)).toBe(true);
      // Và lệch đúng một tháng (GMT+7 so với GMT+8 khiến ngày giao tiết rơi sang hôm khác).
      const l = lj(jd);
      const diff = (m - ZH_ZHI.indexOf(l.getMonthZhi()) + 12) % 12;
      expect([1, 11]).toContain(diff);
    }
    expect(total).toBeGreaterThan(36000);
    // Ngày giao tiết lệch giữa hai múi giờ là hiếm: dưới 1 % số ngày.
    expect(mismatches.length).toBeLessThan(total / 100);
  });
});

describe('nhị thập bát tú', () => {
  it('khớp getXiu() 100% trên vài nghìn ngày', () => {
    const start = jdFromDate(1, 1, 1900);
    for (let i = 0; i < 4000; i++) {
      const jd = start + i * 27 + (i % 13);
      expect(ZH_XIU[xiuIndex(jd)]).toBe(lj(jd).getXiu());
    }
  });

  it('sao tốt/xấu khớp LunarUtil.XIU_LUCK', () => {
    expect(XIU_NAMES).toHaveLength(28);
    for (let i = 0; i < 28; i++) {
      expect(XIU_GOOD_SET.has(XIU_NAMES[i]!)).toBe(LunarUtil.XIU_LUCK[ZH_XIU[i]!] === '吉');
    }
    expect(XIU_GOOD_SET.size).toBe(14);
  });
});

describe('hướng Hỷ thần, Tài thần', () => {
  it('khớp getDayPositionXiDesc / getDayPositionCaiDesc đủ 10 can', () => {
    const seen = new Set<number>();
    const start = jdFromDate(1, 1, 2026);
    for (let jd = start; jd < start + 20; jd++) {
      const l = lj(jd);
      const can = dayCanIndex(jd);
      seen.add(can);
      expect(HY_THAN[can]).toBe(ZH_DIR[l.getDayPositionXiDesc()]);
      expect(TAI_THAN[can]).toBe(ZH_DIR[l.getDayPositionCaiDesc()]);
    }
    expect(seen.size).toBe(10);
  });
});

describe('ngày kỵ', () => {
  it('Tam Nương, Nguyệt Kỵ, Dương Công', () => {
    expect(kyDays({ day: 3, month: 4, year: 2026, leap: false })).toEqual(['tamNuong']);
    expect(kyDays({ day: 14, month: 4, year: 2026, leap: false })).toEqual(['nguyetKy']);
    expect(kyDays({ day: 13, month: 1, year: 2026, leap: false })).toEqual(['tamNuong', 'duongCong']);
    expect(kyDays({ day: 5, month: 5, year: 2026, leap: false })).toEqual(['nguyetKy', 'duongCong']);
    expect(kyDays({ day: 29, month: 7, year: 2026, leap: false })).toEqual(['duongCong']);
    expect(kyDays({ day: 8, month: 7, year: 2026, leap: false })).toEqual(['duongCong']);
    expect(kyDays({ day: 19, month: 12, year: 2026, leap: false })).toEqual(['duongCong']);
    expect(kyDays({ day: 1, month: 1, year: 2026, leap: false })).toEqual([]);
  });
  it('tháng nhuận không áp dụng Dương Công', () => {
    expect(kyDays({ day: 3, month: 6, year: 2025, leap: true })).toEqual(['tamNuong']);
    expect(kyDays({ day: 3, month: 6, year: 2025, leap: false })).toEqual(['tamNuong', 'duongCong']);
  });
});

describe('tuổi xung', () => {
  it('ngày Giáp Tý xung Mậu Ngọ, Canh Ngọ', () => {
    expect(tuoiXung(0, 0).map((x) => x.name)).toEqual(['Mậu Ngọ', 'Canh Ngọ']);
  });
  it('ngày Bính Ngọ xung Canh Tý, Nhâm Tý (chỉ can khắc)', () => {
    // Bính (Hỏa): Hỏa khắc Kim (Canh), Thủy khắc Hỏa (Nhâm). Giáp (Mộc) sinh Hỏa → không xung.
    expect(tuoiXung(2, 6).map((x) => x.name)).toEqual(['Canh Tý', 'Nhâm Tý']);
  });
  it('mọi ngày trong hoa giáp có 2 tuổi xung, chi đối xung', () => {
    for (let i = 0; i < 60; i++) {
      const list = tuoiXung(i % 10, i % 12);
      expect(list).toHaveLength(2);
      for (const x of list) expect((x.chi - (i % 12) + 12) % 12).toBe(6);
    }
  });
  it('cảnh báo theo năm sinh', () => {
    // 1990 Canh Ngọ: ngày Giáp Tý → chi xung, can Canh khắc Giáp → nặng.
    expect(ageConflict(1990, 0, 0)).toBe('xungKhac');
    // 1978 Mậu Ngọ: Mậu Thổ bị Giáp Mộc khắc → nặng.
    expect(ageConflict(1978, 0, 0)).toBe('xungKhac');
    // 2002 Nhâm Ngọ: Nhâm Thủy sinh Giáp Mộc → chỉ xung chi.
    expect(ageConflict(2002, 0, 0)).toBe('xung');
    // 1984 Giáp Tý: không xung.
    expect(ageConflict(1984, 0, 0)).toBe('none');
  });
});

describe('giờ hắc đạo, bảng điểm', () => {
  it('giờ hắc đạo là 6 giờ còn lại', () => {
    const jd = jdFromDate(10, 12, 2026);
    const bad = gioHacDao(jd);
    expect(bad).toHaveLength(6);
    const good = analyzeDay({ day: 10, month: 12, year: 2026 }).gioHoangDao;
    expect(new Set([...bad, ...good].map((g) => g.chi)).size).toBe(12);
  });
  it('ngưỡng nhãn', () => {
    expect(verdictOf(4)).toBe('tot');
    expect(verdictOf(3)).toBe('tot');
    expect(verdictOf(2)).toBe('kha');
    expect(verdictOf(1)).toBe('kha');
    expect(verdictOf(0)).toBe('trungBinh');
    expect(verdictOf(-1)).toBe('xau');
  });
  it('ngày 10/12/2026 (2/11 âm lịch, Mậu Ngọ)', () => {
    const a = analyzeDay({ day: 10, month: 12, year: 2026 });
    expect(a.info.lunar).toMatchObject({ day: 2, month: 11 });
    expect(a.info.canChiDay).toBe('Mậu Ngọ');
    expect(a.than.name).toBe('Tư Mệnh');
    expect(a.than.good).toBe(true);
    expect(a.truc.name).toBe('Phá');
    expect(a.xiu.name).toBe('Giác');
    expect(a.ky).toEqual([]);
    expect(a.hyThan).toBe('Đông Nam');
    expect(a.taiThan).toBe('Bắc');
    // +2 hoàng đạo, −1 trực Phá, +1 sao Giác = 2 → Khá.
    expect(a.score.map((s) => s.points)).toEqual([2, -1, 1]);
    expect(a.total).toBe(2);
    expect(a.verdict).toBe('kha');
    expect(THAN_NAMES[a.than.index]).toBe(a.than.name);
  });
});

describe('chọn ngày theo việc', () => {
  const from = { day: 1, month: 1, year: 2027 };

  it('mọi ngày đạt đều thoả điều kiện và được xếp theo điểm rồi theo ngày', () => {
    const r = findDates({
      purpose: 'cuoi-hoi',
      from,
      days: 180,
      birthYears: [1995, 1997],
      hoangDaoOnly: true,
      weekendOnly: false,
    });
    expect(r.scanned).toBe(180);
    expect(r.results.length).toBeGreaterThan(0);
    const rule = PURPOSE_RULES['cuoi-hoi'];
    for (const c of r.results) {
      expect(c.a.than.good).toBe(true);
      expect(rule.avoid).not.toContain(c.a.truc.name);
      expect(c.a.ky).toEqual([]);
      expect(ageConflict(1995, c.a.dayCan, c.a.dayChi)).toBe('none');
      expect(ageConflict(1997, c.a.dayCan, c.a.dayChi)).toBe('none');
      expect(c.score).toBe(c.a.total + (rule.good.includes(c.a.truc.name) ? 1 : 0));
    }
    for (let i = 1; i < r.results.length; i++) {
      const p = r.results[i - 1]!;
      const q = r.results[i]!;
      expect(p.score > q.score || (p.score === q.score && p.a.info.jd < q.a.info.jd)).toBe(true);
    }
  });

  it('chỉ Thứ 7, Chủ nhật', () => {
    const r = findDates({
      purpose: 'khai-truong',
      from,
      days: 90,
      birthYears: [],
      hoangDaoOnly: true,
      weekendOnly: true,
    });
    for (const c of r.results) expect([0, 6]).toContain(c.a.info.weekday);
    expect(r.rejected.weekend).toBeGreaterThan(50);
  });

  it('bỏ "chỉ hoàng đạo" thì có thêm ngày hắc đạo', () => {
    const strict = findDates({
      purpose: 'mua-xe',
      from,
      days: 60,
      birthYears: [],
      hoangDaoOnly: true,
      weekendOnly: false,
    });
    const loose = findDates({
      purpose: 'mua-xe',
      from,
      days: 60,
      birthYears: [],
      hoangDaoOnly: false,
      weekendOnly: false,
    });
    expect(loose.results.length).toBeGreaterThan(strict.results.length);
    expect(loose.results.some((c) => !c.a.than.good)).toBe(true);
  });

  it(`giới hạn tối đa ${MAX_RANGE} ngày`, () => {
    const r = findDates({
      purpose: 'xuat-hanh',
      from,
      days: 5000,
      birthYears: [],
      hoangDaoOnly: true,
      weekendOnly: false,
    });
    expect(r.scanned).toBe(MAX_RANGE);
  });
});
