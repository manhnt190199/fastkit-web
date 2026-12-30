/**
 * Đọc / ghi "sfnt" — cấu trúc chung của font TTF (TrueType) và OTF (CFF): bảng mục lục + các bảng dữ liệu.
 * WOFF/WOFF2 chỉ là lớp vỏ nén quanh cùng các bảng này. Mọi offset/độ dài đọc từ file đều được kiểm tra biên.
 * Không import alias "@/…" (dùng trong Worker + test).
 */

export class FontError extends Error {
  constructor(
    public code: 'invalid' | 'unsupported' | 'collection' | 'tooBig' | 'noBrotli',
    message: string,
  ) {
    super(message);
  }
}

/** Dung lượng tối đa của font sau khi giải nén (chống "bom nén" trong WOFF/WOFF2). */
export const MAX_SFNT_BYTES = 128 * 1024 * 1024;
export const MAX_TABLES = 512;

export const TRUETYPE = 0x00010000;
export const CFF = 0x4f54544f; // 'OTTO'
const TRUE_MAC = 0x74727565; // 'true'
const TTCF = 0x74746366; // 'ttcf'

export interface Sfnt {
  /** sfntVersion: 0x00010000 / 'true' (TrueType) hoặc 'OTTO' (CFF). */
  flavor: number;
  /** Bảng theo thẻ 4 ký tự, giữ nguyên dữ liệu. */
  tables: Map<string, Uint8Array>;
}

export const u16 = (b: Uint8Array, o: number) => ((b[o]! << 8) | b[o + 1]!) >>> 0;
export const i16 = (b: Uint8Array, o: number) => (u16(b, o) << 16) >> 16;
export const u32 = (b: Uint8Array, o: number) => ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
export const tagStr = (b: Uint8Array, o: number) => String.fromCharCode(b[o]!, b[o + 1]!, b[o + 2]!, b[o + 3]!);

export function put16(b: Uint8Array, o: number, v: number): void {
  b[o] = (v >>> 8) & 0xff;
  b[o + 1] = v & 0xff;
}
export function put32(b: Uint8Array, o: number, v: number): void {
  b[o] = (v >>> 24) & 0xff;
  b[o + 1] = (v >>> 16) & 0xff;
  b[o + 2] = (v >>> 8) & 0xff;
  b[o + 3] = v & 0xff;
}
export function putTag(b: Uint8Array, o: number, tag: string): void {
  for (let i = 0; i < 4; i++) b[o + i] = tag.charCodeAt(i) & 0xff;
}

export const pad4 = (n: number) => (n + 3) & ~3;

/** Tổng kiểm tra (checksum) của bảng theo chuẩn OpenType: cộng các uint32 (đệm 0 cho đủ 4 byte). */
export function tableChecksum(d: Uint8Array): number {
  let sum = 0;
  const full = d.length & ~3;
  for (let i = 0; i < full; i += 4) sum = (sum + u32(d, i)) >>> 0;
  if (full < d.length) {
    const last = new Uint8Array(4);
    last.set(d.subarray(full));
    sum = (sum + u32(last, 0)) >>> 0;
  }
  return sum;
}

export function isValidFlavor(f: number): boolean {
  return f === TRUETYPE || f === CFF || f === TRUE_MAC;
}

export function checkFlavor(f: number): void {
  if (f === TTCF) throw new FontError('collection', 'font collections (TTC/OTC) are not supported');
  if (!isValidFlavor(f)) throw new FontError('invalid', 'not an sfnt font');
}

/** Đọc font TTF/OTF. */
export function parseSfnt(b: Uint8Array): Sfnt {
  if (b.length < 12) throw new FontError('invalid', 'too short');
  const flavor = u32(b, 0);
  checkFlavor(flavor);
  const n = u16(b, 4);
  if (n === 0 || n > MAX_TABLES || 12 + n * 16 > b.length) throw new FontError('invalid', 'bad table count');
  const tables = new Map<string, Uint8Array>();
  for (let i = 0; i < n; i++) {
    const r = 12 + i * 16;
    const tag = tagStr(b, r);
    const off = u32(b, r + 8);
    const len = u32(b, r + 12);
    if (off + len > b.length || off < 12) throw new FontError('invalid', `table ${tag} out of bounds`);
    if (tables.has(tag)) throw new FontError('invalid', `duplicate table ${tag}`);
    tables.set(tag, b.subarray(off, off + len));
  }
  return { flavor, tables };
}

/** Thứ tự bảng theo thẻ (so sánh byte, như chuẩn yêu cầu). */
export const sortedTags = (tags: Iterable<string>) => [...tags].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

/**
 * Ghi font TTF/OTF từ các bảng: sắp theo thẻ, đệm 4 byte, tính lại checksum từng bảng và
 * head.checkSumAdjustment (đặt 0 trước khi tính, như chuẩn).
 */
export function buildSfnt(font: Sfnt): Uint8Array {
  const tags = sortedTags(font.tables.keys());
  const n = tags.length;
  let size = 12 + 16 * n;
  for (const t of tags) size += pad4(font.tables.get(t)!.length);
  if (size > MAX_SFNT_BYTES) throw new FontError('tooBig', 'font too large');
  const out = new Uint8Array(size);
  put32(out, 0, font.flavor);
  put16(out, 4, n);
  let es = 0;
  while (1 << (es + 1) <= n) es++;
  const sr = (1 << es) * 16;
  put16(out, 6, sr);
  put16(out, 8, es);
  put16(out, 10, n * 16 - sr);
  let off = 12 + 16 * n;
  let headOff = -1;
  tags.forEach((tag, i) => {
    const data = font.tables.get(tag)!;
    out.set(data, off);
    if (tag === 'head' && data.length >= 12) {
      headOff = off;
      put32(out, off + 8, 0);
    }
    const r = 12 + i * 16;
    putTag(out, r, tag);
    put32(out, r + 4, tableChecksum(out.subarray(off, off + data.length)));
    put32(out, r + 8, off);
    put32(out, r + 12, data.length);
    off += pad4(data.length);
  });
  if (headOff >= 0) put32(out, headOff + 8, (0xb1b0afba - tableChecksum(out)) >>> 0);
  return out;
}

/** Font dùng đường viền TrueType (glyf) hay CFF/CFF2 — quyết định đuôi .ttf / .otf. */
export function outlineKind(font: Sfnt): 'truetype' | 'cff' {
  if (font.flavor === CFF || font.tables.has('CFF ') || font.tables.has('CFF2')) return 'cff';
  return 'truetype';
}
