/**
 * Bài hướng dẫn (/huong-dan). Chỉ tiếng Việt. Nội dung: src/content/guides/vi/<slug>.md.
 * Hàm thuần ở đây (không phụ thuộc astro:content) để test được; truy vấn collection ở guides-data.ts.
 */
export const GUIDES_PATH = '/huong-dan';

export const guidePath = (slug: string) => `${GUIDES_PATH}/${slug}`;

/** "vi/cach-nen-anh" → "cach-nen-anh". */
export const guideSlug = (id: string) => id.replace(/^vi\//, '');

/** Ước lượng phút đọc: ~220 từ/phút, tối thiểu 1. Bỏ cú pháp markdown cơ bản trước khi đếm. */
export function readingMinutes(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Đường dẫn nội bộ trong markdown: [x](/duong-dan) hoặc [x](/duong-dan#neo). */
export function internalLinks(markdown: string): string[] {
  return [...markdown.matchAll(/\]\((\/[^)\s#]*)(?:#[^)\s]*)?\)/g)].map((m) => m[1]!);
}
