/**
 * Tạo slug URL từ tiêu đề (tiếng Việt hoặc bất kỳ): bỏ dấu → chữ thường → chỉ giữ a-z0-9 →
 * nối bằng "-" hoặc "_" → (tuỳ chọn) bỏ từ dừng → cắt độ dài tối đa ở ranh giới từ.
 */
import { removeAccents } from './diacritics';

export interface SlugOptions {
  separator?: '-' | '_';
  /** 0 = không giới hạn. */
  maxLength?: number;
  removeStopWords?: boolean;
}

/**
 * Từ dừng cơ bản (so khớp trên từ CÒN DẤU, chữ thường, để không xoá nhầm "cá", "má"…
 * khi đã bỏ dấu) + vài từ tiếng Anh phổ biến.
 */
export const STOP_WORDS = new Set([
  'và', 'của', 'là', 'các', 'những', 'một', 'cho', 'với', 'trong', 'thì', 'mà', 'để', 'ở', 'tại',
  'như', 'này', 'đó', 'khi', 'đã', 'được', 'bị', 'cũng', 'sẽ', 'đang', 'hay', 'hoặc', 'nên', 'vì',
  'nếu', 'rằng', 'thế', 'lại', 'từ', 'về', 'theo', 'có',
  'a', 'an', 'the', 'of', 'and', 'or', 'to', 'in', 'on', 'for', 'with', 'at', 'by', 'is', 'are',
]);

export function slugify(text: string, opts: SlugOptions = {}): string {
  const sep = opts.separator ?? '-';
  const maxLength = Math.max(0, Math.floor(opts.maxLength ?? 0));

  // Tách từ trên chuỗi còn dấu (NFC) để lọc từ dừng chính xác.
  let words = text
    .normalize('NFC')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

  if (opts.removeStopWords) {
    const kept = words.filter((w) => !STOP_WORDS.has(w));
    // Nếu toàn bộ là từ dừng thì giữ nguyên để không ra slug rỗng.
    if (kept.length) words = kept;
  }

  const parts = words
    .map((w) => removeAccents(w, 'lower').replace(/[^a-z0-9]+/g, sep))
    .flatMap((w) => w.split(sep))
    .filter(Boolean);

  let slug = parts.join(sep);
  if (maxLength && slug.length > maxLength) {
    const cut = slug.slice(0, maxLength + 1);
    const at = cut.lastIndexOf(sep);
    // Cắt ở dấu nối gần nhất; nếu từ đầu tiên đã dài hơn giới hạn thì buộc cắt cứng.
    slug = at > 0 ? cut.slice(0, at) : slug.slice(0, maxLength);
  }
  return slug.replace(new RegExp(`^\\${sep}+|\\${sep}+$`, 'g'), '');
}

/** Mỗi dòng (không rỗng) → một slug. */
export function slugifyLines(text: string, opts: SlugOptions = {}): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => slugify(l, opts));
}
