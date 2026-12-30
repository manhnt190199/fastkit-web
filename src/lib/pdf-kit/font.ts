/**
 * Nhúng font tiếng Việt (Nunito TTF) vào PDF bằng @pdf-lib/fontkit, có subset (chỉ giữ glyph đã dùng).
 *
 * Tương thích: @cantoo/pdf-lib gọi `subset.encode()` nếu có, nhưng TTFSubset của @pdf-lib/fontkit 1.x có
 * `encode(stream)` cần tham số (kiểu cũ) → lỗi. Ta bọc subset để ẩn `encode`, buộc pdf-lib dùng `encodeStream()`.
 * Chạy được trong Worker và Node (test).
 */
import fontkit from '@pdf-lib/fontkit';
import type { PDFDocument, PDFFont } from '@cantoo/pdf-lib';
import { PdfError } from '@/lib/pdf/errors';

type Fontkit = Parameters<PDFDocument['registerFontkit']>[0];

const compatFontkit = {
  create(buffer: Uint8Array, postscriptName?: string) {
    const font = (fontkit as unknown as { create: (b: Uint8Array, n?: string) => { createSubset: () => object } }).create(
      buffer,
      postscriptName,
    );
    const orig = font.createSubset.bind(font);
    font.createSubset = () => {
      const subset = orig();
      return new Proxy(subset, {
        get(target, prop) {
          if (prop === 'encode') return undefined;
          const v = Reflect.get(target, prop, target) as unknown;
          return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v;
        },
      });
    };
    return font;
  },
} as unknown as Fontkit;

/** Nhúng font từ bytes TTF. Không có bytes → lỗi rõ ràng (font tải thất bại). */
export async function embedVnFont(doc: PDFDocument, bytes: ArrayBuffer | undefined): Promise<PDFFont> {
  if (!bytes || bytes.byteLength < 1000) throw new PdfError('decode', 'font');
  doc.registerFontkit(compatFontkit);
  return doc.embedFont(new Uint8Array(bytes), { subset: true });
}

/** Chuẩn hoá chữ trước khi vẽ: NFC (dấu tiếng Việt dựng sẵn), bỏ ký tự điều khiển (trừ xuống dòng). */
export function cleanText(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '');
}

/** Chữ font không có glyph → thay bằng "?" để không bị lỗi khi vẽ. */
export function safeForFont(font: PDFFont, s: string): string {
  const set = new Set(font.getCharacterSet());
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    out += ch === '\n' || set.has(cp) ? ch : ch === '\t' ? ' ' : '?';
  }
  return out;
}

/** Màu hex (#rgb hoặc #rrggbb) → [r, g, b] 0..1. Sai định dạng → đen. */
export function hexToRgb01(hex: string): [number, number, number] {
  let h = String(hex).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, (c) => c + c);
  if (!/^[0-9a-f]{6}$/i.test(h)) return [0, 0, 0];
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
