/**
 * Đếm ký tự SMS theo GSM 03.38 / 3GPP TS 23.038.
 *  - GSM-7: bảng cơ bản (1 đơn vị) + bảng mở rộng ^ { } \ [ ~ ] | € và form feed (2 đơn vị: ESC + ký tự).
 *    1 tin: 160; tin ghép: 153 mỗi phần.
 *  - UCS-2 (khi có bất kỳ ký tự nào ngoài GSM-7, VD tiếng Việt có dấu): đếm theo đơn vị UTF-16
 *    (emoji = 2). 1 tin: 70; tin ghép: 67 mỗi phần.
 * Khi ghép tin, một ký tự (cặp ESC hay cặp surrogate) không bị cắt đôi giữa hai phần.
 */

const GSM_BASIC =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?' +
  '¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXT = '^{}\\[~]|€\f';

const BASIC = new Set(GSM_BASIC);
const EXT = new Set(GSM_EXT);

export type Encoding = 'GSM-7' | 'UCS-2';

export interface SmsStats {
  encoding: Encoding;
  /** Số đơn vị (septet với GSM-7, đơn vị UTF-16 với UCS-2). */
  units: number;
  /** Số ký tự người dùng nhìn thấy (code point). */
  chars: number;
  segments: number;
  /** Dung lượng mỗi phần: 160/153 hoặc 70/67. */
  perSegment: number;
  /** Số đơn vị còn trống trong phần cuối. */
  remaining: number;
  /** Ký tự thuộc bảng mở rộng GSM (tính 2). */
  extChars: number;
  /** Ký tự buộc phải dùng UCS-2, kèm số lần xuất hiện. */
  nonGsm: { char: string; count: number }[];
}

export function isGsmChar(ch: string): boolean {
  return BASIC.has(ch) || EXT.has(ch);
}

export function isGsmExt(ch: string): boolean {
  return EXT.has(ch);
}

/** Chia đơn vị vào các phần, không tách đôi ký tự 2 đơn vị. */
function segment(sizes: number[], single: number, multi: number): { segments: number; remaining: number; per: number } {
  const total = sizes.reduce((a, b) => a + b, 0);
  if (total === 0) return { segments: 0, remaining: single, per: single };
  if (total <= single) return { segments: 1, remaining: single - total, per: single };
  let segments = 1;
  let used = 0;
  for (const s of sizes) {
    if (used + s > multi) {
      segments++;
      used = 0;
    }
    used += s;
  }
  return { segments, remaining: multi - used, per: multi };
}

export function analyzeSms(text: string): SmsStats {
  const chars = [...text];
  const non = new Map<string, number>();
  let extChars = 0;
  for (const ch of chars) {
    if (EXT.has(ch)) extChars++;
    else if (!BASIC.has(ch)) non.set(ch, (non.get(ch) ?? 0) + 1);
  }
  const nonGsm = [...non].map(([char, count]) => ({ char, count }));
  if (nonGsm.length === 0) {
    const sizes = chars.map((ch) => (EXT.has(ch) ? 2 : 1));
    const s = segment(sizes, 160, 153);
    return {
      encoding: 'GSM-7',
      units: sizes.reduce((a, b) => a + b, 0),
      chars: chars.length,
      segments: s.segments,
      perSegment: s.per,
      remaining: s.remaining,
      extChars,
      nonGsm,
    };
  }
  const sizes = chars.map((ch) => ch.length);
  const s = segment(sizes, 70, 67);
  return {
    encoding: 'UCS-2',
    units: text.length,
    chars: chars.length,
    segments: s.segments,
    perSegment: s.per,
    remaining: s.remaining,
    extChars,
    nonGsm,
  };
}
