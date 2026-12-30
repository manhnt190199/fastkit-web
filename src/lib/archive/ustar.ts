/**
 * Ghi file TAR chuẩn POSIX ustar (+ header PAX cho tên dài hoặc có ký tự Unicode như tiếng Việt).
 * Ghi tuần tự từng file (header → dữ liệu → đệm 512 byte) để có thể nối vào luồng gzip, không giữ cả archive.
 * Đường dẫn truyền vào phải đã được làm sạch (xem paths.ts).
 */

const BLOCK = 512;
const enc = new TextEncoder();

function writeString(buf: Uint8Array, offset: number, len: number, s: string | Uint8Array): void {
  const b = typeof s === 'string' ? enc.encode(s) : s;
  buf.set(b.subarray(0, len), offset);
}

function writeOctal(buf: Uint8Array, offset: number, len: number, value: number): void {
  // len-1 chữ số bát phân + NUL
  const s = Math.max(0, Math.floor(value)).toString(8).padStart(len - 1, '0');
  if (s.length > len - 1) throw new RangeError('tar: value too large');
  writeString(buf, offset, len, `${s}\0`);
}

function asciiFallback(path: string): string {
  return path.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^ -~]/g, '_');
}

/** Tách đường dẫn thành (prefix ≤155 byte, name ≤100 byte) theo chuẩn ustar; không được → null. */
export function splitUstarPath(path: string): [string, string] | null {
  const bytes = enc.encode(path);
  if (bytes.length <= 100) return ['', path];
  for (let i = path.indexOf('/'); i > 0; i = path.indexOf('/', i + 1)) {
    const prefix = path.slice(0, i);
    const name = path.slice(i + 1);
    if (enc.encode(prefix).length <= 155 && enc.encode(name).length <= 100 && name.length > 0) return [prefix, name];
  }
  return null;
}

/** Một bản ghi PAX: "<độ dài> <khoá>=<giá trị>\n", độ dài tính cả chính nó (theo byte). */
export function paxRecord(key: string, value: string): Uint8Array {
  const body = enc.encode(` ${key}=${value}\n`);
  let len = body.length + 1;
  while (String(len).length + body.length !== len) len = String(len).length + body.length;
  return enc.encode(`${len} ${key}=${value}\n`);
}

function rawHeader(name: string, prefix: string, size: number, mtimeSec: number, type: string): Uint8Array {
  const h = new Uint8Array(BLOCK);
  writeString(h, 0, 100, name);
  writeOctal(h, 100, 8, type === '5' ? 0o755 : 0o644);
  writeOctal(h, 108, 8, 0);
  writeOctal(h, 116, 8, 0);
  writeOctal(h, 124, 12, size);
  writeOctal(h, 136, 12, mtimeSec);
  h.fill(0x20, 148, 156); // checksum tạm là khoảng trắng
  writeString(h, 156, 1, type);
  writeString(h, 257, 6, 'ustar\0');
  writeString(h, 263, 2, '00');
  writeString(h, 345, 155, prefix);
  let sum = 0;
  for (const b of h) sum += b;
  writeString(h, 148, 8, `${sum.toString(8).padStart(6, '0')}\0 `);
  return h;
}

const padLen = (n: number) => (BLOCK - (n % BLOCK)) % BLOCK;

/**
 * Header cho một file thường (kèm header PAX phía trước nếu cần). Sau header: dữ liệu (size byte) rồi tarPadding(size).
 * @param mtimeMs thời điểm sửa (ms); mặc định 0 (1970) để kết quả ổn định.
 */
export function tarFileHeader(path: string, size: number, mtimeMs = 0): Uint8Array {
  const mtime = Math.floor(mtimeMs / 1000);
  const ascii = /^[ -~]*$/.test(path);
  const split = ascii ? splitUstarPath(path) : null;
  if (split) return rawHeader(split[1], split[0], size, mtime, '0');
  // Tên dài / Unicode → header PAX "x" mang đường dẫn UTF-8, header ustar giữ tên ASCII rút gọn.
  const pax = paxRecord('path', path);
  const fallback = asciiFallback(path);
  const short = splitUstarPath(fallback) ?? ['', fallback.slice(-100)];
  const paxName = `PaxHeaders/${asciiFallback(path.split('/').pop() ?? 'file')}`.slice(0, 100);
  const out = new Uint8Array(BLOCK + pax.length + padLen(pax.length) + BLOCK);
  out.set(rawHeader(paxName, '', pax.length, mtime, 'x'), 0);
  out.set(pax, BLOCK);
  out.set(rawHeader(short[1], short[0], size, mtime, '0'), BLOCK + pax.length + padLen(pax.length));
  return out;
}

/** Số byte 0 đệm sau dữ liệu file. */
export function tarPadding(size: number): Uint8Array {
  return new Uint8Array(padLen(size));
}

/** Kết thúc archive: hai khối 512 byte toàn 0. */
export function tarEnd(): Uint8Array {
  return new Uint8Array(BLOCK * 2);
}

/** Tạo cả file TAR trong bộ nhớ (dùng cho file nhỏ / test). */
export function createTar(files: { path: string; data: Uint8Array; mtimeMs?: number }[]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const f of files) {
    parts.push(tarFileHeader(f.path, f.data.length, f.mtimeMs), f.data, tarPadding(f.data.length));
  }
  parts.push(tarEnd());
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}
