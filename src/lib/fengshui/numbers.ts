/**
 * Đọc dãy số (biển số xe, số điện thoại) theo quan niệm dân gian:
 * - Lập quẻ Kinh Dịch theo Mai Hoa Dịch Số (số Tiên thiên), quẻ biến theo hào động.
 * - Tổng nút, cân bằng âm dương, ngũ hành của nút theo Hà Đồ so với mệnh nạp âm.
 * - Các mẫu số "đẹp" phổ biến ở đuôi dãy số.
 *
 * Chỉ là văn hoá dân gian, để tham khảo; nội dung luận giải viết ngắn gọn, trung tính.
 */
import { DIGIT_ELEMENT, ELEMENT_NAME, elementRelation, type Element } from './ganzhi';
import { plateProvince, type PlateProvince } from './plate-codes';

// ───────────── Bát quái theo số Tiên thiên ─────────────

export interface XTrigram {
  /** Số Tiên thiên 1–8. */
  no: number;
  /** Tên quẻ: Càn, Đoài… */
  name: string;
  /** Tượng: Thiên, Trạch… (dùng trong tên quẻ kép). */
  nature: string;
  symbol: string;
  /** Hào từ DƯỚI lên TRÊN: 1 = dương (liền), 0 = âm (đứt). */
  lines: [number, number, number];
  element: Element;
}

/** 1 Càn, 2 Đoài, 3 Ly, 4 Chấn, 5 Tốn, 6 Khảm, 7 Cấn, 8 Khôn. */
export const XIANTIAN: XTrigram[] = [
  { no: 1, name: 'Càn', nature: 'Thiên', symbol: '☰', lines: [1, 1, 1], element: 'kim' },
  { no: 2, name: 'Đoài', nature: 'Trạch', symbol: '☱', lines: [1, 1, 0], element: 'kim' },
  { no: 3, name: 'Ly', nature: 'Hỏa', symbol: '☲', lines: [1, 0, 1], element: 'hoa' },
  { no: 4, name: 'Chấn', nature: 'Lôi', symbol: '☳', lines: [1, 0, 0], element: 'moc' },
  { no: 5, name: 'Tốn', nature: 'Phong', symbol: '☴', lines: [0, 1, 1], element: 'moc' },
  { no: 6, name: 'Khảm', nature: 'Thủy', symbol: '☵', lines: [0, 1, 0], element: 'thuy' },
  { no: 7, name: 'Cấn', nature: 'Sơn', symbol: '☶', lines: [0, 0, 1], element: 'tho' },
  { no: 8, name: 'Khôn', nature: 'Địa', symbol: '☷', lines: [0, 0, 0], element: 'tho' },
];

export const trigramNo = (no: number): XTrigram => {
  const t = XIANTIAN[no - 1];
  if (!t) throw new RangeError(`Số quẻ không hợp lệ: ${no}`);
  return t;
};

// ───────────── 64 quẻ (thứ tự Văn Vương) ─────────────

export type Verdict = 'cat' | 'binh' | 'hung';
export const VERDICT_NAME: Record<Verdict, string> = { cat: 'Cát', binh: 'Bình', hung: 'Hung' };

/** [tên đầy đủ "Thượng Hạ Tên" hoặc "Thuần X", nhãn, ý nghĩa ngắn]. Thượng/hạ quái suy ra từ chính tên. */
const KING_WEN: [string, Verdict, string][] = [
  ['Thuần Càn', 'cat', 'Trời chồng trời, sức mạnh bền bỉ. Hợp chủ động, kiên trì; tránh tự mãn.'],
  ['Thuần Khôn', 'cat', 'Đất chồng đất, nhu thuận bao dung. Thành công nhờ hợp tác, theo sau người dẫn dắt.'],
  [
    'Thủy Lôi Truân',
    'hung',
    'Cây non vừa nhú, gian nan buổi đầu. Cần nhẫn nại, tìm người giúp, chưa nên vội.',
  ],
  ['Sơn Thủy Mông', 'binh', 'Sương mù dưới núi, còn non nớt. Nên học hỏi, nhờ người hiểu biết chỉ đường.'],
  ['Thủy Thiên Nhu', 'binh', 'Mây tụ chờ mưa. Việc cần thời gian, giữ bình tĩnh chờ thời cơ.'],
  ['Thiên Thủy Tụng', 'hung', 'Trời và nước đi ngược nhau, dễ tranh chấp. Nên nhường nhịn, tránh kiện tụng.'],
  ['Địa Thủy Sư', 'binh', 'Nước ngầm trong đất, tượng đoàn quân. Cần kỷ luật và người dẫn đầu chính trực.'],
  ['Thủy Địa Tỷ', 'cat', 'Nước trên mặt đất, gần gũi gắn bó. Thuận cho kết giao, hợp tác.'],
  [
    'Phong Thiên Tiểu Súc',
    'binh',
    'Gió trên trời, tích góp từng chút. Việc nhỏ thuận, việc lớn cần thêm thời gian.',
  ],
  ['Thiên Trạch Lý', 'binh', 'Như bước sau đuôi hổ. Cẩn trọng, đúng lễ thì qua được chỗ khó.'],
  ['Địa Thiên Thái', 'cat', 'Trời đất giao hoà, thông suốt. Thời kỳ hanh thông, thuận lợi.'],
  ['Thiên Địa Bĩ', 'hung', 'Trời đất không giao, bế tắc. Nên giữ mình, chờ thời vận chuyển.'],
  ['Thiên Hỏa Đồng Nhân', 'cat', 'Lửa dưới trời, cùng chí hướng. Thuận cho hợp tác, làm việc tập thể.'],
  ['Hỏa Thiên Đại Hữu', 'cat', 'Mặt trời trên cao, có nhiều. Sung túc, nên rộng lượng và khiêm tốn.'],
  ['Địa Sơn Khiêm', 'cat', 'Núi ẩn dưới đất, khiêm nhường. Khiêm tốn thì được lòng người, bền lâu.'],
  ['Lôi Địa Dự', 'cat', 'Sấm động trên đất, vui vẻ hứng khởi. Thuận để khởi sự, nhưng đừng buông lỏng.'],
  ['Trạch Lôi Tùy', 'cat', 'Sấm trong đầm, thuận theo. Biết linh hoạt theo thời thì thuận lợi.'],
  ['Sơn Phong Cổ', 'hung', 'Gió dưới núi, đồ để lâu sinh hỏng. Cần sửa chữa cái cũ, chấn chỉnh lại.'],
  ['Địa Trạch Lâm', 'cat', 'Đất bên đầm, tiến tới gần. Thời cơ đang đến, nên nắm bắt.'],
  ['Phong Địa Quan', 'binh', 'Gió trên mặt đất, quan sát. Nên nhìn rộng, xét kỹ trước khi làm.'],
  ['Hỏa Lôi Phệ Hạp', 'binh', 'Cắn vỡ vật cản. Có trở ngại phải giải quyết dứt khoát, rõ ràng.'],
  ['Sơn Hỏa Bí', 'binh', 'Lửa dưới núi, trang sức. Đẹp bề ngoài, việc nhỏ thuận, việc lớn cần thực chất.'],
  ['Sơn Địa Bác', 'hung', 'Núi lở xuống đất, bóc mòn. Nên giữ gìn, tránh mạo hiểm.'],
  ['Địa Lôi Phục', 'cat', 'Sấm trong lòng đất, trở lại. Khởi đầu mới sau giai đoạn khó.'],
  ['Thiên Lôi Vô Vọng', 'binh', 'Sấm dưới trời, không càn bậy. Làm đúng lẽ thì yên, mưu toan dễ hỏng.'],
  ['Sơn Thiên Đại Súc', 'cat', 'Trời trong núi, tích chứa lớn. Bồi đắp năng lực, chuẩn bị cho việc lớn.'],
  ['Sơn Lôi Di', 'binh', 'Tượng cái miệng, nuôi dưỡng. Chú ý ăn uống, lời nói và cách nuôi dưỡng bản thân.'],
  ['Trạch Phong Đại Quá', 'hung', 'Nước ngập cây, quá tải. Gánh vác quá sức, cần san sẻ, điều chỉnh.'],
  ['Thuần Khảm', 'hung', 'Nước chồng nước, hiểm trở. Giữ lòng tin và sự kiên định để vượt qua.'],
  ['Thuần Ly', 'binh', 'Lửa chồng lửa, sáng rõ, nương tựa. Thuận khi bám vào điều đúng; tránh nóng vội.'],
  ['Trạch Sơn Hàm', 'cat', 'Đầm trên núi, cảm ứng. Thuận cho tình cảm, giao tiếp chân thành.'],
  ['Lôi Phong Hằng', 'cat', 'Sấm gió đi cùng, bền lâu. Giữ vững hướng đi thì có kết quả.'],
  ['Thiên Sơn Độn', 'binh', 'Núi dưới trời, lui ẩn. Biết lùi đúng lúc để giữ sức.'],
  ['Lôi Thiên Đại Tráng', 'cat', 'Sấm trên trời, sức mạnh lớn. Mạnh nhưng cần đúng mực, không lấn lướt.'],
  ['Hỏa Địa Tấn', 'cat', 'Mặt trời mọc trên đất, tiến lên. Thăng tiến, được ghi nhận.'],
  ['Địa Hỏa Minh Di', 'hung', 'Mặt trời lặn vào đất, ánh sáng bị che. Nên kín đáo, giữ mình.'],
  ['Phong Hỏa Gia Nhân', 'cat', 'Gió từ lửa ra, việc nhà. Thuận cho gia đạo, trên dưới hoà thuận.'],
  ['Hỏa Trạch Khuê', 'hung', 'Lửa trên đầm, hai bên ngược chiều. Dễ bất đồng; việc nhỏ còn được.'],
  ['Thủy Sơn Kiển', 'hung', 'Nước trên núi, khó đi. Gặp trở ngại, nên dừng lại tìm người giúp.'],
  ['Lôi Thủy Giải', 'cat', 'Sấm mưa làm tan, cởi bỏ. Khó khăn được tháo gỡ, nên giải quyết nhanh.'],
  ['Sơn Trạch Tổn', 'binh', 'Đầm dưới núi, bớt đi. Bớt cái thừa để được cái lâu dài.'],
  ['Phong Lôi Ích', 'cat', 'Gió sấm giúp nhau, tăng thêm. Thuận để mở rộng, làm việc có ích.'],
  ['Trạch Thiên Quải', 'binh', 'Nước dâng lên trời, quyết đoán. Cần dứt khoát nhưng tránh cực đoan.'],
  ['Thiên Phong Cấu', 'binh', 'Gió dưới trời, gặp gỡ bất ngờ. Cẩn trọng với mối quan hệ mới.'],
  ['Trạch Địa Tụy', 'cat', 'Đầm trên đất, tụ họp. Thuận cho tập hợp người, gom góp nguồn lực.'],
  ['Địa Phong Thăng', 'cat', 'Cây mọc trong đất, đi lên. Tiến dần từng bước, có người nâng đỡ.'],
  ['Trạch Thủy Khốn', 'hung', 'Đầm cạn nước, khốn đốn. Giữ vững ý chí, nói ít làm nhiều.'],
  ['Thủy Phong Tỉnh', 'binh', 'Cái giếng, nguồn nuôi dưỡng. Ổn định, cần bồi đắp, giữ gìn nguồn lực.'],
  ['Trạch Hỏa Cách', 'binh', 'Lửa trong đầm, thay đổi. Thời điểm đổi mới; làm đúng lúc thì được ủng hộ.'],
  ['Hỏa Phong Đỉnh', 'cat', 'Cái vạc, nấu cái mới. Ổn định, tạo dựng thành quả.'],
  ['Thuần Chấn', 'binh', 'Sấm chồng sấm, chấn động. Có biến động làm giật mình, bình tĩnh thì qua.'],
  ['Thuần Cấn', 'binh', 'Núi chồng núi, dừng lại. Biết dừng đúng chỗ, giữ yên.'],
  ['Phong Sơn Tiệm', 'cat', 'Cây trên núi, lớn dần. Tiến từ từ, đúng trình tự thì thành.'],
  ['Lôi Trạch Quy Muội', 'hung', 'Sấm trên đầm, vội vàng. Dễ đặt sai chỗ, nên thận trọng khi quyết định.'],
  ['Lôi Hỏa Phong', 'cat', 'Sấm chớp cùng đến, thịnh lớn. Lúc sung mãn, nên biết giữ.'],
  ['Hỏa Sơn Lữ', 'binh', 'Lửa trên núi, lữ khách. Thay đổi, đi xa; khiêm tốn thì yên.'],
  ['Thuần Tốn', 'binh', 'Gió chồng gió, thấm dần. Mềm mỏng, kiên trì thì việc nhỏ thành.'],
  ['Thuần Đoài', 'cat', 'Đầm chồng đầm, vui vẻ. Thuận giao tiếp, buôn bán; giữ chừng mực.'],
  ['Phong Thủy Hoán', 'binh', 'Gió trên nước, tan rã. Cần gắn kết lại; thuận cho đi xa.'],
  ['Thủy Trạch Tiết', 'binh', 'Nước trong đầm có giới hạn. Biết tiết chế, chi tiêu có kế hoạch.'],
  ['Phong Trạch Trung Phu', 'cat', 'Gió trên đầm, lòng thành. Chữ tín mở đường.'],
  ['Lôi Sơn Tiểu Quá', 'binh', 'Sấm trên núi, hơi quá. Việc nhỏ được, việc lớn nên khiêm tốn.'],
  ['Thủy Hỏa Ký Tế', 'cat', 'Nước trên lửa, đã xong. Việc thành, nhưng cần giữ gìn kẻo đổi chiều.'],
  ['Hỏa Thủy Vị Tế', 'binh', 'Lửa trên nước, chưa xong. Còn dang dở, thận trọng thì sẽ thành.'],
];

export interface Hexagram {
  /** Số thứ tự Văn Vương 1–64. */
  number: number;
  /** Tên đầy đủ, VD "Thiên Phong Cấu", "Thuần Càn". */
  name: string;
  /** Tên ngắn, VD "Cấu", "Càn". */
  short: string;
  /** Số Tiên thiên của quẻ thượng (ngoại quái) và quẻ hạ (nội quái). */
  upper: number;
  lower: number;
  /** 6 hào từ dưới lên: [hạ1, hạ2, hạ3, thượng1, thượng2, thượng3]. */
  lines: number[];
  verdict: Verdict;
  meaning: string;
}

const byNature = (w: string) => XIANTIAN.find((t) => t.nature === w);
const byName = (w: string) => XIANTIAN.find((t) => t.name === w);

/** Suy thượng/hạ quái từ tên ("Thuần X" = X/X; còn lại hai từ đầu là tượng của thượng và hạ). */
export function parseHexagramName(full: string): { upper: number; lower: number; short: string } {
  const w = full.split(' ');
  if (w[0] === 'Thuần') {
    const t = byName(w[1]!);
    if (!t || w.length !== 2) throw new Error(`Tên quẻ không đọc được: ${full}`);
    return { upper: t.no, lower: t.no, short: t.name };
  }
  const u = byNature(w[0]!);
  const l = byNature(w[1]!);
  if (!u || !l || u === l || w.length < 3) throw new Error(`Tên quẻ không đọc được: ${full}`);
  return { upper: u.no, lower: l.no, short: w.slice(2).join(' ') };
}

export const HEXAGRAMS: Hexagram[] = KING_WEN.map(([name, verdict, meaning], i) => {
  const { upper, lower, short } = parseHexagramName(name);
  return {
    number: i + 1,
    name,
    short,
    upper,
    lower,
    lines: [...trigramNo(lower).lines, ...trigramNo(upper).lines],
    verdict,
    meaning,
  };
});

const BY_PAIR = new Map(HEXAGRAMS.map((h) => [h.upper * 10 + h.lower, h]));

/** Quẻ kép từ số Tiên thiên của thượng quái và hạ quái. */
export function hexagramOf(upper: number, lower: number): Hexagram {
  const h = BY_PAIR.get(upper * 10 + lower);
  if (!h) throw new RangeError(`Không có quẻ ${upper}/${lower}`);
  return h;
}

/** Quẻ từ 6 hào (dưới lên). */
export function hexagramByLines(lines: number[]): Hexagram {
  const h = HEXAGRAMS.find((x) => x.lines.every((v, i) => v === lines[i]));
  if (!h) throw new RangeError('Hào không hợp lệ');
  return h;
}

// ───────────── Lập quẻ từ dãy số (Mai Hoa Dịch Số) ─────────────

const sumDigits = (s: string) => [...s].reduce((a, c) => a + Number(c), 0);
/** Lấy dư theo m, nhưng dư 0 thì trả về m (8 → Khôn, 6 → hào 6). */
const modOr = (n: number, m: number) => n % m || m;

export interface Divination {
  digits: string;
  /** Nửa đầu (floor(n/2) chữ số) → thượng quái; nửa sau → hạ quái. */
  firstHalf: string;
  secondHalf: string;
  upperSum: number;
  lowerSum: number;
  totalSum: number;
  upper: XTrigram;
  lower: XTrigram;
  /** Hào động 1–6 (1 = hào dưới cùng của quẻ hạ). */
  movingLine: number;
  main: Hexagram;
  changed: Hexagram;
}

/**
 * Lập quẻ: thượng = tổng nửa đầu mod 8, hạ = tổng nửa sau mod 8 (dư 0 → 8 Khôn);
 * hào động = tổng tất cả mod 6 (dư 0 → 6); quẻ biến = đổi âm/dương hào động.
 */
export function divine(digits: string): Divination {
  if (!/^\d{2,}$/.test(digits)) throw new RangeError('Cần ít nhất 2 chữ số');
  const cut = Math.floor(digits.length / 2);
  const firstHalf = digits.slice(0, cut);
  const secondHalf = digits.slice(cut);
  const upperSum = sumDigits(firstHalf);
  const lowerSum = sumDigits(secondHalf);
  const totalSum = upperSum + lowerSum;
  const upper = trigramNo(modOr(upperSum, 8));
  const lower = trigramNo(modOr(lowerSum, 8));
  const movingLine = modOr(totalSum, 6);
  const main = hexagramOf(upper.no, lower.no);
  const lines = [...main.lines];
  lines[movingLine - 1] = 1 - lines[movingLine - 1]!;
  return {
    digits,
    firstHalf,
    secondHalf,
    upperSum,
    lowerSum,
    totalSum,
    upper,
    lower,
    movingLine,
    main,
    changed: hexagramByLines(lines),
  };
}

// ───────────── Nút, âm dương, ngũ hành ─────────────

/** Tổng nút: tổng chữ số mod 10, dư 0 tính là 10 nút. */
export function nutOf(digits: string): { sum: number; nut: number } {
  const sum = sumDigits(digits);
  return { sum, nut: modOr(sum, 10) };
}

export interface YinYang {
  /** Số chữ số lẻ (dương) và chẵn (âm). */
  odd: number;
  even: number;
  balance: 'balanced' | 'moreYang' | 'moreYin';
}

/** Lẻ là dương, chẵn (kể cả 0) là âm; cân bằng khi chênh lệch ≤ 1. */
export function yinYang(digits: string): YinYang {
  const odd = [...digits].filter((c) => Number(c) % 2 === 1).length;
  const even = digits.length - odd;
  return { odd, even, balance: Math.abs(odd - even) <= 1 ? 'balanced' : odd > even ? 'moreYang' : 'moreYin' };
}

export type ElementFit = 'tot' | 'kha' | 'binh' | 'kem';
export const ELEMENT_FIT_NAME: Record<ElementFit, string> = {
  tot: 'Tốt',
  kha: 'Khá',
  binh: 'Bình',
  kem: 'Kém',
};

export interface ElementMatch {
  /** Hành của số nút theo Hà Đồ (10 nút → số 0 → Thổ). */
  element: Element;
  owner: Element;
  fit: ElementFit;
  text: string;
}

/**
 * So hành của nút với mệnh: nút sinh mệnh → tốt; cùng hành → khá; mệnh khắc nút hoặc mệnh sinh nút (hao) → bình;
 * nút khắc mệnh → kém.
 */
export function elementMatch(nut: number, owner: Element): ElementMatch {
  const element = DIGIT_ELEMENT[nut % 10]!;
  const r = elementRelation(element, owner);
  const E = ELEMENT_NAME;
  const map: Record<typeof r, [ElementFit, string]> = {
    aGeneratesB: ['tot', `${E[element]} sinh ${E[owner]}: số nút tương sinh, hỗ trợ cho mệnh.`],
    same: ['kha', `Cùng hành ${E[owner]}: bình hoà, tương trợ.`],
    bControlsA: ['binh', `${E[owner]} khắc ${E[element]}: mệnh chế ngự được số, không bị ảnh hưởng xấu.`],
    bGeneratesA: ['binh', `${E[owner]} sinh ${E[element]}: mệnh phải nuôi số (sinh xuất), mức trung bình.`],
    aControlsB: [
      'kem',
      `${E[element]} khắc ${E[owner]}: số nút khắc mệnh, theo quan niệm dân gian là kém hợp.`,
    ],
  };
  const [fit, text] = map[r];
  return { element, owner, fit, text };
}

// ───────────── Mẫu số đẹp ở đuôi ─────────────

export type PatternKey =
  'nguQuy' | 'tuQuy' | 'tamHoa' | 'sanhTien' | 'ganh' | 'lap' | 'kep' | 'locPhat' | 'thanTai' | 'ongDia';

export interface DigitPattern {
  key: PatternKey;
  name: string;
  /** Phần đuôi khớp mẫu. */
  digits: string;
  note: string;
}

/** Tìm các mẫu số đẹp phổ biến ở 4–5 số cuối. */
export function findPatterns(digits: string): DigitPattern[] {
  const out: DigitPattern[] = [];
  const tail = (n: number) => (digits.length >= n ? digits.slice(-n) : '');
  const allSame = (s: string) => s !== '' && [...s].every((c) => c === s[0]);
  const t5 = tail(5);
  const t4 = tail(4);
  const t3 = tail(3);
  const t2 = tail(2);

  if (allSame(t5)) out.push({ key: 'nguQuy', name: 'Ngũ quý', digits: t5, note: 'Năm số cuối giống nhau.' });
  else if (allSame(t4))
    out.push({ key: 'tuQuy', name: 'Tứ quý', digits: t4, note: 'Bốn số cuối giống nhau.' });
  else if (allSame(t3))
    out.push({ key: 'tamHoa', name: 'Tam hoa', digits: t3, note: 'Ba số cuối giống nhau.' });

  // Sảnh tiến: chuỗi tăng dần liên tiếp (bước 1) dài nhất kết thúc ở số cuối, tối đa 5 số.
  let run = 1;
  for (let i = digits.length - 1; i > 0 && run < 5; i--) {
    if (Number(digits[i]) - Number(digits[i - 1]) === 1) run++;
    else break;
  }
  if (run >= 3)
    out.push({
      key: 'sanhTien',
      name: 'Sảnh tiến',
      digits: tail(run),
      note: `${run} số cuối tăng dần liên tiếp.`,
    });

  // Số gánh ABBA / ABA, số lặp ABAB (đã chứa ABA nên không tính gánh nữa), số kép AABB (A khác B).
  const lap = t4.length === 4 && t4[0] === t4[2] && t4[1] === t4[3] && t4[0] !== t4[1];
  if (t4.length === 4 && t4[0] === t4[3] && t4[1] === t4[2] && t4[0] !== t4[1])
    out.push({ key: 'ganh', name: 'Số gánh', digits: t4, note: 'Dạng ABBA, hai đầu "gánh" hai số giữa.' });
  else if (!lap && t3.length === 3 && t3[0] === t3[2] && t3[0] !== t3[1])
    out.push({ key: 'ganh', name: 'Số gánh', digits: t3, note: 'Dạng ABA, hai đầu "gánh" số giữa.' });
  if (lap) out.push({ key: 'lap', name: 'Số lặp', digits: t4, note: 'Dạng ABAB, một cặp số lặp lại.' });
  if (t4.length === 4 && t4[0] === t4[1] && t4[2] === t4[3] && t4[0] !== t4[2])
    out.push({ key: 'kep', name: 'Số kép', digits: t4, note: 'Dạng AABB, hai cặp số đôi.' });

  if (t2 === '68' || t2 === '86')
    out.push({
      key: 'locPhat',
      name: 'Lộc phát',
      digits: t2,
      note: 'Đọc gần âm "lộc phát" / "phát lộc", được nhiều người ưa chuộng.',
    });
  if (t2 === '39' || t2 === '79')
    out.push({
      key: 'thanTai',
      name: 'Thần tài',
      digits: t2,
      note: 'Theo cách gọi dân gian là cặp "thần tài" (nhỏ / lớn).',
    });
  if (t2 === '38' || t2 === '78')
    out.push({
      key: 'ongDia',
      name: 'Ông địa',
      digits: t2,
      note: 'Theo cách gọi dân gian là cặp "ông địa" (nhỏ / lớn).',
    });
  return out;
}

export interface DigitAnalysis {
  digits: string;
  nut: { sum: number; nut: number };
  yinYang: YinYang;
  /** Có khi biết mệnh của chủ sở hữu. */
  element: ElementMatch | null;
  /** Hành của số nút (luôn có). */
  nutElement: Element;
}

export function analyzeDigits(digits: string, owner?: Element | null): DigitAnalysis {
  const nut = nutOf(digits);
  return {
    digits,
    nut,
    yinYang: yinYang(digits),
    element: owner ? elementMatch(nut.nut, owner) : null,
    nutElement: DIGIT_ELEMENT[nut.nut % 10]!,
  };
}

// ───────────── Biển số xe ─────────────

export interface Plate {
  /** Chuỗi đã chuẩn hoá (chữ hoa, bỏ phân cách). */
  compact: string;
  province: string;
  provinceInfo: PlateProvince | null;
  /** Seri: 1–2 chữ cái, có thể kèm 1 chữ số (xe máy). */
  seri: string;
  /** Dãy số đăng ký 4 hoặc 5 số. */
  number: string;
  /** Mọi chữ số trên biển (mã tỉnh + số trong seri + dãy số). */
  allDigits: string;
  /** Hiển thị kiểu "30A-123.45". */
  display: string;
  /** Có thể đọc theo cách khác (VD 51G12345 = 51G-123.45 hoặc 51G1-2345). */
  alternative: string | null;
}

export type PlateResult = { ok: true; plate: Plate } | { ok: false; error: string };

const fmtNumber = (n: string) => (n.length === 5 ? `${n.slice(0, 3)}.${n.slice(3)}` : n);

function makePlate(
  compact: string,
  province: string,
  seri: string,
  number: string,
  alternative: string | null,
): Plate {
  return {
    compact,
    province,
    provinceInfo: plateProvince(province),
    seri,
    number,
    allDigits: compact.replace(/\D/g, ''),
    display: `${province}${seri}-${fmtNumber(number)}`,
    alternative,
  };
}

/**
 * Đọc biển số nhập tự do: "30A-123.45", "29-B1 678.90", "51G12345", "30k1 12345".
 * Cấu trúc: 2 số mã tỉnh + seri (1–2 chữ cái, có thể kèm 1 chữ số) + 4 hoặc 5 số.
 * Khi viết liền mà có hai cách tách (51G12345), ưu tiên dãy 5 số và báo cách đọc còn lại;
 * nếu người dùng có dấu cách/gạch giữa seri và dãy số thì theo đúng cách tách đó.
 */
export function parsePlate(raw: string): PlateResult {
  const up = raw.toUpperCase().trim();
  if (!up) return { ok: false, error: 'Hãy nhập biển số, ví dụ 30A-123.45.' };
  if (/[^A-Z0-9\s.\-_/]/.test(up))
    return {
      ok: false,
      error: 'Biển số chỉ gồm chữ cái không dấu, chữ số và dấu phân cách (- . khoảng trắng).',
    };
  const compact = up.replace(/[\s.\-_/]/g, '');
  const m = /^(\d{2})([A-Z]{1,2})(\d*)$/.exec(compact);
  if (!m) {
    if (!/^\d{2}/.test(compact))
      return { ok: false, error: 'Biển số phải bắt đầu bằng 2 chữ số mã tỉnh, ví dụ 30A-123.45.' };
    return {
      ok: false,
      error:
        'Sau mã tỉnh phải là seri 1–2 chữ cái (có thể kèm 1 chữ số), rồi đến dãy 4–5 số. Ví dụ 30A-123.45 hoặc 29B1-678.90.',
    };
  }
  const [, province, letters, rest] = m as unknown as [string, string, string, string];

  // Gợi ý tách từ dấu phân cách: "<mã><seri> <dãy số>", dấu chấm trong dãy số được bỏ qua.
  const hinted = /^(\d{2})[\s\-_/]*([A-Z]{1,2}\d?)[\s\-_/]+(\d{3}\.?\d{1,2})$/.exec(up);
  if (hinted) {
    const seri = hinted[2]!;
    const number = hinted[3]!.replace('.', '');
    if (number.length === 4 || number.length === 5)
      return { ok: true, plate: makePlate(compact, province, seri, number, null) };
  }

  if (rest.length === 4) return { ok: true, plate: makePlate(compact, province, letters, rest, null) };
  if (rest.length === 6)
    return { ok: true, plate: makePlate(compact, province, letters + rest[0], rest.slice(1), null) };
  if (rest.length === 5) {
    const alt = `${province}${letters}${rest[0]}-${rest.slice(1)}`;
    return { ok: true, plate: makePlate(compact, province, letters, rest, alt) };
  }
  return {
    ok: false,
    error:
      rest.length < 4
        ? 'Dãy số đăng ký cần 4 hoặc 5 chữ số.'
        : 'Dãy số quá dài: sau seri chỉ có tối đa 1 chữ số và dãy 4–5 số.',
  };
}

// ───────────── Số điện thoại ─────────────

export type PhoneResult = { ok: true; number: string; carrier: string | null } | { ok: false; error: string };

const CARRIERS: [string, string[]][] = [
  ['Viettel', ['086', '096', '097', '098', '032', '033', '034', '035', '036', '037', '038', '039']],
  ['Vinaphone', ['088', '091', '094', '081', '082', '083', '084', '085']],
  ['MobiFone', ['089', '090', '093', '070', '076', '077', '078', '079']],
  ['Vietnamobile', ['092', '056', '058']],
  ['Gmobile', ['099', '059']],
  ['Itelecom', ['087']],
  ['Reddi', ['055']],
];

/** Nhà mạng theo đầu số gốc (3 số đầu dạng 0xx). Số đã chuyển mạng giữ số có thể khác. */
export function phoneCarrier(number: string): string | null {
  const p = number.slice(0, 3);
  return CARRIERS.find(([, list]) => list.includes(p))?.[0] ?? null;
}

/** Chuẩn hoá số di động Việt Nam: bỏ khoảng trắng, chấm, gạch, ngoặc; +84/84 → 0; yêu cầu 10 số bắt đầu bằng 0. */
export function parsePhone(raw: string): PhoneResult {
  let s = raw.trim().replace(/[\s.\-()]/g, '');
  if (!s) return { ok: false, error: 'Hãy nhập số điện thoại, ví dụ 0912 345 678.' };
  if (s.startsWith('+84')) s = '0' + s.slice(3);
  else if (/^84\d{9}$/.test(s)) s = '0' + s.slice(2);
  if (/[^\d]/.test(s)) return { ok: false, error: 'Số điện thoại chỉ gồm chữ số (có thể có +84 ở đầu).' };
  if (!s.startsWith('0')) return { ok: false, error: 'Số điện thoại Việt Nam bắt đầu bằng 0 hoặc +84.' };
  if (s.length !== 10)
    return { ok: false, error: `Số di động Việt Nam có 10 chữ số (bạn nhập ${s.length} số).` };
  return { ok: true, number: s, carrier: phoneCarrier(s) };
}
