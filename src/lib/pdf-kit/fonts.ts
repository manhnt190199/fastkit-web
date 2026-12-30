/**
 * Tải font tiếng Việt (Nunito TTF) từ chính website (/fonts/pdf/, cùng origin — hợp CSP connect-src 'self')
 * để nhúng vào PDF. Font chuẩn 14 của PDF không vẽ được chữ có dấu nên luôn dùng font này cho chữ người dùng nhập.
 * Bộ nhớ đệm trong trang; mỗi lần trả về một bản SAO (an toàn để transfer sang worker).
 */
import type { FontBytes } from './tasks';

const URLS = {
  regular: '/fonts/pdf/Nunito_400Regular.ttf',
  bold: '/fonts/pdf/Nunito_700Bold.ttf',
} as const;

const cache = new Map<keyof typeof URLS, Promise<ArrayBuffer>>();

function load(kind: keyof typeof URLS): Promise<ArrayBuffer> {
  let p = cache.get(kind);
  if (!p) {
    p = fetch(URLS[kind], { credentials: 'same-origin' }).then((r) => {
      if (!r.ok) throw new Error(`font ${r.status}`);
      return r.arrayBuffer();
    });
    p.catch(() => cache.delete(kind));
    cache.set(kind, p);
  }
  return p.then((b) => b.slice(0));
}

export class FontLoadError extends Error {
  code = 'font';
}

/** Tải các font cần dùng. Trả về bytes + danh sách buffer để transfer. */
export async function loadFonts(need: { regular?: boolean; bold?: boolean }): Promise<{ fonts: FontBytes; transfer: ArrayBuffer[] }> {
  const fonts: FontBytes = {};
  try {
    if (need.regular) fonts.regular = await load('regular');
    if (need.bold) fonts.bold = await load('bold');
  } catch {
    throw new FontLoadError('font');
  }
  return { fonts, transfer: [fonts.regular, fonts.bold].filter((b): b is ArrayBuffer => !!b) };
}
