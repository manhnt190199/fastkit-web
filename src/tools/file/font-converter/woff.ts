/**
 * WOFF 1.0 (W3C): mỗi bảng sfnt được nén zlib riêng (hoặc để nguyên nếu nén không nhỏ hơn).
 * Viết theo đặc tả W3C "WOFF File Format 1.0"; dùng fflate cho zlib. Giải nén có giới hạn (chống bom nén).
 */
import { Unzlib, zlibSync } from 'fflate';
import {
  buildSfnt,
  checkFlavor,
  FontError,
  MAX_SFNT_BYTES,
  MAX_TABLES,
  pad4,
  put16,
  put32,
  putTag,
  sortedTags,
  tableChecksum,
  tagStr,
  u16,
  u32,
  type Sfnt,
} from './sfnt';

const HEADER = 44;
const ENTRY = 20;

/** Giải nén zlib, bắt buộc ra đúng `expected` byte; vượt → dừng ngay. */
export function inflateExact(data: Uint8Array, expected: number): Uint8Array {
  const out = new Uint8Array(expected);
  let got = 0;
  const z = new Unzlib((chunk) => {
    if (got + chunk.length > expected) throw new FontError('invalid', 'table larger than declared');
    out.set(chunk, got);
    got += chunk.length;
  });
  const STEP = 16 * 1024;
  try {
    for (let i = 0; i < data.length; i += STEP) z.push(data.subarray(i, i + STEP), i + STEP >= data.length);
  } catch (e) {
    if (e instanceof FontError) throw e;
    throw new FontError('invalid', 'zlib data error');
  }
  if (got !== expected) throw new FontError('invalid', 'table size mismatch');
  return out;
}

export function decodeWoff(b: Uint8Array): Sfnt {
  if (b.length < HEADER || tagStr(b, 0) !== 'wOFF') throw new FontError('invalid', 'not WOFF');
  const flavor = u32(b, 4);
  checkFlavor(flavor);
  const n = u16(b, 12);
  if (n === 0 || n > MAX_TABLES || HEADER + n * ENTRY > b.length) throw new FontError('invalid', 'bad table count');
  const tables = new Map<string, Uint8Array>();
  let total = 0;
  for (let i = 0; i < n; i++) {
    const r = HEADER + i * ENTRY;
    const tag = tagStr(b, r);
    const off = u32(b, r + 4);
    const comp = u32(b, r + 8);
    const orig = u32(b, r + 12);
    if (off + comp > b.length || comp > orig) throw new FontError('invalid', `bad table ${tag}`);
    total += orig;
    if (total > MAX_SFNT_BYTES) throw new FontError('tooBig', 'font too large');
    if (tables.has(tag)) throw new FontError('invalid', `duplicate table ${tag}`);
    const raw = b.subarray(off, off + comp);
    tables.set(tag, comp < orig ? inflateExact(raw, orig) : raw.slice());
  }
  return { flavor, tables };
}

/** Mã hoá sfnt thành WOFF 1.0 (bỏ metadata/private — không bắt buộc). */
export function encodeWoff(font: Sfnt): Uint8Array {
  const tags = sortedTags(font.tables.keys());
  const n = tags.length;
  const items = tags.map((tag) => {
    const orig = font.tables.get(tag)!;
    // Checksum như trong sfnt: bảng head tính với checkSumAdjustment = 0.
    let ck: number;
    if (tag === 'head' && orig.length >= 12) {
      const h = orig.slice();
      put32(h, 8, 0);
      ck = tableChecksum(h);
    } else ck = tableChecksum(orig);
    const z = zlibSync(orig, { level: 9 });
    return { tag, orig, data: z.length < orig.length ? z : orig, ck };
  });
  let size = HEADER + n * ENTRY;
  for (const it of items) size = pad4(size) + it.data.length;
  size = pad4(size);
  const out = new Uint8Array(size);
  putTag(out, 0, 'wOFF');
  put32(out, 4, font.flavor);
  put32(out, 8, size);
  put16(out, 12, n);
  put32(out, 16, 12 + 16 * n + items.reduce((a, it) => a + pad4(it.orig.length), 0));
  put16(out, 20, 1);
  put16(out, 22, 0);
  let off = pad4(HEADER + n * ENTRY);
  items.forEach((it, i) => {
    const r = HEADER + i * ENTRY;
    putTag(out, r, it.tag);
    put32(out, r + 4, off);
    put32(out, r + 8, it.data.length);
    put32(out, r + 12, it.orig.length);
    put32(out, r + 16, it.ck);
    out.set(it.data, off);
    off = pad4(off + it.data.length);
  });
  return out;
}

/** WOFF → TTF/OTF. */
export const woffToSfnt = (b: Uint8Array) => buildSfnt(decodeWoff(b));
