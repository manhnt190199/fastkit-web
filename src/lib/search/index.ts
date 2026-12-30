/**
 * Tìm công cụ: không phân biệt dấu, khớp cả tên/từ khoá tiếng Việt lẫn tiếng Anh.
 * Điểm: khớp đầu tên > khớp nguyên từ trong tên > khớp từ khoá > khớp mô tả.
 */
import { TOOLS, hasLocale, type Locale, type Tool } from '@/tools/registry';
import { normalize } from './normalize';

interface Entry {
  tool: Tool;
  name: string;
  names: string;
  keywords: string;
  short: string;
}

let cache: Entry[] | null = null;

function index(): Entry[] {
  cache ??= TOOLS.map((tool) => ({
    tool,
    name: normalize(tool.name.vi),
    names: normalize(`${tool.name.vi} ${tool.name.en} ${tool.id.replace(/-/g, ' ')}`),
    keywords: normalize([...tool.keywords.vi, ...tool.keywords.en].join(' | ')),
    short: normalize(`${tool.short.vi} ${tool.short.en}`),
  }));
  return cache;
}

/** Từ ngắn hơn mức này (1 ký tự, VD "c" từ "c++") khớp gần như mọi công cụ → bỏ qua khi còn từ khác. */
export const MIN_TERM_LENGTH = 2;

/**
 * Tìm công cụ. `limit` mặc định 30 (hộp tìm kiếm nhanh); truyền `Infinity` để lấy hết.
 * Truy vấn chỉ gồm từ 1 ký tự (đang gõ dở "p", hoặc "c++") → chỉ khớp tên công cụ BẮT ĐẦU bằng chuỗi đó.
 */
export function searchTools(query: string, locale: Locale, limit = 30): Tool[] {
  const normalized = normalize(query);
  if (!normalized) return [];
  const long = normalized.split(' ').filter((t) => t.length >= MIN_TERM_LENGTH);
  if (!long.length) return prefixOnly(normalized, locale, limit);
  const q = long.join(' ');
  const terms = long;
  const scored: { tool: Tool; score: number }[] = [];
  for (const e of index()) {
    if (!hasLocale(e.tool, locale)) continue;
    const nameLocal = normalize(e.tool.name[locale]);
    let score = 0;
    if (nameLocal.startsWith(q) || e.name.startsWith(q)) score += 100;
    if (e.names.includes(q)) score += 60;
    if (e.keywords.includes(q)) score += 40;
    let allTerms = true;
    for (const term of terms) {
      const inName = new RegExp(`(^| )${escapeRe(term)}`).test(e.names);
      const inKw = e.keywords.includes(term);
      const inShort = e.short.includes(term);
      if (inName) score += 12;
      else if (inKw) score += 8;
      else if (inShort) score += 3;
      else allTerms = false;
    }
    if (!allTerms) continue;
    if (score > 0) scored.push({ tool: e.tool, score });
  }
  scored.sort((a, b) => b.score - a.score || a.tool.name[locale].localeCompare(b.tool.name[locale]));
  return scored.slice(0, limit).map((x) => x.tool);
}

function prefixOnly(q: string, locale: Locale, limit: number): Tool[] {
  return index()
    .filter((e) => hasLocale(e.tool, locale) && normalize(e.tool.name[locale]).startsWith(q))
    .map((e) => e.tool)
    .sort((a, b) => a.name[locale].localeCompare(b.name[locale]))
    .slice(0, limit);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
