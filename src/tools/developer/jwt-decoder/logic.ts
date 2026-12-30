/**
 * Giải mã JWT (JWS dạng compact: header.payload.signature) — CHỈ đọc nội dung, KHÔNG xác minh chữ ký.
 * Mọi thứ chạy trên máy người dùng; token không được gửi đi đâu.
 */
import { base64ToBytes, Base64Error } from '@/tools/developer/base64/logic';

export type JwtErrorCode = 'empty' | 'parts' | 'jwe' | 'base64' | 'utf8' | 'json' | 'notObject';

export class JwtError extends Error {
  constructor(
    public code: JwtErrorCode,
    /** Phần bị lỗi: header hoặc payload. */
    public part: 'header' | 'payload' | '' = '',
  ) {
    super(code);
  }
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: unknown;
  headerJson: string;
  payloadJson: string;
  signature: string;
  /** Thời điểm (giây Unix) của các claim exp/iat/nbf, nếu là số. */
  times: { exp?: number; iat?: number; nbf?: number };
}

/** Bỏ tiền tố "Bearer ", khoảng trắng, dấu nháy bao quanh. */
export function cleanToken(raw: string): string {
  return raw
    .trim()
    .replace(/^bearer\s+/i, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\s+/g, '');
}

function decodePart(part: string, which: 'header' | 'payload'): unknown {
  if (!/^[A-Za-z0-9_\-+/]*=*$/.test(part)) throw new JwtError('base64', which);
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(part);
  } catch (e) {
    if (e instanceof Base64Error) throw new JwtError('base64', which);
    throw e;
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new JwtError('utf8', which);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new JwtError('json', which);
  }
}

export function decodeJwt(raw: string): DecodedJwt {
  const token = cleanToken(raw);
  if (!token) throw new JwtError('empty');
  const parts = token.split('.');
  if (parts.length === 5) throw new JwtError('jwe');
  if (parts.length !== 3) throw new JwtError('parts');
  const header = decodePart(parts[0]!, 'header');
  if (!header || typeof header !== 'object' || Array.isArray(header)) throw new JwtError('notObject', 'header');
  const payload = decodePart(parts[1]!, 'payload');
  const times: DecodedJwt['times'] = {};
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const p = payload as Record<string, unknown>;
    for (const k of ['exp', 'iat', 'nbf'] as const) {
      if (typeof p[k] === 'number' && Number.isFinite(p[k])) times[k] = p[k];
    }
  }
  return {
    header: header as Record<string, unknown>,
    payload,
    headerJson: JSON.stringify(header, null, 2),
    payloadJson: JSON.stringify(payload, null, 2),
    signature: parts[2]!,
    times,
  };
}

export type JwtStatus = 'valid' | 'expired' | 'notYet' | 'noExp';

export function jwtStatus(times: DecodedJwt['times'], nowMs: number): JwtStatus {
  if (times.nbf !== undefined && times.nbf * 1000 > nowMs) return 'notYet';
  if (times.exp === undefined) return 'noExp';
  return times.exp * 1000 <= nowMs ? 'expired' : 'valid';
}

const TZ = 'Asia/Ho_Chi_Minh';

/** "14:30:05 07/12/2026" theo giờ Việt Nam (UTC+7). */
export function formatVnTime(sec: number, locale: 'vi' | 'en'): string {
  const d = new Date(sec * 1000);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hourCycle: 'h23',
  }).format(d);
}

/** "3 giờ trước", "in 2 days"… */
export function formatRelative(targetMs: number, nowMs: number, locale: 'vi' | 'en'): string {
  const diff = (targetMs - nowMs) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 86400],
    ['month', 30 * 86400],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];
  for (const [unit, sec] of units) {
    if (abs >= sec || unit === 'second') return rtf.format(Math.round(diff / sec), unit);
  }
  return '';
}

/** Mô tả các claim chuẩn (RFC 7519) để hiển thị chú thích. */
export const CLAIM_NAMES: Record<string, { vi: string; en: string }> = {
  iss: { vi: 'Bên phát hành', en: 'Issuer' },
  sub: { vi: 'Chủ thể (thường là ID người dùng)', en: 'Subject (usually the user ID)' },
  aud: { vi: 'Đối tượng nhận', en: 'Audience' },
  exp: { vi: 'Hết hạn lúc', en: 'Expires at' },
  nbf: { vi: 'Có hiệu lực từ', en: 'Not valid before' },
  iat: { vi: 'Phát hành lúc', en: 'Issued at' },
  jti: { vi: 'Mã định danh token', en: 'Token ID' },
};
