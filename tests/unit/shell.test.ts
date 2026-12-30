/** Khung site (QA 2026-12): tìm kiếm, API tài khoản, đồng bộ yêu thích/gần đây, service worker. */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi as mock } from 'vitest';
import { searchTools } from '@/lib/search';
import { normalize } from '@/lib/search/normalize';
import { api } from '@/lib/account/api';
import { mergeLocalChanges, pull } from '@/lib/account/sync';
import { getFavorites, getRecent, pushRecent, writeJson } from '@/lib/storage';
import { checkServiceWorker, renderServiceWorker, PRECACHE_FONT_RE } from '../../src/sw/build.mjs';

describe('tìm kiếm: từ 1 ký tự (UI-11) và giới hạn kết quả (UI-10)', () => {
  it('"c++" (→ "c") chỉ khớp tên bắt đầu bằng c, không trả gần hết danh sách', () => {
    const found = searchTools('c++', 'vi', Infinity);
    expect(found.length).toBeGreaterThan(0);
    expect(found.length).toBeLessThan(40);
    for (const t of found) expect(normalize(t.name.vi).startsWith('c')).toBe(true);
  });
  it('từ 1 ký tự bị bỏ qua khi còn từ khác', () => {
    expect(searchTools('nen anh x', 'vi')[0]?.id).toBe('compress-image');
  });
  it('mặc định cắt 30, truyền Infinity thì lấy hết', () => {
    const all = searchTools('pdf', 'vi', Infinity);
    expect(all.length).toBeGreaterThan(30);
    expect(searchTools('pdf', 'vi')).toHaveLength(30);
  });
});

describe('api(): phản hồi không phải JSON (UI-26)', () => {
  afterEach(() => mock.unstubAllGlobals());
  it('2xx kèm HTML → BAD_RESPONSE (không trả ok với data null)', async () => {
    mock.stubGlobal('fetch', async () => new Response('<html>challenge</html>', { status: 200, headers: { 'content-type': 'text/html' } }));
    const r = await api('GET', '/api/auth/me');
    expect(r).toEqual({ ok: false, status: 200, error: 'BAD_RESPONSE' });
  });
  it('JSON hợp lệ → ok; mất mạng → NETWORK; 503 không JSON → SERVER_ERROR', async () => {
    mock.stubGlobal('fetch', async () => Response.json({ user: null, google: false }));
    expect(await api('GET', '/api/auth/me')).toEqual({ ok: true, status: 200, data: { user: null, google: false } });
    mock.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await api('GET', '/x')).toMatchObject({ ok: false, error: 'NETWORK' });
    mock.stubGlobal('fetch', async () => new Response('bad gateway', { status: 503 }));
    expect(await api('GET', '/x')).toMatchObject({ ok: false, error: 'SERVER_ERROR' });
  });
});

describe('đồng bộ: thay đổi trong lúc đang kéo về (UI-27)', () => {
  const server = { favorites: ['merge-pdf', 'qr-code-generator'], recent: ['split-pdf', 'word-counter'] };

  it('gộp 3 chiều: giữ id vừa thêm/bỏ trên máy, phần còn lại theo máy chủ', () => {
    const before = { favorites: ['merge-pdf'], recent: ['merge-pdf', 'compress-image'] };
    const now = { favorites: ['heic-to-jpg'], recent: ['compress-image', 'merge-pdf'] };
    expect(mergeLocalChanges(server, before, now)).toEqual({
      favorites: ['heic-to-jpg', 'qr-code-generator'],
      recent: ['compress-image', 'split-pdf', 'word-counter'],
    });
  });
  it('vừa "xoá lịch sử" → gần đây theo bản trên máy; máy trống trước đó → mục mới lên đầu', () => {
    expect(mergeLocalChanges(server, { favorites: [], recent: ['a1', 'a2'] }, { favorites: [], recent: ['b1'] }).recent).toEqual(['b1']);
    expect(mergeLocalChanges(server, { favorites: [], recent: [] }, { favorites: [], recent: ['b1'] }).recent).toEqual([
      'b1',
      'split-pdf',
      'word-counter',
    ]);
  });

  describe('pull() thật với fetch giả', () => {
    const store = new Map<string, string>();
    beforeEach(() => {
      store.clear();
      mock.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, String(v)),
        removeItem: (k: string) => void store.delete(k),
      });
      mock.stubGlobal('window', { dispatchEvent: () => true });
    });
    afterEach(() => mock.unstubAllGlobals());

    it('công cụ vừa mở trong lúc GET chưa xong không bị bản máy chủ ghi đè, và được đẩy lên', async () => {
      writeJson('acct', { label: 'An' });
      writeJson('recent', ['merge-pdf']);
      const puts: unknown[] = [];
      mock.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
        if (init.method === 'GET') {
          pushRecent('compress-image'); // trang công cụ ghi "gần đây" khi GET đang chạy
          return Response.json({ favorites: ['qr-code-generator'], recent: ['split-pdf'], updatedAt: 5 });
        }
        puts.push(JSON.parse(String(init.body)));
        return Response.json({ favorites: [], recent: [], updatedAt: 6 });
      });
      expect(await pull(true)).toBe(true);
      expect(getRecent()).toEqual(['compress-image', 'split-pdf']);
      expect(getFavorites()).toEqual(['qr-code-generator']);
      expect(puts).toEqual([{ favorites: ['qr-code-generator'], recent: ['compress-image', 'split-pdf'] }]);
    });

    it('không có thay đổi trên máy → lấy đúng bản máy chủ, không PUT', async () => {
      writeJson('acct', { label: 'An' });
      writeJson('recent', ['merge-pdf']);
      const methods: string[] = [];
      mock.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
        methods.push(String(init.method));
        return Response.json({ favorites: ['qr-code-generator'], recent: ['split-pdf'], updatedAt: 5 });
      });
      expect(await pull(true)).toBe(true);
      expect(getRecent()).toEqual(['split-pdf']);
      expect(methods).toEqual(['GET']);
    });
  });
});

describe('service worker (UI-1, UI-8)', () => {
  const template = readFileSync('src/sw/sw.template.js', 'utf8');

  it('sinh từ template thật → chạy được trong node:vm, không còn token', () => {
    const sw = renderServiceWorker(template, 'v1', ['/', '/en', '/']);
    expect(sw).not.toContain('__PRECACHE__');
    expect(sw).not.toContain('__VERSION__');
    expect(sw).toContain('const PRECACHE = [\n  "/",\n  "/en"\n];');
    expect(checkServiceWorker(sw)).toEqual([]);
  });

  it('bắt được lỗi cũ: chỉ thay lần xuất hiện đầu tiên (trong chú thích)', () => {
    const broken = template.replace("'__VERSION__'", '"v1"').replace('__PRECACHE__', '["/"]');
    const problems = checkServiceWorker(broken);
    expect(problems.join(' ')).toMatch(/__PRECACHE__/);
    expect(problems.join(' ')).toMatch(/ReferenceError/);
  });

  it('template thiếu dòng cần thay → báo lỗi ngay khi build', () => {
    expect(() => renderServiceWorker('self.addEventListener("fetch", () => {});', 'v1', ['/'])).toThrow(/sw.template.js/);
  });

  it('precache font giao diện Inter (không phải Nunito)', () => {
    expect(PRECACHE_FONT_RE.test('/_astro/inter-vietnamese-wght-normal.AbC_1.woff2')).toBe(true);
    expect(PRECACHE_FONT_RE.test('/_astro/inter-latin-wght-normal.x.woff')).toBe(false);
    expect(PRECACHE_FONT_RE.test('/_astro/nunito-latin-400-normal.x.woff2')).toBe(false);
  });
});
