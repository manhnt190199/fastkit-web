import { existsSync } from 'node:fs';
import { ICONS } from '@/lib/icons';
import { describe, expect, it } from 'vitest';
import { normalize } from '@/lib/search/normalize';
import { searchTools } from '@/lib/search';
import { uuidV4, uuidV7, randomInt } from '@/lib/random';
import { TOOLS, TOOL_COUNT, CATEGORIES, toolPath } from '@/tools/registry';
import { LOADERS } from '@/tools/loaders';
import { vi } from '@/i18n/vi';
import { en } from '@/i18n/en';

describe('tìm kiếm không dấu', () => {
  it('chuẩn hoá tiếng Việt', () => {
    expect(normalize('Nén Ảnh')).toBe('nen anh');
    expect(normalize('Đổi ngày âm dương')).toBe('doi ngay am duong');
  });
  it('"nen anh" ra Nén ảnh, gõ tiếng Anh cũng ra', () => {
    expect(searchTools('nen anh', 'vi')[0]?.id).toBe('compress-image');
    expect(searchTools('compress image', 'vi')[0]?.id).toBe('compress-image');
    expect(searchTools('ghep pdf', 'vi')[0]?.id).toBe('merge-pdf');
    expect(searchTools('merge', 'en')[0]?.id).toBe('merge-pdf');
  });
  it('không trả công cụ chỉ có tiếng Việt cho trang tiếng Anh', () => {
    expect(searchTools('doc so thanh chu', 'en').map((t) => t.id)).not.toContain('number-to-words');
  });
});

describe('registry', () => {
  it('id và slug không trùng', () => {
    expect(TOOL_COUNT).toBeGreaterThanOrEqual(30);
    const ids = new Set(TOOLS.map((t) => t.id));
    expect(ids.size).toBe(TOOLS.length);
    const vi = TOOLS.flatMap((t) => [t.slug.vi, ...(t.variants ?? []).map((v) => v.slug.vi)]);
    const en = TOOLS.flatMap((t) => [
      ...(t.slug.en ? [t.slug.en] : []),
      ...(t.variants ?? []).flatMap((v) => (v.slug.en ? [v.slug.en] : [])),
    ]);
    const cats = CATEGORIES.flatMap((c) => [c.slug.vi, c.slug.en]);
    expect(new Set([...vi, ...cats.slice(0)]).size).toBe(vi.length + cats.length);
    expect(new Set(en).size).toBe(en.length);
  });
  it('mỗi công cụ có bài viết tiếng Việt; có slug tiếng Anh thì có bài tiếng Anh; icon tồn tại', () => {
    for (const t of TOOLS) {
      expect(existsSync(`src/content/tools/vi/${t.id}.md`), `vi/${t.id}.md`).toBe(true);
      expect(existsSync(`src/content/tools/en/${t.id}.md`), `en/${t.id}.md`).toBe(!!toolPath(t, 'en'));
      expect(ICONS[t.icon], `icon "${t.icon}" của ${t.id}`).toBeDefined();
      // Trang biến thể: bài vi luôn có; có slug tiếng Anh thì có bài tiếng Anh.
      for (const v of t.variants ?? []) {
        expect(existsSync(`src/content/tools/vi/${t.id}-${v.key}.md`), `vi/${t.id}-${v.key}.md`).toBe(true);
        expect(existsSync(`src/content/tools/en/${t.id}-${v.key}.md`), `en/${t.id}-${v.key}.md`).toBe(!!v.slug.en);
      }
    }
    for (const c of CATEGORIES) expect(ICONS[c.icon], `icon danh mục ${c.id}`).toBeDefined();
  });
  it('slug viết thường, gạch ngang, không dấu', () => {
    for (const t of TOOLS) {
      expect(t.slug.vi).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      if (t.slug.en) expect(t.slug.en).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      for (const v of t.variants ?? []) {
        expect(v.slug.vi).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
        if (v.slug.en) expect(v.slug.en).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      }
    }
  });
  it('mọi công cụ có loader', () => {
    for (const t of TOOLS) expect(LOADERS[t.id], t.id).toBeTypeOf('function');
  });
});

describe('i18n', () => {
  const keys = (o: object, p = ''): string[] =>
    Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
  it('vi và en có cùng bộ khoá', () => {
    expect(keys(en).sort()).toEqual(keys(vi).sort());
  });
});

describe('ngẫu nhiên an toàn', () => {
  it('UUID v4 đúng định dạng và không trùng', () => {
    const set = new Set(Array.from({ length: 1000 }, uuidV4));
    expect(set.size).toBe(1000);
    for (const u of set) expect(u).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it('UUID v7 chứa thời gian, sắp xếp được', () => {
    const a = uuidV7(1_700_000_000_000);
    const b = uuidV7(1_700_000_000_001);
    expect(a).toMatch(/^018bcfe5-6800-7[0-9a-f]{3}-[89ab]/);
    expect(a < b).toBe(true);
  });
  it('randomInt nằm trong khoảng', () => {
    for (let i = 0; i < 1000; i++) {
      const x = randomInt(7);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(7);
    }
  });
});
