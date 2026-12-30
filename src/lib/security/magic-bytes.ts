/**
 * Nhận dạng loại file bằng MAGIC BYTES (chữ ký ở đầu file), KHÔNG tin đuôi file hay MIME type
 * do trình duyệt báo (cả hai đều dễ giả mạo: đổi "virus.exe" thành "anh.jpg").
 */
import type { FileKind } from '@/tools/registry';

/** Số byte đầu file cần đọc để nhận dạng. */
export const SNIFF_BYTES = 512;

const startsWith = (b: Uint8Array, sig: number[], offset = 0) =>
  b.length >= offset + sig.length && sig.every((v, i) => b[offset + i] === v);

const ascii = (b: Uint8Array, start: number, len: number) =>
  String.fromCharCode(...b.subarray(start, Math.min(b.length, start + len)));

const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1']);
const AVIF_BRANDS = new Set(['avif', 'avis']);
/** Brand ISO-BMFF của âm thanh MP4 (M4A/M4B…). */
const M4A_BRANDS = new Set(['M4A ', 'M4B ', 'M4P ', 'F4A ', 'F4B ']);
/** Brand ISO-BMFF của video MP4/3GP (brand lạ → không nhận). */
const MP4_BRANDS = new Set([
  'isom', 'iso2', 'iso3', 'iso4', 'iso5', 'iso6', 'iso7', 'iso8', 'iso9', 'mp41', 'mp42', 'mp71', 'avc1', 'av01',
  'hvc1', 'dash', 'MSNV', 'M4V ', 'M4VH', 'M4VP', 'f4v ', 'mmp4', 'NDAS', 'XAVC', '3gp4', '3gp5', '3gp6', '3gp7',
  '3g2a', '3g2b', '3g2c', 'kddi',
]);
/** Atom đầu file QuickTime cũ không có ftyp. */
const QT_ATOMS = new Set(['moov', 'mdat', 'wide', 'pnot']);

/** Trả về loại file, hoặc null nếu không nhận dạng được. */
export function detectKind(bytes: Uint8Array): FileKind | null {
  const b = bytes;
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'pdf'; // %PDF-
  if (startsWith(b, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && ascii(b, 8, 4) === 'WEBP') return 'webp';
  if (ascii(b, 0, 6) === 'GIF87a' || ascii(b, 0, 6) === 'GIF89a') return 'gif';
  if (startsWith(b, [0x42, 0x4d]) && b.length >= 26) {
    // BMP: kiểm tra thêm kích thước header DIB hợp lệ để giảm nhận nhầm.
    const dib = b[14]! | (b[15]! << 8) | (b[16]! << 16) | (b[17]! << 24);
    if ([12, 40, 52, 56, 64, 108, 124].includes(dib)) return 'bmp';
  }
  // ISO-BMFF: [size][ftyp][major brand][minor][compatible brands...]
  if (ascii(b, 4, 4) === 'ftyp') {
    const size = ((b[0]! << 24) | (b[1]! << 16) | (b[2]! << 8) | b[3]!) >>> 0;
    const end = Math.min(b.length, Math.max(16, Math.min(size, 256)));
    const brands: string[] = [ascii(b, 8, 4)];
    for (let i = 16; i + 4 <= end; i += 4) brands.push(ascii(b, i, 4));
    if (brands.some((x) => AVIF_BRANDS.has(x))) return 'avif';
    if (brands.some((x) => HEIC_BRANDS.has(x))) return 'heic';
    if (M4A_BRANDS.has(brands[0]!)) return 'm4a';
    if (brands[0] === 'qt  ') return 'mov';
    if (MP4_BRANDS.has(brands[0]!) || brands.some((x) => MP4_BRANDS.has(x))) return 'mp4';
    if (brands.includes('qt  ')) return 'mov';
    return null;
  }
  if (QT_ATOMS.has(ascii(b, 4, 4))) return 'mov';
  // ── Âm thanh ──
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && ascii(b, 8, 4) === 'WAVE') return 'wav';
  if (ascii(b, 0, 4) === 'fLaC') return 'flac';
  if (ascii(b, 0, 4) === 'OggS') {
    // Trang Ogg đầu tiên: header 27 byte + bảng segment → gói đầu tiên cho biết codec.
    const head = ascii(b, 0, Math.min(b.length, 128));
    if (head.includes('OpusHead')) return 'opus';
    if (head.includes('vorbis') || head.includes('FLAC')) return 'ogg';
    return null; // Ogg chứa video (Theora…) — không hỗ trợ
  }
  if (ascii(b, 0, 3) === 'ID3') return 'mp3';
  if (b.length >= 4 && b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) {
    const layer = (b[1]! >> 1) & 3;
    if (layer === 0 && (b[1]! & 0xf6) === 0xf0) return 'aac'; // ADTS
    if (layer === 1 && ((b[2]! >> 4) & 0xf) !== 0xf && ((b[2]! >> 2) & 3) !== 3) return 'mp3'; // MPEG Layer III
    return null;
  }
  // ── Matroska / WebM (EBML): DocType ở gần đầu ──
  if (startsWith(b, [0x1a, 0x45, 0xdf, 0xa3])) {
    const head = ascii(b, 0, Math.min(b.length, 64));
    if (head.includes('webm')) return 'webm';
    if (head.includes('matroska')) return 'mkv';
    return null;
  }
  // ── File nén (ZIP xử lý riêng trong sniffFile vì có thể là Office/EPUB) ──
  if (startsWith(b, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07])) return 'rar'; // Rar!␚␇ (RAR4 + RAR5)
  if (startsWith(b, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) return '7z';
  if (startsWith(b, [0x1f, 0x8b])) return 'gz';
  if (startsWith(b, [0x42, 0x5a, 0x68]) && b[3]! >= 0x31 && b[3]! <= 0x39) return 'bz2'; // BZh1..9
  if (startsWith(b, [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00])) return 'xz';
  if (ascii(b, 257, 5) === 'ustar') return 'tar';
  // ── Font ──
  if (ascii(b, 0, 4) === 'wOFF') return 'woff';
  if (ascii(b, 0, 4) === 'wOF2') return 'woff2';
  if (ascii(b, 0, 4) === 'OTTO') return 'otf';
  if (startsWith(b, [0x00, 0x01, 0x00, 0x00]) || ascii(b, 0, 4) === 'true') {
    // sfnt TrueType: số bảng (uint16 ở byte 4) hợp lý → giảm nhận nhầm
    const tables = (b[4]! << 8) | b[5]!;
    if (tables > 0 && tables < 64) return 'ttf';
  }
  if (looksLikeSvg(b)) return 'svg';
  return null;
}

function looksLikeSvg(b: Uint8Array): boolean {
  let s = new TextDecoder('utf-8', { fatal: false }).decode(b.subarray(0, SNIFF_BYTES));
  s = s.replace(/^\uFEFF/, '').trimStart();
  // Bỏ khai báo XML, comment, DOCTYPE ở đầu
  for (let i = 0; i < 10; i++) {
    const before = s;
    s = s
      .replace(/^<\?xml[\s\S]*?\?>/i, '')
      .replace(/^<!--[\s\S]*?-->/, '')
      .replace(/^<!DOCTYPE[^>]*>/i, '')
      .trimStart();
    if (s === before) break;
  }
  return /^<svg[\s>]/i.test(s);
}

const ZIP_SIG = [0x50, 0x4b, 0x03, 0x04];
const OLE_SIG = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
/** Đọc tối đa bao nhiêu byte ở đầu/cuối file để tìm dấu hiệu Office (danh mục ZIP nằm ở cuối file). */
export const OFFICE_PROBE_BYTES = 256 * 1024;

const latin1 = (b: Uint8Array) => new TextDecoder('latin1').decode(b);

/**
 * Phân biệt file Office. ZIP (docx/xlsx/pptx): tên file trong danh mục ZIP được lưu dạng chữ thường (không nén)
 * → tìm "word/document.xml", "xl/workbook.xml", "ppt/presentation.xml". OLE (doc/xls/ppt): tên luồng trong
 * thư mục CFB lưu dạng UTF-16LE → tìm "WordDocument", "Workbook"/"Book", "PowerPoint Document".
 * `probe` = các đoạn đầu + cuối file đã đọc. Không chắc chắn → null (công cụ sẽ từ chối file).
 */
export function detectOffice(head: Uint8Array, probe: Uint8Array): FileKind | null {
  if (startsWith(head, ZIP_SIG)) {
    // EPUB: mục đầu tiên là "mimetype" (không nén) chứa "application/epub+zip" (chuẩn OCF).
    if (ascii(head, 30, 8) === 'mimetype' && ascii(head, 38, 20) === 'application/epub+zip') return 'epub';
    const s = latin1(probe);
    const hit = [
      ['word/document.xml', 'docx'],
      ['xl/workbook.xml', 'xlsx'],
      ['ppt/presentation.xml', 'pptx'],
    ].filter(([name]) => s.includes(name!));
    if (hit.length === 1) return hit[0]![1] as FileKind;
    // ZIP thường (không phải Office). Có dấu Office nhưng mơ hồ → không nhận (công cụ Office sẽ báo lỗi).
    return hit.length === 0 ? 'zip' : null;
  }
  if (startsWith(head, OLE_SIG)) {
    const s = new TextDecoder('utf-16le').decode(probe.subarray(0, probe.length & ~1));
    const hit: FileKind[] = [];
    if (s.includes('WordDocument')) hit.push('doc');
    // Excel 5/95 đặt tên luồng "Book" (tên trong thư mục OLE kết thúc bằng ký tự NUL)
    // eslint-disable-next-line no-control-regex
    if (s.includes('Workbook') || /(^|\u0000)Book\u0000/.test(s)) hit.push('xls');
    if (s.includes('PowerPoint Document')) hit.push('ppt');
    return hit.length === 1 ? hit[0]! : null;
  }
  return null;
}

export async function sniffFile(file: Blob): Promise<FileKind | null> {
  const head = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
  const kind = detectKind(head);
  if (kind || !(startsWith(head, ZIP_SIG) || startsWith(head, OLE_SIG))) return kind;
  // Office: đọc đầu + cuối file (không đọc cả file lớn).
  const n = OFFICE_PROBE_BYTES;
  const parts =
    file.size <= 2 * n
      ? [await file.arrayBuffer()]
      : [await file.slice(0, n).arrayBuffer(), await file.slice(file.size - n).arrayBuffer()];
  const probe = new Uint8Array(parts.reduce((a, p) => a + p.byteLength, 0));
  let off = 0;
  for (const p of parts) {
    probe.set(new Uint8Array(p), off);
    off += p.byteLength;
  }
  return detectOffice(head, probe);
}

export const KIND_LABEL: Record<FileKind, string> = {
  pdf: 'PDF',
  jpeg: 'JPG',
  png: 'PNG',
  webp: 'WebP',
  gif: 'GIF',
  bmp: 'BMP',
  avif: 'AVIF',
  heic: 'HEIC',
  svg: 'SVG',
  docx: 'Word (DOCX)',
  xlsx: 'Excel (XLSX)',
  pptx: 'PowerPoint (PPTX)',
  doc: 'Word 97-2003 (DOC)',
  xls: 'Excel 97-2003 (XLS)',
  ppt: 'PowerPoint 97-2003 (PPT)',
  mp3: 'MP3',
  m4a: 'M4A',
  aac: 'AAC',
  wav: 'WAV',
  ogg: 'OGG',
  opus: 'OPUS',
  flac: 'FLAC',
  mp4: 'MP4',
  mov: 'MOV',
  webm: 'WEBM',
  mkv: 'MKV',
  zip: 'ZIP',
  rar: 'RAR',
  '7z': '7Z',
  gz: 'GZ',
  tar: 'TAR',
  bz2: 'BZ2',
  xz: 'XZ',
  ttf: 'TTF',
  otf: 'OTF',
  woff: 'WOFF',
  woff2: 'WOFF2',
  epub: 'EPUB',
};

export const KIND_MIME: Record<FileKind, string> = {
  pdf: 'application/pdf',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  avif: 'image/avif',
  heic: 'image/heic',
  svg: 'image/svg+xml',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  doc: 'application/msword',
  xls: 'application/vnd.ms-excel',
  ppt: 'application/vnd.ms-powerpoint',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  flac: 'audio/flac',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  gz: 'application/gzip',
  tar: 'application/x-tar',
  bz2: 'application/x-bzip2',
  xz: 'application/x-xz',
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff: 'font/woff',
  woff2: 'font/woff2',
  epub: 'application/epub+zip',
};

/** Thuộc tính accept cho <input type=file> (chỉ là gợi ý cho hộp chọn file; kiểm tra thật bằng magic bytes). */
export function acceptAttr(kinds: FileKind[]): string {
  const ext: Record<FileKind, string> = {
    pdf: '.pdf',
    jpeg: '.jpg,.jpeg,.jfif',
    png: '.png',
    webp: '.webp',
    gif: '.gif',
    bmp: '.bmp',
    avif: '.avif',
    heic: '.heic,.heif',
    svg: '.svg',
    docx: '.docx',
    xlsx: '.xlsx',
    pptx: '.pptx',
    doc: '.doc',
    xls: '.xls',
    ppt: '.ppt',
    mp3: '.mp3',
    m4a: '.m4a,.m4b',
    aac: '.aac',
    wav: '.wav',
    ogg: '.ogg,.oga',
    opus: '.opus',
    flac: '.flac',
    mp4: '.mp4,.m4v,.3gp',
    mov: '.mov,.qt',
    webm: '.webm',
    mkv: '.mkv',
    zip: '.zip',
    rar: '.rar',
    '7z': '.7z',
    gz: '.gz,.tgz',
    tar: '.tar',
    bz2: '.bz2,.tbz2',
    xz: '.xz,.txz',
    ttf: '.ttf',
    otf: '.otf',
    woff: '.woff',
    woff2: '.woff2',
    epub: '.epub',
  };
  return [...new Set(kinds.flatMap((k) => [KIND_MIME[k], ...ext[k].split(',')]))].join(',');
}
