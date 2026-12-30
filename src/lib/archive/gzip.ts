/**
 * GZIP một file đơn (không phải .tar.gz): đọc header (tên file gốc), giải nén theo luồng có GIỚI HẠN dung lượng
 * (chống "gzip bomb": dừng ngay khi vượt giới hạn, không cấp phát trước theo số liệu trong file) và kiểm tra CRC32.
 */
import { Gunzip } from 'fflate';

export class ArchiveLimitError extends Error {
  code = 'tooBig';
  constructor(message = 'archive: output limit exceeded') {
    super(message);
  }
}

export interface GzipHeader {
  /** Tên file gốc (cờ FNAME), đã giải mã latin1 như chuẩn quy định; có thể rỗng. */
  name: string;
  /** Thời điểm sửa (ms), 0 nếu không có. */
  mtimeMs: number;
}

/** Đọc header GZIP (RFC 1952). Không phải gzip → null. */
export function parseGzipHeader(b: Uint8Array): GzipHeader | null {
  if (b.length < 10 || b[0] !== 0x1f || b[1] !== 0x8b || b[2] !== 8) return null;
  const flg = b[3]!;
  const mtime = (b[4]! | (b[5]! << 8) | (b[6]! << 16) | (b[7]! << 24)) >>> 0;
  let p = 10;
  if (flg & 4) {
    if (p + 2 > b.length) return null;
    p += 2 + (b[p]! | (b[p + 1]! << 8));
  }
  let name = '';
  if (flg & 8) {
    const start = p;
    while (p < b.length && b[p] !== 0) p++;
    if (p >= b.length) return null;
    name = new TextDecoder('latin1').decode(b.subarray(start, Math.min(p, start + 1024)));
  }
  return { name, mtimeMs: mtime * 1000 };
}

const CHUNK = 1 << 20;

/** Đọc Blob theo từng khúc 1 MB. */
export async function* blobChunks(blob: Blob, chunk = CHUNK): AsyncGenerator<Uint8Array> {
  for (let off = 0; off < blob.size; off += chunk) {
    yield new Uint8Array(await blob.slice(off, off + chunk).arrayBuffer());
  }
}

/** Dữ liệu GZIP sai: CRC32/ISIZE ở cuối không khớp dữ liệu đã giải nén, hoặc thiếu phần cuối (file bị cắt). */
export class GzipCorruptError extends Error {
  code = 'corrupt';
  constructor(message = 'gzip: checksum mismatch') {
    super(message);
  }
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** Cập nhật CRC32 (chuẩn GZIP/ZIP). Bắt đầu bằng crc = 0; trả về giá trị CRC cuối cùng sau mỗi lần gọi. */
export function crc32(data: Uint8Array, crc = 0): number {
  let c = ~crc >>> 0;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
  return ~c >>> 0;
}

/**
 * Giải nén GZIP theo luồng. Dừng (ném ArchiveLimitError) khi dữ liệu giải nén vượt `limit` byte.
 * `stopAfter`: chỉ cần N byte đầu (VD kiểm tra có phải TAR không) → trả về sớm (không kiểm tra CRC).
 *
 * Khi đọc hết, kiểm tra phần cuối (CRC32 + ISIZE, 8 byte) của TỪNG thành viên (file .gz có thể là nhiều luồng
 * gzip nối nhau): fflate không tự kiểm tra, nên dữ liệu hỏng hoặc thiếu phần cuối sẽ bị trả về như bình thường.
 * Sai → GzipCorruptError.
 */
export async function gunzipLimited(
  blob: Blob,
  limit: number,
  opts: { stopAfter?: number; onProgress?: (v: number) => void } = {},
): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let total = 0;
  let stop = false;
  // Thành viên đã xong: CRC + số byte của dữ liệu ra, và vị trí (trong file nén) nơi thành viên kế tiếp bắt đầu
  // — 8 byte ngay trước vị trí đó là phần cuối của thành viên vừa xong.
  const members: { crc: number; size: number; end: number }[] = [];
  let crc = 0;
  let size = 0;
  const g = new Gunzip((data) => {
    total += data.length;
    if (total > limit) throw new ArchiveLimitError();
    parts.push(data);
    crc = crc32(data, crc);
    size += data.length;
    if (opts.stopAfter != null && total >= opts.stopAfter) stop = true;
  });
  g.onmember = (offset) => {
    members.push({ crc, size, end: offset });
    crc = 0;
    size = 0;
  };
  let read = 0;
  for await (const c of blobChunks(blob)) {
    read += c.length;
    g.push(c, read >= blob.size);
    opts.onProgress?.(blob.size ? read / blob.size : 1);
    if (stop) break;
  }
  if (!stop) {
    members.push({ crc, size, end: blob.size });
    for (const m of members) {
      if (m.end < 18) throw new GzipCorruptError('gzip: truncated');
      const t = new Uint8Array(await blob.slice(m.end - 8, m.end).arrayBuffer());
      const wantCrc = (t[0]! | (t[1]! << 8) | (t[2]! << 16) | (t[3]! << 24)) >>> 0;
      const wantSize = (t[4]! | (t[5]! << 8) | (t[6]! << 16) | (t[7]! << 24)) >>> 0;
      if (wantCrc !== m.crc || wantSize !== m.size % 2 ** 32) throw new GzipCorruptError();
    }
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

/**
 * N byte đầu sau giải nén (VD kiểm tra có phải TAR không). Đọc từng khúc 16 KB và dừng ngay khi đủ, nên bộ nhớ
 * dùng có giới hạn kể cả với "gzip bomb". Lỗi (dữ liệu hỏng) → trả về phần đã có.
 */
export async function gunzipHead(blob: Blob, n: number): Promise<Uint8Array> {
  const out = new Uint8Array(n);
  let got = 0;
  const FULL = new Error('full');
  const g = new Gunzip((data) => {
    const take = Math.min(n - got, data.length);
    out.set(data.subarray(0, take), got);
    got += take;
    if (got >= n) throw FULL;
  });
  try {
    for await (const c of blobChunks(blob.slice(0, 4 * 1024 * 1024), 16 * 1024)) {
      g.push(c, false);
      if (got >= n) break;
    }
  } catch {
    /* đủ dữ liệu hoặc luồng hỏng */
  }
  return out.subarray(0, got);
}

/** Vài trăm byte đầu đã giải nén có phải khối header TAR không (magic "ustar" ở byte 257, hoặc checksum hợp lệ). */
export function looksLikeTar(head: Uint8Array): boolean {
  if (head.length < 512) return false;
  const magic = String.fromCharCode(...head.subarray(257, 262));
  if (magic === 'ustar') return true;
  // TAR kiểu cũ (v7): kiểm tra checksum
  const field = String.fromCharCode(...head.subarray(148, 156)).replace(/[\0 ]+/g, ' ').trim();
  if (!/^[0-7]{1,7}$/.test(field)) return false;
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 0x20 : head[i]!;
  return sum === parseInt(field, 8) && head[0] !== 0;
}
