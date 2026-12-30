import { describe, expect, it } from 'vitest';
import { FILE_HISTORY_DAYS, FILE_HISTORY_MAX, cleanName, prune, sameFile, type FileEntry } from '@/lib/file-history';
import { LIBRARY_PATHS } from '@/config/library-paths';
import { ACCOUNT_PATHS } from '@/config/account-paths';
import { TOOLS, toolPath } from '@/tools/registry';
import { vi } from '@/i18n/vi';
import { en } from '@/i18n/en';

const e = (id: string, at: number, extra: Partial<FileEntry> = {}): FileEntry => ({ id, name: `${id}.png`, size: 1, kind: 'png', toolId: 'compress-image', at, ...extra });
const DAY = 86_400_000;

describe('lịch sử file (Gần đây)', () => {
  it('sắp mới → cũ, bỏ mục quá hạn, giữ tối đa FILE_HISTORY_MAX', () => {
    const now = 1_000 * DAY;
    const list = [e('cu', now - (FILE_HISTORY_DAYS + 1) * DAY), e('a', now - 2), e('b', now - 1)];
    const [keep, drop] = prune(list, now);
    expect(keep.map((x) => x.id)).toEqual(['b', 'a']);
    expect(drop.map((x) => x.id)).toEqual(['cu']);
    const many = Array.from({ length: FILE_HISTORY_MAX + 5 }, (_, i) => e(`f${i}`, now - i));
    const [k2, d2] = prune(many, now);
    expect(k2).toHaveLength(FILE_HISTORY_MAX);
    expect(d2.map((x) => x.id)).toEqual(['f30', 'f31', 'f32', 'f33', 'f34']);
  });

  it('cùng tên + dung lượng + công cụ = cùng file; tên bỏ đường dẫn và ký tự điều khiển', () => {
    expect(sameFile(e('x', 0), e('x', 5))).toBe(true);
    expect(sameFile(e('x', 0), e('x', 0, { toolId: 'merge-pdf' }))).toBe(false);
    expect(cleanName('C:\\Users\\a\\b\u0007c.pdf')).toBe('bc.pdf');
    expect(cleanName('')).toBe('file');
    expect(cleanName('x'.repeat(500))).toHaveLength(200);
  });
});

describe('trang Gần đây / Yêu thích', () => {
  it('đường dẫn không trùng công cụ hay trang tài khoản; đủ 2 ngôn ngữ', () => {
    const used = new Set<string>([...Object.values(ACCOUNT_PATHS).flatMap((p) => Object.values(p))]);
    for (const t of TOOLS) for (const l of ['vi', 'en'] as const) {
      const p = toolPath(t, l);
      if (p) used.add(p);
    }
    for (const p of Object.values(LIBRARY_PATHS)) {
      expect(p.vi.startsWith('/') && !p.vi.startsWith('/en/')).toBe(true);
      expect(p.en.startsWith('/en/')).toBe(true);
      expect(used.has(p.vi) || used.has(p.en)).toBe(false);
    }
    expect(Object.keys(en.library).sort()).toEqual(Object.keys(vi.library).sort());
  });
});
