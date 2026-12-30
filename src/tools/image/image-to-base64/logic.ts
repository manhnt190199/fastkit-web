/** Ảnh → Base64 / Data URL và các đoạn mã dùng ngay. Hàm thuần, có test. */
import type { FileKind } from '@/tools/registry';
import { KIND_MIME } from '@/lib/security/magic-bytes';

export const MIME_OF: Record<FileKind, string> = {
  ...KIND_MIME,
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  avif: 'image/avif',
  heic: 'image/heic',
  svg: 'image/svg+xml',
  pdf: 'application/pdf',
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Mã hoá Base64 chuẩn (RFC 4648, có dấu "=" đệm). Không dùng btoa để chạy được với dữ liệu lớn. */
export function toBase64(b: Uint8Array): string {
  const parts: string[] = [];
  const CHUNK = 3 * 16384;
  for (let start = 0; start < b.length; start += CHUNK) {
    const end = Math.min(b.length, start + CHUNK);
    let s = '';
    let i = start;
    for (; i + 2 < end; i += 3) {
      const n = (b[i]! << 16) | (b[i + 1]! << 8) | b[i + 2]!;
      s += ALPHABET[(n >> 18) & 63]! + ALPHABET[(n >> 12) & 63]! + ALPHABET[(n >> 6) & 63]! + ALPHABET[n & 63]!;
    }
    const rest = end - i;
    if (rest === 1) {
      const n = b[i]! << 16;
      s += `${ALPHABET[(n >> 18) & 63]}${ALPHABET[(n >> 12) & 63]}==`;
    } else if (rest === 2) {
      const n = (b[i]! << 16) | (b[i + 1]! << 8);
      s += `${ALPHABET[(n >> 18) & 63]}${ALPHABET[(n >> 12) & 63]}${ALPHABET[(n >> 6) & 63]}=`;
    }
    parts.push(s);
  }
  return parts.join('');
}

/** Độ dài chuỗi Base64 cho n byte (4 ký tự cho mỗi 3 byte, làm tròn lên). */
export const base64Length = (n: number) => Math.ceil(n / 3) * 4;

export type SnippetKind = 'dataUrl' | 'base64' | 'css' | 'img' | 'markdown';

/** Escape giá trị thuộc tính HTML (dùng cho alt). */
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function snippets(b64: string, mime: string, opts: { width?: number; height?: number; alt?: string } = {}) {
  const dataUrl = `data:${mime};base64,${b64}`;
  const size = opts.width && opts.height ? ` width="${opts.width}" height="${opts.height}"` : '';
  return {
    dataUrl,
    base64: b64,
    css: `background-image: url("${dataUrl}");`,
    img: `<img src="${dataUrl}" alt="${attr(opts.alt ?? '')}"${size}>`,
    markdown: `![${(opts.alt ?? '').replace(/[[\]]/g, '')}](${dataUrl})`,
  } satisfies Record<SnippetKind, string>;
}

/** Mức cảnh báo theo dung lượng gốc: nhúng ảnh lớn làm HTML/CSS nặng và không được trình duyệt lưu đệm riêng. */
export function sizeLevel(bytes: number): 'ok' | 'warn' | 'big' {
  if (bytes <= 10 * 1024) return 'ok';
  if (bytes <= 100 * 1024) return 'warn';
  return 'big';
}
