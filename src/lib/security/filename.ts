/**
 * Làm sạch tên file tải về: bỏ đường dẫn (chống path traversal "../../x"), ký tự điều khiển,
 * ký tự cấm trên Windows/macOS, tên dành riêng của Windows (CON, NUL…), giới hạn độ dài.
 */

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;

/** Tách tên và đuôi: "a.b.jpg" → ["a.b", "jpg"]. */
export function splitExt(name: string): [string, string] {
  const i = name.lastIndexOf('.');
  if (i <= 0 || i === name.length - 1) return [name, ''];
  return [name.slice(0, i), name.slice(i + 1)];
}

/**
 * @param name   tên gốc (có thể chứa đường dẫn, ký tự lạ)
 * @param fallback tên dùng khi kết quả rỗng
 */
export function sanitizeFilename(name: string, fallback = 'fastkit'): string {
  let s = String(name ?? '');
  // Chỉ lấy phần sau dấu / hoặc \ cuối cùng
  s = s.split(/[/\\]/).pop() ?? '';
  s = s.normalize('NFC');
  // Ký tự điều khiển (kể cả CR/LF), ký tự cấm trên Windows, ký tự định hướng văn bản (bidi spoofing)
  // eslint-disable-next-line no-control-regex
  s = s.replace(/[\u0000-\u001f\u007f<>:"|?*‪-‮⁦-⁩‎‏]/g, '_');
  s = s.replace(/\s+/g, ' ').trim();
  // Không bắt đầu bằng "." (file ẩn) hoặc "-" (bị hiểu nhầm là tham số dòng lệnh)
  s = s.replace(/^[.\-\s]+/, '');
  // Windows không cho kết thúc bằng "." hoặc khoảng trắng
  s = s.replace(/[.\s]+$/, '');
  let [base, ext] = splitExt(s);
  if (WINDOWS_RESERVED.test(base)) base = `_${base}`;
  ext = ext.replace(/[^A-Za-z0-9]/g, '').slice(0, 10);
  // Giới hạn 150 ký tự cho phần tên (đủ an toàn với giới hạn 255 byte của hệ thống file)
  base = Array.from(base).slice(0, 150).join('');
  if (!base) base = fallback;
  return ext ? `${base}.${ext}` : base;
}

/** Đổi đuôi file: ("anh.png", "jpg") → "anh.jpg". */
export function withExtension(name: string, ext: string): string {
  const [base] = splitExt(sanitizeFilename(name));
  return sanitizeFilename(`${base}.${ext}`);
}

/** Thêm hậu tố trước đuôi: ("anh.jpg", "-nen") → "anh-nen.jpg". */
export function withSuffix(name: string, suffix: string, ext?: string): string {
  const [base, e] = splitExt(sanitizeFilename(name));
  return sanitizeFilename(`${base}${suffix}.${ext ?? e}`);
}
