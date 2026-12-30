/**
 * Lịch ngày tốt xấu theo lịch vạn sự dân gian: 12 thần trực nhật (hoàng đạo / hắc đạo), 12 trực,
 * nhị thập bát tú, ngày kỵ (Tam Nương, Nguyệt Kỵ, Dương Công), hướng Hỷ thần / Tài thần,
 * tuổi xung ngày, giờ hoàng đạo và cách chọn ngày theo từng việc.
 *
 * Đây là quan niệm dân gian, chỉ để tham khảo; không phải khoa học. Các bảng được viết lại từ
 * quy tắc truyền thống và đối chiếu với thư viện lunar-javascript trong `days.test.ts`.
 *
 * Quy ước tháng:
 * - Thần trực nhật (hoàng đạo/hắc đạo): FastKit lấy chi của THÁNG ÂM LỊCH (tháng Giêng = Dần,
 *   tháng nhuận dùng số tháng chính) như phần lớn lịch Việt phổ biến. Một số lịch Trung Quốc
 *   (và lunar-javascript) lấy tháng theo tiết khí, nên quanh đầu tháng có thể khác.
 * - 12 trực: lấy chi của tháng TIẾT KHÍ (đổi tháng tại Lập xuân, Kinh trập, Thanh minh… mỗi 30°
 *   kinh độ Mặt Trời), tính tại cuối ngày giờ Việt Nam như `tietKhi()`. Ngày bắt đầu tiết thuộc
 *   tháng mới nên trực của ngày đó lặp lại trực hôm trước, đúng tục lịch vạn sự.
 */
import {
  CAN,
  CHI,
  TIET_KHI,
  dayInfo,
  gioHoangDao,
  jdFromDate,
  jdToDate,
  tietKhi,
  type DayInfo,
  type LunarDate,
  type SolarDate,
} from '@/lib/vn/lunar';
import { canRelation, xungChi, yearPillar } from './ganzhi';

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const dayCanIndex = (jd: number) => mod(jd + 9, 10);
export const dayChiIndex = (jd: number) => mod(jd + 1, 12);

// ───────────── 12 thần trực nhật ─────────────

export const THAN_NAMES = [
  'Thanh Long',
  'Minh Đường',
  'Thiên Hình',
  'Chu Tước',
  'Kim Quỹ',
  'Bảo Quang (Thiên Đức)',
  'Bạch Hổ',
  'Ngọc Đường',
  'Thiên Lao',
  'Huyền Vũ',
  'Tư Mệnh',
  'Câu Trận',
] as const;

/** true = hoàng đạo. */
export const THAN_GOOD = [
  true,
  true,
  false,
  false,
  true,
  true,
  false,
  true,
  false,
  false,
  true,
  false,
] as const;

/**
 * Chi của ngày Thanh Long trong tháng có chi `monthChi`:
 * Dần, Thân → Tý; Mão, Dậu → Dần; Thìn, Tuất → Thìn; Tỵ, Hợi → Ngọ; Ngọ, Tý → Thân; Mùi, Sửu → Tuất.
 */
export const thanhLongChi = (monthChi: number) => mod(2 * (monthChi - 2), 12);

/** Chỉ số thần trực nhật (0 = Thanh Long … 11 = Câu Trận) của ngày có chi `dayChi` trong tháng chi `monthChi`. */
export const thanIndex = (dayChi: number, monthChi: number) => mod(dayChi - thanhLongChi(monthChi), 12);

/** Chi của tháng âm lịch: tháng Giêng = Dần … tháng Chạp = Sửu (tháng nhuận dùng số tháng chính). */
export const lunarMonthChi = (lunarMonth: number) => mod(lunarMonth + 1, 12);

// ───────────── 12 trực ─────────────

export const TRUC_NAMES = [
  'Kiến',
  'Trừ',
  'Mãn',
  'Bình',
  'Định',
  'Chấp',
  'Phá',
  'Nguy',
  'Thành',
  'Thu',
  'Khai',
  'Bế',
] as const;
export type Truc = (typeof TRUC_NAMES)[number];

/** Trực tốt / xấu dùng cho bảng điểm chung. Các trực còn lại tính 0 điểm. */
export const TRUC_GOOD: readonly Truc[] = ['Trừ', 'Định', 'Chấp', 'Nguy', 'Thành', 'Khai'];
export const TRUC_BAD: readonly Truc[] = ['Phá', 'Bế'];

/** Một dòng tóm tắt nên/kiêng của từng trực (lời FastKit, theo quan niệm dân gian). */
export const TRUC_NOTE: Record<Truc, string> = {
  Kiến: 'Hợp xuất hành, nhậm chức, khởi sự việc mới; kiêng động thổ, đào đất.',
  Trừ: 'Hợp dọn dẹp, chữa bệnh, cúng giải trừ; không hợp việc lớn cần lâu bền.',
  Mãn: 'Hợp cầu tài, khai trương, cúng tế, cưới hỏi; kiêng kiện tụng, nhận chức.',
  Bình: 'Ngày bình thường: hợp sửa sang, san lấp, đi lại; việc lớn nên cân nhắc.',
  Định: 'Hợp cưới hỏi, giao dịch, nhập học, về nhà mới; kiêng kiện tụng, đi xa.',
  Chấp: 'Hợp xây dựng, sửa chữa, ký kết giữ lâu; kiêng xuất hành, dọn nhà, khai trương.',
  Phá: 'Chỉ hợp phá dỡ, chữa bệnh; kiêng cưới hỏi, khai trương, ký kết, mọi việc lớn.',
  Nguy: 'Nên thận trọng: kiêng leo cao, đi sông nước, khởi việc lớn; hợp cúng lễ.',
  Thành: 'Hợp hầu hết mọi việc: cưới hỏi, khai trương, nhập trạch, ký kết, xuất hành.',
  Thu: 'Hợp thu tiền, nhập kho, mua sắm; kiêng khai trương, xuất hành, cưới hỏi.',
  Khai: 'Hợp khai trương, cưới hỏi, nhập học, xuất hành; kiêng an táng.',
  Bế: 'Chỉ hợp đắp đê, lấp hố, đóng cửa; kiêng khai trương, cưới hỏi, xuất hành.',
};

/**
 * Chi tháng theo tiết khí của ngày `jd` (tính tại cuối ngày giờ VN): Lập xuân → Dần, Kinh trập → Mão…
 * Dùng chỉ số tiết khí từ `tietKhi()` (0 = Xuân phân, mỗi tiết 15°; Lập xuân = 21).
 */
export function tietMonthChi(jd: number): number {
  const i = TIET_KHI.indexOf(tietKhi(jd));
  return mod(Math.floor(mod(i - 21, 24) / 2) + 2, 12);
}

export const trucIndex = (dayChi: number, monthChi: number) => mod(dayChi - monthChi, 12);

// ───────────── Nhị thập bát tú ─────────────

export const XIU_NAMES = [
  'Giác',
  'Cang',
  'Đê',
  'Phòng',
  'Tâm',
  'Vĩ',
  'Cơ',
  'Đẩu',
  'Ngưu',
  'Nữ',
  'Hư',
  'Nguy',
  'Thất',
  'Bích',
  'Khuê',
  'Lâu',
  'Vị',
  'Mão',
  'Tất',
  'Chủy',
  'Sâm',
  'Tỉnh',
  'Quỷ',
  'Liễu',
  'Tinh',
  'Trương',
  'Dực',
  'Chẩn',
] as const;

/** Sao tốt (cát tú); còn lại là sao xấu. */
export const XIU_GOOD_SET = new Set<string>([
  'Giác',
  'Phòng',
  'Vĩ',
  'Cơ',
  'Đẩu',
  'Thất',
  'Bích',
  'Lâu',
  'Vị',
  'Tất',
  'Sâm',
  'Tỉnh',
  'Trương',
  'Chẩn',
]);

/** Sao của ngày: chu kỳ 28 ngày, mốc đối chiếu (jd + 11) mod 28 = 0 là sao Giác. */
export const xiuIndex = (jd: number) => mod(jd + 11, 28);

export const XIU_NOTE_GOOD = 'Theo dân gian, sao tốt: thuận cho khởi sự, cưới hỏi, xây dựng.';
export const XIU_NOTE_BAD = 'Theo dân gian, sao xấu: nên tránh khởi sự việc lớn nếu có ngày khác.';

// ───────────── Ngày kỵ ─────────────

export type KyKind = 'tamNuong' | 'nguyetKy' | 'duongCong';
export const KY_NAME: Record<KyKind, string> = {
  tamNuong: 'Tam Nương',
  nguyetKy: 'Nguyệt Kỵ',
  duongCong: 'Dương Công kỵ nhật',
};
export const KY_NOTE: Record<KyKind, string> = {
  tamNuong: 'Ngày 3, 7, 13, 18, 22, 27 âm lịch; dân gian kiêng khởi sự, cưới hỏi, đi xa.',
  nguyetKy: 'Ngày 5, 14, 23 âm lịch (“mùng năm, mười bốn, hăm ba”); kiêng đi xa, khởi sự.',
  duongCong: 'Ngày kỵ theo Dương Công (13 ngày trong năm); kiêng mọi việc lớn.',
};

const TAM_NUONG = new Set([3, 7, 13, 18, 22, 27]);
const NGUYET_KY = new Set([5, 14, 23]);
/** Dương Công kỵ nhật: [tháng, ngày] âm lịch. Tháng nhuận không áp dụng. */
export const DUONG_CONG: readonly [number, number][] = [
  [1, 13],
  [2, 11],
  [3, 9],
  [4, 7],
  [5, 5],
  [6, 3],
  [7, 8],
  [7, 29],
  [8, 27],
  [9, 25],
  [10, 23],
  [11, 21],
  [12, 19],
];

export function kyDays(lunar: LunarDate): KyKind[] {
  const out: KyKind[] = [];
  if (TAM_NUONG.has(lunar.day)) out.push('tamNuong');
  if (NGUYET_KY.has(lunar.day)) out.push('nguyetKy');
  if (!lunar.leap && DUONG_CONG.some(([m, d]) => m === lunar.month && d === lunar.day)) out.push('duongCong');
  return out;
}

// ───────────── Hướng Hỷ thần, Tài thần ─────────────

/** Hướng Hỷ thần theo can ngày (Giáp … Quý). */
export const HY_THAN = [
  'Đông Bắc',
  'Tây Bắc',
  'Tây Nam',
  'Nam',
  'Đông Nam',
  'Đông Bắc',
  'Tây Bắc',
  'Tây Nam',
  'Nam',
  'Đông Nam',
] as const;
/** Hướng Tài thần theo can ngày (Giáp … Quý). */
export const TAI_THAN = [
  'Đông Bắc',
  'Đông Bắc',
  'Tây Nam',
  'Tây Nam',
  'Bắc',
  'Bắc',
  'Đông',
  'Đông',
  'Nam',
  'Nam',
] as const;

// ───────────── Tuổi xung ─────────────

export interface CanChi {
  can: number;
  chi: number;
  name: string;
}

/** Các tuổi (can chi) xung ngày: chi lục xung chi ngày và can khắc can ngày. */
export function tuoiXung(dayCan: number, dayChi: number): CanChi[] {
  const chi = xungChi(dayChi);
  const out: CanChi[] = [];
  for (let can = 0; can < 10; can++) {
    if (can % 2 !== chi % 2) continue; // chỉ các cặp can chi có thật (cùng tính chẵn lẻ)
    if (canRelation(can, dayCan) === 'khac') out.push({ can, chi, name: `${CAN[can]} ${CHI[chi]}` });
  }
  return out;
}

export type AgeConflict = 'none' | 'xung' | 'xungKhac';

/** Mức xung giữa tuổi (năm sinh âm lịch) và ngày: lục xung chi; nặng hơn nếu can cũng khắc. */
export function ageConflict(birthLunarYear: number, dayCan: number, dayChi: number): AgeConflict {
  const p = yearPillar(birthLunarYear);
  if (p.chi !== xungChi(dayChi)) return 'none';
  return canRelation(p.can, dayCan) === 'khac' ? 'xungKhac' : 'xung';
}

// ───────────── Giờ hắc đạo ─────────────

export interface Gio {
  chi: string;
  from: number;
  to: number;
}

export function gioHacDao(jd: number): Gio[] {
  const good = new Set(gioHoangDao(jd).map((g) => g.chi));
  return CHI.filter((c) => !good.has(c)).map((c) => {
    const i = CHI.indexOf(c);
    return { chi: c, from: (i * 2 + 23) % 24, to: (i * 2 + 1) % 24 };
  });
}

export const formatGio = (list: Gio[]) => list.map((g) => `${g.chi} (${g.from}–${g.to}h)`).join(', ');

// ───────────── Bảng điểm ─────────────

export interface ScoreItem {
  label: string;
  points: number;
}

export type Verdict = 'tot' | 'kha' | 'trungBinh' | 'xau';
export const VERDICT_NAME: Record<Verdict, string> = {
  tot: 'Tốt',
  kha: 'Khá',
  trungBinh: 'Trung bình',
  xau: 'Xấu',
};

export function verdictOf(total: number): Verdict {
  if (total >= 3) return 'tot';
  if (total >= 1) return 'kha';
  if (total === 0) return 'trungBinh';
  return 'xau';
}

const KY_POINTS: Record<KyKind, number> = { tamNuong: -2, nguyetKy: -2, duongCong: -3 };

// ───────────── Phân tích một ngày ─────────────

export interface DayAnalysis {
  info: DayInfo;
  dayCan: number;
  dayChi: number;
  than: { index: number; name: string; good: boolean };
  /** Chi tháng âm dùng cho thần trực nhật. */
  thanMonthChi: number;
  truc: { index: number; name: Truc; note: string };
  /** Chi tháng tiết khí dùng cho trực. */
  trucMonthChi: number;
  xiu: { index: number; name: string; good: boolean };
  ky: KyKind[];
  hyThan: string;
  taiThan: string;
  gioHoangDao: Gio[];
  gioHacDao: Gio[];
  tuoiXung: CanChi[];
  score: ScoreItem[];
  total: number;
  verdict: Verdict;
}

export function analyzeDay(solar: SolarDate): DayAnalysis {
  const info = dayInfo(solar);
  const { jd } = info;
  const dayCan = dayCanIndex(jd);
  const dayChi = dayChiIndex(jd);
  const thanMonthChi = lunarMonthChi(info.lunar.month);
  const ti = thanIndex(dayChi, thanMonthChi);
  const trucMonthChi = tietMonthChi(jd);
  const tr = trucIndex(dayChi, trucMonthChi);
  const trName = TRUC_NAMES[tr]!;
  const xi = xiuIndex(jd);
  const xiName = XIU_NAMES[xi]!;
  const ky = kyDays(info.lunar);

  const thanGood = THAN_GOOD[ti]!;
  const xiGood = XIU_GOOD_SET.has(xiName);
  const score: ScoreItem[] = [
    { label: `${thanGood ? 'Hoàng đạo' : 'Hắc đạo'} (${THAN_NAMES[ti]})`, points: thanGood ? 2 : -2 },
    { label: `Trực ${trName}`, points: TRUC_GOOD.includes(trName) ? 1 : TRUC_BAD.includes(trName) ? -1 : 0 },
    { label: `Sao ${xiName} (${xiGood ? 'tốt' : 'xấu'})`, points: xiGood ? 1 : -1 },
    ...ky.map((k) => ({ label: KY_NAME[k], points: KY_POINTS[k] })),
  ];
  const total = score.reduce((s, x) => s + x.points, 0);

  return {
    info,
    dayCan,
    dayChi,
    than: { index: ti, name: THAN_NAMES[ti]!, good: thanGood },
    thanMonthChi,
    truc: { index: tr, name: trName, note: TRUC_NOTE[trName] },
    trucMonthChi,
    xiu: { index: xi, name: xiName, good: xiGood },
    ky,
    hyThan: HY_THAN[dayCan]!,
    taiThan: TAI_THAN[dayCan]!,
    gioHoangDao: info.gioHoangDao,
    gioHacDao: gioHacDao(jd),
    tuoiXung: tuoiXung(dayCan, dayChi),
    score,
    total,
    verdict: verdictOf(total),
  };
}

/** Chỉ tính thần trực nhật (nhẹ, dùng cho lịch tháng). */
export function isHoangDao(solar: SolarDate, lunarMonth: number): boolean {
  const jd = jdFromDate(solar.day, solar.month, solar.year);
  return THAN_GOOD[thanIndex(dayChiIndex(jd), lunarMonthChi(lunarMonth))]!;
}

// ───────────── Chọn ngày theo việc ─────────────

export type Purpose = 'cuoi-hoi' | 'khai-truong' | 'dong-tho' | 'nhap-trach' | 'xuat-hanh' | 'mua-xe';
export const PURPOSES: Purpose[] = [
  'cuoi-hoi',
  'khai-truong',
  'dong-tho',
  'nhap-trach',
  'xuat-hanh',
  'mua-xe',
];

export interface PurposeRule {
  name: string;
  /** Trực hợp việc: được cộng 1 điểm "hợp việc". */
  good: readonly Truc[];
  /** Trực kiêng: loại khỏi kết quả. */
  avoid: readonly Truc[];
}

/**
 * Trực nên/kiêng theo từng việc (theo lịch vạn sự dân gian; các nguồn không hoàn toàn thống nhất):
 * - Khai trương thêm kiêng Thu (“thu lại”) và Chấp (“giữ lại”), vì hai trực này thường ghi kỵ khai trương.
 * - Xuất hành không coi Định là trực nên (nhiều lịch ghi Định kỵ đi xa), chỉ để trung tính.
 */
export const PURPOSE_RULES: Record<Purpose, PurposeRule> = {
  'cuoi-hoi': {
    name: 'Cưới hỏi',
    good: ['Định', 'Thành', 'Khai', 'Mãn'],
    avoid: ['Phá', 'Bế', 'Kiến', 'Nguy', 'Thu'],
  },
  'khai-truong': {
    name: 'Khai trương',
    good: ['Mãn', 'Thành', 'Khai', 'Định'],
    avoid: ['Phá', 'Bế', 'Nguy', 'Thu', 'Chấp'],
  },
  'dong-tho': {
    name: 'Động thổ',
    good: ['Định', 'Chấp', 'Thành', 'Khai', 'Bình'],
    avoid: ['Kiến', 'Phá', 'Bế'],
  },
  'nhap-trach': {
    name: 'Về nhà mới',
    good: ['Thành', 'Khai', 'Định', 'Mãn'],
    avoid: ['Phá', 'Bế', 'Kiến', 'Nguy'],
  },
  'xuat-hanh': { name: 'Xuất hành', good: ['Kiến', 'Thành', 'Khai'], avoid: ['Phá', 'Bế', 'Chấp', 'Thu'] },
  'mua-xe': { name: 'Mua xe', good: ['Thành', 'Khai', 'Mãn', 'Định', 'Thu'], avoid: ['Phá', 'Bế', 'Nguy'] },
};

export const isPurpose = (v: unknown): v is Purpose =>
  typeof v === 'string' && (PURPOSES as string[]).includes(v);

export interface FindOptions {
  purpose: Purpose;
  from: SolarDate;
  /** Số ngày xét (1–366). */
  days: number;
  /** Năm sinh âm lịch của những người liên quan (0–2 năm). */
  birthYears: number[];
  /** true: chỉ nhận ngày hoàng đạo. */
  hoangDaoOnly: boolean;
  weekendOnly: boolean;
}

export interface Candidate {
  a: DayAnalysis;
  /** Điểm chung + 1 nếu trực hợp việc. */
  score: number;
  fitTruc: boolean;
}

export const MAX_RANGE = 366;

export interface FindResult {
  results: Candidate[];
  scanned: number;
  /** Số ngày bị loại theo từng lý do (một ngày có thể nhiều lý do). */
  rejected: { hacDao: number; truc: number; ky: number; xung: number; weekend: number };
}

export function findDates(opt: FindOptions): FindResult {
  const rule = PURPOSE_RULES[opt.purpose];
  const n = Math.max(1, Math.min(MAX_RANGE, Math.floor(opt.days)));
  const start = jdFromDate(opt.from.day, opt.from.month, opt.from.year);
  const rejected = { hacDao: 0, truc: 0, ky: 0, xung: 0, weekend: 0 };
  const results: Candidate[] = [];
  for (let i = 0; i < n; i++) {
    const jd = start + i;
    const wd = (jd + 1) % 7;
    if (opt.weekendOnly && wd !== 0 && wd !== 6) {
      rejected.weekend++;
      continue;
    }
    const a = analyzeDay(jdToDate(jd));
    let ok = true;
    if (opt.hoangDaoOnly && !a.than.good) {
      rejected.hacDao++;
      ok = false;
    }
    if (rule.avoid.includes(a.truc.name)) {
      rejected.truc++;
      ok = false;
    }
    if (a.ky.length) {
      rejected.ky++;
      ok = false;
    }
    if (opt.birthYears.some((y) => ageConflict(y, a.dayCan, a.dayChi) !== 'none')) {
      rejected.xung++;
      ok = false;
    }
    if (!ok) continue;
    const fitTruc = rule.good.includes(a.truc.name);
    results.push({ a, score: a.total + (fitTruc ? 1 : 0), fitTruc });
  }
  results.sort((x, y) => y.score - x.score || x.a.info.jd - y.a.info.jd);
  return { results, scanned: n, rejected };
}
