/**
 * Phần thuần của "Kiểm tra regex": cờ, chia đoạn tô sáng kết quả khớp.
 * Regex của người dùng luôn được CHẠY trong Worker (src/lib/textdev-kit/regex-client.ts).
 */
import type { MatchInfo } from '@/lib/textdev-kit/regex';

export const FLAGS = ['g', 'i', 'm', 's', 'u', 'y', 'd'] as const;
export type Flag = (typeof FLAGS)[number];

/** Chuẩn hoá chuỗi cờ người dùng gõ: bỏ trùng, bỏ cờ lạ, đúng thứ tự. */
export function normalizeFlags(s: string): string {
  return FLAGS.filter((f) => s.includes(f)).join('');
}

/** Tách "/pattern/flags" dán vào ô pattern thành 2 phần (nếu đúng dạng literal). */
export function splitLiteral(input: string): { pattern: string; flags: string } | null {
  const m = /^\/(.*)\/([a-z]*)$/s.exec(input.trim());
  if (!m || !m[1]) return null;
  const flags = m[2] ?? '';
  if (!/^[gimsuyd]*$/.test(flags)) return null;
  return { pattern: m[1], flags: normalizeFlags(flags) };
}

export interface Segment {
  text: string;
  /** Số thứ tự kết quả khớp (0-based) nếu đoạn này là kết quả khớp. */
  match?: number;
}

/**
 * Chia văn bản thành đoạn thường / đoạn khớp để tô sáng (bỏ qua kết quả rỗng và chồng lấn).
 * Chỉ xử lý `limit` ký tự đầu để không tạo quá nhiều node.
 */
export function highlightSegments(text: string, matches: MatchInfo[], limit = 100_000): Segment[] {
  const out: Segment[] = [];
  const end = Math.min(text.length, limit);
  let pos = 0;
  matches.forEach((m, i) => {
    if (m.end <= m.index || m.index < pos || m.index >= end) return;
    if (m.index > pos) out.push({ text: text.slice(pos, m.index) });
    const stop = Math.min(m.end, end);
    out.push({ text: text.slice(m.index, stop), match: i });
    pos = stop;
  });
  if (pos < end) out.push({ text: text.slice(pos, end) });
  return out;
}

/** Hiển thị chuỗi khớp: rỗng → ký hiệu ∅, ký tự xuống dòng/tab hiện rõ. */
export function visible(s: string | null): string {
  if (s === null) return '—';
  if (s === '') return '∅';
  return s.replace(/\n/g, '↵').replace(/\t/g, '⇥');
}
