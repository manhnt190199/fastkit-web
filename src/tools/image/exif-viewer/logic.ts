/**
 * Đọc EXIF để XEM (máy ảnh, ống kính, thông số chụp, GPS…). Chỉ đọc, không sửa file.
 * Tìm khối TIFF trong JPEG (APP1 "Exif"), PNG (chunk eXIf) và WebP (chunk EXIF), rồi đọc IFD0, Exif IFD, GPS IFD.
 * Mọi truy cập byte đều kiểm tra biên: file hỏng → bỏ qua phần hỏng, không ném lỗi.
 */

export type ExifKind = 'jpeg' | 'png' | 'webp';

export interface Gps {
  lat: number;
  lon: number;
  alt?: number;
}

export interface ExifData {
  make?: string;
  model?: string;
  lensMake?: string;
  lens?: string;
  serial?: string;
  dateTimeOriginal?: string;
  dateTime?: string;
  offsetTime?: string;
  /** Giây. */
  exposureTime?: number;
  fNumber?: number;
  iso?: number;
  focalLength?: number;
  focal35?: number;
  exposureBias?: number;
  flash?: number;
  meteringMode?: number;
  exposureProgram?: number;
  whiteBalance?: number;
  orientation?: number;
  software?: string;
  artist?: string;
  copyright?: string;
  description?: string;
  width?: number;
  height?: number;
  gpsPresent: boolean;
  gps: Gps | null;
  gpsTime?: string;
}

const u16be = (b: Uint8Array, o: number) => (b[o]! << 8) | b[o + 1]!;
const u32be = (b: Uint8Array, o: number) => ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
const u32le = (b: Uint8Array, o: number) => (b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16) | (b[o + 3]! << 24)) >>> 0;
const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

/** Tìm khối TIFF (EXIF) trong file. Không có → null. */
export function findTiff(b: Uint8Array, kind: ExifKind): Uint8Array | null {
  if (kind === 'jpeg') {
    if (b[0] !== 0xff || b[1] !== 0xd8) return null;
    let o = 2;
    while (o + 4 <= b.length) {
      if (b[o] !== 0xff) return null;
      const marker = b[o + 1]!;
      if (marker === 0xff) {
        o++;
        continue;
      }
      if (marker === 0xda || marker === 0xd9) return null;
      if (marker >= 0xd0 && marker <= 0xd7) {
        o += 2;
        continue;
      }
      const len = u16be(b, o + 2);
      if (len < 2) return null;
      if (marker === 0xe1 && len >= 8 && ascii(b, o + 4, 4) === 'Exif' && b[o + 8] === 0 && b[o + 9] === 0)
        return b.subarray(o + 10, Math.min(b.length, o + 2 + len));
      o += 2 + len;
    }
    return null;
  }
  if (kind === 'png') {
    let o = 8;
    while (o + 12 <= b.length) {
      const len = u32be(b, o);
      const type = ascii(b, o + 4, 4);
      if (type === 'eXIf') return b.subarray(o + 8, Math.min(b.length, o + 8 + len));
      if (type === 'IEND') return null;
      o += 12 + len;
    }
    return null;
  }
  // WebP: RIFF <size> WEBP, các chunk <fourcc><size LE><data><pad>
  if (ascii(b, 0, 4) !== 'RIFF' || ascii(b, 8, 4) !== 'WEBP') return null;
  let o = 12;
  while (o + 8 <= b.length) {
    const type = ascii(b, o, 4);
    const len = u32le(b, o + 4);
    if (type === 'EXIF') {
      let d = b.subarray(o + 8, Math.min(b.length, o + 8 + len));
      if (ascii(d, 0, 6) === 'Exif\0\0') d = d.subarray(6);
      return d;
    }
    o += 8 + len + (len & 1);
  }
  return null;
}

const TYPE_SIZE: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };

type Val = number[] | string;

/** Đọc một khối TIFF thành 3 bảng tag (IFD0, Exif, GPS). */
export function readTiff(b: Uint8Array): { ifd0: Map<number, Val>; exif: Map<number, Val>; gps: Map<number, Val> | null } {
  const empty = { ifd0: new Map<number, Val>(), exif: new Map<number, Val>(), gps: null };
  if (b.length < 8) return empty;
  const le = b[0] === 0x49 && b[1] === 0x49;
  if (!le && !(b[0] === 0x4d && b[1] === 0x4d)) return empty;
  const u16 = (o: number) => (o + 2 <= b.length ? (le ? b[o]! | (b[o + 1]! << 8) : u16be(b, o)) : 0);
  const u32 = (o: number) => (o + 4 <= b.length ? (le ? u32le(b, o) : u32be(b, o)) : 0);
  const s32 = (o: number) => u32(o) | 0;
  if (u16(2) !== 42) return empty;
  const seen = new Set<number>();

  const readIfd = (off: number): Map<number, Val> => {
    const map = new Map<number, Val>();
    if (off < 8 || off + 2 > b.length || seen.has(off)) return map;
    seen.add(off);
    const n = Math.min(u16(off), 500);
    for (let i = 0; i < n; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > b.length) break;
      const tag = u16(e);
      const type = u16(e + 2);
      const count = u32(e + 4);
      const unit = TYPE_SIZE[type];
      if (!unit || count === 0 || count > 65536) continue;
      const size = unit * count;
      const at = size <= 4 ? e + 8 : u32(e + 8);
      if (at + size > b.length) continue;
      if (type === 2) {
        let s = '';
        for (let k = 0; k < count && b[at + k] !== 0; k++) s += String.fromCharCode(b[at + k]!);
        // Chuỗi EXIF thường là ASCII; thử giải mã UTF-8 cho tên có dấu
        try {
          s = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
        } catch {
          /* giữ nguyên */
        }
        map.set(tag, s.trim());
        continue;
      }
      const vals: number[] = [];
      for (let k = 0; k < Math.min(count, 64); k++) {
        const p = at + k * unit;
        if (type === 1 || type === 7) vals.push(b[p]!);
        else if (type === 3) vals.push(u16(p));
        else if (type === 4) vals.push(u32(p));
        else if (type === 9) vals.push(s32(p));
        else if (type === 5) {
          const d = u32(p + 4);
          vals.push(d ? u32(p) / d : 0);
        } else if (type === 10) {
          const d = s32(p + 4);
          vals.push(d ? s32(p) / d : 0);
        }
      }
      // UNDEFINED dài (VD LensModel lưu dạng 7 ở vài máy) → thử đọc như chuỗi
      if (type === 7 && count > 4 && vals.every((v) => v === 0 || (v >= 32 && v < 127))) {
        map.set(tag, String.fromCharCode(...vals.filter((v) => v)).trim());
      } else map.set(tag, vals);
    }
    return map;
  };

  const ifd0 = readIfd(u32(4));
  const ptr = (m: Map<number, Val>, tag: number) => {
    const v = m.get(tag);
    return Array.isArray(v) ? (v[0] ?? 0) : 0;
  };
  const exif = readIfd(ptr(ifd0, 0x8769));
  const gpsOff = ptr(ifd0, 0x8825);
  return { ifd0, exif, gps: gpsOff ? readIfd(gpsOff) : null };
}

const str = (v: Val | undefined) => (typeof v === 'string' && v ? v : undefined);
const n0 = (v: Val | undefined) => (Array.isArray(v) && v.length && Number.isFinite(v[0]) ? v[0] : undefined);

/** Độ-phút-giây → độ thập phân. */
export function dmsToDeg(v: number[] | undefined, ref: string | undefined): number | null {
  if (!v || v.length < 1) return null;
  const d = (v[0] ?? 0) + (v[1] ?? 0) / 60 + (v[2] ?? 0) / 3600;
  if (!Number.isFinite(d)) return null;
  return ref === 'S' || ref === 'W' ? -d : d;
}

export function parseExif(b: Uint8Array, kind: ExifKind): ExifData | null {
  const tiff = findTiff(b, kind);
  if (!tiff) return null;
  const { ifd0, exif, gps } = readTiff(tiff);
  const out: ExifData = {
    make: str(ifd0.get(0x010f)),
    model: str(ifd0.get(0x0110)),
    description: str(ifd0.get(0x010e)),
    orientation: n0(ifd0.get(0x0112)),
    software: str(ifd0.get(0x0131)),
    dateTime: str(ifd0.get(0x0132)),
    artist: str(ifd0.get(0x013b)),
    copyright: str(ifd0.get(0x8298)),
    exposureTime: n0(exif.get(0x829a)),
    fNumber: n0(exif.get(0x829d)),
    exposureProgram: n0(exif.get(0x8822)),
    iso: n0(exif.get(0x8827)),
    dateTimeOriginal: str(exif.get(0x9003)),
    offsetTime: str(exif.get(0x9011)) ?? str(exif.get(0x9010)),
    exposureBias: n0(exif.get(0x9204)),
    meteringMode: n0(exif.get(0x9207)),
    flash: n0(exif.get(0x9209)),
    focalLength: n0(exif.get(0x920a)),
    width: n0(exif.get(0xa002)),
    height: n0(exif.get(0xa003)),
    whiteBalance: n0(exif.get(0xa403)),
    focal35: n0(exif.get(0xa405)),
    serial: str(exif.get(0xa431)),
    lensMake: str(exif.get(0xa433)),
    lens: str(exif.get(0xa434)),
    gpsPresent: !!gps,
    gps: null,
  };
  if (gps) {
    const lat = dmsToDeg(gps.get(2) as number[] | undefined, str(gps.get(1)));
    const lon = dmsToDeg(gps.get(4) as number[] | undefined, str(gps.get(3)));
    if (lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)) {
      const alt = n0(gps.get(6));
      const altRef = n0(gps.get(5));
      out.gps = { lat, lon, alt: alt == null ? undefined : altRef === 1 ? -alt : alt };
    }
    const date = str(gps.get(29));
    const time = gps.get(7);
    if (date && Array.isArray(time) && time.length === 3)
      out.gpsTime = `${date} ${time.map((x) => String(Math.floor(x)).padStart(2, '0')).join(':')} UTC`;
  }
  return out;
}

/** Không có thông tin nào đáng hiển thị. */
export function isEmpty(d: ExifData): boolean {
  return Object.entries(d).every(([k, v]) => k === 'gpsPresent' || v == null);
}

// ───────────────────────────── định dạng hiển thị ─────────────────────────────

/** 0.004 → "1/250 s"; 2.5 → "2.5 s". */
export function formatExposure(sec: number): string {
  if (sec <= 0) return '0 s';
  if (sec >= 0.3) return `${Math.round(sec * 10) / 10} s`;
  return `1/${Math.round(1 / sec)} s`;
}

export const formatF = (f: number) => `f/${Math.round(f * 10) / 10}`;
export const formatFocal = (mm: number) => `${Math.round(mm * 10) / 10} mm`;
export const formatBias = (ev: number) => `${ev > 0 ? '+' : ''}${Math.round(ev * 100) / 100} EV`;

/** "2024:05:01 08:30:00" → "2024-05-01 08:30:00". */
export function formatDate(s: string | undefined, offset?: string): string | undefined {
  if (!s) return undefined;
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)/.exec(s);
  const base = m ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}` : s;
  return offset ? `${base} (UTC${offset})` : base;
}

/** Toạ độ thập phân 6 chữ số. */
export const formatDecimal = (g: Gps) => `${g.lat.toFixed(6)}, ${g.lon.toFixed(6)}`;

/** Độ phút giây: 21°01′42.6″N 105°48′17.3″E */
export function formatDms(g: Gps): string {
  const one = (v: number, pos: string, neg: string) => {
    const a = Math.abs(v);
    let d = Math.floor(a);
    let m = Math.floor((a - d) * 60);
    let s = Math.round(((a - d) * 60 - m) * 600) / 10;
    if (s >= 60) {
      s = 0;
      m++;
    }
    if (m >= 60) {
      m = 0;
      d++;
    }
    return `${d}°${String(m).padStart(2, '0')}′${s.toFixed(1)}″${v < 0 ? neg : pos}`;
  };
  return `${one(g.lat, 'N', 'S')} ${one(g.lon, 'E', 'W')}`;
}

/** Đèn flash có nháy không (bit 0 của giá trị Flash). */
export const flashFired = (v: number) => (v & 1) === 1;
