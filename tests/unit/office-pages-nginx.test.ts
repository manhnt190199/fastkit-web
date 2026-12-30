/**
 * COOP/COEP và style-src 'unsafe-inline' chỉ bật trên trang Word/Excel/PowerPoint → PDF/JPG (bảng map nginx
 * trong deploy/nginx/conf.d/fastkit-http.conf). Test này giữ bảng map khớp slug trong registry: đổi slug
 * mà quên sửa nginx → chế độ LibreOffice hỏng âm thầm (không có SharedArrayBuffer).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOLS, toolPath } from '@/tools/registry';

const conf = readFileSync('deploy/nginx/conf.d/fastkit-http.conf', 'utf8');

/** Lấy các regex (dạng "~^...") trong một khối map của nginx, trả về RegExp JS. */
function mapRegexes(name: string): RegExp[] {
  const block = new RegExp(`map \\$\\S+ \\$${name} \\{([\\s\\S]*?)\\n\\}`).exec(conf)?.[1];
  if (!block) throw new Error(`Không thấy map $${name}`);
  return [...block.matchAll(/^\s*"~([^"]+)"\s+("[^"]*"|\S+);/gm)].map((m) => new RegExp(m[1]!));
}
const matches = (name: string, uri: string) => mapRegexes(name).some((re) => re.test(uri));

const OFFICE = ['word-to-pdf', 'excel-to-pdf', 'powerpoint-to-pdf', 'word-to-image', 'powerpoint-to-image'];
const office = TOOLS.filter((t) => OFFICE.includes(t.id));
const others = TOOLS.filter((t) => !OFFICE.includes(t.id));

describe('nginx: trang Office → PDF được cách ly cross-origin', () => {
  it('đủ công cụ trong registry', () => expect(office.map((t) => t.id).sort()).toEqual([...OFFICE].sort()));

  for (const t of office) {
    for (const locale of ['vi', 'en'] as const) {
      it(`${t.id} (${locale})`, () => {
        const p = toolPath(t, locale);
        expect(p).toBeTruthy();
        // Cả trang biến thể (VD /doc-sang-jpg) cũng cần chế độ LibreOffice.
        const variantPaths = (t.variants ?? []).flatMap((v) =>
          locale === 'vi' ? [`/${v.slug.vi}`] : v.slug.en ? [`/en/${v.slug.en}`] : [],
        );
        for (const uri of [p!, `${p}.html`, ...variantPaths, ...variantPaths.map((x) => `${x}.html`)]) {
          expect(matches('fk_office_page', uri), uri).toBe(true);
          expect(matches('fk_coep', uri), uri).toBe(true);
        }
      });
    }
  }

  it('các trang khác KHÔNG bị bật COOP/COEP/unsafe-inline', () => {
    for (const t of others) {
      for (const locale of ['vi', 'en'] as const) {
        const p = toolPath(t, locale);
        if (!p) continue;
        expect(matches('fk_office_page', p), p).toBe(false);
        expect(matches('fk_coep', p), p).toBe(false);
      }
    }
    for (const p of ['/', '/en', '/word-sang-pdf-x', '/x/word-sang-pdf', '/vendor/pdfjs/x.js']) {
      expect(matches('fk_office_page', p), p).toBe(false);
    }
  });

  it('thư mục LibreOffice có COEP', () => {
    expect(matches('fk_coep', '/vendor/libreoffice/2.7.2/soffice.wasm')).toBe(true);
  });

  it('headers dùng biến (production + staging)', () => {
    for (const mode of ['production', 'staging']) {
      const h = readFileSync(`deploy/nginx/fastkit/headers-${mode}.conf`, 'utf8');
      expect(h).toContain('style-src $fk_style_src;');
      expect(h).toContain('Cross-Origin-Opener-Policy $fk_coop always;');
      expect(h).toContain('Cross-Origin-Embedder-Policy $fk_coep always;');
      const csp = /^add_header Content-Security-Policy "([^"]+)"/m.exec(h)?.[1] ?? '';
      expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval';");
      expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    }
  });

  it('LO_VERSION khớp phiên bản gói đã cài', async () => {
    const { LO_VERSION } = await import('@/lib/office/lo');
    const pkg = JSON.parse(readFileSync('node_modules/@matbee/libreoffice-converter/package.json', 'utf8')) as { version: string };
    expect(LO_VERSION).toBe(pkg.version);
  });
});
