/**
 * Base64 tự viết (không phụ thuộc btoa/atob để xử lý byte UTF-8 và URL-safe nhất quán).
 * Văn bản luôn mã hoá qua UTF-8 → tiếng Việt có dấu đúng.
 */

const STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const URL_SAFE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export interface EncodeOptions {
  /** Dùng - và _ thay cho + và / (an toàn trong URL, tên file). */
  urlSafe?: boolean;
  /** Bỏ dấu = ở cuối. */
  noPadding?: boolean;
}

export function bytesToBase64(bytes: Uint8Array, o: EncodeOptions = {}): string {
  const A = o.urlSafe ? URL_SAFE : STD;
  const out: string[] = [];
  let chunk = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!;
    chunk += A[(n >> 18) & 63]! + A[(n >> 12) & 63]! + A[(n >> 6) & 63]! + A[n & 63]!;
    if (chunk.length >= 8192) {
      out.push(chunk);
      chunk = '';
    }
  }
  const rest = bytes.length - i;
  if (rest === 1) {
    const n = bytes[i]! << 16;
    chunk += A[(n >> 18) & 63]! + A[(n >> 12) & 63]! + (o.noPadding ? '' : '==');
  } else if (rest === 2) {
    const n = (bytes[i]! << 16) | (bytes[i + 1]! << 8);
    chunk += A[(n >> 18) & 63]! + A[(n >> 12) & 63]! + A[(n >> 6) & 63]! + (o.noPadding ? '' : '=');
  }
  out.push(chunk);
  return out.join('');
}

const LOOKUP = (() => {
  const t = new Int16Array(128).fill(-1);
  for (let k = 0; k < 64; k++) {
    t[STD.charCodeAt(k)] = k;
    t[URL_SAFE.charCodeAt(k)] = k;
  }
  return t;
})();

export class Base64Error extends Error {
  constructor(
    public code: 'invalidChar' | 'badLength' | 'badPadding',
    public pos = -1,
    public found = '',
  ) {
    super(code);
  }
}

/** Bỏ tiền tố "data:...;base64," nếu người dùng dán cả Data URL. */
export function stripDataUrl(s: string): string {
  const m = /^\s*data:[^,]*;base64,/i.exec(s);
  return m ? s.slice(m[0].length) : s;
}

/**
 * Giải mã Base64 (chấp nhận cả chuẩn và URL-safe, có/không padding, tự bỏ khoảng trắng/xuống dòng).
 * Ném Base64Error với vị trí ký tự sai (tính trên chuỗi gốc).
 */
export function base64ToBytes(input: string): Uint8Array {
  const src = stripDataUrl(input);
  const offset = input.length - src.length;
  const vals: number[] = [];
  let pad = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src.charCodeAt(i);
    if (c === 32 || c === 9 || c === 10 || c === 13) continue;
    if (c === 61) {
      // '='
      pad++;
      continue;
    }
    if (pad > 0) throw new Base64Error('badPadding', offset + i, src[i]);
    const v = c < 128 ? LOOKUP[c]! : -1;
    if (v < 0) throw new Base64Error('invalidChar', offset + i, String.fromCodePoint(src.codePointAt(i)!));
    vals.push(v);
  }
  if (pad > 2) throw new Base64Error('badPadding');
  const rem = vals.length % 4;
  if (rem === 1) throw new Base64Error('badLength');
  if (pad && (vals.length + pad) % 4 !== 0) throw new Base64Error('badPadding');
  const out = new Uint8Array(Math.floor((vals.length * 3) / 4));
  let o = 0;
  let i = 0;
  for (; i + 3 < vals.length; i += 4) {
    const n = (vals[i]! << 18) | (vals[i + 1]! << 12) | (vals[i + 2]! << 6) | vals[i + 3]!;
    out[o++] = (n >> 16) & 255;
    out[o++] = (n >> 8) & 255;
    out[o++] = n & 255;
  }
  if (rem === 2) {
    const n = (vals[i]! << 18) | (vals[i + 1]! << 12);
    out[o] = (n >> 16) & 255;
  } else if (rem === 3) {
    const n = (vals[i]! << 18) | (vals[i + 1]! << 12) | (vals[i + 2]! << 6);
    out[o] = (n >> 16) & 255;
    out[o + 1] = (n >> 8) & 255;
  }
  return out;
}

export function encodeText(text: string, o: EncodeOptions = {}): string {
  return bytesToBase64(new TextEncoder().encode(text), o);
}

export type DecodeTextResult =
  | { ok: true; text: string }
  | { ok: false; code: 'invalidChar' | 'badLength' | 'badPadding' | 'notUtf8'; pos?: number; found?: string };

/** Giải mã Base64 → văn bản UTF-8. Byte không phải UTF-8 hợp lệ → báo 'notUtf8' (có thể là file). */
export function decodeText(b64: string): DecodeTextResult {
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(b64);
  } catch (e) {
    if (e instanceof Base64Error) return { ok: false, code: e.code, pos: e.pos, found: e.found };
    throw e;
  }
  try {
    return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, code: 'notUtf8' };
  }
}

/** Loại file ảnh raster được phép xem trước bằng <img> (KHÔNG gồm SVG/HTML). */
export const PREVIEWABLE = ['png', 'jpeg', 'webp', 'gif'] as const;

export const EXT: Record<string, string> = {
  pdf: 'pdf',
  jpeg: 'jpg',
  png: 'png',
  webp: 'webp',
  gif: 'gif',
  bmp: 'bmp',
  avif: 'avif',
  heic: 'heic',
  svg: 'svg',
};
