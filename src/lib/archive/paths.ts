/**
 * Đường dẫn bên trong file nén là dữ liệu KHÔNG đáng tin: có thể chứa "../", đường dẫn tuyệt đối "/etc/x",
 * ổ đĩa "C:\", ký tự điều khiển, tên dành riêng của Windows… Các hàm ở đây chuẩn hoá thành đường dẫn tương đối
 * an toàn (các đoạn nối bằng "/") trước khi hiển thị hoặc ghi vào file ZIP/TAR mới.
 * Không import alias "@/…" để chạy được cả trong Worker lẫn test.
 */

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;
const MAX_SEGMENT = 150;
const MAX_DEPTH = 64;

/** Làm sạch một đoạn (tên file hoặc thư mục). Trả về '' nếu đoạn phải bỏ đi ('.', '..', rỗng). */
export function cleanSegment(seg: string): string {
  let s = seg.normalize('NFC');
  // Ký tự điều khiển, ký tự cấm trên Windows, ký tự định hướng văn bản (giả mạo đuôi file)
  // eslint-disable-next-line no-control-regex
  s = s.replace(/[\u0000-\u001f\u007f<>:"|?*\u202a-\u202e\u2066-\u2069\u200e\u200f]/g, '_');
  s = s.replace(/\s+/g, ' ').trim();
  if (/^\.+$/.test(s)) return '';
  // Windows không cho kết thúc bằng "." hoặc khoảng trắng
  s = s.replace(/[.\s]+$/, '');
  if (!s) return '';
  if (WINDOWS_RESERVED.test(s)) s = `_${s}`;
  const chars = Array.from(s);
  if (chars.length > MAX_SEGMENT) s = chars.slice(0, MAX_SEGMENT).join('');
  return s;
}

/**
 * Chuẩn hoá đường dẫn trong file nén thành các đoạn an toàn.
 * "../../a/./b\\c" → ["a","b","c"]; "/etc/passwd" → ["etc","passwd"]; "C:\\x\\y" → ["x","y"].
 */
export function safeSegments(raw: string): string[] {
  let s = String(raw ?? '');
  // Bỏ tiền tố ổ đĩa Windows (C:) và UNC (\\server\share)
  s = s.replace(/^[a-zA-Z]:/, '');
  const out: string[] = [];
  for (const part of s.split(/[/\\]+/)) {
    if (part === '..') {
      // Không cho thoát ra ngoài: bỏ qua thay vì đi lên thư mục cha.
      continue;
    }
    const c = cleanSegment(part);
    if (c) out.push(c);
  }
  return out.slice(-MAX_DEPTH);
}

/** Đường dẫn an toàn dạng "a/b/c"; rỗng → fallback. */
export function safePath(raw: string, fallback = 'file'): string {
  const segs = safeSegments(raw);
  return segs.length ? segs.join('/') : fallback;
}

/** Tên file (đoạn cuối) an toàn. */
export function baseName(raw: string, fallback = 'file'): string {
  const segs = safeSegments(raw);
  return segs[segs.length - 1] ?? fallback;
}

/**
 * Bộ cấp tên không trùng (không phân biệt hoa thường, vì Windows/macOS không phân biệt).
 * Trùng tên file, hoặc file trùng tên với thư mục đã có → thêm " (2)", " (3)"… trước đuôi.
 */
export class UniquePaths {
  private files = new Set<string>();
  private dirs = new Set<string>();

  take(path: string): string {
    const segs = path.split('/');
    const name = segs.pop() ?? 'file';
    // Thư mục cha trùng tên một file đã có → đổi tên đoạn thư mục đó.
    const fixedDirs: string[] = [];
    for (const seg of segs) {
      let d = seg;
      let full = [...fixedDirs, d].join('/');
      for (let i = 2; this.files.has(full.toLowerCase()); i++) {
        d = `${seg} (${i})`;
        full = [...fixedDirs, d].join('/');
      }
      fixedDirs.push(d);
    }
    const prefix = fixedDirs.length ? `${fixedDirs.join('/')}/` : '';
    const dot = name.lastIndexOf('.');
    const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    let candidate = prefix + name;
    for (let i = 2; this.files.has(candidate.toLowerCase()) || this.dirs.has(candidate.toLowerCase()); i++) {
      candidate = `${prefix}${stem} (${i})${ext}`;
    }
    this.files.add(candidate.toLowerCase());
    for (let i = 1; i <= fixedDirs.length; i++) this.dirs.add(fixedDirs.slice(0, i).join('/').toLowerCase());
    return candidate;
  }
}
