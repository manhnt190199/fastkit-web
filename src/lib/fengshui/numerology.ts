/**
 * Thần số học Pythagoras — tự viết, không dùng thư viện.
 *
 * Quy tắc dùng trong FastKit (ghi rõ để người dùng tự kiểm tra):
 * - Họ tên được bỏ dấu tiếng Việt (Đ → D), chỉ giữ chữ cái A–Z.
 * - Bảng chữ: A J S = 1, B K T = 2, C L U = 3, D M V = 4, E N W = 5, F O X = 6, G P Y = 7, H Q Z = 8, I R = 9.
 * - Nguyên âm: A E I O U. Chữ Y là nguyên âm khi KHÔNG đứng sát một nguyên âm A E I O U khác trong cùng
 *   một từ (VD "VY", "LY", "MY"); đứng sát nguyên âm thì Y là phụ âm (VD "THUY", "HUYEN", "YEN").
 * - Rút gọn: cộng các chữ số cho tới khi còn 1–9; dừng lại nếu gặp số master 11, 22 hoặc 33.
 * - Số chủ đạo: rút gọn riêng ngày, tháng, năm (giữ master) rồi cộng lại và rút gọn (giữ master).
 * - Số ngày sinh: rút gọn ngày sinh (giữ 11, 22).
 * - Số sứ mệnh / linh hồn / nhân cách: tổng giá trị của mọi chữ cái / nguyên âm / phụ âm trong họ tên,
 *   rồi rút gọn (giữ master).
 * - Năm cá nhân: ngày sinh + tháng sinh + năm xem, rút gọn hẳn về 1–9. Tháng cá nhân: năm cá nhân +
 *   số tháng (1–12), rút gọn về 1–9.
 *
 * Kết quả theo quan niệm phổ biến của thần số học, chỉ để tham khảo.
 */
import { removeAccents } from '@/lib/vn/diacritics';

/** Phần tử cuối (thay cho Array.prototype.at — Safari iOS < 15.4 chưa có). */
const last = <T,>(a: readonly T[]): T | undefined => a[a.length - 1];

export const MASTER_NUMBERS = [11, 22, 33] as const;

const isMaster = (n: number) => n === 11 || n === 22 || n === 33;

/** Giá trị Pythagoras của một chữ cái A–Z (không phân biệt hoa thường); 0 nếu không phải chữ cái. */
export function letterValue(ch: string): number {
  const c = ch.toUpperCase().charCodeAt(0);
  if (c < 65 || c > 90) return 0;
  return ((c - 65) % 9) + 1;
}

const digitSum = (n: number) =>
  String(Math.abs(Math.trunc(n)))
    .split('')
    .reduce((s, d) => s + Number(d), 0);

/**
 * Chuỗi rút gọn: [n, …, kết quả]. VD 1990 → [1990, 19, 10, 1]; 29 → [29, 11] (giữ master).
 * `keepMaster = false` thì rút hẳn về 1–9 (VD 29 → [29, 11, 2]).
 */
export function reduceChain(n: number, keepMaster = true): number[] {
  const chain = [n];
  let x = n;
  while (x > 9 && !(keepMaster && isMaster(x))) {
    x = digitSum(x);
    chain.push(x);
  }
  return chain;
}

export const reduce = (n: number, keepMaster = true): number => last(reduceChain(n, keepMaster))!;

// ───────────── Họ tên ─────────────

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export interface LetterInfo {
  ch: string;
  value: number;
  vowel: boolean;
}

/** Bỏ dấu, tách từ, gán giá trị và đánh dấu nguyên âm cho từng chữ cái. */
export function analyzeName(name: string): LetterInfo[][] {
  return removeAccents(name, 'upper')
    .split(/[^A-Z]+/)
    .filter(Boolean)
    .map((word) =>
      [...word].map((ch, i) => {
        let vowel = VOWELS.has(ch);
        if (ch === 'Y') vowel = !VOWELS.has(word[i - 1] ?? '') && !VOWELS.has(word[i + 1] ?? '');
        return { ch, value: letterValue(ch), vowel };
      }),
    );
}

export interface NameNumber {
  /** Tổng giá trị chữ cái trước khi rút gọn. */
  total: number;
  chain: number[];
  value: number;
}

const nameNumber = (letters: LetterInfo[], pick: (l: LetterInfo) => boolean): NameNumber => {
  const total = letters.filter(pick).reduce((s, l) => s + l.value, 0);
  const chain = reduceChain(total);
  return { total, chain, value: last(chain)! };
};

// ───────────── Ngày sinh ─────────────

export interface LifePath {
  day: number[];
  month: number[];
  year: number[];
  /** Tổng ba thành phần đã rút gọn và chuỗi rút gọn của nó. */
  sum: number[];
  value: number;
}

export function lifePath(day: number, month: number, year: number): LifePath {
  const d = reduceChain(day);
  const m = reduceChain(month);
  const y = reduceChain(year);
  const sum = reduceChain(last(d)! + last(m)! + last(y)!);
  return { day: d, month: m, year: y, sum, value: last(sum)! };
}

export interface PersonalYear {
  parts: [number, number, number];
  sum: number[];
  value: number;
}

/** Năm cá nhân: ngày + tháng sinh + năm xem, mỗi phần rút về 1–9 rồi cộng và rút về 1–9. */
export function personalYear(day: number, month: number, viewYear: number): PersonalYear {
  const parts: [number, number, number] = [reduce(day, false), reduce(month, false), reduce(viewYear, false)];
  const sum = reduceChain(parts[0] + parts[1] + parts[2], false);
  return { parts, sum, value: last(sum)! };
}

/** Tháng cá nhân: năm cá nhân + số tháng, rút về 1–9. */
export const personalMonth = (personalYearValue: number, month: number): number =>
  reduce(personalYearValue + month, false);

// ───────────── Biểu đồ ngày sinh và mũi tên ─────────────

/** Bố cục biểu đồ từ trên xuống: 3-6-9 / 2-5-8 / 1-4-7. */
export const CHART_ROWS = [
  [3, 6, 9],
  [2, 5, 8],
  [1, 4, 7],
] as const;

export interface ArrowDef {
  digits: [number, number, number];
  name: string;
  emptyName: string;
  full: string;
  empty: string;
}

export const ARROWS: ArrowDef[] = [
  {
    digits: [1, 2, 3],
    name: 'Mũi tên kế hoạch',
    emptyName: 'Mũi tên trống kế hoạch',
    full: 'Thích sắp xếp, lên kế hoạch có trình tự trước khi bắt tay vào việc.',
    empty: 'Dễ làm theo cảm hứng, nên tập ghi chép và lập kế hoạch đơn giản cho từng việc.',
  },
  {
    digits: [4, 5, 6],
    name: 'Mũi tên ý chí',
    emptyName: 'Mũi tên trống ý chí',
    full: 'Có ý chí bền bỉ, đã quyết thì theo đuổi đến cùng dù gặp trở ngại.',
    empty: 'Dễ nản khi gặp thất bại; chia mục tiêu thành từng bước nhỏ giúp giữ được động lực.',
  },
  {
    digits: [7, 8, 9],
    name: 'Mũi tên hành động',
    emptyName: 'Mũi tên trống hành động (thụ động)',
    full: 'Thích bắt tay làm ngay, học hỏi nhiều nhất qua trải nghiệm thực tế.',
    empty: 'Hay chờ đợi thời cơ hoặc người khác thúc đẩy; nên chủ động bắt đầu từ những việc nhỏ.',
  },
  {
    digits: [1, 4, 7],
    name: 'Mũi tên thực tế',
    emptyName: 'Mũi tên trống thực tế',
    full: 'Thực tế, khéo tay, coi trọng kết quả nhìn thấy được và sức khoẻ thể chất.',
    empty: 'Dễ thiên về ý tưởng hơn thực hành; vận động và làm việc tay chân giúp cân bằng.',
  },
  {
    digits: [2, 5, 8],
    name: 'Mũi tên cân bằng cảm xúc',
    emptyName: 'Mũi tên trống cảm xúc (nhạy cảm)',
    full: 'Cảm xúc ổn định, biết thấu hiểu và giữ hòa khí với người xung quanh.',
    empty: 'Nhạy cảm, dễ tổn thương nhưng ít bộc lộ; nên tìm cách chia sẻ cảm xúc lành mạnh.',
  },
  {
    digits: [3, 6, 9],
    name: 'Mũi tên trí tuệ',
    emptyName: 'Mũi tên trống trí nhớ',
    full: 'Đầu óc nhanh nhạy, trí nhớ tốt, thích suy luận và học hỏi.',
    empty: 'Dễ quên chi tiết; ghi chú và ôn lại thường xuyên giúp ghi nhớ tốt hơn.',
  },
  {
    digits: [1, 5, 9],
    name: 'Mũi tên quyết tâm',
    emptyName: 'Mũi tên trống quyết tâm (trì hoãn)',
    full: 'Kiên định với mục tiêu, có sức bền để theo đuổi việc dài hơi.',
    empty: 'Dễ trì hoãn, để việc tới sát hạn mới làm; đặt mốc thời gian cụ thể sẽ hữu ích.',
  },
  {
    digits: [3, 5, 7],
    name: 'Mũi tên tâm linh (nhạy bén)',
    emptyName: 'Mũi tên trống tâm linh (hoài nghi)',
    full: 'Trực giác nhạy bén, quan tâm tới đời sống tinh thần và ý nghĩa sâu xa của sự việc.',
    empty: 'Hay hoài nghi, cần bằng chứng rõ ràng trước khi tin; nên giữ thái độ cởi mở hơn.',
  },
];

export interface BirthChart {
  /** counts[d] = số lần chữ số d (1–9) xuất hiện trong ngày sinh; counts[0] bỏ qua. */
  counts: number[];
  full: ArrowDef[];
  empty: ArrowDef[];
}

export function birthChart(day: number, month: number, year: number): BirthChart {
  const counts = new Array<number>(10).fill(0);
  for (const ch of `${day}${month}${year}`) {
    const d = Number(ch);
    if (d >= 1 && d <= 9) counts[d]! += 1;
  }
  const has = (d: number) => counts[d]! > 0;
  return {
    counts,
    full: ARROWS.filter((a) => a.digits.every(has)),
    empty: ARROWS.filter((a) => !a.digits.some(has)),
  };
}

// ───────────── Ý nghĩa các con số (tự biên soạn) ─────────────

export interface NumberMeaning {
  title: string;
  text: string;
  strengths: string;
  challenges: string;
}

export const MEANINGS: Record<number, NumberMeaning> = {
  1: {
    title: 'Người tiên phong',
    text: 'Số 1 tượng trưng cho sự khởi đầu và tính độc lập. Người mang số này thường muốn tự quyết định, thích đi đầu và chịu trách nhiệm cho lựa chọn của mình.',
    strengths: 'chủ động, quyết đoán, tự lập',
    challenges: 'dễ cứng nhắc, khó nhờ người khác giúp đỡ',
  },
  2: {
    title: 'Người kết nối',
    text: 'Số 2 gắn với sự hợp tác, tinh tế và trực giác. Người mang số này thường lắng nghe tốt, khéo hòa giải và làm việc nhóm hiệu quả.',
    strengths: 'nhạy bén, kiên nhẫn, biết thấu hiểu',
    challenges: 'dễ tự ái, ngại va chạm, hay phụ thuộc vào ý kiến người khác',
  },
  3: {
    title: 'Người truyền cảm hứng',
    text: 'Số 3 đại diện cho sự sáng tạo và khả năng diễn đạt. Người mang số này thường vui vẻ, giàu ý tưởng, có khiếu ăn nói hoặc nghệ thuật.',
    strengths: 'lạc quan, sáng tạo, giao tiếp tốt',
    challenges: 'dễ phân tán, thiếu kiên trì với việc lặp lại',
  },
  4: {
    title: 'Người xây nền',
    text: 'Số 4 gắn với kỷ luật, trật tự và sự chăm chỉ. Người mang số này thích mọi thứ rõ ràng, làm việc có phương pháp và đáng tin cậy.',
    strengths: 'chắc chắn, thực tế, có trách nhiệm',
    challenges: 'dễ bảo thủ, ngại thay đổi, làm việc quá sức',
  },
  5: {
    title: 'Người tự do',
    text: 'Số 5 tượng trưng cho tự do, trải nghiệm và sự thích nghi. Người mang số này ham khám phá, nhanh nhạy với cái mới và không thích bị gò bó.',
    strengths: 'linh hoạt, năng động, dễ thích nghi',
    challenges: 'thiếu kiên định, dễ bốc đồng, chán nhanh',
  },
  6: {
    title: 'Người chăm sóc',
    text: 'Số 6 gắn với tình yêu thương, gia đình và trách nhiệm với cộng đồng. Người mang số này sẵn lòng giúp đỡ, coi trọng sự hài hòa và cái đẹp.',
    strengths: 'tận tâm, ấm áp, có trách nhiệm',
    challenges: 'hay lo toan thay người khác, khó từ chối, cầu toàn',
  },
  7: {
    title: 'Người tìm hiểu',
    text: 'Số 7 đại diện cho sự suy ngẫm, phân tích và tìm kiếm chân lý. Người mang số này thích tự học, tự trải nghiệm và cần thời gian riêng để nạp năng lượng.',
    strengths: 'sâu sắc, độc lập trong suy nghĩ, ham học hỏi',
    challenges: 'dễ khép kín, hoài nghi, khó chia sẻ cảm xúc',
  },
  8: {
    title: 'Người tổ chức',
    text: 'Số 8 gắn với năng lực quản lý, tài chính và sự tự chủ. Người mang số này có tham vọng, biết đặt mục tiêu và theo đuổi thành tựu cụ thể.',
    strengths: 'bản lĩnh, có tầm nhìn, giỏi điều hành',
    challenges: 'dễ đặt nặng vật chất hoặc kiểm soát người khác',
  },
  9: {
    title: 'Người nhân ái',
    text: 'Số 9 tượng trưng cho lòng bao dung và lý tưởng phục vụ. Người mang số này thường rộng lượng, có trách nhiệm với cộng đồng và nhìn sự việc ở bức tranh lớn.',
    strengths: 'vị tha, giàu lý tưởng, có sức ảnh hưởng',
    challenges: 'dễ ôm đồm, khó buông bỏ quá khứ, hay thất vọng khi người khác không như kỳ vọng',
  },
  11: {
    title: 'Số master 11 — người dẫn đường bằng trực giác',
    text: 'Số 11 mang tính chất của số 2 nhưng mạnh hơn về trực giác và cảm hứng. Người mang số này nhạy cảm, có khả năng truyền cảm hứng nhưng cũng dễ chịu áp lực tinh thần.',
    strengths: 'trực giác tốt, giàu cảm hứng, thấu hiểu người khác',
    challenges: 'hay căng thẳng, lo âu, dao động giữa lý tưởng và thực tế',
  },
  22: {
    title: 'Số master 22 — người kiến tạo',
    text: 'Số 22 mang nền tảng thực tế của số 4 cùng tầm nhìn lớn. Người mang số này có khả năng biến ý tưởng lớn thành việc làm cụ thể nếu đủ kiên nhẫn.',
    strengths: 'tầm nhìn xa, kỷ luật, khả năng tổ chức',
    challenges: 'tự đặt áp lực quá lớn, sợ thất bại',
  },
  33: {
    title: 'Số master 33 — người thầy tận tụy',
    text: 'Số 33 mang tinh thần chăm sóc của số 6 ở mức cao hơn: muốn nâng đỡ và hướng dẫn người khác. Người mang số này giàu lòng trắc ẩn, hợp vai trò dạy dỗ, chữa lành.',
    strengths: 'nhân hậu, kiên nhẫn, có trách nhiệm',
    challenges: 'dễ hy sinh quá mức, quên chăm sóc bản thân',
  },
};

/** Ý nghĩa năm cá nhân 1–9 (cũng dùng làm chủ đề cho tháng cá nhân). */
export const PERSONAL_YEAR: Record<number, { theme: string; text: string }> = {
  1: {
    theme: 'Khởi đầu',
    text: 'Năm mở ra một chu kỳ chín năm mới, thích hợp để bắt đầu dự định, thay đổi hướng đi và chủ động hơn.',
  },
  2: {
    theme: 'Kiên nhẫn, hợp tác',
    text: 'Năm của sự vun đắp và chờ đợi; nên chú trọng các mối quan hệ, hợp tác và lắng nghe.',
  },
  3: {
    theme: 'Sáng tạo, giao tiếp',
    text: 'Năm thuận cho việc thể hiện bản thân, học điều mới và mở rộng giao lưu; cần tránh dàn trải.',
  },
  4: {
    theme: 'Xây nền, làm việc',
    text: 'Năm cần chăm chỉ, sắp xếp lại công việc, tài chính và sức khoẻ để tạo nền móng vững.',
  },
  5: {
    theme: 'Thay đổi, tự do',
    text: 'Năm nhiều biến động và cơ hội mới, hợp với di chuyển, trải nghiệm; nên cân nhắc trước khi quyết định lớn.',
  },
  6: {
    theme: 'Gia đình, trách nhiệm',
    text: 'Năm hướng về gia đình, nhà cửa và những người thân; thường có thêm trách nhiệm chăm lo.',
  },
  7: {
    theme: 'Suy ngẫm, học hỏi',
    text: 'Năm thích hợp để nhìn lại bản thân, học sâu một lĩnh vực và nghỉ ngơi; không nên vội vàng.',
  },
  8: {
    theme: 'Thành quả, tài chính',
    text: 'Năm tập trung vào sự nghiệp, tiền bạc và thành tựu; công sức những năm trước có thể được ghi nhận.',
  },
  9: {
    theme: 'Hoàn tất, buông bỏ',
    text: 'Năm khép lại chu kỳ chín năm: hoàn thành việc dang dở, buông bỏ điều không còn phù hợp để chuẩn bị khởi đầu mới.',
  },
};

// ───────────── Tổng hợp ─────────────

export interface NumerologyInput {
  name: string;
  day: number;
  month: number;
  year: number;
  viewYear: number;
  /** Tháng (1–12) dùng cho "tháng cá nhân hiện tại". */
  currentMonth: number;
}

export interface NumerologyResult {
  letters: LetterInfo[][];
  lifePath: LifePath;
  birthday: number[];
  expression: NameNumber;
  soul: NameNumber;
  personality: NameNumber;
  personalYear: PersonalYear;
  /** Tháng cá nhân cho tháng 1–12 của năm xem (chỉ số 0 = tháng 1). */
  personalMonths: number[];
  currentMonth: number;
  chart: BirthChart;
}

export type NumerologyError = 'noName' | 'invalidDate';

const isValidDate = (d: number, m: number, y: number) => {
  if (![d, m, y].every(Number.isInteger) || y < 1 || m < 1 || m > 12 || d < 1) return false;
  const dim = new Date(Date.UTC(2000, m, 0)).getUTCDate(); // 29 cho tháng 2 (năm 2000 nhuận)
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return d <= (m === 2 && !leap ? 28 : dim);
};

export function computeNumerology(input: NumerologyInput): NumerologyResult | { error: NumerologyError } {
  const { day, month, year } = input;
  if (!isValidDate(day, month, year)) return { error: 'invalidDate' };
  const letters = analyzeName(input.name);
  const flat = letters.flat();
  if (!flat.length) return { error: 'noName' };
  const py = personalYear(day, month, input.viewYear);
  return {
    letters,
    lifePath: lifePath(day, month, year),
    birthday: reduceChain(day),
    expression: nameNumber(flat, () => true),
    soul: nameNumber(flat, (l) => l.vowel),
    personality: nameNumber(flat, (l) => !l.vowel),
    personalYear: py,
    personalMonths: Array.from({ length: 12 }, (_, i) => personalMonth(py.value, i + 1)),
    currentMonth: input.currentMonth,
    chart: birthChart(day, month, year),
  };
}
