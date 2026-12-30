/**
 * Dựng nội dung (payload) mã QR cho các loại phổ biến: liên kết, văn bản, Wi-Fi, danh thiếp vCard,
 * email, SMS, điện thoại — theo quy ước mà ứng dụng camera trên iOS/Android đọc được.
 */

export type QrKind = 'url' | 'text' | 'wifi' | 'vcard' | 'email' | 'sms' | 'phone';

// ───────────── URL ─────────────

/** Thêm "https://" nếu người dùng chưa gõ giao thức (VD "example.com/abc"). */
export function normalizeUrl(input: string): { value: string; added: boolean } {
  const s = input.trim();
  if (!s) return { value: '', added: false };
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[^:/]+:\d+(\/|$)/.test(s)) return { value: s, added: false };
  return { value: `https://${s.replace(/^\/+/, '')}`, added: true };
}

// ───────────── Wi-Fi ─────────────

export type WifiAuth = 'WPA' | 'WEP' | 'nopass';

export interface WifiInput {
  ssid: string;
  password: string;
  auth: WifiAuth;
  hidden: boolean;
}

/** Escape theo định dạng WIFI: (ZXing): \ ; , : " được đặt sau dấu \. */
export function escapeWifi(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifi(w: WifiInput): string {
  let out = `WIFI:T:${w.auth};S:${escapeWifi(w.ssid)};`;
  if (w.auth !== 'nopass') out += `P:${escapeWifi(w.password)};`;
  if (w.hidden) out += 'H:true;';
  return `${out};`;
}

// ───────────── vCard 3.0 ─────────────

export interface VCardInput {
  /** Họ (family name). */
  lastName: string;
  /** Tên (given name, gồm cả tên đệm). */
  firstName: string;
  org: string;
  title: string;
  mobile: string;
  workPhone: string;
  email: string;
  website: string;
  address: string;
  note: string;
}

/** Escape giá trị vCard (RFC 2426): \ , ; và xuống dòng. */
export function escapeVCard(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * vCard 3.0, xuống dòng CRLF. `familyFirst` = tên hiển thị theo thứ tự Việt Nam (Họ Tên).
 */
export function buildVCard(v: VCardInput, familyFirst = true): string {
  const e = (s: string) => escapeVCard(s.trim());
  const fn = (familyFirst ? [v.lastName, v.firstName] : [v.firstName, v.lastName])
    .map((x) => x.trim())
    .filter(Boolean)
    .join(' ');
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${e(v.lastName)};${e(v.firstName)};;;`, `FN:${escapeVCard(fn || v.org.trim())}`];
  if (v.org.trim()) lines.push(`ORG:${e(v.org)}`);
  if (v.title.trim()) lines.push(`TITLE:${e(v.title)}`);
  if (v.mobile.trim()) lines.push(`TEL;TYPE=CELL:${cleanPhone(v.mobile)}`);
  if (v.workPhone.trim()) lines.push(`TEL;TYPE=WORK,VOICE:${cleanPhone(v.workPhone)}`);
  if (v.email.trim()) lines.push(`EMAIL;TYPE=INTERNET:${e(v.email)}`);
  if (v.website.trim()) lines.push(`URL:${e(normalizeUrl(v.website).value)}`);
  if (v.address.trim()) lines.push(`ADR;TYPE=WORK:;;${e(v.address)};;;;`);
  if (v.note.trim()) lines.push(`NOTE:${e(v.note)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

// ───────────── Email, SMS, điện thoại ─────────────

/** Giữ lại chữ số và + * # (bỏ khoảng trắng, dấu chấm, gạch, ngoặc). */
export function cleanPhone(s: string): string {
  const t = s.trim().replace(/[^\d+*#]/g, '');
  // Chỉ cho dấu + ở đầu.
  return t.replace(/(?!^)\+/g, '');
}

export function isEmail(s: string): boolean {
  return /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/.test(s.trim());
}

export function buildMailto(to: string, subject: string, body: string): string {
  const params: string[] = [];
  if (subject.trim()) params.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (body.trim()) params.push(`body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`);
  return `mailto:${to.trim()}${params.length ? `?${params.join('&')}` : ''}`;
}

export function buildSms(phone: string, message: string): string {
  return `SMSTO:${cleanPhone(phone)}:${message}`;
}

export function buildTel(phone: string): string {
  return `tel:${cleanPhone(phone)}`;
}

// ───────────── Màu ─────────────

export function isHexColor(s: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(s);
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

/** Tỷ lệ tương phản WCAG (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Màu mã sáng hơn màu nền → nhiều máy quét không đọc được. */
export function isInverted(fg: string, bg: string): boolean {
  return luminance(fg) > luminance(bg);
}

/** Số byte UTF-8 của chuỗi (giới hạn QR: 2953 byte ở mức sửa lỗi L). */
export function utf8Length(s: string): number {
  return new TextEncoder().encode(s).length;
}

export const MAX_BYTES: Record<'L' | 'M' | 'Q' | 'H', number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };

/** Chuỗi SVG độc lập (màu đã kiểm tra dạng #rrggbb, path chỉ gồm số và lệnh M/h/v/z). */
export function qrSvg(path: string, size: number, px: number, fg: string, bg: string): string {
  const f = isHexColor(fg) ? fg : '#000000';
  const b = isHexColor(bg) ? bg : '#ffffff';
  const safePath = /^[MhvzHVZ0-9 .-]*$/.test(path) ? path : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
    `<rect width="${size}" height="${size}" fill="${b}"/><path d="${safePath}" fill="${f}"/></svg>`
  );
}
