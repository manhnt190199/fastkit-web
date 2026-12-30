/**
 * Bài hướng dẫn (src/content/guides/vi/*.md): kiểm tra frontmatter, công cụ tham chiếu và link nội bộ
 * mà không cần build. Schema đầy đủ (độ dài title/description…) do astro:content kiểm lúc build.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { CATEGORIES, TOOLS, categoryPath, toolPath } from '@/tools/registry';
import { STATIC_PATHS } from '@/config/static-pages';
import { GUIDES_PATH, internalLinks, readingMinutes } from '@/lib/guides';

const DIR = join(process.cwd(), 'src/content/guides/vi');
const files = readdirSync(DIR).filter((f) => f.endsWith('.md'));
const read = (f: string) => {
  const raw = readFileSync(join(DIR, f), 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!m) throw new Error(`${f}: thiếu frontmatter`);
  return { fm: parse(m[1]!) as Record<string, unknown>, body: m[2]! };
};
const slugs = new Set(files.map((f) => f.replace(/\.md$/, '')));
const known = new Set<string>(['/', GUIDES_PATH]);
for (const t of TOOLS) {
  known.add(toolPath(t, 'vi')!);
  for (const v of t.variants ?? []) known.add(`/${v.slug.vi}`);
}
for (const c of CATEGORIES) known.add(categoryPath(c, 'vi'));
for (const p of Object.values(STATIC_PATHS)) known.add(p.vi);
for (const s of slugs) known.add(`${GUIDES_PATH}/${s}`);
const toolIds = new Set(TOOLS.map((t) => t.id));

describe('bài hướng dẫn', () => {
  it('readingMinutes ≥ 1', () => {
    expect(readingMinutes('')).toBe(1);
    expect(readingMinutes('từ '.repeat(1100))).toBe(5);
  });

  for (const f of files) {
    describe(f, () => {
      const { fm, body } = read(f);
      it('slug chỉ gồm a-z, 0-9, "-"', () => expect(f).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*\.md$/));
      it('frontmatter đủ trường, đúng độ dài', () => {
        expect(String(fm.title).length).toBeGreaterThanOrEqual(15);
        expect(String(fm.title).length).toBeLessThanOrEqual(60);
        expect(String(fm.description).length).toBeGreaterThanOrEqual(70);
        expect(String(fm.description).length).toBeLessThanOrEqual(155);
        expect(String(fm.h1).length).toBeLessThanOrEqual(100);
        expect(String(fm.lead).length).toBeGreaterThanOrEqual(40);
        expect(String(fm.lead).length).toBeLessThanOrEqual(320);
        expect(String(fm.published)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(String(fm.updated)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
      it('công cụ tham chiếu có trong registry', () => {
        const tools = fm.tools as string[];
        expect(Array.isArray(tools) && tools.length >= 1 && tools.length <= 4).toBe(true);
        for (const id of tools) expect(toolIds.has(id), `công cụ không tồn tại: ${id}`).toBe(true);
      });
      it('không có H1 trong thân bài (H1 lấy từ frontmatter)', () => expect(body).not.toMatch(/^# /m));
      it('đủ dài (≥ 600 từ) để thật sự hữu ích', () => expect(body.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(600));
      it('link nội bộ đều trỏ tới trang có thật', () => {
        for (const href of internalLinks(body)) expect(known.has(href.replace(/\/$/, '') || '/'), `link hỏng: ${href}`).toBe(true);
      });
      it('không có link http:// (link nội bộ dùng đường dẫn tương đối /…)', () => expect(body).not.toMatch(/\]\(http:\/\//));
    });
  }
});
