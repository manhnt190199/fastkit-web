/**
 * WOFF 2.0 (khuyến nghị W3C "WOFF File Format 2.0") viết lại từ đặc tả:
 * - Giải mã: đọc mục lục, giải nén Brotli (hàm truyền vào), dựng lại bảng glyf/loca đã biến đổi (§5.1–5.3)
 *   và hmtx đã biến đổi (§5.4), rồi ghép thành sfnt.
 * - Mã hoá: giữ nguyên các bảng ("null transform" — glyf/loca phiên bản 3), nén chung một luồng Brotli.
 *   Không áp dụng biến đổi glyf nên file lớn hơn một chút so với công cụ woff2 của Google, nhưng hợp lệ.
 * Không hỗ trợ font collection (TTC). Mọi số liệu đọc từ file đều được kiểm tra biên.
 */
import {
  buildSfnt,
  checkFlavor,
  FontError,
  i16,
  MAX_SFNT_BYTES,
  MAX_TABLES,
  pad4,
  put16,
  put32,
  putTag,
  sortedTags,
  tagStr,
  u16,
  u32,
  type Sfnt,
} from './sfnt';

export const KNOWN_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ',
  'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS',
  'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc',
  'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop',
  'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

export type BrotliDecode = (data: Uint8Array, expectedSize: number) => Promise<Uint8Array>;
export type BrotliEncode = (data: Uint8Array) => Promise<Uint8Array>;

const HEADER = 48;

/** Con trỏ đọc có kiểm tra biên. */
class Reader {
  constructor(
    public b: Uint8Array,
    public p = 0,
    public end = b.length,
  ) {}
  need(n: number): void {
    if (this.p + n > this.end) throw new FontError('invalid', 'woff2: unexpected end of data');
  }
  u8(): number {
    this.need(1);
    return this.b[this.p++]!;
  }
  u16(): number {
    this.need(2);
    const v = u16(this.b, this.p);
    this.p += 2;
    return v;
  }
  i16(): number {
    this.need(2);
    const v = i16(this.b, this.p);
    this.p += 2;
    return v;
  }
  u32(): number {
    this.need(4);
    const v = u32(this.b, this.p);
    this.p += 4;
    return v;
  }
  bytes(n: number): Uint8Array {
    this.need(n);
    const v = this.b.subarray(this.p, this.p + n);
    this.p += n;
    return v;
  }
  /** UIntBase128 (§4.1): tối đa 5 byte, không có số 0 đứng đầu, không tràn 32 bit. */
  base128(): number {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const c = this.u8();
      if (i === 0 && c === 0x80) throw new FontError('invalid', 'woff2: bad base128');
      if (v & 0xfe000000) throw new FontError('invalid', 'woff2: base128 overflow');
      v = ((v << 7) | (c & 0x7f)) >>> 0;
      if (!(c & 0x80)) return v;
    }
    throw new FontError('invalid', 'woff2: base128 too long');
  }
  /** 255UInt16 (§6.1.1). */
  u255(): number {
    const c = this.u8();
    if (c === 253) return this.u16();
    if (c === 255) return this.u8() + 253;
    if (c === 254) return this.u8() + 506;
    return c;
  }
}

export function encodeBase128(v: number): number[] {
  const out = [v & 0x7f];
  for (let x = v >>> 7; x > 0; x >>>= 7) out.unshift((x & 0x7f) | 0x80);
  return out;
}

interface DirEntry {
  tag: string;
  version: number;
  origLength: number;
  /** Độ dài trong luồng đã giải nén. */
  streamLength: number;
  transformed: boolean;
}

// ───────────── Dựng lại glyf / loca (§5.1–5.3) ─────────────

const withSign = (flag: number, v: number) => (flag & 1 ? v : -v);

interface Point {
  x: number;
  y: number;
  on: boolean;
}

/** Giải mã toạ độ "triplet" theo bảng §5.2 (đọc tiếp từ glyphStream). */
function tripletDecode(flags: Uint8Array, r: Reader, n: number, out: Point[]): void {
  let x = 0;
  let y = 0;
  for (let i = 0; i < n; i++) {
    let flag = flags[i]!;
    const on = !(flag >> 7);
    flag &= 0x7f;
    const nb = flag < 84 ? 1 : flag < 120 ? 2 : flag < 124 ? 3 : 4;
    const d = r.bytes(nb);
    let dx: number;
    let dy: number;
    if (flag < 10) {
      dx = 0;
      dy = withSign(flag, ((flag & 14) << 7) + d[0]!);
    } else if (flag < 20) {
      dx = withSign(flag, (((flag - 10) & 14) << 7) + d[0]!);
      dy = 0;
    } else if (flag < 84) {
      const b0 = flag - 20;
      const b1 = d[0]!;
      dx = withSign(flag, 1 + (b0 & 0x30) + (b1 >> 4));
      dy = withSign(flag >> 1, 1 + ((b0 & 0x0c) << 2) + (b1 & 0x0f));
    } else if (flag < 120) {
      const b0 = flag - 84;
      dx = withSign(flag, 1 + (Math.floor(b0 / 12) << 8) + d[0]!);
      dy = withSign(flag >> 1, 1 + (((b0 % 12) >> 2) << 8) + d[1]!);
    } else if (flag < 124) {
      const b2 = d[1]!;
      dx = withSign(flag, (d[0]! << 4) + (b2 >> 4));
      dy = withSign(flag >> 1, ((b2 & 0x0f) << 8) + d[2]!);
    } else {
      dx = withSign(flag, (d[0]! << 8) + d[1]!);
      dy = withSign(flag >> 1, (d[2]! << 8) + d[3]!);
    }
    x += dx;
    y += dy;
    out.push({ x, y, on });
  }
}

/** Ghi glyph đơn (simple glyph) dạng TrueType chuẩn. */
function storeSimpleGlyph(
  endPts: number[],
  instructions: Uint8Array,
  points: Point[],
  bbox: [number, number, number, number],
  overlap: boolean,
): Uint8Array {
  const flagBytes: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  let lastFlag = -1;
  let lastPos = 0;
  let repeat = 0;
  let lx = 0;
  let ly = 0;
  points.forEach((p, i) => {
    let flag = p.on ? 0x01 : 0;
    if (overlap && i === 0) flag |= 0x40;
    const dx = p.x - lx;
    const dy = p.y - ly;
    if (dx === 0) flag |= 0x10;
    else if (dx > -256 && dx < 256) {
      flag |= 0x02 | (dx > 0 ? 0x10 : 0);
      xs.push(Math.abs(dx));
    } else xs.push((dx >> 8) & 0xff, dx & 0xff);
    if (dy === 0) flag |= 0x20;
    else if (dy > -256 && dy < 256) {
      flag |= 0x04 | (dy > 0 ? 0x20 : 0);
      ys.push(Math.abs(dy));
    } else ys.push((dy >> 8) & 0xff, dy & 0xff);
    if (flag === lastFlag && repeat !== 255) {
      flagBytes[lastPos] = flagBytes[lastPos]! | 0x08;
      repeat++;
    } else {
      if (repeat) flagBytes.push(repeat);
      lastPos = flagBytes.length;
      flagBytes.push(flag);
      repeat = 0;
    }
    lastFlag = flag;
    lx = p.x;
    ly = p.y;
  });
  if (repeat) flagBytes.push(repeat);
  const size = 10 + endPts.length * 2 + 2 + instructions.length + flagBytes.length + xs.length + ys.length;
  const g = new Uint8Array(size);
  put16(g, 0, endPts.length);
  bbox.forEach((v, i) => put16(g, 2 + i * 2, v & 0xffff));
  let o = 10;
  for (const e of endPts) {
    put16(g, o, e);
    o += 2;
  }
  put16(g, o, instructions.length);
  o += 2;
  g.set(instructions, o);
  o += instructions.length;
  g.set(flagBytes, o);
  o += flagBytes.length;
  g.set(xs, o);
  o += xs.length;
  g.set(ys, o);
  return g;
}

/** Kích thước dữ liệu một glyph ghép (composite) trong compositeStream (§5.3). */
function compositeSize(r: Reader): { size: number; haveInstructions: boolean } {
  const start = r.p;
  let flags = 0x0020;
  let haveInstructions = false;
  while (flags & 0x0020) {
    flags = r.u16();
    haveInstructions ||= (flags & 0x0100) !== 0;
    let arg = 2 + (flags & 0x0001 ? 4 : 2);
    if (flags & 0x0008) arg += 2;
    else if (flags & 0x0040) arg += 4;
    else if (flags & 0x0080) arg += 8;
    r.bytes(arg);
  }
  return { size: r.p - start, haveInstructions };
}

export interface GlyfResult {
  glyf: Uint8Array;
  loca: Uint8Array;
  indexFormat: number;
  xMins: Int16Array;
}

/** Dựng lại glyf + loca từ bảng glyf đã biến đổi. */
export function reconstructGlyf(data: Uint8Array): GlyfResult {
  const h = new Reader(data);
  h.u16(); // reserved
  const optionFlags = h.u16();
  const numGlyphs = h.u16();
  let indexFormat = h.u16();
  const sizes = Array.from({ length: 7 }, () => h.u32());
  let off = h.p;
  const streams = sizes.map((s) => {
    if (off + s > data.length) throw new FontError('invalid', 'woff2: glyf stream out of bounds');
    const r = new Reader(data, off, off + s);
    off += s;
    return r;
  });
  const [nContour, nPoints, flagS, glyphS, compS, bboxS, instrS] = streams as [Reader, Reader, Reader, Reader, Reader, Reader, Reader];
  let overlap: Uint8Array | null = null;
  if (optionFlags & 1) {
    const n = (numGlyphs + 7) >> 3;
    if (off + n > data.length) throw new FontError('invalid', 'woff2: overlap bitmap out of bounds');
    overlap = data.subarray(off, off + n);
  }
  const bitmap = bboxS.bytes(((numGlyphs + 31) >> 5) << 2);
  const glyphs: Uint8Array[] = [];
  const xMins = new Int16Array(numGlyphs);
  let total = 0;
  for (let i = 0; i < numGlyphs; i++) {
    const nc = nContour.i16();
    const hasBbox = (bitmap[i >> 3]! & (0x80 >> (i & 7))) !== 0;
    let g: Uint8Array;
    if (nc === 0) {
      if (hasBbox) throw new FontError('invalid', 'woff2: empty glyph with bbox');
      g = new Uint8Array(0);
    } else if (nc === -1) {
      if (!hasBbox) throw new FontError('invalid', 'woff2: composite glyph without bbox');
      const start = compS.p;
      const { size, haveInstructions } = compositeSize(compS);
      const instrLen = haveInstructions ? glyphS.u255() : 0;
      const bbox = bboxS.bytes(8);
      g = new Uint8Array(10 + size + (haveInstructions ? 2 + instrLen : 0));
      put16(g, 0, 0xffff);
      g.set(bbox, 2);
      g.set(data.subarray(start, start + size), 10);
      if (haveInstructions) {
        put16(g, 10 + size, instrLen);
        g.set(instrS.bytes(instrLen), 12 + size);
      }
    } else if (nc > 0) {
      const endPts: number[] = [];
      let n = 0;
      for (let c = 0; c < nc; c++) {
        n += nPoints.u255();
        if (n > 65535) throw new FontError('invalid', 'woff2: too many points');
        endPts.push(n - 1);
      }
      const flags = flagS.bytes(n);
      const points: Point[] = [];
      tripletDecode(flags, glyphS, n, points);
      const instrLen = glyphS.u255();
      let bbox: [number, number, number, number];
      if (hasBbox) bbox = [bboxS.i16(), bboxS.i16(), bboxS.i16(), bboxS.i16()];
      else if (points.length) {
        bbox = [Infinity, Infinity, -Infinity, -Infinity];
        for (const p of points) {
          bbox[0] = Math.min(bbox[0], p.x);
          bbox[1] = Math.min(bbox[1], p.y);
          bbox[2] = Math.max(bbox[2], p.x);
          bbox[3] = Math.max(bbox[3], p.y);
        }
      } else bbox = [0, 0, 0, 0];
      const ov = overlap ? (overlap[i >> 3]! & (0x80 >> (i & 7))) !== 0 : false;
      g = storeSimpleGlyph(endPts, instrS.bytes(instrLen), points, bbox, ov);
    } else {
      throw new FontError('invalid', 'woff2: bad contour count');
    }
    xMins[i] = g.length >= 4 ? i16(g, 2) : 0;
    glyphs.push(g);
    total += pad4(g.length);
    if (total > MAX_SFNT_BYTES) throw new FontError('tooBig', 'font too large');
  }
  // Glyph đệm 4 byte; loca dạng ngắn (offset/2) chỉ chứa được tới 0x1FFFE → quá thì chuyển sang dạng dài.
  if (indexFormat === 0 && total > 0x1fffe) indexFormat = 1;
  const glyf = new Uint8Array(total);
  const loca = new Uint8Array((numGlyphs + 1) * (indexFormat ? 4 : 2));
  let pos = 0;
  glyphs.forEach((g, i) => {
    if (indexFormat) put32(loca, i * 4, pos);
    else put16(loca, i * 2, pos >> 1);
    glyf.set(g, pos);
    pos += pad4(g.length);
  });
  if (indexFormat) put32(loca, numGlyphs * 4, pos);
  else put16(loca, numGlyphs * 2, pos >> 1);
  return { glyf, loca, indexFormat, xMins };
}

/** xMin của từng glyph từ glyf + loca thường (dùng khi hmtx biến đổi mà glyf thì không). */
function xMinsFromGlyf(glyf: Uint8Array, loca: Uint8Array, numGlyphs: number, longLoca: boolean): Int16Array {
  const out = new Int16Array(numGlyphs);
  for (let i = 0; i < numGlyphs; i++) {
    const at = longLoca ? (i + 1) * 4 + 4 <= loca.length : (i + 1) * 2 + 2 <= loca.length;
    if (!at) break;
    const s = longLoca ? u32(loca, i * 4) : u16(loca, i * 2) * 2;
    const e = longLoca ? u32(loca, i * 4 + 4) : u16(loca, i * 2 + 2) * 2;
    if (e > s && s + 4 <= glyf.length) out[i] = i16(glyf, s + 2);
  }
  return out;
}

/** Dựng lại hmtx đã biến đổi (§5.4). */
export function reconstructHmtx(data: Uint8Array, numHMetrics: number, numGlyphs: number, xMins: Int16Array): Uint8Array {
  const r = new Reader(data);
  const flags = r.u8();
  if (flags & 0xfc) throw new FontError('invalid', 'woff2: bad hmtx flags');
  const hasProp = (flags & 1) === 0;
  const hasMono = (flags & 2) === 0;
  if (numHMetrics < 1 || numHMetrics > numGlyphs) throw new FontError('invalid', 'woff2: bad numberOfHMetrics');
  const aw = Array.from({ length: numHMetrics }, () => r.u16());
  const lsb: number[] = [];
  for (let i = 0; i < numHMetrics; i++) lsb.push(hasProp ? r.i16() : xMins[i] ?? 0);
  for (let i = numHMetrics; i < numGlyphs; i++) lsb.push(hasMono ? r.i16() : xMins[i] ?? 0);
  const out = new Uint8Array(numHMetrics * 4 + (numGlyphs - numHMetrics) * 2);
  let o = 0;
  for (let i = 0; i < numGlyphs; i++) {
    if (i < numHMetrics) {
      put16(out, o, aw[i]!);
      o += 2;
    }
    put16(out, o, lsb[i]! & 0xffff);
    o += 2;
  }
  return out;
}

export async function decodeWoff2(b: Uint8Array, brotli: BrotliDecode): Promise<Sfnt> {
  if (b.length < HEADER || tagStr(b, 0) !== 'wOF2') throw new FontError('invalid', 'not WOFF2');
  const flavor = u32(b, 4);
  checkFlavor(flavor);
  const r = new Reader(b, 12);
  const n = r.u16();
  if (n === 0 || n > MAX_TABLES) throw new FontError('invalid', 'bad table count');
  r.p = 20;
  const compressedSize = r.u32();
  r.p = HEADER;
  const dir: DirEntry[] = [];
  let streamTotal = 0;
  for (let i = 0; i < n; i++) {
    const flags = r.u8();
    const idx = flags & 0x3f;
    const tag = idx === 63 ? tagStr(r.bytes(4), 0) : KNOWN_TAGS[idx]!;
    const version = flags >> 6;
    const origLength = r.base128();
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    const streamLength = transformed ? r.base128() : origLength;
    if (tag === 'loca' && transformed && streamLength !== 0) throw new FontError('invalid', 'woff2: bad loca');
    if (transformed && tag !== 'glyf' && tag !== 'loca' && !(tag === 'hmtx' && version === 1))
      throw new FontError('unsupported', `woff2: unknown transform for ${tag}`);
    streamTotal += streamLength;
    if (streamTotal > MAX_SFNT_BYTES) throw new FontError('tooBig', 'font too large');
    if (dir.some((d) => d.tag === tag)) throw new FontError('invalid', `duplicate table ${tag}`);
    dir.push({ tag, version, origLength, streamLength, transformed });
  }
  const data = r.bytes(compressedSize);
  const plain = await brotli(data, streamTotal);
  if (plain.length !== streamTotal) throw new FontError('invalid', 'woff2: size mismatch');
  const raw = new Map<string, Uint8Array>();
  let off = 0;
  for (const d of dir) {
    raw.set(d.tag, plain.subarray(off, off + d.streamLength));
    off += d.streamLength;
  }
  const tables = new Map<string, Uint8Array>();
  for (const d of dir) if (!d.transformed) tables.set(d.tag, raw.get(d.tag)!);
  const glyfEntry = dir.find((d) => d.tag === 'glyf');
  let xMins: Int16Array | null = null;
  if (glyfEntry?.transformed) {
    if (!dir.some((d) => d.tag === 'loca')) throw new FontError('invalid', 'woff2: glyf without loca');
    const g = reconstructGlyf(raw.get('glyf')!);
    tables.set('glyf', g.glyf);
    tables.set('loca', g.loca);
    xMins = g.xMins;
    const head = tables.get('head');
    if (head && head.length >= 54 && i16(head, 50) !== g.indexFormat) {
      const h = head.slice();
      put16(h, 50, g.indexFormat);
      tables.set('head', h);
    }
  }
  const hmtx = dir.find((d) => d.tag === 'hmtx');
  if (hmtx?.transformed) {
    const hhea = tables.get('hhea');
    const maxp = tables.get('maxp');
    const head = tables.get('head');
    if (!hhea || hhea.length < 36 || !maxp || maxp.length < 6) throw new FontError('invalid', 'woff2: hmtx needs hhea/maxp');
    const numGlyphs = u16(maxp, 4);
    if (!xMins) {
      const glyf = tables.get('glyf');
      const loca = tables.get('loca');
      if (!glyf || !loca || !head || head.length < 54) throw new FontError('invalid', 'woff2: hmtx needs glyf');
      xMins = xMinsFromGlyf(glyf, loca, numGlyphs, i16(head, 50) === 1);
    }
    tables.set('hmtx', reconstructHmtx(raw.get('hmtx')!, u16(hhea, 34), numGlyphs, xMins));
  }
  return { flavor, tables };
}

/** Mã hoá sfnt thành WOFF2 (không biến đổi bảng). */
export async function encodeWoff2(font: Sfnt, brotli: BrotliEncode): Promise<Uint8Array> {
  // Thứ tự: theo thẻ, nhưng loca đứng ngay sau glyf (như bộ mã hoá tham chiếu của Google).
  let tags = sortedTags(font.tables.keys());
  if (tags.includes('glyf') && tags.includes('loca')) {
    tags = tags.filter((t) => t !== 'loca');
    tags.splice(tags.indexOf('glyf') + 1, 0, 'loca');
  }
  const dirBytes: number[] = [];
  let streamLen = 0;
  for (const tag of tags) {
    const len = font.tables.get(tag)!.length;
    const idx = KNOWN_TAGS.indexOf(tag);
    const version = tag === 'glyf' || tag === 'loca' ? 3 : 0; // 3 = không biến đổi cho glyf/loca
    dirBytes.push((version << 6) | (idx >= 0 ? idx : 63));
    if (idx < 0) for (let i = 0; i < 4; i++) dirBytes.push(tag.charCodeAt(i) & 0xff);
    dirBytes.push(...encodeBase128(len));
    streamLen += len;
  }
  const plain = new Uint8Array(streamLen);
  let o = 0;
  for (const tag of tags) {
    const t = font.tables.get(tag)!;
    plain.set(t, o);
    o += t.length;
  }
  const compressed = await brotli(plain);
  const length = pad4(HEADER + dirBytes.length + compressed.length);
  const out = new Uint8Array(length);
  putTag(out, 0, 'wOF2');
  put32(out, 4, font.flavor);
  put32(out, 8, length);
  put16(out, 12, tags.length);
  put32(out, 16, 12 + 16 * tags.length + tags.reduce((a, t) => a + pad4(font.tables.get(t)!.length), 0));
  put32(out, 20, compressed.length);
  put16(out, 24, 1);
  put16(out, 26, 0);
  out.set(dirBytes, HEADER);
  out.set(compressed, HEADER + dirBytes.length);
  return out;
}

export async function woff2ToSfntBytes(b: Uint8Array, brotli: BrotliDecode): Promise<Uint8Array> {
  return buildSfnt(await decodeWoff2(b, brotli));
}
