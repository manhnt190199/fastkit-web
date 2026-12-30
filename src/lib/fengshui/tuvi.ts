/**
 * Lập lá số tử vi — bọc thư viện iztro (MIT) và luôn tính theo ÂM LỊCH VIỆT NAM (GMT+7).
 *
 * Vì sao không gọi thẳng `bySolar` của iztro: iztro đổi ngày bằng âm lịch Trung Quốc (GMT+8), có
 * những ngày lệch với âm lịch Việt Nam (VD Tết Mậu Thân 1968: Việt Nam 29/1, Trung Quốc 30/1).
 * Ở đây ta đổi ngày sinh sang âm lịch Việt Nam bằng `@/lib/vn/lunar`, rồi đưa NGÀY ÂM đó vào
 * `byLunar` của iztro.
 *
 * Mọi phép an sao của iztro chỉ dùng: can chi năm (theo năm âm, cấu hình mặc định), tháng âm (tháng
 * nhuận: nửa đầu tính tháng đó, từ ngày 16 tính sang tháng sau), ngày âm và địa chi giờ. Hiếm khi
 * ngày âm Việt Nam không tồn tại trong lịch Trung Quốc (ngày 30 của tháng mà lịch Trung Quốc chỉ có
 * 29 ngày, hoặc tháng nhuận khác nhau). Khi đó ta dùng một ngày âm Trung Quốc có CÙNG các yếu tố
 * trên: cùng tháng hiệu dụng, cùng ngày, và năm cách 60 năm nếu cần (cùng can chi năm). Tuổi, đại
 * vận, tiểu hạn, lưu niên do file này tự tính theo năm âm Việt Nam nên không bị ảnh hưởng.
 *
 * Kết quả là quan niệm văn hoá dân gian, chỉ để tham khảo.
 */
import type { astro as AstroNS } from 'iztro';
import {
  CAN,
  CHI,
  MAX_YEAR,
  MIN_YEAR,
  canChiMonth,
  canChiYear,
  isValidSolar,
  jdFromDate,
  jdToDate,
  lunarToSolar,
  solarToLunar,
  type LunarDate,
  type SolarDate,
} from '@/lib/vn/lunar';
import { ELEMENT_NAME, elementRelation, napAm, type Element } from './ganzhi';

export type IztroAstro = typeof AstroNS;
type Astrolabe = ReturnType<IztroAstro['byLunar']>;

let loading: Promise<IztroAstro> | null = null;

/** Tải iztro khi cần (tách khỏi gói JS chính của trang). */
export function loadIztro(): Promise<IztroAstro> {
  loading ??= import('iztro').then((m) => {
    // iztro là gói CommonJS: tuỳ trình đóng gói, `astro` nằm ở export có tên hoặc trong default.
    const mod = m as unknown as { astro?: IztroAstro; default?: { astro?: IztroAstro } };
    const api = mod.astro ?? mod.default?.astro;
    if (!api) throw new Error('iztro: không tìm thấy API astro');
    return api;
  });
  return loading;
}

// ───────────── Giờ sinh ─────────────

export interface HourOption {
  /** timeIndex của iztro: 0 = Tý sớm (00:00–00:59) … 11 = Hợi, 12 = Tý muộn (23:00–23:59). */
  index: number;
  chi: string;
  label: string;
  range: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

export const HOURS: HourOption[] = Array.from({ length: 13 }, (_, i) => {
  if (i === 0) return { index: 0, chi: 'Tý', label: 'Tý (sớm)', range: '00:00 – 00:59' };
  if (i === 12) return { index: 12, chi: 'Tý', label: 'Tý (muộn)', range: '23:00 – 23:59' };
  const from = 2 * i - 1;
  return { index: i, chi: CHI[i]!, label: CHI[i]!, range: `${pad(from)}:00 – ${pad(from + 1)}:59` };
});

/** Giờ đồng hồ (0–23) → timeIndex của iztro. */
export function hourIndexOfClock(hour: number): number {
  if (hour === 0) return 0;
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

// ───────────── Tứ hóa theo can (bảng mặc định của iztro; có test đối chiếu) ─────────────

/** Lộc, Quyền, Khoa, Kỵ theo thiên can (0 = Giáp … 9 = Quý). */
export const TU_HOA: readonly (readonly [string, string, string, string])[] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'],
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
];
export const HOA_NAMES = ['Lộc', 'Quyền', 'Khoa', 'Kỵ'] as const;

// ───────────── Luận giải ngắn (tự viết) ─────────────

export const MAJOR_STARS = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
] as const;

export const MAJOR_STAR_NOTES: Record<string, string> = {
  'Tử Vi':
    'Sao đứng đầu hệ sao, tượng trưng cho lòng tự trọng, ý muốn dẫn dắt và khả năng tổ chức. Có nhiều sao tốt đi cùng thì được xem là vững vàng, đáng tin; thiếu hỗ trợ thì dễ thành cố chấp, khó nghe góp ý.',
  'Thiên Cơ':
    'Chủ về trí óc, sự linh hoạt và óc tính toán. Người có Thiên Cơ ở Mệnh thường nhanh nhạy, khéo xoay xở, hợp việc cần lập kế hoạch, nhưng hay suy nghĩ nhiều và dễ đổi ý.',
  'Thái Dương':
    'Tượng mặt trời: cởi mở, nhiệt tình, thích giúp người và coi trọng danh dự. Sao sáng (Miếu, Vượng) thì dễ được ghi nhận; hãm địa thì hay vất vả, cho đi nhiều mà ít được đền đáp.',
  'Vũ Khúc':
    'Sao tài tinh, gắn với sự quyết đoán, thực tế và năng lực quản lý tiền bạc. Tính thẳng, cứng rắn, làm việc bền bỉ; nên chú ý sự mềm mỏng trong cách cư xử.',
  'Thiên Đồng':
    'Phúc tinh, thiên về sự ôn hòa, dễ gần, thích an nhàn và biết hưởng thụ. Thường được xem là người hiền, giỏi hòa giải; điểm cần lưu ý là thiếu quyết liệt, dễ trì hoãn.',
  'Liêm Trinh':
    'Vừa có mặt nguyên tắc, kỷ luật vừa có mặt nồng nhiệt, nhiều cảm xúc. Hợp môi trường có quy củ như hành chính, pháp lý, kỹ thuật; khi gặp sát tinh thì dễ nóng nảy, nên giữ chừng mực.',
  'Thiên Phủ':
    'Sao kho lộc, tượng trưng cho sự ổn định, cẩn trọng và khả năng tích lũy. Người có Thiên Phủ thường điềm đạm, giỏi giữ gìn hơn mạo hiểm và biết điều hòa các mối quan hệ.',
  'Thái Âm':
    'Tượng mặt trăng: dịu dàng, tinh tế, giàu cảm xúc và chú trọng gia đình, nhà cửa. Sao sáng thì được xem là thuận về tích lũy, điền sản; hãm địa thì dễ đa sầu, hay lo nghĩ.',
  'Tham Lang':
    'Sao của ham muốn và sự đa tài: hoạt bát, giao thiệp rộng, thích cái mới, có năng khiếu nghệ thuật hoặc kinh doanh. Điều cần tiết chế là ham vui và dễ dàn trải.',
  'Cự Môn':
    'Chủ về lời nói, lý lẽ và tinh thần hoài nghi. Hợp những nghề dùng ngôn từ như giảng dạy, tư vấn, luật, bán hàng; nhưng cũng dễ gây hiểu lầm, thị phi nếu nói quá thẳng.',
  'Thiên Tướng':
    'Ấn tinh, tượng trưng cho sự đứng đắn, trọng lẽ phải và hay bênh vực người yếu. Thường được tin cậy giao việc; tính chất tốt xấu phụ thuộc nhiều vào các sao đi cùng.',
  'Thiên Lương':
    'Ấm tinh, gắn với sự che chở, lòng nhân hậu và nét chín chắn của người anh cả. Hợp việc chăm sóc, giáo dục, y tế, tư vấn; đôi khi hơi bảo thủ và thích dạy bảo người khác.',
  'Thất Sát':
    'Tướng tinh mạnh mẽ, độc lập, dám nghĩ dám làm và chịu được áp lực. Đời thường nhiều biến động, thành bại rõ rệt; nên rèn sự kiên nhẫn và tính kỹ trước khi hành động.',
  'Phá Quân':
    'Sao của sự phá cũ lập mới: thích thay đổi, không ngại thử thách, có tinh thần tiên phong. Đời dễ có những bước ngoặt lớn; cần lưu ý tính nóng vội và chi tiêu thiếu kiểm soát.',
};

export const NO_MAJOR_NOTE =
  'Cung không có chính tinh (Vô chính diệu). Theo cách xem phổ biến, người ta mượn các chính tinh ở cung đối diện để luận và coi trọng hơn các phụ tinh trong cung; tính cách thường linh hoạt, chịu ảnh hưởng nhiều của hoàn cảnh.';

// ───────────── Kiểu dữ liệu trả về cho giao diện ─────────────

export type Gender = 'male' | 'female';

export interface TuViInput {
  calendar: 'solar' | 'lunar';
  day: number;
  month: number;
  year: number;
  /** Chỉ dùng khi calendar = 'lunar'. */
  leap?: boolean;
  /** timeIndex 0–12 (xem HOURS). */
  hour: number;
  gender: Gender;
  /** Năm dương lịch muốn xem hạn (tính theo năm âm cùng số). */
  viewYear: number;
}

export type TuViError =
  'invalidSolar' | 'range' | 'leapNotExist' | 'dayOutOfRange' | 'invalid' | 'hour' | 'viewYear';

export type StarTone = 'major' | 'good' | 'bad' | 'small';

export interface ChartStar {
  name: string;
  tone: StarTone;
  /** Miếu, Vượng, Đắc, Lợi, Bình, Bất, Hãm (nếu có). */
  brightness?: string;
  /** Lộc, Quyền, Khoa, Kỵ (nếu có). */
  mutagen?: string;
  /** Sao ở thế yếu (Hãm, Bất) — hiển thị nhạt hơn. */
  weak: boolean;
}

export interface ChartPalace {
  /** Chỉ số địa chi: 0 = Tý … 11 = Hợi. */
  branchIndex: number;
  branch: string;
  stem: string;
  name: string;
  isSoul: boolean;
  isBody: boolean;
  major: ChartStar[];
  minor: ChartStar[];
  small: ChartStar[];
  changsheng: string;
  boshi: string;
  suiqian: string;
  jiangqian: string;
  decadal: [number, number];
  /** Các tuổi (mụ) mà tiểu hạn đi qua cung này. */
  ages: number[];
  isDecadalNow: boolean;
  isAgeNow: boolean;
  isYearlyNow: boolean;
}

export interface TuViChart {
  /** Ngày sinh thật (dương lịch) và âm lịch Việt Nam tương ứng. */
  solar: SolarDate;
  lunar: LunarDate;
  /** Ngày dùng để an sao (khác ngày sinh khi sinh giờ Tý muộn: tính sang ngày hôm sau). */
  chartSolar: SolarDate;
  chartLunar: LunarDate;
  lateRat: boolean;
  hour: HourOption;
  gender: Gender;
  /** VD "Dương Nam", "Âm Nữ". */
  yinYangGender: string;
  canChi: { year: string; month: string; day: string; hour: string };
  napAm: { name: string; element: Element };
  cuc: { name: string; number: number; element: Element };
  /** Quan hệ ngũ hành giữa Cục và bản Mệnh (nạp âm). */
  cucRelation: string;
  menhChu: string;
  thanChu: string;
  /** Chỉ số (0–11, Tý = 0) của cung Mệnh và cung Thân. */
  soulBranch: number;
  bodyBranch: number;
  /** Tên cung mà Thân cư (VD "Quan Lộc"). */
  bodyPalaceName: string;
  /** 12 cung theo thứ tự địa chi Tý → Hợi. */
  palaces: ChartPalace[];
  view: {
    year: number;
    canChi: string;
    /** Tuổi mụ trong năm xem. */
    age: number;
    tuHoa: { star: string; hoa: string }[];
    /** Cung đại vận đang xét (null nếu chưa tới đại vận đầu tiên hoặc tuổi ≤ 0). */
    decadalBranch: number | null;
    ageBranch: number | null;
    yearlyBranch: number;
  };
  /** true nếu phải dùng ngày âm Trung Quốc tương đương (xem ghi chú đầu file). */
  substituted: boolean;
}

// ───────────── Chuẩn hoá ngày sinh ─────────────

export interface BirthResolved {
  solar: SolarDate;
  lunar: LunarDate;
  chartSolar: SolarDate;
  chartLunar: LunarDate;
  lateRat: boolean;
}

export function resolveBirth(input: TuViInput): BirthResolved | { error: TuViError } {
  const { calendar, day, month, year } = input;
  if (!Number.isInteger(input.hour) || input.hour < 0 || input.hour > 12) return { error: 'hour' };
  if (![day, month, year].every(Number.isInteger)) return { error: 'invalid' };
  if (year < MIN_YEAR || year > MAX_YEAR) return { error: 'range' };
  let solar: SolarDate;
  let lunar: LunarDate;
  if (calendar === 'solar') {
    if (!isValidSolar(day, month, year)) return { error: 'invalidSolar' };
    solar = { day, month, year };
    lunar = solarToLunar(day, month, year);
  } else {
    lunar = { day, month, year, leap: !!input.leap };
    const r = lunarToSolar(lunar);
    if (!r.ok) return { error: r.error };
    solar = r.date;
  }
  const lateRat = input.hour === 12;
  // Giờ Tý muộn (23:00–23:59): như iztro mặc định (dayDivide 'forward'), tính sang ngày hôm sau.
  const chartSolar = lateRat ? jdToDate(jdFromDate(solar.day, solar.month, solar.year) + 1) : solar;
  const chartLunar = lateRat ? solarToLunar(chartSolar.day, chartSolar.month, chartSolar.year) : lunar;
  return { solar, lunar, chartSolar, chartLunar, lateRat };
}

// ───────────── Gọi iztro theo âm lịch Việt Nam ─────────────

const sameLunar = (a: Astrolabe, y: number, m: number, d: number, leap: boolean) => {
  const l = a.rawDates.lunarDate;
  return l.lunarYear === y && l.lunarMonth === m && l.lunarDay === d && !!l.isLeap === leap;
};

function tryByLunar(
  api: IztroAstro,
  y: number,
  m: number,
  d: number,
  leap: boolean,
  timeIndex: number,
  gender: Gender,
) {
  try {
    const a = api.byLunar(`${y}-${m}-${d}`, timeIndex, gender === 'male' ? 'Nam' : 'Nữ', leap, true, 'vi-VN');
    return sameLunar(a, y, m, d, leap) ? a : null;
  } catch {
    return null; // ngày không tồn tại trong lịch Trung Quốc
  }
}

/**
 * Lập lá số iztro từ ngày âm Việt Nam (đã xử lý giờ Tý muộn) và timeIndex 0–11.
 * Trả về lá số và cờ `substituted` nếu phải dùng ngày tương đương.
 */
export function astrolabeFromVnLunar(
  api: IztroAstro,
  lunar: LunarDate,
  timeIndex: number,
  gender: Gender,
): { astrolabe: Astrolabe; substituted: boolean } {
  const exact = tryByLunar(api, lunar.year, lunar.month, lunar.day, lunar.leap, timeIndex, gender);
  if (exact) return { astrolabe: exact, substituted: false };
  // Tháng hiệu dụng của iztro (fixLeap): tháng nhuận từ ngày 16 tính sang tháng sau; tháng 12 nhuận → tháng 1
  // (cùng chỉ số cung, can chi năm giữ nguyên vì vẫn dùng cùng năm âm).
  let month = lunar.leap && lunar.day > 15 ? lunar.month + 1 : lunar.month;
  if (month > 12) month = 1;
  for (const shift of [0, -60, 60, -120, 120, -180, 180]) {
    const a = tryByLunar(api, lunar.year + shift, month, lunar.day, false, timeIndex, gender);
    if (a) return { astrolabe: a, substituted: true };
  }
  throw new Error(`Không lập được lá số cho ngày âm ${lunar.day}/${lunar.month}/${lunar.year}`);
}

// ───────────── Dựng dữ liệu cho giao diện ─────────────

const WEAK = new Set(['Hãm', 'Bất']);
const mod = (n: number, m: number) => ((n % m) + m) % m;

type IzStar = Astrolabe['palaces'][number]['majorStars'][number];

function toStar(s: IzStar, tone: StarTone): ChartStar {
  const brightness = s.brightness ? String(s.brightness) : undefined;
  const mutagen = s.mutagen ? String(s.mutagen) : undefined;
  return { name: String(s.name), tone, brightness, mutagen, weak: !!brightness && WEAK.has(brightness) };
}

const CUC: Record<string, { number: number; element: Element }> = {
  'Thủy Nhị Cục': { number: 2, element: 'thuy' },
  'Mộc Tam Cục': { number: 3, element: 'moc' },
  'Kim Tứ Cục': { number: 4, element: 'kim' },
  'Thổ Ngũ Cục': { number: 5, element: 'tho' },
  'Hỏa Lục Cục': { number: 6, element: 'hoa' },
};

function relationText(cuc: Element, menh: Element): string {
  const c = ELEMENT_NAME[cuc];
  const m = ELEMENT_NAME[menh];
  switch (elementRelation(cuc, menh)) {
    case 'same':
      return `Cục và Mệnh cùng hành ${c} (bình hòa)`;
    case 'aGeneratesB':
      return `Cục (${c}) sinh Mệnh (${m})`;
    case 'bGeneratesA':
      return `Mệnh (${m}) sinh Cục (${c})`;
    case 'aControlsB':
      return `Cục (${c}) khắc Mệnh (${m})`;
    default:
      return `Mệnh (${m}) khắc Cục (${c})`;
  }
}

/** Dựng lá số (đồng bộ) khi đã có API iztro. */
export function buildChart(api: IztroAstro, input: TuViInput): TuViChart | { error: TuViError } {
  if (!Number.isInteger(input.viewYear) || input.viewYear < MIN_YEAR || input.viewYear > MAX_YEAR + 100)
    return { error: 'viewYear' };
  const birth = resolveBirth(input);
  if ('error' in birth) return birth;
  const { chartLunar, chartSolar } = birth;
  const timeIndex = birth.lateRat ? 0 : input.hour;
  const { astrolabe, substituted } = astrolabeFromVnLunar(api, chartLunar, timeIndex, input.gender);

  const yearCan = mod(chartLunar.year + 6, 10);
  const jd = jdFromDate(chartSolar.day, chartSolar.month, chartSolar.year);
  const dayCan = (jd + 9) % 10;
  const hourChi = timeIndex; // 0 = Tý … 11 = Hợi
  const hourCan = (dayCan * 2 + hourChi) % 10;

  const view = input.viewYear;
  const age = view - chartLunar.year + 1;
  const viewCan = mod(view + 6, 10);
  const viewChi = mod(view + 8, 12);

  const palaces: ChartPalace[] = new Array(12);
  let soulBranch = 0;
  let bodyBranch = 0;
  let bodyPalaceName = '';
  for (const p of astrolabe.palaces) {
    const branchIndex = mod(p.index + 2, 12); // iztro: 0 = cung Dần
    const isSoul = p.name === 'Mệnh';
    if (isSoul) soulBranch = branchIndex;
    if (p.isBodyPalace) {
      bodyBranch = branchIndex;
      bodyPalaceName = String(p.name);
    }
    const decadal: [number, number] = [p.decadal.range[0], p.decadal.range[1]];
    palaces[branchIndex] = {
      branchIndex,
      branch: CHI[branchIndex]!,
      stem: String(p.heavenlyStem),
      name: String(p.name),
      isSoul,
      isBody: p.isBodyPalace,
      major: p.majorStars.map((s) => toStar(s, 'major')),
      minor: p.minorStars.map((s) => toStar(s, s.type === 'tough' ? 'bad' : 'good')),
      small: p.adjectiveStars.map((s) => toStar(s, 'small')),
      changsheng: String(p.changsheng12),
      boshi: String(p.boshi12),
      suiqian: String(p.suiqian12),
      jiangqian: String(p.jiangqian12),
      decadal,
      ages: [...p.ages],
      isDecadalNow: age >= decadal[0] && age <= decadal[1],
      isAgeNow: age >= 1 && p.ages[0] === mod(age - 1, 12) + 1,
      isYearlyNow: branchIndex === viewChi,
    };
  }

  const cucName = String(astrolabe.fiveElementsClass);
  const cuc = { name: cucName, ...(CUC[cucName] ?? { number: 0, element: 'tho' as Element }) };
  const na = napAm(chartLunar.year);
  const yangYear = yearCan % 2 === 0;
  const hour = HOURS[input.hour]!;

  return {
    solar: birth.solar,
    lunar: birth.lunar,
    chartSolar,
    chartLunar,
    lateRat: birth.lateRat,
    hour,
    gender: input.gender,
    yinYangGender: `${yangYear ? 'Dương' : 'Âm'} ${input.gender === 'male' ? 'Nam' : 'Nữ'}`,
    canChi: {
      year: canChiYear(chartLunar.year),
      month: canChiMonth(chartLunar.month, chartLunar.year),
      day: `${CAN[dayCan]} ${CHI[(jd + 1) % 12]}`,
      hour: `${CAN[hourCan]} ${CHI[hourChi]}`,
    },
    napAm: na,
    cuc,
    cucRelation: relationText(cuc.element, na.element),
    menhChu: String(astrolabe.soul),
    thanChu: String(astrolabe.body),
    soulBranch,
    bodyBranch,
    bodyPalaceName,
    palaces,
    view: {
      year: view,
      canChi: `${CAN[viewCan]} ${CHI[viewChi]}`,
      age,
      tuHoa: TU_HOA[viewCan]!.map((star, i) => ({ star, hoa: HOA_NAMES[i]! })),
      decadalBranch: palaces.find((p) => p.isDecadalNow)?.branchIndex ?? null,
      ageBranch: palaces.find((p) => p.isAgeNow)?.branchIndex ?? null,
      yearlyBranch: viewChi,
    },
    substituted,
  };
}

/** Tải iztro (nếu chưa) rồi lập lá số. */
export async function computeChart(input: TuViInput): Promise<TuViChart | { error: TuViError }> {
  const api = await loadIztro();
  return buildChart(api, input);
}

/** Cung đối diện (xung chiếu) theo chỉ số địa chi. */
export const oppositeBranch = (branchIndex: number) => (branchIndex + 6) % 12;

/** Luận giải ngắn cho một cung (dùng cho cung Mệnh, cung Thân). */
export function palaceNotes(chart: TuViChart, branchIndex: number): { title: string; text: string }[] {
  const p = chart.palaces[branchIndex];
  if (!p) return [];
  if (!p.major.length) {
    const opp = chart.palaces[oppositeBranch(branchIndex)];
    const borrowed = opp?.major.map((s) => s.name) ?? [];
    return [
      {
        title: 'Vô chính diệu',
        text: borrowed.length
          ? `${NO_MAJOR_NOTE} Cung đối diện (${opp!.name}, ${opp!.branch}) có ${borrowed.join(', ')}.`
          : NO_MAJOR_NOTE,
      },
    ];
  }
  return p.major.map((s) => ({
    title: `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.mutagen ? ` hóa ${s.mutagen}` : ''}`,
    text: MAJOR_STAR_NOTES[s.name] ?? '',
  }));
}
