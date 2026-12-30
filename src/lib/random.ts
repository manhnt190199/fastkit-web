/**
 * Ngẫu nhiên an toàn mật mã bằng crypto.getRandomValues (chạy được cả trên http://, khác với
 * crypto.randomUUID / crypto.subtle chỉ có trong secure context).
 * KHÔNG dùng Math.random cho mật khẩu/UUID.
 */

export function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n);
  // getRandomValues giới hạn 65536 byte mỗi lần gọi
  for (let i = 0; i < n; i += 65536) crypto.getRandomValues(out.subarray(i, Math.min(n, i + 65536)));
  return out;
}

/** Số nguyên ngẫu nhiên đều trong [0, max) — dùng rejection sampling để không bị lệch (modulo bias). */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new RangeError('max không hợp lệ');
  const limit = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) return buf[0]! % max;
  }
}

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

function formatUuid(b: Uint8Array): string {
  const h = hex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** UUID v4 (RFC 9562). */
export function uuidV4(): string {
  const b = randomBytes(16);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return formatUuid(b);
}

/** UUID v7 (RFC 9562): 48 bit thời gian Unix ms + ngẫu nhiên → sắp xếp được theo thời gian. */
export function uuidV7(now = Date.now()): string {
  const b = randomBytes(16);
  let ts = now;
  for (let i = 5; i >= 0; i--) {
    b[i] = ts % 256;
    ts = Math.floor(ts / 256);
  }
  b[6] = (b[6]! & 0x0f) | 0x70;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return formatUuid(b);
}
