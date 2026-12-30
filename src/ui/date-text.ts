/**
 * Ô nhập ngày dạng dd/mm/yyyy (thay cho <input type="date"> vốn hiển thị theo ngôn ngữ trình duyệt,
 * thường ra mm/dd/yyyy). Giá trị trao đổi với công cụ vẫn là ISO: "yyyy-mm-dd" hoặc
 * "yyyy-mm-ddTHH:mm[:ss]". Hàm thuần — dùng chung cho DateField và test.
 */

export type TimePart = 'none' | 'minute' | 'second';

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

function daysIn(m: number, y: number): number {
  return [
    31,
    (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][m - 1]!;
}

interface Parts {
  y: number;
  m: number;
  d: number;
  hh: number;
  mi: number;
  ss: number;
  hasTime: boolean;
}

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/;

function valid(p: Parts): boolean {
  return (
    p.y >= 1 &&
    p.m >= 1 &&
    p.m <= 12 &&
    p.d >= 1 &&
    p.d <= daysIn(p.m, p.y) &&
    p.hh <= 23 &&
    p.mi <= 59 &&
    p.ss <= 59
  );
}

/** Giá trị ISO → chữ hiển thị "dd/mm/yyyy[ HH:mm[:ss]]"; '' nếu trống hoặc sai. */
export function isoToText(iso: string, time: TimePart = 'none'): string {
  const m = ISO_RE.exec(iso ?? '');
  if (!m) return '';
  const date = `${m[3]}/${m[2]}/${m[1]}`;
  if (time === 'none') return date;
  const hh = m[4] ?? '00';
  const mi = m[5] ?? '00';
  return time === 'second' ? `${date} ${hh}:${mi}:${m[6] ?? '00'}` : `${date} ${hh}:${mi}`;
}

/**
 * Chữ người dùng gõ → ISO, hoặc null nếu chưa đủ/không hợp lệ.
 * Nhận "10/12/2026", "10-12-2026", "10.12.2026", "1/2/2026", "10122026"; kèm giờ "14:30" hoặc "14:30:05" nếu có ô giờ.
 */
export function textToIso(text: string, time: TimePart = 'none'): string | null {
  const t = text.trim();
  let m =
    /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4})(?:[\s,T]+(\d{1,2})[:h.](\d{2})(?:[:.](\d{2}))?)?$/i.exec(t);
  if (!m) {
    const c = /^(\d{2})(\d{2})(\d{4})$/.exec(t);
    if (c) m = [c[0], c[1], c[2], c[3]] as unknown as RegExpExecArray;
  }
  if (!m) return null;
  const p: Parts = {
    d: Number(m[1]),
    m: Number(m[2]),
    y: Number(m[3]),
    hh: m[4] ? Number(m[4]) : 0,
    mi: m[5] ? Number(m[5]) : 0,
    ss: m[6] ? Number(m[6]) : 0,
    hasTime: !!m[4],
  };
  if (!valid(p)) return null;
  if (time === 'none' && p.hasTime) return null;
  const date = `${pad(p.y, 4)}-${pad(p.m)}-${pad(p.d)}`;
  if (time === 'none') return date;
  const hm = `${date}T${pad(p.hh)}:${pad(p.mi)}`;
  return time === 'second' ? `${hm}:${pad(p.ss)}` : hm;
}

/** So sánh hai chuỗi ISO cùng dạng theo ngày (bỏ phần giờ). */
export function inRange(iso: string, min?: string, max?: string): boolean {
  const d = iso.slice(0, 10);
  if (min && d < min.slice(0, 10)) return false;
  if (max && d > max.slice(0, 10)) return false;
  return true;
}

/**
 * Tự chèn dấu phân cách khi gõ (bàn phím số trên điện thoại không có phím "/", ":" hay dấu cách):
 * "12" → "12/", "12/05" → "12/05/", (có giờ) "12/05/2026" → "12/05/2026 ", "… 14" → "… 14:".
 * Chỉ gọi khi người dùng vừa GÕ THÊM ký tự ở cuối ô (không áp dụng khi xoá hay sửa giữa chừng).
 * Gõ "/" ngay sau dấu "/" tự chèn → bỏ dấu thừa, nên gõ đủ "12/05/2026" trên máy tính vẫn đúng.
 */
export function autoSeparate(text: string, time: TimePart = 'none'): string {
  if (/\/\/$/.test(text)) return text.slice(0, -1);
  if (/^\d{2}$/.test(text) || /^\d{1,2}\/\d{2}$/.test(text)) return `${text}/`;
  if (time === 'none') return text;
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) return `${text} `;
  if (/^\d{1,2}\/\d{1,2}\/\d{4} \d{2}$/.test(text)) return `${text}:`;
  if (time === 'second' && /^\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}$/.test(text)) return `${text}:`;
  return text;
}
