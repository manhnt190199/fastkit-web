/**
 * Giải nén file Office (OOXML = ZIP) có kiểm soát: chỉ lấy các phần cần, chặn "zip bomb"
 * (tổng dung lượng sau giải nén vượt LIMITS.maxUnzippedBytes → lỗi code 'tooLarge').
 */
import { unzipSync, strFromU8 } from 'fflate';
import { LIMITS } from '@/config/limits';

export class OfficeError extends Error {
  constructor(
    public code: 'tooLarge' | 'corrupt' | 'encrypted' | 'empty' | 'render',
    message: string = code,
  ) {
    super(message);
  }
}

/** Đầu file ZIP ("PK\x03\x04"). File OOXML có mật khẩu thực chất là file OLE (D0 CF 11 E0). */
export function isZip(bytes: Uint8Array): boolean {
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

export function isOle(bytes: Uint8Array): boolean {
  return bytes.length > 8 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
}

/**
 * Giải nén các mục thoả `want` (tên đã chuẩn hoá: không có "/" đầu). Trả về map tên → bytes.
 * Ném OfficeError('tooLarge') nếu tổng dung lượng khai báo vượt giới hạn, 'corrupt' nếu ZIP hỏng,
 * 'encrypted' nếu là file Office có mật khẩu (định dạng OLE).
 */
export function unzipOffice(
  bytes: Uint8Array,
  want: (name: string) => boolean = () => true,
  maxBytes: number = LIMITS.maxUnzippedBytes,
): Map<string, Uint8Array> {
  if (!isZip(bytes)) throw new OfficeError(isOle(bytes) ? 'encrypted' : 'corrupt');
  let total = 0;
  let out: Record<string, Uint8Array>;
  try {
    out = unzipSync(bytes, {
      filter(f) {
        if (f.name.endsWith('/') || !want(f.name.replace(/^\/+/, ''))) return false;
        total += f.originalSize;
        if (total > maxBytes) throw new OfficeError('tooLarge');
        return true;
      },
    });
  } catch (e) {
    if (e instanceof OfficeError) throw e;
    if (e instanceof RangeError) throw new OfficeError('tooLarge');
    throw new OfficeError('corrupt', String((e as Error)?.message ?? e));
  }
  const map = new Map<string, Uint8Array>();
  for (const [k, v] of Object.entries(out)) map.set(k.replace(/^\/+/, ''), v);
  return map;
}

/**
 * Kiểm tra tổng dung lượng SAU giải nén (theo khai báo trong danh mục ZIP) mà không giải nén gì —
 * dùng trước khi giao file cho thư viện tự giải nén (docx-preview, pptx-preview) để chặn zip bomb.
 */
export function assertUnzippedSize(bytes: Uint8Array, maxBytes: number = LIMITS.maxUnzippedBytes): void {
  if (!isZip(bytes)) throw new OfficeError(isOle(bytes) ? 'encrypted' : 'corrupt');
  let total = 0;
  try {
    unzipSync(bytes, {
      filter(f) {
        total += f.originalSize;
        if (total > maxBytes) throw new OfficeError('tooLarge');
        return false;
      },
    });
  } catch (e) {
    if (e instanceof OfficeError) throw e;
    throw new OfficeError('corrupt', String((e as Error)?.message ?? e));
  }
}

/** Bytes → chuỗi UTF-8 (bỏ BOM). */
export function utf8(b: Uint8Array | undefined): string {
  if (!b) return '';
  const s = strFromU8(b);
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

/**
 * Tìm mục ZIP không phân biệt hoa thường (một số phần mềm ghi "xl/SharedStrings.xml").
 */
export function getPart(files: Map<string, Uint8Array>, name: string): Uint8Array | undefined {
  const hit = files.get(name);
  if (hit) return hit;
  const lower = name.toLowerCase();
  for (const [k, v] of files) if (k.toLowerCase() === lower) return v;
  return undefined;
}

/** Ghép đường dẫn tương đối trong gói OOXML: resolvePart('xl/', '../media/a.png') → 'media/a.png'. */
export function resolvePart(baseDir: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = (baseDir + target).split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (p === '..') out.pop();
    else if (p !== '.' && p !== '') out.push(p);
  }
  return out.join('/');
}
